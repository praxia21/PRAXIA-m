import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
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
const cfg = window.PRAXI_CONFIG || {};
const firebaseConfig = cfg.firebase || null;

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

function setMode(next) {
  mode = next;
  const isSignUp = mode === "signup";
  submitBtn.textContent = isSignUp ? "Create account" : "Sign in";
  passInput.autocomplete = isSignUp ? "new-password" : "current-password";
  modeSignIn.classList.toggle("ghost", isSignUp);
  modeSignUp.classList.toggle("ghost", !isSignUp);
  statusEl.textContent = "";
}

modeSignIn.addEventListener("click", () => setMode("signin"));
modeSignUp.addEventListener("click", () => setMode("signup"));

if (!firebaseConfig || !firebaseConfig.apiKey) {
  statusEl.textContent = "Firebase config is missing in config.js.";
} else {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);

  onAuthStateChanged(auth, (user) => {
    if (user) {
      signedOutView.hidden = true;
      signedInView.hidden = false;
      const isAdmin =
        user.emailVerified &&
        String(user.email || "").toLowerCase() === ADMIN_EMAIL;
      roleBadge.textContent = isAdmin ? "VERIFIED ADMIN ACCOUNT" : "STUDENT ACCOUNT";
      emailText.textContent = user.email || "";
      verifyNote.textContent = user.emailVerified
        ? "Email verified."
        : "Check your inbox and click the verification link, then sign out and sign back in.";
    } else {
      signedOutView.hidden = false;
      signedInView.hidden = true;
    }
  });

  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const password = passInput.value;
    submitBtn.disabled = true;
    statusEl.textContent = mode === "signup" ? "Creating account..." : "Signing in...";
    try {
      if (mode === "signup") {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(cred.user);
        statusEl.textContent = "Account created. Open your email inbox and click the verification link.";
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        statusEl.textContent = "Signed in.";
      }
      passInput.value = "";
    } catch (err) {
      statusEl.textContent = err && err.message ? err.message : "Authentication failed.";
    } finally {
      submitBtn.disabled = false;
    }
  });

  resetBtn.addEventListener("click", async () => {
    const email = emailInput.value.trim();
    if (!email) {
      statusEl.textContent = "Enter your email address first, then click Send password reset email.";
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      statusEl.textContent = "Password reset link sent to " + email + ".";
    } catch (err) {
      statusEl.textContent = err && err.message ? err.message : "Could not send reset email.";
    }
  });

  signOutBtn.addEventListener("click", () => signOut(auth));
}



