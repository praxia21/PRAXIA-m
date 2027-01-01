import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const ADMIN_EMAIL = "praxia21@gmail.com";
const cfg = window.PRAXI_CONFIG || {};
const byId = (id) => document.getElementById(id);

const notice = byId("certAdminOnlyNotice");
const panel = byId("certIssuerPanel");
const form = byId("certIssueForm");
const nameInput = byId("certStudentName");
const emailInput = byId("certStudentEmail");
const trackInput = byId("certTrack");
const dateInput = byId("certDate");
const idInput = byId("certIdInput");
const downloadBtn = byId("certDownloadBtn");
const emailBtn = byId("certEmailBtn");
const statusEl = byId("certIssueStatus");
const canvas = byId("certCanvas");

let isAdmin =
  localStorage.getItem("praxi_signed_in") === "1" &&
  localStorage.getItem("praxi_user_role") === "admin";
let lastCert = null;

if (dateInput && !dateInput.value) {
  dateInput.value = new Date().toISOString().slice(0, 10);
}

function toggleView(allowed) {
  isAdmin = allowed;
  if (notice) notice.hidden = allowed;
  if (panel) panel.hidden = !allowed;
}

toggleView(isAdmin);

function makeCertId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = "";
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += chars[bytes[i] % chars.length];
  }
  return "PRAXI-C1-" + new Date().getFullYear() + "-" + suffix;
}

function formatReadableDate(iso) {
  const parts = String(iso || "").split("-");
  if (parts.length !== 3) return iso;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function drawCertificate(record) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#0b0b18");
  bg.addColorStop(0.55, "#171433");
  bg.addColorStop(1, "#090914");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#8b5cf6";
  ctx.lineWidth = 10;
  ctx.strokeRect(44, 44, w - 88, h - 88);

  ctx.strokeStyle = "rgba(196, 181, 253, 0.48)";
  ctx.lineWidth = 2;
  ctx.strokeRect(68, 68, w - 136, h - 136);

  ctx.textAlign = "center";
  ctx.fillStyle = "#c4b5fd";
  ctx.font = "700 26px system-ui, -apple-system, Arial, sans-serif";
  ctx.fillText("PRAXI BY PRAXIA  •  8-WEEK INTENSIVE CODING COHORT", w / 2, 166);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 66px system-ui, -apple-system, Arial, sans-serif";
  ctx.fillText("CERTIFICATE OF COMPLETION", w / 2, 274);

  ctx.fillStyle = "#a1a1b5";
  ctx.font = "400 28px system-ui, -apple-system, Arial, sans-serif";
  ctx.fillText("This certifies that", w / 2, 376);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 72px system-ui, -apple-system, Arial, sans-serif";
  ctx.fillText(record.studentName, w / 2, 486);

  ctx.strokeStyle = "#7c3aed";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 360, 518);
  ctx.lineTo(w / 2 + 360, 518);
  ctx.stroke();

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "400 27px system-ui, -apple-system, Arial, sans-serif";
  ctx.fillText("has successfully completed the 8-week training programme and approved capstone project in", w / 2, 594);

  ctx.fillStyle = "#c4b5fd";
  ctx.font = "700 40px system-ui, -apple-system, Arial, sans-serif";
  ctx.fillText(record.track, w / 2, 668);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 24px system-ui, -apple-system, Arial, sans-serif";
  ctx.fillText("Issued on " + formatReadableDate(record.date) + "   •   Certificate ID: " + record.certId, w / 2, 746);

  ctx.textAlign = "left";
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(190, 916);
  ctx.lineTo(570, 916);
  ctx.stroke();
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 24px system-ui, -apple-system, Arial, sans-serif";
  ctx.save();
  ctx.strokeStyle = "#e2d9ff";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(212, 898);
  ctx.bezierCurveTo(222, 836, 252, 834, 248, 868);
  ctx.bezierCurveTo(244, 888, 222, 884, 224, 874);
  ctx.bezierCurveTo(256, 864, 270, 888, 286, 876);
  ctx.bezierCurveTo(302, 862, 318, 890, 336, 872);
  ctx.bezierCurveTo(352, 858, 368, 892, 386, 874);
  ctx.bezierCurveTo(404, 860, 424, 892, 446, 876);
  ctx.bezierCurveTo(472, 862, 502, 884, 536, 868);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(246, 902);
  ctx.quadraticCurveTo(385, 892, 528, 899);
  ctx.stroke();
  ctx.restore();
  ctx.fillText("Office of the Programme Director", 190, 956);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "400 20px system-ui, -apple-system, Arial, sans-serif";
  ctx.fillText("PRAXIA Academy • Academic Board", 190, 990);

  ctx.textAlign = "right";
  ctx.beginPath();
  ctx.moveTo(w - 570, 916);
  ctx.lineTo(w - 190, 916);
  ctx.stroke();
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 24px system-ui, -apple-system, Arial, sans-serif";
  ctx.save();
  ctx.strokeStyle = "#c4b5fd";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(w - 535, 868);
  ctx.bezierCurveTo(w - 505, 826, w - 480, 902, w - 455, 858);
  ctx.bezierCurveTo(w - 432, 824, w - 418, 896, w - 392, 868);
  ctx.bezierCurveTo(w - 368, 844, w - 352, 892, w - 322, 864);
  ctx.bezierCurveTo(w - 292, 842, w - 266, 886, w - 224, 860);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w - 510, 896);
  ctx.bezierCurveTo(w - 415, 908, w - 310, 884, w - 216, 895);
  ctx.stroke();
  ctx.restore();
  ctx.fillText("Official Cohort Seal", w - 190, 956);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "400 20px system-ui, -apple-system, Arial, sans-serif";
  ctx.fillText("Verified Capstone Approval", w - 190, 990);
}

