import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const ADMIN_EMAIL = "praxia21@gmail.com";
const SIGNED_KEY = "praxi_signed_in";
const ROLE_KEY = "praxi_user_role";
const EMAIL_KEY = "praxi_user_email";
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
      localStorage.removeItem(SIGNED_KEY);
      localStorage.removeItem(ROLE_KEY);
      localStorage.removeItem(EMAIL_KEY);
    } catch (_) {}
    if (auth) {
      try { await signOut(auth); } catch (_) {}
    }
    window.location.href = "./auth.html";
  });
  navLinks.append(btn);
}

function renderState(signedIn, isAdmin, auth) {
  removeInjectedItems();

  document.querySelectorAll('#links a[href="./auth.html"], .foot-links a[href="./auth.html"]').forEach((el) => {
    if (signedIn && !onAuthPage) {
      el.hidden = true;
    } else {
      el.hidden = false;
      el.textContent = "Sign in";
    }
  });

  if (signedIn) {
    injectLogoutButton(auth);
  }

  if (isAdmin) {
    injectAdminLinks();
  }

  if (onCertPage) {
    const gate = document.getElementById("certAdminOnlyNotice");
    const form = document.getElementById("certIssuerPanel");
    if (gate) gate.hidden = isAdmin;
    if (form) form.hidden = !isAdmin;
  }
}

// Keep persisted login active immediately on launch (including offline PWA launch)
const persistedSignedIn = localStorage.getItem(SIGNED_KEY) === "1";
const persistedAdmin = persistedSignedIn && localStorage.getItem(ROLE_KEY) === "admin";
renderState(persistedSignedIn, persistedAdmin, null);

const cfg = window.PRAXI_CONFIG || {};
if (cfg.firebase && cfg.firebase.apiKey) {
  try {
    const app = getApps().length ? getApp() : initializeApp(cfg.firebase);
    const auth = getAuth(app);
    setPersistence(auth, browserLocalPersistence).catch(() => {});

    onAuthStateChanged(auth, async (user) => {
      if (user) {
        if (navigator.onLine) {
          try { await user.reload(); } catch (_) {}
        }
        const email = String(user.email || "").trim().toLowerCase();
        const isAdmin = user.emailVerified === true && email === ADMIN_EMAIL;
        try {
          localStorage.setItem(SIGNED_KEY, "1");
          localStorage.setItem(ROLE_KEY, isAdmin ? "admin" : "student");
          localStorage.setItem(EMAIL_KEY, email);
        } catch (_) {}
        renderState(true, isAdmin, auth);
      } else if (navigator.onLine && localStorage.getItem(SIGNED_KEY) !== "1") {
        renderState(false, false, auth);
      } else {
        // Stay signed in until explicit Log out click (especially across standalone PWA / offline starts)
        const staySigned = localStorage.getItem(SIGNED_KEY) === "1";
        const stayAdmin = staySigned && localStorage.getItem(ROLE_KEY) === "admin";
        renderState(staySigned, stayAdmin, auth);
      }
    });
  } catch (_) {}
}

