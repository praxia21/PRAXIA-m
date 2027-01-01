import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, onSnapshot, setDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const ADMIN_EMAIL = "praxia21@gmail.com";
const cfg = window.PRAXI_CONFIG || {};
const liveCfg = cfg.liveClass || {};
const byId = (id) => document.getElementById(id);

const baseRoomName = String(liveCfg.roomName || "PRAXI-Cohort1-2027-7K9M2Q")
  .trim()
  .replace(/[^a-zA-Z0-9_-]/g, "-");

function validUrl(u) {
  try {
    const parsed = new URL(u);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch (_) {
    return false;
  }
}

function generateSessionRoomUrl() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let token = "";
  for (let i = 0; i < bytes.length; i += 1) {
    token += alphabet[bytes[i] % alphabet.length];
  }
  return "https://meet.ffmuc.net/" + encodeURIComponent(baseRoomName + "-" + token);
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
  active: false,
  roomLabel: baseRoomName,
  topic: liveCfg.topic || "Weekly Live Debugging & Q&A",
  meetingUrl: ""
};
let isAdmin = false;
let signedEmail = "";

function renderLive() {
  const hasLiveLink = state.active === true && validUrl(state.meetingUrl);

  if (topicEl) {
    topicEl.textContent = (state.roomLabel || baseRoomName) + " — " + (state.topic || "Weekly Live Debugging & Q&A");
  }
  if (badge) {
    badge.textContent = hasLiveLink
      ? "LIVE NOW — Lesson started by admin"
      : "Waiting for admin to start lesson";
  }
  if (help) {
    if (hasLiveLink) {
      help.textContent = "Lesson is live. Tap 'Enter live classroom ↗' to join this session.";
    } else if (isAdmin) {
      help.textContent = "Verified admin (" + signedEmail + "). Clicking 'Initiate & launch lesson ↗' generates a brand-new link under " + baseRoomName + " and unlocks it for students.";
    } else if (signedEmail) {
      help.textContent = "Signed in as " + signedEmail + ". Only " + ADMIN_EMAIL + " can initiate the meeting; join unlocks automatically once started.";
    } else {
      help.textContent = "Only the PRAXIA admin (" + ADMIN_EMAIL + ") can initiate the meeting. Each class uses a fresh link under the same class name.";
    }
  }
  if (joinLink) {
    if (hasLiveLink) {
      joinLink.href = state.meetingUrl;
      joinLink.target = "_blank";
      joinLink.rel = "noopener noreferrer";
      joinLink.classList.remove("disabled-link");
      joinLink.removeAttribute("aria-disabled");
      joinLink.textContent = "Enter live classroom ↗";
    } else {
      joinLink.href = "#live";
      joinLink.removeAttribute("target");
      joinLink.removeAttribute("rel");
      joinLink.classList.add("disabled-link");
      joinLink.setAttribute("aria-disabled", "true");
      joinLink.textContent = "Waiting for admin";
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
    if (!(state.active === true && validUrl(state.meetingUrl))) {
      e.preventDefault();
    }
  });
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
          const active = d.active === true && validUrl(d.meetingUrl);
          state = {
            active,
            roomLabel: d.roomLabel || baseRoomName,
            topic: d.topic || liveCfg.topic || "Weekly Live Debugging & Q&A",
            meetingUrl: active ? d.meetingUrl : ""
          };
        } else {
          state = {
            active: false,
            roomLabel: baseRoomName,
            topic: liveCfg.topic || "Weekly Live Debugging & Q&A",
            meetingUrl: ""
          };
        }
        renderLive();
      },
      () => renderLive()
    );

    onAuthStateChanged(auth, async (user) => {
      if (user) {
        try { await user.reload(); } catch (_) {}
        signedEmail = String(user.email || "").trim();
        isAdmin = user.emailVerified === true && (signedEmail.toLowerCase() === ADMIN_EMAIL || localStorage.getItem("praxi_user_role") === "admin");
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
        const freshUrl = custom && validUrl(custom) ? custom : generateSessionRoomUrl();
        const nextTopic =
          (topicInput && topicInput.value.trim()) ||
          liveCfg.topic ||
          "Weekly Live Debugging & Q&A";

        state = {
          active: true,
          roomLabel: baseRoomName,
          topic: nextTopic,
          meetingUrl: freshUrl
        };
        renderLive();
        if (adminStatus) adminStatus.textContent = "New session link generated. Opening classroom...";

        try {
          await Promise.race([
            setDoc(liveRef, {
              active: true,
              roomLabel: baseRoomName,
              topic: nextTopic,
              meetingUrl: freshUrl,
              updatedAt: new Date().toISOString()
            }),
            new Promise((resolve) => setTimeout(resolve, 1500))
          ]);
        } catch (_) {}

        window.location.href = freshUrl;
      });
    }

    if (stopBtn) {
      stopBtn.addEventListener("click", async () => {
        if (!isAdmin) return;
        state = {
          active: false,
          roomLabel: baseRoomName,
          topic: state.topic,
          meetingUrl: ""
        };
        renderLive();
        try {
          await Promise.race([
            setDoc(
              liveRef,
              {
                active: false,
                roomLabel: baseRoomName,
                meetingUrl: "",
                updatedAt: new Date().toISOString()
              },
              { merge: true }
            ),
            new Promise((resolve) => setTimeout(resolve, 1500))
          ]);
          if (adminStatus) adminStatus.textContent = "Lesson ended and link cleared. Next class will get a new link.";
        } catch (_) {}
      });
    }
  } catch (_) {}
}

