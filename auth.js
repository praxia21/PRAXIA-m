import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  EmailAuthProvider,
  linkWithCredential,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const ADMIN_EMAIL = "praxia21@gmail.com";
const GATE_KEY = "praxi_signed_in";
const ROLE_KEY = "praxi_user_role";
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
let redirectOnAuth = false;

const nextParam = new URLSearchParams(window.location.search).get("next");
const safeNext =
  nextParam && nextParam.startsWith("./") && !nextParam.startsWith("//")
    ? nextParam
    : "./programme.html";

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
    throw new Error("Missing Firebase config in config.js.");
  }

  const app = getApps().length ? getApp() : initializeApp(cfg.firebase);
  const auth = getAuth(app);
  await setPersistence(auth, browserLocalPersistence).catch(() => {});
  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });

  onAuthStateChanged(auth, (user) => {
    if (user) {
      const email = String(user.email || "").trim();
      const isAdmin =
        user.emailVerified === true && email.toLowerCase() === ADMIN_EMAIL;

      try {
        localStorage.setItem(GATE_KEY, "1");
        localStorage.setItem(ROLE_KEY, isAdmin ? "admin" : "student");
      } catch (_) {}

      if (redirectOnAuth) {
        window.location.replace(safeNext);
        return;
      }

      if (signedOutView) signedOutView.hidden = true;
      if (signedInView) signedInView.hidden = false;
      if (roleBadge) roleBadge.textContent = isAdmin ? "VERIFIED ADMIN ACCOUNT" : "STUDENT ACCOUNT";
      if (emailText) emailText.textContent = email;
      if (verifyNote) {
        verifyNote.textContent = user.emailVerified
          ? (isAdmin ? "Admin verified. Open Programme to initiate the live lesson." : "Signed in as student.")
          : "Open your inbox and click the verification link, then sign out and sign back in.";
      }
    } else {
      try {
        localStorage.removeItem(GATE_KEY);
        localStorage.removeItem(ROLE_KEY);
      } catch (_) {}
      if (signedOutView) signedOutView.hidden = false;
      if (signedInView) signedInView.hidden = true;
    }
  });

  if (googleBtn) {
    googleBtn.addEventListener("click", async () => {
      googleBtn.disabled = true;
      setStatus("Opening Google sign-in...");
      redirectOnAuth = true;
      try {
        await signInWithPopup(auth, googleProvider);
      } catch (err) {
        redirectOnAuth = false;
        const code = err && err.code ? err.code : "error";
        setStatus("Google sign-in failed (" + code + "). Make sure Google is enabled in Firebase Authentication.");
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
          redirectOnAuth = true;
          await signInWithEmailAndPassword(auth, email, password);
        }
        if (passInput) passInput.value = "";
      } catch (err) {
        redirectOnAuth = false;
        const code = err && err.code ? err.code : "";
        if (code === "auth/invalid-credential") {
          setStatus("No matching email/password found. Click 'Continue with Google' above, click 'Create account' if you haven't signed up yet, or click 'Send password reset email' to set a password.");
        } else if (code === "auth/email-already-in-use") {
          setStatus("That email already exists. Click 'Continue with Google' or 'Send password reset email' to set your password.");
        } else {
          setStatus("Auth error (" + code + "): " + (err && err.message ? err.message : String(err)));
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", async () => {
      const email = emailInput ? emailInput.value.trim() : "";
      if (!email) {
        setStatus("Type your email address first, then click Send password reset email.");
        return;
      }
      try {
        await sendPasswordResetEmail(auth, email);
        setStatus("Password reset link sent to " + email + ". Check Inbox and Spam, set a new password, then sign in.");
      } catch (err) {
        setStatus("Reset failed: " + (err && err.message ? err.message : String(err)));
      }
    });
  }

  if (signOutBtn) {
    EmailAuthProvider,
  linkWithCredential,
  signOutBtn.addEventListener("click", async () => {
      redirectOnAuth = false;
      try {
        localStorage.removeItem(GATE_KEY);
        localStorage.removeItem(ROLE_KEY);
      } catch (_) {}
      await signOut(auth);
    });
  }
} catch (err) {
  setStatus("Setup error: " + (err && err.message ? err.message : String(err)));

  const linkForm = document.getElementById("linkPasswordForm");
  const linkInput = document.getElementById("linkPasswordInput");
  const linkStatus = document.getElementById("linkPasswordStatus");
  if (linkForm && linkInput) {
    linkForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const user = auth.currentUser;
      const pw = linkInput.value;
      if (!user || !user.email) {
        if (linkStatus) linkStatus.textContent = "Sign in with Google first, then save your password.";
        return;
      }
      try {
        const cred = EmailAuthProvider.credential(user.email, pw);
        await linkWithCredential(user, cred);
        linkInput.value = "";
        if (linkStatus) linkStatus.textContent = "Password linked! You can now sign in with either Google or Email + password.";
      } catch (err) {
        const code = err && err.code ? err.code : "";
        if (code === "auth/provider-already-linked") {
          if (linkStatus) linkStatus.textContent = "A password is already linked to this email.";
        } else if (code === "auth/requires-recent-login") {
          if (linkStatus) linkStatus.textContent = "Click Sign out, sign back in with Google, and save the password right away.";
        } else {
          if (linkStatus) linkStatus.textContent = "Could not link password (" + code + "): " + (err && err.message ? err.message : String(err));
        }
      }
    });
  }
}


