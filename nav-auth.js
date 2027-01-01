import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
const ADMIN_EMAIL = "praxia21@gmail.com";
const page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
function applyNav(user) {
  const signedIn = !!user;
  const email = user && user.email ? String(user.email).trim().toLowerCase() : "";
  const isAdmin = !!(user && user.emailVerified === true && email === ADMIN_EMAIL);
  document.querySelectorAll("#links a[href=\"./auth.html\"], .foot-links a[href=\"./auth.html\"]").forEach((el) => {
    el.hidden = signedIn && page !== "auth.html";
  });
  document.querySelectorAll("#links a[href=\"./certificates.html\"], .foot-links a[href=\"./certificates.html\"]").forEach((el) => {
    el.hidden = !isAdmin;
  });
  if (page === "certificates.html") {
    const gate = document.getElementById("certAdminOnlyNotice");
    const form = document.getElementById("verifyForm");
    if (gate) gate.hidden = isAdmin;
    if (form) form.hidden = !isAdmin;
  }
}
applyNav(null);
const cfg = window.PRAXI_CONFIG || {};
if (cfg.firebase && cfg.firebase.apiKey) {
  const app = getApps().length ? getApp() : initializeApp(cfg.firebase);
  onAuthStateChanged(getAuth(app), async (user) => {
    if (user) { try { await user.reload(); } catch (_) {} }
    applyNav(user);
  });
}

