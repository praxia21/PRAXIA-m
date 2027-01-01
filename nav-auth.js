import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const ADMIN_EMAIL = "praxia21@gmail.com";
const page = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
const onAuthPage = page === "auth.html";
const onCertPage = page === "certificates.html";

function removeAdminLinks() {
  document.querySelectorAll("[data-admin-cert-link]").forEach((el) => el.remove());
}

function injectAdminLinks() {
  removeAdminLinks();
  const navLinks = document.getElementById("links");
  if (navLinks) {
    const a = document.createElement("a");
    a.href = "./certificates.html";
    a.textContent = "Certificates";
    a.setAttribute("data-admin-cert-link", "1");
    const faqLink = navLinks.querySelector('a[href="./faq.html"]');
    if (faqLink) navLinks.insertBefore(a, faqLink);
    else navLinks.append(a);
  }
  const footLinks = document.querySelector(".foot-links");
  if (footLinks) {
    const fa = document.createElement("a");
    fa.href = "./certificates.html";
    fa.textContent = "Certificates";
    fa.setAttribute("data-admin-cert-link", "1");
    footLinks.append(fa);
  }
}

function applyUserState(user) {
  const signedIn = Boolean(user);
  const email = user && user.email ? String(user.email).trim().toLowerCase() : "";
  const isAdmin = Boolean(user && user.emailVerified === true && email === ADMIN_EMAIL);

  try {
    if (signedIn) {
      localStorage.setItem("praxi_signed_in", "1");
      localStorage.setItem("praxi_user_role", isAdmin ? "admin" : "student");
    } else {
      localStorage.removeItem("praxi_signed_in");
      localStorage.removeItem("praxi_user_role");
    }
  } catch (_) {}

  document.querySelectorAll('#links a[href="./auth.html"], .foot-links a[href="./auth.html"]').forEach((el) => {
    el.hidden = signedIn && !onAuthPage;
  });

  if (isAdmin) injectAdminLinks();
  else removeAdminLinks();

  if (onCertPage) {
    const gate = document.getElementById("certAdminOnlyNotice");
    const form = document.getElementById("verifyForm");
    if (gate) gate.hidden = isAdmin;
    if (form) form.hidden = !isAdmin;
  }
}

removeAdminLinks();

const cfg = window.PRAXI_CONFIG || {};
if (cfg.firebase && cfg.firebase.apiKey) {
  try {
    const app = getApps().length ? getApp() : initializeApp(cfg.firebase);
    const auth = getAuth(app);
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        try { await user.reload(); } catch (_) {}
      }
      applyUserState(user);
    });
  } catch (_) {}
}

