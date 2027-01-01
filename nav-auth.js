import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const ADMIN_EMAIL = "praxia21@gmail.com";
const page = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
const onAuthPage = page === "auth.html";
const onCertPage = page === "certificates.html";

function removeInjectedItems() {
  document.querySelectorAll("[data-admin-cert-link], [data-nav-logout-btn]").forEach((el) => el.remove());
}

function injectAdminLinks() {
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

function injectLogoutButton(auth) {
  const navLinks = document.getElementById("links");
  if (!navLinks) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn small ghost";
  btn.textContent = "Log out";
  btn.setAttribute("data-nav-logout-btn", "1");
  btn.addEventListener("click", async () => {
    btn.disabled = true;
    try {
      localStorage.removeItem("praxi_signed_in");
      localStorage.removeItem("praxi_user_role");
    } catch (_) {}
    try {
      await signOut(auth);
    } catch (_) {}
    window.location.href = "./auth.html";
  });
  navLinks.append(btn);
}

function applyUserState(user, auth) {
  removeInjectedItems();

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
    if (signedIn && !onAuthPage) {
      el.hidden = true;
    } else {
      el.hidden = false;
      el.textContent = "Sign in";
    }
  });

  if (signedIn && auth) {
    injectLogoutButton(auth);
  }

  if (isAdmin) {
    injectAdminLinks();
  }

  if (onCertPage) {
    const gate = document.getElementById("certAdminOnlyNotice");
    const form = document.getElementById("verifyForm");
    if (gate) gate.hidden = isAdmin;
    if (form) form.hidden = !isAdmin;
  }
}

const cachedAdmin =
  localStorage.getItem("praxi_signed_in") === "1" &&
  localStorage.getItem("praxi_user_role") === "admin";
if (onCertPage && cachedAdmin) {
  const gate = document.getElementById("certAdminOnlyNotice");
  const form = document.getElementById("verifyForm");
  if (gate) gate.hidden = true;
  if (form) form.hidden = false;
}

const cfg = window.PRAXI_CONFIG || {};
if (cfg.firebase && cfg.firebase.apiKey) {
  try {
    const app = getApps().length ? getApp() : initializeApp(cfg.firebase);
    const auth = getAuth(app);
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        try { await user.reload(); } catch (_) {}
      }
      applyUserState(user, auth);
    });
  } catch (_) {}
}
