import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const SUPER_ADMIN = "praxia21@gmail.com";
const SIGNED_KEY = "praxi_signed_in";
const ROLE_KEY = "praxi_user_role";
const EMAIL_KEY = "praxi_user_email";
const page = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
const onAuthPage = page === "auth.html";
const onCertPage = page === "certificates.html";

let adminEmails = [SUPER_ADMIN];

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

  if (signedIn) injectLogoutButton(auth);
  if (isAdmin) injectAdminLinks();

  if (onCertPage) {
    const gate = document.getElementById("certAdminOnlyNotice");
    const panel = document.getElementById("certIssuerPanel");
    if (gate) gate.hidden = isAdmin;
    if (panel) panel.hidden = !isAdmin;
  }
}

async function setupAdminSelector(db, isSuperAdmin) {
  const card = document.getElementById("manageAdminsCard");
  if (!onCertPage || !card) return;
  card.hidden = !isSuperAdmin;
  if (!isSuperAdmin) return;

  const select = document.getElementById("signedUpUserSelect");
  const addBtn = document.getElementById("promoteAdminBtn");
  const listWrap = document.getElementById("currentAdminsList");
  const statusEl = document.getElementById("manageAdminsStatus");
  const adminsRef = doc(db, "siteState", "admins");

  function renderAdminChips() {
    if (!listWrap) return;
    listWrap.replaceChildren();
    adminEmails.forEach((em) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "btn small ghost";
      chip.textContent = em === SUPER_ADMIN ? em + " (Owner)" : em + " x";
      chip.disabled = em === SUPER_ADMIN;
      if (em !== SUPER_ADMIN) {
        chip.addEventListener("click", async () => {
          const updated = adminEmails.filter((item) => item !== em);
          try {
            await setDoc(adminsRef, { emails: updated, updatedAt: new Date().toISOString() });
            adminEmails = updated;
            renderAdminChips();
            if (statusEl) statusEl.textContent = "Removed admin access for " + em + ".";
          } catch (err) {
            if (statusEl) statusEl.textContent = err && err.message ? err.message : "Could not update admins.";
          }
        });
      }
      listWrap.append(chip);
    });
  }

  try {
    const snap = await getDoc(adminsRef);
    const saved = snap.exists() && Array.isArray(snap.data().emails) ? snap.data().emails : [];
    adminEmails = Array.from(new Set([SUPER_ADMIN, ...saved.map((e) => String(e).trim().toLowerCase()).filter(Boolean)]));
  } catch (_) {}
  renderAdminChips();

  if (select) {
    try {
      const usersSnap = await getDocs(collection(db, "registeredUsers"));
      select.replaceChildren();
      const emails = [];
      usersSnap.forEach((d) => {
        const data = d.data() || {};
        const em = String(data.email || "").trim().toLowerCase();
        if (em && em !== SUPER_ADMIN && !emails.includes(em)) emails.push(em);
      });
      emails.sort();
      if (!emails.length) {
        const opt = document.createElement("option");
        opt.value = "";
        opt.textContent = "No other signed-up users yet";
        select.append(opt);
      } else {
        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Choose a signed-up email...";
        select.append(placeholder);
        emails.forEach((em) => {
          const opt = document.createElement("option");
          opt.value = em;
          opt.textContent = em;
          select.append(opt);
        });
      }
    } catch (_) {}
  }

  if (addBtn && select) {
    addBtn.onclick = async () => {
      const chosen = select.value.trim().toLowerCase();
      if (!chosen) {
        if (statusEl) statusEl.textContent = "Select a signed-up user first.";
        return;
      }
      const next = Array.from(new Set([SUPER_ADMIN, ...adminEmails, chosen]));
      try {
        await setDoc(adminsRef, { emails: next, updatedAt: new Date().toISOString() });
        adminEmails = next;
        renderAdminChips();
        if (statusEl) statusEl.textContent = chosen + " is now an admin (once their email is verified).";
      } catch (err) {
        if (statusEl) statusEl.textContent = err && err.message ? err.message : "Could not save admin.";
      }
    };
  }
}

const persistedSignedIn = localStorage.getItem(SIGNED_KEY) === "1";
const persistedAdmin = persistedSignedIn && localStorage.getItem(ROLE_KEY) === "admin";
renderState(persistedSignedIn, persistedAdmin, null);

const cfg = window.PRAXI_CONFIG || {};
if (cfg.firebase && cfg.firebase.apiKey) {
  try {
    const app = getApps().length ? getApp() : initializeApp(cfg.firebase);
    const auth = getAuth(app);
    const db = getFirestore(app);
    setPersistence(auth, browserLocalPersistence).catch(() => {});

    let currentUser = null;

    function evaluate() {
      if (!currentUser) {
        if (navigator.onLine && localStorage.getItem(SIGNED_KEY) !== "1") {
          renderState(false, false, auth);
        } else {
          const stay = localStorage.getItem(SIGNED_KEY) === "1";
          renderState(stay, stay && localStorage.getItem(ROLE_KEY) === "admin", auth);
        }
        return;
      }
      const email = String(currentUser.email || "").trim().toLowerCase();
      const isSuper = currentUser.emailVerified === true && email === SUPER_ADMIN;
      const isAdmin = currentUser.emailVerified === true && adminEmails.includes(email);
      try {
        localStorage.setItem(SIGNED_KEY, "1");
        localStorage.setItem(ROLE_KEY, isAdmin ? "admin" : "student");
        localStorage.setItem(EMAIL_KEY, email);
      } catch (_) {}
      renderState(true, isAdmin, auth);
      setupAdminSelector(db, isSuper);
    }

    onSnapshot(
      doc(db, "siteState", "admins"),
      (snap) => {
        const list = snap.exists() && Array.isArray(snap.data().emails) ? snap.data().emails : [];
        adminEmails = Array.from(new Set([SUPER_ADMIN, ...list.map((e) => String(e).trim().toLowerCase()).filter(Boolean)]));
        evaluate();
      },
      () => {}
    );

    onAuthStateChanged(auth, async (user) => {
      currentUser = user;
      if (user) {
        if (navigator.onLine) {
          try { await user.reload(); } catch (_) {}
          try {
            await setDoc(
              doc(db, "registeredUsers", user.uid),
              {
                email: String(user.email || "").trim().toLowerCase(),
                emailVerified: user.emailVerified === true,
                lastSeenAt: new Date().toISOString()
              },
              { merge: true }
            );
          } catch (_) {}
        }
      }
      evaluate();
    });
  } catch (_) {}
}