if (cfg.firebase && cfg.firebase.apiKey) {
  try {
    const app = getApps().length ? getApp() : initializeApp(cfg.firebase);
    onAuthStateChanged(getAuth(app), async (user) => {
      if (user) {
        if (navigator.onLine) {
          try { await user.reload(); } catch (_) {}
        }
        const email = String(user.email || "").trim().toLowerCase();
        toggleView(user.emailVerified === true && (email === ADMIN_EMAIL || localStorage.getItem("praxi_user_role") === "admin"));
      } else if (navigator.onLine && localStorage.getItem("praxi_signed_in") !== "1") {
        toggleView(false);
      }
    });
  } catch (_) {}
}

if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin) return;

    const studentName = nameInput.value.trim();
    const studentEmail = emailInput.value.trim();
    const track = trackInput.value;
    const date = dateInput.value;
    const certId = (idInput.value.trim() || makeCertId()).toUpperCase();
    idInput.value = certId;

    lastCert = { studentName, studentEmail, track, date, certId };
    drawCertificate(lastCert);
    if (downloadBtn) downloadBtn.disabled = false;
    if (emailBtn) emailBtn.disabled = false;

    const pngDataUrl = canvas ? canvas.toDataURL("image/png") : "";
    let message = "Official certificate generated (" + certId + "). Download PNG or click Open student email draft.";

    if (cfg.certIssuerUrl) {
      try {
        await fetch(cfg.certIssuerUrl, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "issueCertificate",
            certId,
            studentName,
            studentEmail,
            track,
            completionDate: date,
            issuerEmail: cfg.paymentContactEmail || "praxia21@gmail.com",
            certificatePngBase64: pngDataUrl
          })
        });
        message = "Certificate generated (" + certId + ") and sent to your Apps Script email issuer for " + studentEmail + ". You can also download the PNG copy below.";
      } catch (_) {}
    }

    if (statusEl) statusEl.textContent = message;
  });
}

if (downloadBtn) {
  downloadBtn.addEventListener("click", () => {
    if (!lastCert || !canvas) return;
    const a = document.createElement("a");
    a.download = lastCert.certId + "-" + lastCert.studentName.replace(/[^a-zA-Z0-9]+/g, "-") + ".png";
    a.href = canvas.toDataURL("image/png");
    a.click();
  });
}

if (emailBtn) {
  emailBtn.addEventListener("click", () => {
    if (!lastCert) return;
    const subject = encodeURIComponent("Official PRAXI Certificate of Completion (" + lastCert.certId + ")");
    const body = encodeURIComponent([
      "Congratulations " + lastCert.studentName + ",",
      "",
      "Your 8-week PRAXI capstone project has been reviewed and approved.",
      "Track: " + lastCert.track,
      "Completion date: " + formatReadableDate(lastCert.date),
      "Certificate ID: " + lastCert.certId,
      "",
      "Your official certificate image is attached to this email.",
      "",
      "Best regards,",
      "PRAXIA Team (praxia21@gmail.com)"
    ].join("\n"));
    window.location.href = "mailto:" + encodeURIComponent(lastCert.studentEmail) + "?subject=" + subject + "&body=" + body;
  });
}




