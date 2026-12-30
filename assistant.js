(() => {
  const cfg = window.PRAXI_CONFIG || {};
  const API_BASE = (cfg.aiApiBaseUrl || "").replace(/\/+$/, "");

  const root = document.createElement("div");
  root.className = "praxi-bot";
  root.innerHTML = `
    <button id="praxiBotToggle" class="praxi-bot-toggle" type="button" aria-expanded="false" aria-controls="praxiBotPanel">
      Ask PRAXI AI
    </button>

    <section id="praxiBotPanel" class="praxi-bot-panel" hidden aria-label="PRAXI AI assistant and certificate portal">
      <header class="praxi-bot-head">
        <div>
          <strong>PRAXI Assistant</strong>
          <small>Cohort Q&amp;A &amp; Certificates</small>
        </div>
        <button id="praxiBotClose" class="praxi-bot-close" type="button" aria-label="Close assistant">×</button>
      </header>

      <div class="praxi-bot-tabs" role="tablist">
        <button type="button" role="tab" aria-selected="true" data-tab="chat">AI Chat</button>
        <button type="button" role="tab" aria-selected="false" data-tab="verify">Verify</button>
        <button type="button" role="tab" aria-selected="false" data-tab="cert">Upload</button>
      </div>

      <div id="praxiTabChat" class="praxi-bot-body">
        <div id="praxiMessages" class="praxi-messages" aria-live="polite">
          <div class="praxi-msg bot">
            Ask me about PRAXI Cohort 1, weekly tasks, live debugging sessions, NGN payment verification, or certificate rules.
          </div>
        </div>
        <form id="praxiChatForm" class="praxi-chat-form">
          <input id="praxiChatInput" type="text" placeholder="Type your question..." maxlength="500" required>
          <button class="btn small" type="submit">Send</button>
        </form>
      </div>

      <div id="praxiTabVerify" class="praxi-bot-body" hidden>
        <p class="note">
          Enter a Cohort 1 Certificate ID to verify issuance. Private student emails are never displayed publicly.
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
          Approved Cohort 1 graduates receive certificates after capstone review. Admins upload verified PDF/PNG files here using the server upload key.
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
    return div;
  };

  const localFallback = (q) => {
    const s = q.toLowerCase();
    if (s.includes("cert") || s.includes("verify")) {
      return "Certificates are issued only after your Cohort 1 capstone project is reviewed and approved, then sent from praxia21@gmail.com. Use the Verify tab to check a Certificate ID.";
    }
    if (s.includes("pay") || s.includes("fee") || s.includes("transfer")) {
      return "Send transfers only to official details shared by praxia21@gmail.com, then submit your transfer reference on payments.html.";
    }
    if (s.includes("waitlist") || s.includes("join") || s.includes("whatsapp")) {
      return "Complete the Cohort 1 waitlist form linked on the Home page to share your details and access the official WhatsApp group.";
    }
    return "PRAXI is an 8-week hybrid coding cohort with 3 low-data task days weekly and live debugging sessions. Email praxia21@gmail.com for specific help.";
  };

  chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const prompt = chatInput.value.trim();
    if (!prompt) return;

    addMessage(prompt, "user");
    chatInput.value = "";
    const pending = addMessage("Thinking...", "bot");

    if (!API_BASE) {
      pending.textContent = localFallback(prompt);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: prompt })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      pending.textContent = data.reply;
    } catch {
      pending.textContent = localFallback(prompt);
    }
  });

  verifyForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const rawId = new FormData(verifyForm).get("certificateId");
    const certId = String(rawId || "").trim().replace(/[^A-Za-z0-9_-]/g, "");
    verifyResult.hidden = false;

    if (!certId) {
      verifyResult.className = "praxi-verify-result invalid";
      verifyResult.textContent = "Enter a valid Certificate ID (letters, numbers, hyphens, or underscores).";
      return;
    }

    if (!API_BASE) {
      verifyResult.className = "praxi-verify-result invalid";
      verifyResult.textContent = "Set aiApiBaseUrl in config.js to your deployed Worker URL to verify certificates online.";
      return;
    }

    verifyResult.className = "praxi-verify-result";
    verifyResult.textContent = "Checking record...";

    try {
      const res = await fetch(`${API_BASE}/api/certificates/verify?id=${encodeURIComponent(certId)}`);
      const data = await res.json();
      if (!res.ok || !data.valid) {
        verifyResult.className = "praxi-verify-result invalid";
        verifyResult.textContent = data.error || `No certificate record found for ${certId}.`;
        return;
      }

      const issuedDate = data.issuedAt ? new Date(data.issuedAt).toLocaleDateString("en-NG") : "Recorded";
      verifyResult.className = "praxi-verify-result valid";
      verifyResult.textContent = "";

      const lines = [
        `Verified: ${data.certificateId}`,
        `Recipient: ${data.studentName}`,
        `Issued: ${issuedDate}`,
        `Format: ${data.format}`
      ];
      lines.forEach((line, idx) => {
        const el = document.createElement(idx === 0 ? "strong" : "span");
        el.textContent = line;
        verifyResult.appendChild(el);
      });
    } catch {
      verifyResult.className = "praxi-verify-result invalid";
      verifyResult.textContent = "Unable to reach the verification service right now.";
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

    certStatus.textContent = "Uploading certificate...";
    try {
      const res = await fetch(`${API_BASE}/api/certificates/upload`, {
        method: "POST",
        headers: { "X-Admin-Key": adminKey },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

certStatus.textContent = Uploaded ${data.certificateId}. AI review note: ${data.summary};
certForm.reset();
} catch (err) {
certStatus.textContent = err.message || "Could not upload certificate.";
}
});
})();