(() => {
  const params = new URLSearchParams(window.location.search);
  if (params.get("admin") === "1") {
    sessionStorage.setItem("praxi_admin_mode", "1");
  } else if (params.get("admin") === "0") {
    sessionStorage.removeItem("praxi_admin_mode");
  }
  const isAdmin = sessionStorage.getItem("praxi_admin_mode") === "1";

  const cfg = window.PRAXI_CONFIG || {};
  const BACKEND_URL = String(cfg.certIssuerUrl || "").trim();
  const history = [];
  let currentHtml =
    "<!DOCTYPE html><html><body style=\"margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#0f172a;color:#f8fafc;text-align:center;padding:24px\"><div><h2 style=\"margin:0 0 8px\">Live App Preview</h2><p style=\"margin:0;color:#94a3b8\">Ask PRAXI AI to build any web page or tool and it renders here.</p></div></body></html>";

  const messagesEl = document.getElementById("messages");
  const startersEl = document.getElementById("starters");
  const formEl = document.getElementById("chatForm");
  const promptEl = document.getElementById("promptInput");
  const adminInput = document.getElementById("adminSecretInput");
  const newChatBtn = document.getElementById("newChatBtn");
  const liveFrame = document.getElementById("liveFrame");
  const rawCodeView = document.getElementById("rawCodeView");
  const tabPreview = document.getElementById("tabPreview");
  const tabCode = document.getElementById("tabCode");
  const downloadBtn = document.getElementById("downloadHtmlBtn");

  if (!messagesEl || !formEl || !promptEl) return;
  if (isAdmin && adminInput) adminInput.hidden = false;

  function setPreviewHtml(html) {
    currentHtml = html;
    if (liveFrame) liveFrame.srcdoc = html;
    if (rawCodeView) rawCodeView.textContent = html;
  }
  setPreviewHtml(currentHtml);

  if (tabPreview && tabCode && liveFrame && rawCodeView) {
    tabPreview.addEventListener("click", () => {
      tabPreview.setAttribute("aria-pressed", "true");
      tabCode.setAttribute("aria-pressed", "false");
      liveFrame.style.display = "block";
      rawCodeView.style.display = "none";
    });

    tabCode.addEventListener("click", () => {
      tabPreview.setAttribute("aria-pressed", "false");
      tabCode.setAttribute("aria-pressed", "true");
      liveFrame.style.display = "none";
      rawCodeView.style.display = "block";
    });
  }

  if (downloadBtn) {
    downloadBtn.addEventListener("click", () => {
      const blob = new Blob([currentHtml], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "praxi-build.html";
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  function openPrintWindow(html) {
    const win = window.open("", "_blank", "width=900,height=680");
    if (!win) return;
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  }

  const tick = String.fromCharCode(96, 96, 96);
  const fenceRe = new RegExp(tick + "([a-zA-Z0-9_-]*)\\r?\\n?([\\s\\S]*?)" + tick, "g");

  function renderMessageContent(box, text) {
    box.textContent = "";
    let lastIndex = 0;
    let match;
    fenceRe.lastIndex = 0;

    while ((match = fenceRe.exec(text)) !== null) {
      if (match.index > lastIndex) {
        const plain = document.createElement("span");
        plain.style.whiteSpace = "pre-wrap";
        plain.textContent = text.slice(lastIndex, match.index);
        box.appendChild(plain);
      }

      const lang = (match[1] || "code").toLowerCase();
      const codeStr = match[2].replace(/\n$/, "");

      const wrap = document.createElement("div");
      wrap.className = "code-wrap";
      const bar = document.createElement("div");
      bar.className = "code-bar";
      const label = document.createElement("span");
      label.textContent = lang;
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.textContent = "Copy";
      copyBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(codeStr).catch(() => {});
        copyBtn.textContent = "Copied";
        setTimeout(() => {
          copyBtn.textContent = "Copy";
        }, 1200);
      });
      bar.appendChild(label);
      bar.appendChild(copyBtn);

      const pre = document.createElement("pre");
      const code = document.createElement("code");
      code.textContent = codeStr;
      pre.appendChild(code);
      wrap.appendChild(bar);
      wrap.appendChild(pre);
      box.appendChild(wrap);

      if (lang === "html" || codeStr.includes("<html") || codeStr.includes("<body")) {
        setPreviewHtml(codeStr);
      }

      lastIndex = fenceRe.lastIndex;
    }

    if (lastIndex < text.length) {
      const tail = document.createElement("span");
      tail.style.whiteSpace = "pre-wrap";
      tail.textContent = text.slice(lastIndex);
      box.appendChild(tail);
    }
  }

  function addBubble(text, role) {
    const div = document.createElement("div");
    div.className = "msg " + role;
    renderMessageContent(div, text);
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  function seedGreeting() {
    messagesEl.textContent = "";
    addBubble(
      isAdmin
        ? "Admin mode active. Enter your Admin secret above to issue, print, and email certificates via prompt, or ask any coding question."
        : "Ask any coding or research question, or describe a website/app to build and preview live on the right.",
      "bot"
    );
  }
  seedGreeting();

  if (startersEl) {
    const starterPrompts = isAdmin
      ? [
          "Build a Naira invoice calculator in one HTML file",
          "Issue and email certificate PRAXI-C1-002 to Ada Okafor (ada@example.com), started 2026-10-20, approved"
        ]
      : [
          "Build a responsive portfolio landing page in one HTML file",
          "Explain CSS Grid vs Flexbox with a live example"
        ];

    starterPrompts.forEach((p) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = p;
      b.addEventListener("click", () => {
        promptEl.value = p;
        promptEl.focus();
      });
      startersEl.appendChild(b);
    });
  }

  if (newChatBtn) {
    newChatBtn.addEventListener("click", () => {
      history.length = 0;
      seedGreeting();
    });
  }

  promptEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      formEl.requestSubmit();
    }
  });

  formEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    const prompt = promptEl.value.trim();
    if (!prompt) return;
    addBubble(prompt, "user");
    promptEl.value = "";
    const pending = addBubble("Thinking...", "bot");

    if (!BACKEND_URL) {
      pending.textContent =
        "Set certIssuerUrl in config.js to your deployed Google Apps Script /exec URL.";
      return;
    }

    try {
      const res = await fetch(BACKEND_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "chat",
          message: prompt,
          history: history.slice(-16),
          adminSecret: isAdmin && adminInput ? adminInput.value : ""
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Request failed.");
      }
      history.push({ role: "user", text: prompt });
      history.push({ role: "assistant", text: data.reply });
      renderMessageContent(pending, data.reply);
      if (data.printableHtml) openPrintWindow(data.printableHtml);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    } catch (err) {
      pending.textContent = err.message || "Could not reach PRAXI AI backend.";
    }
  });
})();
