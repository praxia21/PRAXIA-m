import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const ADMIN_EMAIL = "praxia21@gmail.com";
const byId = (id) => document.getElementById(id);

const signedOutView = byId("signedOutView");
const signedInView = byId("signedInView");
const modeSignIn = byId("modeSignIn");
const modeSignUp = byId("modeSignUp");
const authForm = byId("authForm");
const emailInput = byId("authEmail");
const passInput = byId("authPassword");
const submitBtn = byId("authSubmitBtn");
const resetBtn = byId("resetPassBtn");
const statusEl = byId("authStatus");
const roleBadge = byId("accountRoleBadge");
const emailText = byId("accountEmailText");
const verifyNote = byId("accountVerifyNote");
const signOutBtn = byId("signOutBtn");

let mode = "signin";

function setStatus(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function setMode(next) {
  mode = next;
  const isSignUp = mode === "signup";
  if (submitBtn) submitBtn.textContent = isSignUp ? "Create account" : "Sign in";
  if (passInput) passInput.autocomplete = isSignUp ? "new-password" : "current-password";
  if (modeSignIn) modeSignIn.classList.toggle("ghost", isSignUp);
  if (modeSignUp) modeSignUp.classList.toggle("ghost", !isSignUp);
  setStatus("");
}

if (modeSignIn) modeSignIn.addEventListener("click", () => setMode("signin"));
if (modeSignUp) modeSignUp.addEventListener("click", () => setMode("signup"));

try {
  const cfg = window.PRAXI_CONFIG || {};
  const firebaseConfig = cfg.firebase;
  if (!firebaseConfig || !firebaseConfig.apiKey || !firebaseConfig.authDomain) {
    throw new Error("Missing window.PRAXI_CONFIG.firebase in config.js.");
  }

  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  const auth = getAuth(app);

  onAuthStateChanged(auth, (user) => {
    if (user) {
      if (signedOutView) signedOutView.hidden = true;
      if (signedInView) signedInView.hidden = false;
      const isAdmin =
        user.emailVerified === true &&
        String(user.email || "").trim().toLowerCase() === ADMIN_EMAIL;
      if (roleBadge) {
        roleBadge.textContent = isAdmin ? "VERIFIED ADMIN ACCOUNT" : "STUDENT ACCOUNT";
      }
      if (emailText) emailText.textContent = user.email || "";
      if (verifyNote) {
        verifyNote.textContent = user.emailVerified
          ? "Email verified. Admin controls are unlocked on Programme."
          : "Verification email sent. Click the link in your inbox, then Sign out and Sign back in.";
      }
    } else {
      if (signedOutView) signedOutView.hidden = false;
      if (signedInView) signedInView.hidden = true;
    }
  });

  if (authForm) {
    authForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = emailInput ? emailInput.value.trim() : "";
      const password = passInput ? passInput.value : "";
      if (submitBtn) submitBtn.disabled = true;
      setStatus(mode === "signup" ? "Creating account..." : "Signing in...");
      try {
        if (mode === "signup") {
          const cred = await createUserWithEmailAndPassword(auth, email, password);
          await sendEmailVerification(cred.user);
          setStatus("Account created! Open your Gmail inbox, click the verification link, then Sign out and Sign back in.");
        } else {
          await signInWithEmailAndPassword(auth, email, password);
          setStatus("Signed in.");
        }
        if (passInput) passInput.value = "";
      } catch (err) {
        const code = err && err.code ? err.code : "";
        const msg = err && err.message ? err.message : String(err);
        setStatus("Auth error" + (code ? " (" + code + ")" : "") + ": " + msg);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", async () => {
      const email = emailInput ? emailInput.value.trim() : "";
      if (!email) {
        setStatus("Type your email first, then click Send password reset email.");
        return;
      }
      try {
        await sendPasswordResetEmail(auth, email);
        setStatus("Password reset link sent to " + email + ".");
      } catch (err) {
        setStatus("Reset error: " + (err && err.message ? err.message : String(err)));
      }
    });
  }

  if (signOutBtn) {
    signOutBtn.addEventListener("click", () => signOut(auth));
  }
} catch (initErr) {
  setStatus("Setup error: " + (initErr && initErr.message ? initErr.message : String(initErr)));
}



