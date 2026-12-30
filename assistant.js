(() => {
  const params = new URLSearchParams(window.location.search);
  if (params.get("admin") === "1") {
    sessionStorage.setItem("praxi_admin_mode", "1");
  } else if (params.get("admin") === "0") {
    sessionStorage.removeItem("praxi_admin_mode");
  }
  const isAdmin = sessionStorage.getItem("praxi_admin_mode") === "1";

  const cfg = window.PRAXI_CONFIG || {};
  const BACKEND_URL = (cfg.certIssuerUrl || "").trim();

  const root = document.createElement("div");
  root.className = "praxi-bot";
  root.innerHTML = [
    '<button id="praxiBotToggle" class="praxi-bot-toggle" type="button" aria-expanded="false" aria-controls="praxiBotPanel">Ask PRAXI</button>',
    '<section id="praxiBotPanel" class="praxi-bot-panel" hidden aria-label="PRAXI research assistant">',
    '  <header class="praxi-bot-head">',
    '    <div><strong>PRAXI Assistant</strong><small>Open Research' + (isAdmin ? " &amp; Admin Issuer" : "") + "</small></div>",
    '    <button id="praxiBotClose" class="praxi-bot-close" type="button" aria-label="Close assistant">×</button>',
    "  </header>",
    isAdmin
      ? [
          '<div class="praxi-bot-tabs" role="tablist">',
          '  <button type="button" role="tab" aria-selected="true" data-tab="chat">Research</button>',
          '  <button type="button" role="tab" aria-selected="false" data-tab="cert">Admin Certs</button>',
          "</div>"
        ].join("\n")
      : "",
    '  <div id="praxiTabChat" class="praxi-bot-body">',
    '    <div id="praxiMessages" class="praxi-messages" aria-live="polite">',
    '      <div class="praxi-msg bot">Ask me anything for personal research—HTML, CSS, JavaScript, debugging, school topics, or PRAXI Cohort 1.</div>',
    "    </div>",
    '    <form id="praxiChatForm" class="praxi-chat-form">',
    '      <input id="praxiChatInput" type="text" placeholder="Ask any research question..." maxlength="800" required>',
    '      <button class="btn small" type="submit">Send</button>',
    "    </form>",
    "  </div>",
    isAdmin
      ? [
          '<div id="praxiTabCert" class="praxi-bot-body" hidden>',
          '  <p class="note">Emails a PDF certificate to the verified student address after the 8-week (56-day) course duration is complete.</p>',
          '  <form id="praxiIssueForm" class="praxi-cert-form">',
          '    <label>Student full name<input name="studentName" type="text" required></label>',
          '    <label>Verified student email<input name="studentEmail" type="email" required></label>',
          '    <label>Cohort start date<input name="startDate" type="date" required></label>',
          '    <label>Certificate ID<input name="certificateId" type="text" placeholder="PRAXI-C1-002" required></label>',
          '    <label class="check"><input name="courseCompleted" type="checkbox" required><span>Capstone approved &amp; ready to send</span></label>',
          '    <label>Admin secret key<input name="adminSecret" type="password" autocomplete="off" required></label>',
          '    <button class="btn small" type="submit">Email certificate</button>',
          '    <p id="praxiIssueStatus" class="note" role="status" aria-live="polite"></p>',
          '    <textarea id="praxiIssueJson" rows="6" readonly hidden aria-label="Registry entry for certificates.json"></textarea>',
          "  </form>",
          "</div>"
        ].join("\n")
      : "",
    "</section>"
  ].join("\n");
  document.body.appendChild(root);

  const toggle = document.getElementById("praxiBotToggle");
  const panel = document.getElementById("praxiBotPanel");
  const closeBtn = document.getElementById("praxiBotClose");
  const messages = document.getElementById("praxiMessages");
  const chatForm = document.getElementById("praxiChatForm");
  const chatInput = document.getElementById("praxiChatInput");

  const setOpen = (open) => {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) chatInput.focus();
  };

  toggle.addEventListener("click", () => setOpen(panel.hidden));
  closeBtn.addEventListener("click", () => setOpen(false));

  if (isAdmin) {
    const tabBtns = root.querySelectorAll("[data-tab]");
    const tabPanels = {
      chat: document.getElementById("praxiTabChat"),
      cert: document.getElementById("praxiTabCert")
    };
    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.tab;
        tabBtns.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        Object.entries(tabPanels).forEach(([key, el]) => {
          el.hidden = key !== target;
        });
      });
    });
  }

  function addMessage(text, role) {
    const div = document.createElement("div");
    div.className = "praxi-msg " + role;
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
    return div;
  }

  async function browserResearchFallback(query) {
    const wikiHost = "en." + "wikipedia.org";
    const searchUrl =
      "https://" +
      wikiHost +
      "/w/api.php?action=query&list=search&srsearch=" +
      encodeURIComponent(query) +
      "&srlimit=1&format=json&origin=*";
    const searchRes = await fetch(searchUrl);
    if (!searchRes.ok) throw new Error("Lookup failed");
    const searchData = await searchRes.json();
    const top = searchData.query && searchData.query.search && searchData.query.search[0];
    if (!top) {
      return "No quick summary found for that query. Try phrasing it as a specific topic or concept.";
    }
    const summaryUrl =
      "https://" +
      wikiHost +
      "/api/rest_v1/page/summary/" +
      encodeURIComponent(top.title.replace(/ /g, "_"));
    const summaryRes = await fetch(summaryUrl);
    if (!summaryRes.ok) throw new Error("Summary failed");
    const summaryData = await summaryRes.json();
    return (summaryData.extract || top.title) + " (Source: Wikipedia — " + top.title + ")";
  }

  chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const query = chatInput.value.trim();
    if (!query) return;
    addMessage(query, "user");
    chatInput.value = "";
    const pending = addMessage("Researching...", "bot");

    if (BACKEND_URL) {
      try {
        const res = await fetch(BACKEND_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "research", question: query })
        });
        const data = await res.json();
        if (res.ok && data.ok && data.reply) {
          pending.textContent = data.reply;
          return;
        }
      } catch {
        // Fall through to Wikipedia lookup
      }
    }

    try {
      pending.textContent = await browserResearchFallback(query);
    } catch {
      pending.textContent = "Could not reach research sources right now. Check your connection and try again.";
    }
  });

  const issueForm = document.getElementById("praxiIssueForm");
  if (issueForm) {
    const status = document.getElementById("praxiIssueStatus");
    const jsonBox = document.getElementById("praxiIssueJson");

    issueForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!BACKEND_URL) {
        status.textContent = "Set certIssuerUrl in config.js to your Google Apps Script Web App URL first.";
        return;
      }

      const data = new FormData(issueForm);
      const payload = {
        action: "issue",
        adminSecret: String(data.get("adminSecret") || ""),
        studentName: String(data.get("studentName") || "").trim(),
        studentEmail: String(data.get("studentEmail") || "").trim(),
        startDate: String(data.get("startDate") || "").trim(),
        certificateId: String(data.get("certificateId") || "")
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9_-]/g, ""),
        courseCompleted: data.get("courseCompleted") === "on"
      };

      status.textContent = "Checking course duration and emailing certificate...";
      try {
        const res = await fetch(BACKEND_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload)
        });
        const out = await res.json();
        if (!res.ok || !out.ok) {
          throw new Error(out.error || "Certificate issuance failed.");
        }
        jsonBox.hidden = false;
        jsonBox.value = JSON.stringify(out.registryEntry, null, 2);
        status.textContent = "Certificate emailed to " + payload.studentEmail + ".";
        issueForm.reset();
      } catch (err) {
        status.textContent = err.message || "Could not reach the certificate service.";
      }
    });
  }
})();
