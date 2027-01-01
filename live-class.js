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

function renderTutorials() {
  const container = byId("tutorialList");
  if (!container) return;
  container.replaceChildren();
  const lessons = Array.isArray(cfg.tutorials) ? cfg.tutorials : [];
  if (!lessons.length) {
    const note = document.createElement("p");
    note.className = "note";
    note.textContent = "New text tutorials will appear here as each task day opens.";
    container.append(note);
    return;
  }
  lessons.forEach((lesson, index) => {
    if (!lesson || !lesson.title) return;
    const item = document.createElement("details");
    item.className = "tutorial-item";
    if (index === 0) item.open = true;

    const summary = document.createElement("summary");
    const metaSpan = document.createElement("span");
    metaSpan.className = "tutorial-meta";
    metaSpan.textContent = [lesson.week, lesson.readTime].filter(Boolean).join(" • ");
    const titleSpan = document.createElement("span");
    titleSpan.className = "tutorial-title";
    titleSpan.textContent = String(lesson.title);
    summary.append(metaSpan, titleSpan);

    const body = document.createElement("div");
    body.className = "tutorial-body";
    if (lesson.summary) {
      const p = document.createElement("p");
      p.textContent = String(lesson.summary);
      body.append(p);
    }
    if (Array.isArray(lesson.steps) && lesson.steps.length) {
      const ol = document.createElement("ol");
      lesson.steps.forEach((step) => {
        const li = document.createElement("li");
        li.textContent = String(step);
        ol.append(li);
      });
      body.append(ol);
    }
    if (lesson.videoUrl && validUrl(lesson.videoUrl)) {
      const replay = document.createElement("a");
      replay.href = lesson.videoUrl;
      replay.target = "_blank";
      replay.rel = "noopener noreferrer";
      replay.className = "card-link";
      replay.textContent = "Watch class replay ↗";
      body.append(replay);
    }
    if (lesson.code) {
      const pre = document.createElement("pre");
      const code = document.createElement("code");
      code.textContent = String(lesson.code);
      pre.append(code);
      body.append(pre);
    }
    item.append(summary, body);
    container.append(item);
  });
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

function renderLive() {
  const url = validUrl(state.meetingUrl) ? state.meetingUrl : defaultRoomUrl;
  if (topicEl) topicEl.textContent = state.topic || "Weekly Live Debugging & Q&A";
  if (badge) {
    badge.textContent = state.active
      ? "LIVE NOW — Lesson started by admin"
      : "Live classroom ready";
  }
  if (help) {
    if (state.active) {
      help.textContent = "Lesson is live. Tap 'Enter live classroom ↗' to join.";
    } else if (isAdmin) {
      help.textContent = "Verified admin (" + signedEmail + "). Click 'Initiate & launch lesson ↗' below to start and open the room.";
    } else if (signedEmail) {
      help.textContent = "Signed in as " + signedEmail + ". Tap 'Enter live classroom ↗' to open the room.";
    } else {
      help.textContent = "Tap 'Enter live classroom ↗' to open the room. Only " + ADMIN_EMAIL + " sees admin controls.";
    }
  }
  if (joinLink) {
    joinLink.classList.remove("disabled-link");
    joinLink.removeAttribute("aria-disabled");
    joinLink.href = url;
    joinLink.target = "_blank";
    joinLink.rel = "noopener noreferrer";
    joinLink.textContent = "Enter live classroom ↗";
  }
  if (adminDetails) {
    adminDetails.hidden = !isAdmin;
    if (isAdmin) adminDetails.open = true;
  }
  if (stopBtn) {
    stopBtn.hidden = !(isAdmin && state.active);
  }
}

renderTutorials();
renderLive();

if (cfg.firebase && cfg.firebase.apiKey) {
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
          renderLive();
        }
      },
      () => {}
    );

    onAuthStateChanged(auth, async (user) => {
      if (user) {
        try { await user.reload(); } catch (_) {}
        signedEmail = String(user.email || "").trim();
        isAdmin = user.emailVerified === true && signedEmail.toLowerCase() === ADMIN_EMAIL;
      } else {
        signedEmail = "";
        isAdmin = false;
      }
      renderLive();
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

        state = { active: true, topic: nextTopic, meetingUrl: targetUrl };
        renderLive();
        if (adminStatus) adminStatus.textContent = "Opening classroom...";

        try {
          await Promise.race([
            setDoc(liveRef, {
              active: true,
              topic: nextTopic,
              meetingUrl: targetUrl,
              updatedAt: new Date().toISOString()
            }),
            new Promise((resolve) => setTimeout(resolve, 1200))
          ]);
        } catch (_) {}

        window.location.href = targetUrl;
      });
    }

    if (stopBtn) {
      stopBtn.addEventListener("click", async () => {
        if (!isAdmin) return;
        state.active = false;
        renderLive();
        try {
          await Promise.race([
            setDoc(liveRef, { active: false, updatedAt: new Date().toISOString() }, { merge: true }),
            new Promise((resolve) => setTimeout(resolve, 1200))
          ]);
          if (adminStatus) adminStatus.textContent = "Lesson ended.";
        } catch (_) {}
      });
    }
  } catch (_) {}
}

