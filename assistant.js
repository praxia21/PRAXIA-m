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
    '<section id="praxiBotPanel" class="praxi-bot-panel" hidden aria-label="PRAXI assistant">',
    '  <header class="praxi-bot-head">',
    '    <div><strong>PRAXI Assistant</strong><small>Code, Photos &amp; Research' + (isAdmin ? " • Admin" : "") + "</small></div>",
    '    <button id="praxiBotClose" class="praxi-bot-close" type="button" aria-label="Close assistant">×</button>',
    "  </header>",
    isAdmin
      ? [
          '<div class="praxi-bot-tabs" role="tablist">',
          '  <button type="button" role="tab" aria-selected="true" data-tab="chat">Assistant</button>',
          '  <button type="button" role="tab" aria-selected="false" data-tab="cert">Print &amp; Email Cert</button>',
          "</div>"
        ].join("\n")
      : "",
    '  <div id="praxiTabChat" class="praxi-bot-body">',
    '    <div id="praxiMessages" class="praxi-messages" aria-live="polite">',
    '      <div class="praxi-msg bot">Ask me to write/debug code, explain topics, or start your prompt with <strong>photo:</strong> to fetch or generate an image.</div>',
    "    </div>",
    '    <form id="praxiChatForm" class="praxi-chat-form">',
    '      <input id="praxiChatInput" type="text" placeholder="Code for me, ask anything, or photo: laptop..." maxlength="1500" required>',
    '      <button class="btn small" type="submit">Send</button>',
    "    </form>",
    "  </div>",
    isAdmin
      ? [
          '<div id="praxiTabCert" class="praxi-bot-body" hidden>',
          '  <p class="note">Admin only: generates an official printable certificate, opens print preview, and emails the PDF to the verified student address after 56 days.</p>',
          '  <form id="praxiIssueForm" class="praxi-cert-form">',
          '    <label>Student full name<input name="studentName" type="text" required></label>',
          '    <label>Verified student email<input name="studentEmail" type="email" required></label>',
          '    <label>Programme track<input name="track" type="text" value="8-Week AI-Assisted Hybrid Coding Cohort" required></label>',
          '    <label>Cohort start date<input name="startDate" type="date" required></label>',
          '    <label>Certificate ID<input name="certificateId" type="text" placeholder="PRAXI-C1-002" required></label>',
          '    <label class="check"><input name="courseCompleted" type="checkbox" required><span>Capstone approved &amp; ready</span></label>',
          '    <label>Admin secret key<input name="adminSecret" type="password" autocomplete="off" required></label>',
          '    <button class="btn small" type="submit">Print &amp; email certificate</button>',
          '    <p id="praxiIssueStatus" class="note" role="status" aria-live="polite"></p>',
          '    <button id="praxiPrintAgain" class="btn small ghost" type="button" hidden>Print certificate</button>',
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

  function renderRichText(container, text) {
    container.textContent = "";
    const parts = String(text || "").split(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g);
    for (let i = 0; i < parts.length; i += 3) {
      if (parts[i]) {
        const span = document.createElement("span");
        span.style.whiteSpace = "pre-wrap";
        span.textContent = parts[i];
        container.appendChild(span);
      }
      if (parts[i + 2] !== undefined) {
        const pre = document.createElement("pre");
        pre.className = "praxi-code";
        const code = document.createElement("code");
        code.textContent = parts[i + 2].replace(/\n$/, "");
        pre.appendChild(code);
        container.appendChild(pre);
      }
    }
  }

  function addMessage(text, role) {
    const div = document.createElement("div");
    div.className = "praxi-msg " + role;
    renderRichText(div, text);
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
    return div;
  }

  async function fetchWikimediaPhoto(query) {
    const commonsUrl =
      "https://" +
      "commons." +
      "wikimedia.org" +
      "/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=" +
      encodeURIComponent(query) +
      "&gsrlimit=1&prop=imageinfo&iiprop=url&iiurlwidth=640&format=json&origin=*";
    const res = await fetch(commonsUrl);
    if (!res.ok) throw new Error("Photo search failed");
    const data = await res.json();
    const pages = data.query && data.query.pages ? Object.values(data.query.pages) : [];
    const info = pages[0] && pages[0].imageinfo && pages[0].imageinfo[0];
    if (!info || !(info.thumburl || info.url)) return null;
    return {
      imageUrl: info.thumburl || info.url,
      caption: pages[0].title.replace(/^File:/, "")
    };
  }

  function showPhoto(container, url, caption) {
    container.textContent = "";
    const img = document.createElement("img");
    img.src = url;
    img.alt = caption || "Result photo";
    img.className = "praxi-photo";
    const note = document.createElement("small");
    note.className = "note";
    note.textContent = caption || "";
    container.appendChild(img);
    container.appendChild(note);
    messages.scrollTop = messages.scrollHeight;
  }

  function printCertificateHtml(html) {
    const win = window.open("", "_blank", "width=900,height=680");
    if (!win) return;
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  }

  chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const raw = chatInput.value.trim();
    if (!raw) return;
    addMessage(raw, "user");
    chatInput.value = "";

    const photoMatch = raw.match(/^(?:photo|image|pic|picture|draw|generate image)\s*[:\-]?\s+(.+)$/i);
    if (photoMatch) {
      const topic = photoMatch[1].trim();
      const pending = addMessage("Finding/generating photo...", "bot");
      if (BACKEND_URL) {
        try {
          const res = await fetch(BACKEND_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ action: "image", prompt: topic })
          });
          const data = await res.json();
          if (res.ok && data.ok && data.imageUrl) {
            showPhoto(pending, data.imageUrl, data.caption);
            return;
          }
        } catch {
          // Fall back to Wikimedia Commons
        }
      }
      try {
        const photo = await fetchWikimediaPhoto(topic);
        if (photo) {
          showPhoto(pending, photo.imageUrl, photo.caption);
        } else {
          pending.textContent = "No matching photo found for: " + topic;
        }
      } catch {
        pending.textContent = "Could not load photos right now.";
      }
      return;
    }

    const pending = addMessage("Working on it...", "bot");
    if (BACKEND_URL) {
      try {
        const res = await fetch(BACKEND_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "research", question: raw })
        });
        const data = await res.json();
        if (res.ok && data.ok && data.reply) {
          renderRichText(pending, data.reply);
          messages.scrollTop = messages.scrollHeight;
          return;
        }
      } catch {
        // Fall through to Wikipedia lookup
      }
    }

    try {
      const wikiHost = "en." + "wikipedia.org";
      const searchUrl =
        "https://" +
        wikiHost +
        "/w/api.php?action=query&list=search&srsearch=" +
        encodeURIComponent(raw) +
        "&srlimit=1&format=json&origin=*";
      const sRes = await fetch(searchUrl);
      const sData = await sRes.json();
      const top = sData.query && sData.query.search && sData.query.search[0];
      if (!top) {
pending.textContent = "Add RESEARCH_API_KEY in Apps Script Properties to unlock full code generation for any prompt.";
return;
}
const summaryUrl =
"https://" +
wikiHost +
"/api/rest_v1/page/summary/" +
encodeURIComponent(top.title.replace(/ /g, "_"));
const sumRes = await fetch(summaryUrl);
const sumData = await sumRes.json();
renderRichText(pending, (sumData.extract || top.title) + " (Wikipedia: " + top.title + ")");
} catch {
pending.textContent = "Could not reach assistant backend right now.";
}
});
const issueForm = document.getElementById("praxiIssueForm");
if (issueForm) {
const status = document.getElementById("praxiIssueStatus");
const jsonBox = document.getElementById("praxiIssueJson");
const printBtn = document.getElementById("praxiPrintAgain");
let lastPrintableHtml = "";
printBtn.addEventListener("click", () => {
if (lastPrintableHtml) printCertificateHtml(lastPrintableHtml);
});
issueForm.addEventListener("submit", async (e) => {
e.preventDefault();
if (!BACKEND_URL) {
status.textContent = "Set certIssuerUrl in config.js to your Apps Script /exec URL first.";
return;
}
const data = new FormData(issueForm);
const payload = {
action: "issue",
adminSecret: String(data.get("adminSecret") || ""),
studentName: String(data.get("studentName") || "").trim(),
studentEmail: String(data.get("studentEmail") || "").trim(),
track: String(data.get("track") || "").trim(),
startDate: String(data.get("startDate") || "").trim(),
certificateId: String(data.get("certificateId") || "")
.trim()
.toUpperCase()
.replace(/[^A-Z0-9_-]/g, ""),
courseCompleted: data.get("courseCompleted") === "on"
};
status.textContent = "Preparing printable certificate and emailing student...";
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
lastPrintableHtml = out.printableHtml || "";
printBtn.hidden = !lastPrintableHtml;
if (lastPrintableHtml) printCertificateHtml(lastPrintableHtml);
jsonBox.hidden = false;
jsonBox.value = JSON.stringify(out.registryEntry, null, 2);
status.textContent = "Official PDF emailed to " + payload.studentEmail + " and ready to print.";
issueForm.reset();
} catch (err) {
status.textContent = err.message || "Could not reach certificate issuer.";
}
});
}
})();
(() => {
  const params = new URLSearchParams(window.location.search);
  if (params.get("admin") === "1") {
    sessionStorage.setItem("praxi_admin_mode", "1");
  } else if (params.get("admin") === "0") {
    sessionStorage.removeItem("praxi_admin_mode");
  }
  if (window.location.pathname.endsWith("/ai.html")) return;

  const isAdmin = sessionStorage.getItem("praxi_admin_mode") === "1";
  const link = document.createElement("a");
  link.href = isAdmin ? "./ai.html?admin=1" : "./ai.html";
  link.className = "praxi-bot praxi-bot-toggle";
  link.style.display = "inline-flex";
  link.style.alignItems = "center";
  link.style.textDecoration = "none";
  link.textContent = isAdmin ? "PRAXI AI (Admin)" : "Ask PRAXI AI";
  document.body.appendChild(link);
})();
