import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, onSnapshot, setDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const ADMIN_EMAIL = "praxia21@gmail.com";
const cfg = window.PRAXI_CONFIG || {};
const liveCfg = cfg.liveClass || {};
const byId = (id) => document.getElementById(id);

const roomSlug = String(liveCfg.roomName || "PRAXI-Cohort1-2027-7K9M2Q")
  .trim()
  .replace(/[^a-zA-Z0-9_-]/g, "-");
const defaultRoomUrl = "https://meet.ffmuc.net/" + encodeURIComponent(roomSlug);

function validUrl(u) {
  try {
    const parsed = new URL(u);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch (_) {
    return false;
  }
}

const badge = byId("liveBadge");
const help = byId("liveHelp");
const topicEl = byId("liveTopic");
const joinLink = byId("meetingLink");
const adminDetails = byId("adminPanelDetails");
const adminForm = byId("adminLessonForm");
const topicInput = byId("adminTopicInput");
const urlInput = byId("adminUrlInput");
const stopBtn = byId("adminStopBtn");
const adminStatus = byId("adminStatus");

let state = {
  active: liveCfg.active === true,
  topic: liveCfg.topic || "Weekly Live Debugging & Q&A",
  meetingUrl: validUrl(cfg.meetingUrl) ? cfg.meetingUrl : defaultRoomUrl
};
let isAdmin = false;
let signedEmail = "";
let emailVerified = false;

function render() {
  const url = validUrl(state.meetingUrl) ? state.meetingUrl : defaultRoomUrl;
  if (topicEl) topicEl.textContent = state.topic || "Weekly Live Debugging & Q&A";
  if (badge) {
    badge.textContent = state.active
      ? "LIVE NOW — Lesson started by admin"
      : "Waiting for admin to start lesson";
  }
  if (help) {
    if (isAdmin) {
      help.textContent = "Verified admin ready (" + signedEmail + "). Click 'Initiate & launch lesson ↗' below.";
    } else if (signedEmail && signedEmail.toLowerCase() === ADMIN_EMAIL && !emailVerified) {
      help.textContent = "Signed in as " + signedEmail + ", but email is NOT verified yet. Open your Gmail inbox, click the verification link, then refresh this page.";
    } else if (signedEmail) {
      help.textContent = "Signed in as " + signedEmail + ". Only " + ADMIN_EMAIL + " can initiate the lesson.";
    } else {
      help.textContent = "Not signed in. Tap 'Admin sign in ↗' and sign in with " + ADMIN_EMAIL + ".";
    }
  }
  if (joinLink) {
    if (state.active || isAdmin) {
      joinLink.href = url;
      joinLink.textContent = state.active ? "Enter live classroom ↗" : "Enter reserved room (Admin) ↗";
      joinLink.classList.remove("disabled-link");
      joinLink.removeAttribute("aria-disabled");
    } else {
      joinLink.href = "./auth.html?next=./programme.html";
      joinLink.textContent = "Admin sign in ↗";
      joinLink.classList.remove("disabled-link");
      joinLink.removeAttribute("aria-disabled");
    }
  }
  if (adminDetails) {
    adminDetails.hidden = !isAdmin;
    if (isAdmin) adminDetails.open = true;
  }
  if (stopBtn) {
    stopBtn.hidden = !(isAdmin && state.active);
  }
}

try {
  const app = getApps().length ? getApp() : initializeApp(cfg.firebase);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const liveRef = doc(db, "siteState", "liveClass");

  onSnapshot(
    liveRef,
    (snap) => {
      if (snap.exists()) {
        const d = snap.data() || {};
        state = {
          active: d.active === true,
          topic: d.topic || liveCfg.topic || "Weekly Live Debugging & Q&A",
          meetingUrl: validUrl(d.meetingUrl) ? d.meetingUrl : defaultRoomUrl
        };
      }
      render();
    },
    (err) => {
      if (adminStatus) {
        adminStatus.textContent = "Firestore read notice: " + (err && err.message ? err.message : String(err));
      }
      render();
    }
  );

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      try { await user.reload(); } catch (_) {}
      signedEmail = String(user.email || "").trim();
      emailVerified = user.emailVerified === true;
      isAdmin = emailVerified && signedEmail.toLowerCase() === ADMIN_EMAIL;
    } else {
      signedEmail = "";
      emailVerified = false;
      isAdmin = false;
    }
    render();
  });

  if (adminForm) {
    adminForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!isAdmin) {
        if (adminStatus) {
          adminStatus.textContent = "Blocked: signedEmail=" + (signedEmail || "none") + ", emailVerified=" + emailVerified + ".";
        }
        return;
      }

      const custom = urlInput && urlInput.value.trim();
      const targetUrl = custom && validUrl(custom) ? custom : defaultRoomUrl;
      const nextTopic =
        (topicInput && topicInput.value.trim()) ||
        liveCfg.topic ||
        "Weekly Live Debugging & Q&A";

      state = { active: true, topic: nextTopic, meetingUrl: targetUrl };
      render();

      if (adminStatus) adminStatus.textContent = "Starting lesson and opening classroom...";

      try {
        await Promise.race([setDoc(liveRef, {
          active: true,
          topic: nextTopic,
          meetingUrl: targetUrl,
          updatedAt: new Date().toISOString()
        }), new Promise((r) => setTimeout(r, 1500))]);
      } catch (err) {
        if (adminStatus) {
          adminStatus.textContent = "Firestore write error (" + (err && err.code ? err.code : "err") + "): " + (err && err.message ? err.message : String(err));
        }
      }

      window.location.assign(targetUrl);
    });
  }

  if (stopBtn) {
    stopBtn.addEventListener("click", async () => {
      if (!isAdmin) return;
      state.active = false;
      render();
      try {
        await setDoc(
          liveRef,
          { active: false, updatedAt: new Date().toISOString() },
          { merge: true }
        );
        if (adminStatus) adminStatus.textContent = "Lesson ended for all students.";
      } catch (err) {
        if (adminStatus) {
          adminStatus.textContent = "Firestore stop error: " + (err && err.message ? err.message : String(err));
        }
      }
    });
  }
} catch (err) {
  if (help) help.textContent = "Live class error: " + (err && err.message ? err.message : String(err));
}

render();

