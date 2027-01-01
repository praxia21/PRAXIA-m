(() => {
  "use strict";
  const FALLBACK_HASH = "d2df6ecbeded04699d8753963997e03c05ec3f0c2c5ba1553340857a715cc1a3";
  const cfg = window.PRAXI_CONFIG || {};
  const byId = (id) => document.getElementById(id);

  const unlockForm = byId("certUnlockForm");
  const passInput = byId("certPassInput");
  const lockStatus = byId("certLockStatus");
  const panel = byId("certAdminPanel");
  const issueForm = byId("certIssueForm");
  const downloadBtn = byId("certDownloadBtn");
  const emailBtn = byId("certEmailBtn");
  const issueStatus = byId("certIssueStatus");
  const dateInput = byId("certDate");
  const canvas = byId("certCanvas");
  let lastCert = null;

  if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);

  async function hashText(text) {
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode(text);
      const digest = await window.crypto.subtle.digest("SHA-256", buf);
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    return null;
  }

  function drawCert(c) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = "#0b0b18";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#8b5cf6";
    ctx.lineWidth = 8;
    ctx.strokeRect(48, 48, w - 96, h - 96);
    ctx.textAlign = "center";
    ctx.fillStyle = "#c4b5fd";
    ctx.font = "700 28px system-ui, Arial, sans-serif";
    ctx.fillText("PRAXI BY PRAXIA • 8-WEEK CODING COHORT", w / 2, 180);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 64px system-ui, Arial, sans-serif";
    ctx.fillText("CERTIFICATE OF COMPLETION", w / 2, 290);
    ctx.fillStyle = "#a1a1b5";
    ctx.font = "400 28px system-ui, Arial, sans-serif";
    ctx.fillText("Awarded to", w / 2, 390);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 72px system-ui, Arial, sans-serif";
    ctx.fillText(c.name, w / 2, 500);
    ctx.fillStyle = "#c4b5fd";
    ctx.font = "700 38px system-ui, Arial, sans-serif";
    ctx.fillText(c.track, w / 2, 620);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 24px system-ui, Arial, sans-serif";
    ctx.fillText("Date: " + c.date + "  •  ID: " + c.id, w / 2, 720);
    ctx.fillText("PRAXIA (praxia21@gmail.com)", w / 2, 920);
  }

  unlockForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const entered = passInput.value.trim().toUpperCase();
    const expected = String((cfg.liveClass && cfg.liveClass.adminPassHash) || FALLBACK_HASH).toLowerCase();
    const hashed = await hashText(entered);
    const ok = hashed !== null ? hashed === expected : entered === "PRAXIA21";
    if (!ok) {
      lockStatus.textContent = "Wrong passcode.";
      return;
    }
    unlockForm.hidden = true;
    panel.hidden = false;
  });

  issueForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = byId("certStudentName").value.trim();
    const email = byId("certStudentEmail").value.trim();
    const track = byId("certTrack").value;
    const date = byId("certDate").value;
    const id = "PRAXI-C1-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    lastCert = { name, email, track, date, id };
    drawCert(lastCert);
    downloadBtn.disabled = false;
    emailBtn.disabled = false;
    if (cfg.certIssuerUrl) {
      try {
        await fetch(cfg.certIssuerUrl, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ studentName: name, studentEmail: email, track, date, certId: id })
        });
      } catch (_) {}
    }
    issueStatus.textContent = "Certificate ready (" + id + "). Click Download image, then Open email draft and attach it.";
  });

  downloadBtn.addEventListener("click", () => {
    if (!lastCert) return;
    const a = document.createElement("a");
    a.download = lastCert.id + ".png";
    a.href = canvas.toDataURL("image/png");
    a.click();
  });

  emailBtn.addEventListener("click", () => {
    if (!lastCert) return;
    const subject = encodeURIComponent("Your PRAXI Certificate (" + lastCert.id + ")");
    const body = encodeURIComponent("Congratulations " + lastCert.name + ",\n\nYour certificate for " + lastCert.track + " is attached.\nCertificate ID: " + lastCert.id + "\n\nPRAXIA Team (praxia21@gmail.com)");
    window.location.href = "mailto:" + encodeURIComponent(lastCert.email) + "?subject=" + subject + "&body=" + body;
  });
})();
