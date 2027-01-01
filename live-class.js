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
  active: false,
  topic: liveCfg.topic || "Weekly Live Debugging & Q&A",
  meetingUrl: validUrl(cfg.meetingUrl) ? cfg.meetingUrl : defaultRoomUrl
};
let isAdmin = false;

function render() {
  const url = validUrl(state.meetingUrl) ? state.meetingUrl : defaultRoomUrl;
  if (topicEl) topicEl.textContent = state.topic || "Weekly Live Debugging & Q&A";
  if (badge) {
    badge.textContent = state.active
      ? "LIVE NOW — Started by PRAXIA admin"
      : "Waiting for admin to start lesson";
  }
  if (help) {
    help.textContent = state.active
      ? "Lesson is live for all Cohort 1 students. Click 'Enter live classroom ↗' to join."
      : "Only the verified praxia21@gmail.com admin account can start or end the live class.";
  }
  if (joinLink) {
    if (state.active) {
      joinLink.href = url;
      joinLink.textContent = "Enter live classroom ↗";
      joinLink.classList.remove("disabled-link");
      joinLink.removeAttribute("aria-disabled");
    } else {
      joinLink.href = "#live";
      joinLink.textContent = "Waiting for admin";
      joinLink.classList.add("disabled-link");
      joinLink.setAttribute("aria-disabled", "true");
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

if (joinLink) {
  joinLink.addEventListener("click", (e) => {
    if (!state.active) e.preventDefault();
  });
}

if (cfg.firebase && cfg.firebase.apiKey) {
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
    () => render()
Use code with caution.
);
onAuthStateChanged(auth, (user) => {
isAdmin = Boolean(
user &&
user.emailVerified &&
String(user.email || "").toLowerCase() === ADMIN_EMAIL
);
render();
});
if (adminForm) {
adminForm.addEventListener("submit", async (e) => {
e.preventDefault();
if (!isAdmin) return;
const custom = urlInput && urlInput.value.trim();
const targetUrl = custom && validUrl(custom) ? custom : defaultRoomUrl;
const nextTopic =
(topicInput && topicInput.value.trim()) ||
liveCfg.topic ||
"Weekly Live Debugging & Q&A";
try {
await setDoc(liveRef, {
active: true,
topic: nextTopic,
meetingUrl: targetUrl,
updatedAt: new Date().toISOString()
});
if (adminStatus) adminStatus.textContent = "Lesson started for all students. Opening classroom...";
window.location.assign(targetUrl);
} catch (err) {
if (adminStatus) adminStatus.textContent = err && err.message ? err.message : "Could not start lesson.";
}
});
}
if (stopBtn) {
stopBtn.addEventListener("click", async () => {
if (!isAdmin) return;
try {
await setDoc(
liveRef,
{ active: false, updatedAt: new Date().toISOString() },
{ merge: true }
);
if (adminStatus) adminStatus.textContent = "Lesson ended for all students.";
} catch (err) {
if (adminStatus) adminStatus.textContent = err && err.message ? err.message : "Could not end lesson.";
}
});
}
}
render();



