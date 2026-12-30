const ALLOWED_TYPES = new Set(["application/pdf", "image/png"]);
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_ORIGIN = "https://github.io";

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Admin-Key"
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(origin) }
  });
}

function cleanCertId(value) {
  return String(value || "").trim().replace(/[^A-Za-z0-9_-]/g, "");
}

async function askOpenAI(apiKey, systemPrompt, userPrompt) {
  const res = await fetch("https://openai.com", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.3,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ]
    })
  });
  const payload = await res.json();
  if (!res.ok) throw new Error(payload.error?.message || "AI request failed");
  return payload.choices?.[0]?.message?.content?.trim() || "No response generated.";
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    const url = new URL(request.url);

    if (request.method === "POST" && url.pathname === "/api/chat") {
      const body = await request.json().catch(() => ({}));
      const message = String(body.message || "").trim().slice(0, 500);
      if (!message) return json({ error: "Message is required." }, 400, origin);

      const systemPrompt =
        "You are the official assistant for PRAXI by PRAXIA, an 8-week AI-assisted hybrid coding cohort in Nigeria. " +
        "Explain 3 weekly low-data task days, weekly live debugging, manual transfer checks via praxia21@gmail.com, " +
        "public certificate ID verification in the Verify tab, and that certificates are issued only after capstone review and approval. " +
        "Never request passwords, PINs, or OTPs.";

      const reply = await askOpenAI(env.OPENAI_API_KEY, systemPrompt, message);
      return json({ reply }, 200, origin);
    }

    if (request.method === "GET" && url.pathname === "/api/certificates/verify") {
      const certId = cleanCertId(url.searchParams.get("id"));
      if (!certId) return json({ valid: false, error: "Certificate ID is required." }, 400, origin);

      let obj = await env.CERT_BUCKET.head(`certificates/${certId}.pdf`);
      let format = "PDF";
      if (!obj) {
        obj = await env.CERT_BUCKET.head(`certificates/${certId}.png`);
        format = "PNG";
      }
      if (!obj) {
        return json({ valid: false, error: `No certificate found for ${certId}.` }, 404, origin);
      }

      const meta = obj.customMetadata || {};
      return json(
        {
          valid: true,
          certificateId: meta.certificateId || certId,
          studentName: meta.studentName || "Approved Graduate",
          issuedAt: meta.uploadedAt || null,
          format
        },
        200,
        origin
      );
    }

    if (request.method === "POST" && url.pathname === "/api/certificates/upload") {
      const providedKey = request.headers.get("X-Admin-Key") || "";
      if (!env.ADMIN_UPLOAD_KEY || providedKey !== env.ADMIN_UPLOAD_KEY) {
        return json({ error: "Unauthorized upload key." }, 401, origin);
      }

      const form = await request.formData();
      const studentName = String(form.get("studentName") || "").trim();
      const studentEmail = String(form.get("studentEmail") || "").trim();
      const certificateId = cleanCertId(form.get("certificateId"));
      const file = form.get("file");

      if (!studentName || !studentEmail || !certificateId || !(file instanceof File)) {
        return json({ error: "All certificate fields and a file are required." }, 400, origin);
      }
      if (!ALLOWED_TYPES.has(file.type) || file.size > MAX_BYTES) {
        return json({ error: "Only PDF or PNG files up to 5 MB are allowed." }, 400, origin);
      }

      const ext = file.type === "application/pdf" ? "pdf" : "png";
      const objectKey = `certificates/${certificateId}.${ext}`;

      await env.CERT_BUCKET.put(objectKey, await file.arrayBuffer(), {
        httpMetadata: { contentType: file.type },
        customMetadata: {
          studentName,
          studentEmail,
          certificateId,
          uploadedAt: new Date().toISOString()
        }
      });

      const summary = await askOpenAI(
        env.OPENAI_API_KEY,
        "Write one short confirmation sentence for an approved graduate certificate record. Do not claim external accreditation.",
        `Student: ${studentName}, Certificate ID: ${certificateId}, Format: ${ext.toUpperCase()}`
      );

      return json({ ok: true, certificateId, objectKey, summary }, 201, origin);
    }

    return json({ error: "Not found" }, 404, origin);
  }
};
