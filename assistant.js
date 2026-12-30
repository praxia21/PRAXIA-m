(() => {
  const cfg = window.PRAXI_CONFIG || {};
  const API_BASE = (cfg.aiApiBaseUrl || "").replace(/\/+$/, "");
  const WAITLIST_URL =
    cfg.waitlistFormUrl ||
    "https://google.com";
  const WHATSAPP_URL =
    cfg.whatsappGroup || "https://whatsapp.com";
  const CONTACT_EMAIL = cfg.paymentContactEmail || "praxia21@gmail.com";

  // Built-in knowledge base (no external AI or API key required)
  const KNOWLEDGE_BASE = [
    {
      keywords: ["what", "praxi", "praxia", "about", "cohort", "program", "programme", "week", "long", "duration"],
      reply:
        "PRAXI by PRAXIA is an 8-week (2-month) AI-assisted hybrid coding cohort. You get 3 low-data, read-only task days each week plus weekly live Google Meet debugging and Q&A sessions."
    },
    {
      keywords: ["price", "fee", "cost", "pay", "payment", "transfer", "naira", "3500", "2500", "weekly", "monthly", "bank"],
      reply:
        `Proposed pricing on the waitlist form is ₦3,500/week (with options to vote for ₦2,500/week or a one-time 2-month plan). Transfer only to official details sent by ${CONTACT_EMAIL}, then submit your reference on payments.html.`
    },
    {
      keywords: ["waitlist", "join", "apply", "register", "signup", "sign", "form", "whatsapp", "group"],
      reply:
        `Complete the Cohort 1 waitlist form (${WAITLIST_URL}). It takes under 2 minutes, and the official WhatsApp group link (${WHATSAPP_URL}) appears right after you submit.`
    },
    {
      keywords: ["project", "build", "portfolio", "capstone", "demo", "prize", "award", "top"],
      reply:
        "You ship 3 live projects: (1) Link-in-Bio & Student CV Site in Weeks 1–2, (2) Nigerian Business Service Page in Weeks 3–5, and (3) a Demo Day Capstone Build in Weeks 6–8 with top-3 project recognition."
    },
    {
      keywords: ["cert", "certificate", "verify", "upload", "graduate", "graduation", "id"],
      reply:
        `Certificates are issued from ${CONTACT_EMAIL} only after your capstone project passes review. Use the Verify tab here to check a Certificate ID (like PRAXI-C1-001), or the Upload tab if you are an admin.`
    },
    {
      keywords: ["laptop", "phone", "smartphone", "android", "device", "data", "internet", "beginner", "experience"],
      reply:
        "Complete beginners are welcome. Task briefs are lightweight and read-only for low mobile data usage, and you can join whether you own a laptop, share one, or start on a smartphone."
    },
    {
      keywords: ["live", "class", "meet", "zoom", "debug", "mentor", "help", "support", "schedule", "exam"],
      reply:
        "Weekly live debugging and Q&A sessions run online via Google Meet or Zoom. Confirmed students receive active class links inside the official WhatsApp group and by email."
    },
    {
      keywords: ["contact", "email", "admin", "refund", "complaint", "hello", "hi", "hey"],
      reply:
        `Hi! I'm the built-in PRAXI assistant. Ask me about fees, projects, laptop requirements, the waitlist, or certificates—or email ${CONTACT_EMAIL} directly.`
    }
  ];

  function answerLocally(input) {
    const tokens = input
      .toLowerCase()
      .replace(/[^a-z0-9₦\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);

    let bestEntry = null;
    let bestScore = 0;

    for (const entry of KNOWLEDGE_BASE) {
      let score = 0;
      for (const kw of entry.keywords) {
        if (tokens.some((t) => t === kw || (kw.length >= 4 && t.includes(kw)))) {
          score += kw.length >= 5 ? 2 : 1;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestEntry = entry;
      }
    }

    if (bestEntry && bestScore > 0) {
      return bestEntry.reply;
    }

    return `I didn't catch a match for that. Try asking about Cohort 1 duration, ₦ fees, projects, laptop/data requirements, waitlist signup, or certificates—or email ${CONTACT_EMAIL}.`;
  }

  const root = document.createElement("div");
  root.className = "praxi-bot";
  root.innerHTML = `
    <button id="praxiBotToggle" class="praxi-bot-toggle" type="button" aria-expanded="false" aria-controls="praxiBotPanel">
      Ask PRAXI
    </button>

    <section id="praxiBotPanel" class="praxi-bot-panel" hidden aria-label="PRAXI built-in assistant and certificate portal">
      <header class="praxi-bot-head">
        <div>
          <strong>PRAXI Assistant</strong>
          <small>Built-in Q&amp;A &amp; Certificates</small>
        </div>
        <button id="praxiBotClose" class="praxi-bot-close" type="button" aria-label="Close assistant">×</button>
      </header>

      <div class="praxi-bot-tabs" role="tablist">
        <button type="button" role="tab" aria-selected="true" data-tab="chat">Chat</button>
        <button type="button" role="tab" aria-selected="false" data-tab="verify">Verify</button>
        <button type="button" role="tab" aria-selected="false" data-tab="cert">Upload</button>
      </div>

      <div id="praxiTabChat" class="praxi-bot-body">
        <div id="praxiMessages" class="praxi-messages" aria-live="polite">
          <div class="praxi-msg bot">
            Ask me about PRAXI Cohort 1, weekly tasks, ₦ fees, laptop requirements, or certificates.
          </div>
        </div>
        <form id="praxiChatForm" class="praxi-chat-form">
          <input id="praxiChatInput" type="text" placeholder="Type your question..." maxlength="500" required>
          <button class="btn small" type="submit">Send</button>
        </form>
      </div>

      <div id="praxiTabVerify" class="praxi-bot-body" hidden>
        <p class="note">
          Enter a Cohort 1 Certificate ID to verify issuance. Private student emails are never shown publicly.
        </p>
        <form id="praxiVerifyForm" class="praxi-cert-form">
          <label>
            Certificate ID
            <input name="certificateId" type="text" placeholder="PRAXI-C1-001" required>
          </label>
          <button class="btn small" type="submit">Verify certificate</button>
        </form>
        <div id="praxiVerifyResult" class="praxi-verify-result" role="status" aria-live="polite" hidden></div>
      </div>

      <div id="praxiTabCert" class="praxi-bot-body" hidden>
        <p class="note">
          Admins upload verified graduate PDF/PNG certificates here. The built-in checker validates format, size, and ID before saving.
        </p>
        <form id="praxiCertForm" class="praxi-cert-form">
          <label>
            Student full name
            <input name="studentName" type="text" required>
          </label>
          <label>
            Registered student email
            <input name="studentEmail" type="email" required>
          </label>
          <label>
            Certificate ID
            <input name="certificateId" type="text" placeholder="PRAXI-C1-001" required>
          </label>
          <label>
            Certificate file (PDF or PNG, max 5 MB)
            <input name="file" type="file" accept=".pdf,.png,application/pdf,image/png" required>
          </label>
          <label>
            Admin upload passcode
            <input name="adminKey" type="password" autocomplete="off" required>
          </label>
          <button class="btn small" type="submit">Upload certificate</button>
          <p id="praxiCertStatus" class="note" role="status" aria-live="polite"></p>
        </form>
      </div>
    </section>
  `;
  document.body.appendChild(root);

  const toggle = document.getElementById("praxiBotToggle");
  const panel = document.getElementById("praxiBotPanel");
  const closeBtn = document.getElementById("praxiBotClose");
  const tabBtns = root.querySelectorAll("[data-tab]");
  const panels = {
    chat: document.getElementById("praxiTabChat"),
    verify: document.getElementById("praxiTabVerify"),
    cert: document.getElementById("praxiTabCert")
  };
  const messages = document.getElementById("praxiMessages");
  const chatForm = document.getElementById("praxiChatForm");
  const chatInput = document.getElementById("praxiChatInput");
  const verifyForm = document.getElementById("praxiVerifyForm");
  const verifyResult = document.getElementById("praxiVerifyResult");
  const certForm = document.getElementById("praxiCertForm");
  const certStatus = document.getElementById("praxiCertStatus");

  const setOpen = (open) => {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) chatInput.focus();
  };

  toggle.addEventListener("click", () => setOpen(panel.hidden));
  closeBtn.addEventListener("click", () => setOpen(false));

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      tabBtns.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      Object.entries(panels).forEach(([key, el]) => {
        el.hidden = key !== target;
      });
    });
  });

  const addMessage = (text, role) => {
    const div = document.createElement("div");
    div.className = `praxi-msg ${role}`;
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  };

  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const prompt = chatInput.value.trim();
    if (!prompt) return;
    addMessage(prompt, "user");
    chatInput.value = "";
    addMessage(answerLocally(prompt), "bot");
  });

  verifyForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const rawId = new FormData(verifyForm).get("certificateId");
    const certId = String(rawId || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    verifyResult.hidden = false;

    if (!certId) {
      verifyResult.className = "praxi-verify-result invalid";
      verifyResult.textContent = "Enter a valid Certificate ID (e.g. PRAXI-C1-001).";
      return;
    }

    verifyResult.className = "praxi-verify-result";
    verifyResult.textContent = "Checking record...";

    try {
      const res = await fetch("./certificates.json", { cache: "no-store" });
      if (!res.ok) throw new Error("Missing registry");
      const records = await res.json();
      const record = records[certId];

      if (!record) {
        verifyResult.className = "praxi-verify-result invalid";
        verifyResult.textContent = `No certificate found for ${certId}.`;
        return;
      }

      verifyResult.className = "praxi-verify-result valid";
      verifyResult.textContent = "";
      [
        `Verified: ${record.certificateId}`,
        `Recipient: ${record.studentName}`,
        `Issued: ${record.issuedAt}`,
        `Format: ${record.format}`
      ].forEach((line, idx) => {
        const el = document.createElement(idx === 0 ? "strong" : "span");
        el.textContent = line;
        verifyResult.appendChild(el);
      });

      if (record.file) {
        const link = document.createElement("a");
        link.href = record.file;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.className = "card-link";
        link.textContent = "Download certificate ↗";
        verifyResult.appendChild(link);
      }
    } catch {
      verifyResult.className = "praxi-verify-result invalid";
      verifyResult.textContent = "Could not load certificates.json right now.";
    }
  });

certForm.addEventListener("submit", async (e) => {
e.preventDefault();
if (!API_BASE) {
certStatus.textContent = "Set aiApiBaseUrl in config.js to your deployed Worker URL first.";
return;
}
const formData = new FormData(certForm);
const file = formData.get("file");
if (!file || file.size > 5 * 1024 * 1024) {
certStatus.textContent = "Choose a PDF or PNG file under 5 MB.";
return;
}
const adminKey = String(formData.get("adminKey") || "");
formData.delete("adminKey");
certStatus.textContent = "Checking and uploading certificate...";
try {
const res = await fetch(${API_BASE}/api/certificates/upload, {
method: "POST",
headers: { "X-Admin-Key": adminKey },
body: formData
});
const data = await res.json();
if (!res.ok) throw new Error(data.error || "Upload failed");
certStatus.textContent = data.summary;
certForm.reset();
} catch (err) {
certStatus.textContent = err.message || "Could not upload certificate.";
}
});
})();