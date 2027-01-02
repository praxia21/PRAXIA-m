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

  // Crisp white paper background
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  // Double black ink border
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 8;
  ctx.strokeRect(44, 44, w - 88, h - 88);

  ctx.strokeStyle = "#222222";
  ctx.lineWidth = 2;
  ctx.strokeRect(66, 66, w - 132, h - 132);

  // Header & title in black ink
  ctx.textAlign = "center";
  ctx.fillStyle = "#111111";
  ctx.font = "700 26px Georgia, 'Times New Roman', serif";
  ctx.fillText("PRAXI BY PRAXIA  •  8-WEEK INTENSIVE CODING COHORT", w / 2, 166);

  ctx.fillStyle = "#000000";
  ctx.font = "700 62px Georgia, 'Times New Roman', serif";
  ctx.fillText("CERTIFICATE OF COMPLETION", w / 2, 272);

  ctx.fillStyle = "#222222";
  ctx.font = "italic 28px Georgia, 'Times New Roman', serif";
  ctx.fillText("This certifies that", w / 2, 372);

  ctx.fillStyle = "#000000";
  ctx.font = "700 72px Georgia, 'Times New Roman', serif";
  ctx.fillText(record.studentName, w / 2, 482);

  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 360, 514);
  ctx.lineTo(w / 2 + 360, 514);
  ctx.stroke();

  ctx.fillStyle = "#111111";
  ctx.font = "400 26px Georgia, 'Times New Roman', serif";
  ctx.fillText("has successfully completed the 8-week training programme and approved capstone project in", w / 2, 588);

  ctx.fillStyle = "#000000";
  ctx.font = "700 40px Georgia, 'Times New Roman', serif";
  ctx.fillText(record.track, w / 2, 662);

  ctx.fillStyle = "#222222";
  ctx.font = "400 23px Georgia, 'Times New Roman', serif";
  ctx.fillText("Issued on " + formatReadableDate(record.date) + "   •   Certificate ID: " + record.certId, w / 2, 738);

  // Official circular ink stamp in bottom center
  const sx = w / 2;
  const sy = 900;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(-0.12);
  ctx.strokeStyle = "#111111";
  ctx.fillStyle = "#111111";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, 80, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.font = "700 15px system-ui, Arial, sans-serif";
  ctx.fillText("PRAXIA ACADEMY", 0, -40);
  ctx.font = "800 20px system-ui, Arial, sans-serif";
  ctx.fillText("OFFICIAL SEAL", 0, 6);
  ctx.font = "600 13px system-ui, Arial, sans-serif";
  ctx.fillText("VERIFIED • " + new Date().getFullYear(), 0, 42);
  ctx.restore();

  // Left signatory line & fixed black-ink signature
  ctx.textAlign = "left";
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(150, 916);
  ctx.lineTo(540, 916);
  ctx.stroke();

  ctx.save();
  ctx.strokeStyle = "#0a0a0a";
  ctx.lineWidth = 3.8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(175, 898);
  ctx.bezierCurveTo(185, 836, 215, 834, 211, 868);
  ctx.bezierCurveTo(207, 888, 185, 884, 187, 874);
  ctx.bezierCurveTo(219, 864, 233, 888, 249, 876);
  ctx.bezierCurveTo(265, 862, 281, 890, 299, 872);
  ctx.bezierCurveTo(315, 858, 331, 892, 349, 874);
  ctx.bezierCurveTo(367, 860, 387, 892, 409, 876);
  ctx.bezierCurveTo(435, 862, 465, 884, 499, 868);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(209, 902);
  ctx.quadraticCurveTo(348, 892, 491, 899);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#000000";
  ctx.font = "700 23px Georgia, 'Times New Roman', serif";
  ctx.fillText("Office of the Programme Director", 150, 956);
  ctx.fillStyle = "#222222";
  ctx.font = "400 19px Georgia, 'Times New Roman', serif";
  ctx.fillText("PRAXIA Academy • Academic Board", 150, 988);

  // Right signatory line & distinct second black-ink signature
  ctx.textAlign = "right";
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w - 540, 916);
  ctx.lineTo(w - 150, 916);
  ctx.stroke();

  ctx.save();
  ctx.strokeStyle = "#0a0a0a";
  ctx.lineWidth = 3.8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(w - 510, 868);
  ctx.bezierCurveTo(w - 480, 826, w - 455, 902, w - 430, 858);
  ctx.bezierCurveTo(w - 407, 824, w - 393, 896, w - 367, 868);
  ctx.bezierCurveTo(w - 343, 844, w - 327, 892, w - 297, 864);
  ctx.bezierCurveTo(w - 267, 842, w - 241, 886, w - 199, 860);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w - 485, 896);
  ctx.bezierCurveTo(w - 390, 908, w - 285, 884, w - 191, 895);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#000000";
  ctx.font = "700 23px Georgia, 'Times New Roman', serif";
  ctx.fillText("Official Cohort Seal", w - 150, 956);
  ctx.fillStyle = "#222222";
  ctx.font = "400 19px Georgia, 'Times New Roman', serif";
  ctx.fillText("Verified Capstone Approval", w - 150, 988);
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






const verifyForm = byId("adminVerifyForm");
const verifyInput = byId("adminVerifyIdInput");
const verifyStatus = byId("adminVerifyStatus");
if (verifyForm && verifyInput) {
  verifyForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    const id = verifyInput.value.trim().toUpperCase();
    if (!id) return;
    if (!cfg.certIssuerUrl) {
      if (verifyStatus) verifyStatus.textContent = "Certificate registry URL is not configured.";
      return;
    }
    if (verifyStatus) verifyStatus.textContent = "Checking certificate " + id + "...";
    try {
      const res = await fetch(cfg.certIssuerUrl + "?id=" + encodeURIComponent(id));
      const data = await res.json();
      if (verifyStatus) {
        verifyStatus.textContent = data && data.valid
          ? "VERIFIED: " + data.studentName + " — " + data.track + " (ID: " + data.certId + ")."
          : "No matching certificate found for " + id + ".";
      }
    } catch (_) {
      if (verifyStatus) verifyStatus.textContent = "Could not verify " + id + " right now. Confirm doGet(e) is deployed on your Apps Script endpoint.";
    }
  });
}
