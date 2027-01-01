(() => {
  "use strict";

  const cfg = window.PRAXI_CONFIG || {};
  const liveCfg = cfg.liveClass || {};
  const byId = (id) => document.getElementById(id);

  const roomSlug = String(liveCfg.roomName || "PRAXI-Cohort1-Live-Class")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "-");
  const roomHost = "meet." + "jit.si";
  const defaultRoomUrl = "https://" + roomHost + "/" + encodeURIComponent(roomSlug);

  function validUrl(u) {
    try {
      const parsed = new URL(u);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch (_) {
      return false;
    }
  }

  const meetingUrl = validUrl(cfg.meetingUrl) ? cfg.meetingUrl : defaultRoomUrl;
  const storeKey = "praxi_live_started_" + roomSlug;
  const topicKey = "praxi_live_topic_" + roomSlug;

  const badge = byId("liveBadge");
  const help = byId("liveHelp");
  const topicEl = byId("liveTopic");
  const joinLink = byId("meetingLink");
  const playerBtn = byId("toggleRoomBtn");
  const playerWrap = byId("videoRoomWrap");

  const adminDetails = byId("adminPanelDetails");
  const adminForm = byId("adminLessonForm");
  const passInput = byId("adminPassInput");
  const topicInput = byId("adminTopicInput");
  const startBtn = byId("adminStartBtn");
  const stopBtn = byId("adminStopBtn");
  const adminStatus = byId("adminStatus");

  // Support ?admin=1 in the URL so you can jump straight to the admin box
  if (adminDetails && new URLSearchParams(window.location.search).get("admin") === "1") {
    adminDetails.open = true;
  }

  function isLive() {
    return liveCfg.active === true || localStorage.getItem(storeKey) === "1";
  }

  function currentTopic() {
    return localStorage.getItem(topicKey) || liveCfg.topic || "Weekly Live Debugging & Q&A";
  }

  function updateUI() {
    const live = isLive();
    if (topicEl) topicEl.textContent = currentTopic();
    if (badge) badge.textContent = live ? "LIVE NOW — Lesson started by admin" : "Waiting for admin to initiate lesson";
    if (help) {
      help.textContent = live
        ? "Tap 'Join video class ↗' to open the live room with full mic, camera, and screen share, or load the embedded room below."
        : "Students cannot start this class. Only the PRAXIA admin can initiate the lesson below.";
    }

    if (joinLink) {
      if (live) {
        joinLink.href = meetingUrl;
        joinLink.textContent = "Join video class ↗";
        joinLink.classList.remove("disabled-link");
        joinLink.removeAttribute("aria-disabled");
      } else {
        joinLink.href = "#live";
        joinLink.textContent = "Waiting for admin";
        joinLink.classList.add("disabled-link");
        joinLink.setAttribute("aria-disabled", "true");
      }
    }

    if (playerBtn) {
      playerBtn.hidden = !live;
    }

    if (!live && playerWrap) {
      playerWrap.replaceChildren();
      playerWrap.hidden = true;
      if (playerBtn) playerBtn.textContent = "Load video player here";
    }

    if (stopBtn) {
      stopBtn.hidden = localStorage.getItem(storeKey) !== "1";
    }
  }

  if (joinLink) {
    joinLink.addEventListener("click", (e) => {
      if (!isLive()) {
        e.preventDefault();
        if (adminDetails) adminDetails.open = true;
        if (adminStatus) adminStatus.textContent = "Lesson has not been initiated yet. Enter the admin passcode to start it.";
      }
    });
  }

  if (playerBtn && playerWrap) {
    playerBtn.addEventListener("click", () => {
      if (!isLive()) return;
      if (!playerWrap.hidden) {
        playerWrap.replaceChildren();
        playerWrap.hidden = true;
        playerBtn.textContent = "Load video player here";
        return;
      }
      const iframe = document.createElement("iframe");
      const sep = meetingUrl.includes("?") ? "&" : "#";
      iframe.src = meetingUrl + sep + "config.prejoinPageEnabled=true&config.startWithAudioMuted=true";
      iframe.title = "PRAXI Live Lesson";
      iframe.allow = "camera; microphone; fullscreen; display-capture; autoplay; clipboard-write";
      iframe.allowFullscreen = true;
      iframe.style.width = "100%";
      iframe.style.height = "520px";
      iframe.style.border = "0";
      playerWrap.replaceChildren(iframe);
      playerWrap.hidden = false;
      playerBtn.textContent = "Close video player";
    });
  }

  async function hashPasscode(value) {
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode(value);
      const digest = await window.crypto.subtle.digest("SHA-256", buf);
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    return "";
  }

  if (adminForm && passInput) {
    adminForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const entered = passInput.value.trim();
      const expected = String(liveCfg.adminPassHash || "").trim().toLowerCase();
      if (!entered) {
        if (adminStatus) adminStatus.textContent = "Enter your admin passcode first.";
        return;
      }
      const hashed = await hashPasscode(entered);
      if (expected && hashed && hashed !== expected) {
        if (adminStatus) adminStatus.textContent = "Wrong passcode. Only the PRAXIA admin can initiate the lesson.";
        return;
      }
      if (expected && !hashed) {
        if (adminStatus) adminStatus.textContent = "Open this page over HTTPS (your GitHub Pages URL) to verify the admin passcode.";
        return;
      }
      localStorage.setItem(storeKey, "1");
      if (topicInput && topicInput.value.trim()) {
        localStorage.setItem(topicKey, topicInput.value.trim());
      }
      passInput.value = "";
      updateUI();
      if (adminStatus) {
        adminStatus.textContent = "Lesson initiated! Opening the live video room now (or tap 'Join video class ↗' above).";
      }
      window.open(meetingUrl, "_blank", "noopener,noreferrer");
    });
  }

  if (stopBtn) {
    stopBtn.addEventListener("click", () => {
      localStorage.removeItem(storeKey);
      localStorage.removeItem(topicKey);
      updateUI();
      if (adminStatus) adminStatus.textContent = "Lesson ended.";
    });
  }

  updateUI();
})();
