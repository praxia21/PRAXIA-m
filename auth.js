import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const ADMIN_EMAIL = "praxia21@gmail.com";
const GATE_KEY = "praxi_signed_in";
const byId = (id) => document.getElementById(id);

const signedOutView = byId("signedOutView");
const signedInView = byId("signedInView");
const googleBtn = byId("googleSignInBtn");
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
let shouldRedirectAfterLogin = false;

const nextParam = new URLSearchParams(window.location.search).get("next");
const safeNext =
  nextParam && nextParam.startsWith("./") && !nextParam.startsWith("//")
    ? nextParam
    : "./index.html";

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
  if (!cfg.firebase || !cfg.firebase.apiKey) {
    throw new Error("Firebase config is missing in config.js.");
  }

  const app = getApps().length ? getApp() : initializeApp(cfg.firebase);
  const auth = getAuth(app);
  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });

  getRedirectResult(auth)
    .then((result) => {
      if (result && result.user) {
        shouldRedirectAfterLogin = true;
      }
    })
    .catch((err) => {
      setStatus("Google sign-in error: " + (err && err.message ? err.message : String(err)));
    });

  onAuthStateChanged(auth, (user) => {
    if (user) {
      try { sessionStorage.setItem(GATE_KEY, "1"); } catch (_) {}
      const email = String(user.email || "").trim();
      const isAdmin = user.emailVerified === true && email.toLowerCase() === ADMIN_EMAIL;

      if (shouldRedirectAfterLogin) {
        window.location.replace(safeNext);
        return;
      }

      if (signedOutView) signedOutView.hidden = true;
      if (signedInView) signedInView.hidden = false;
      if (roleBadge) roleBadge.textContent = isAdmin ? "VERIFIED ADMIN ACCOUNT" : "STUDENT ACCOUNT";
      if (emailText) emailText.textContent = email;
      if (verifyNote) {
        verifyNote.textContent = user.emailVerified
          ? (isAdmin ? "Admin verified. Live class controls are unlocked on Programme." : "Signed in and verified.")
          : "Verification email sent. Click the link in your inbox, then sign out and sign back in.";
      }
    } else {
      try { sessionStorage.removeItem(GATE_KEY); } catch (_) {}
      if (signedOutView) signedOutView.hidden = false;
      if (signedInView) signedInView.hidden = true;
    }
  });

  if (googleBtn) {
    googleBtn.addEventListener("click", async () => {
      googleBtn.disabled = true;
      setStatus("Opening Google sign-in...");
      shouldRedirectAfterLogin = true;
      try {
        await signInWithPopup(auth, googleProvider);
      } catch (err) {
        const code = err && err.code ? err.code : "";
        if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
          await signInWithRedirect(auth, googleProvider);
          return;
        }
        shouldRedirectAfterLogin = false;
        setStatus("Google sign-in error (" + code + "): " + (err && err.message ? err.message : String(err)));
      } finally {
        googleBtn.disabled = false;
      }
    });
  }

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
          setStatus("Account created! Click the verification link sent to " + email + ", then sign out and sign back in.");
        } else {
          shouldRedirectAfterLogin = true;
          await signInWithEmailAndPassword(auth, email, password);
        }
        if (passInput) passInput.value = "";
      } catch (err) {
        shouldRedirectAfterLogin = false;
        const code = err && err.code ? err.code : "";
        setStatus("Auth error (" + code + "): " + (err && err.message ? err.message : String(err)));
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", async () => {
      const email = emailInput ? emailInput.value.trim() : "";
      if (!email) {
        setStatus("Enter your email first, then click Send password reset email.");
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
    signOutBtn.addEventListener("click", async () => {
      shouldRedirectAfterLogin = false;
      try { sessionStorage.removeItem(GATE_KEY); } catch (_) {}
      await signOut(auth);
    });
  }
} catch (initErr) {
  setStatus("Setup error: " + (initErr && initErr.message ? initErr.message : String(initErr)));
}
