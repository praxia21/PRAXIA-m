(() => {
  "use strict";

  const cfg = window.PRAXI_CONFIG || {};
  const liveCfg = cfg.liveClass || {};
  const byId = (id) => document.getElementById(id);

  const roomSlug = String(liveCfg.roomName || "PRAXI-Cohort1-Live-Class")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "-");
  const roomHost = "meet." + "ffmuc.net";
  const defaultRoomUrl = "https://" + roomHost + "/" + encodeURIComponent(roomSlug);

  function validUrl(u) {
    try {
      const parsed = new URL(u);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch (_) {
      return false;
    }
  }

  const storeKey = "praxi_live_started_" + roomSlug;
  const topicKey = "praxi_live_topic_" + roomSlug;
  const urlKey = "praxi_live_url_" + roomSlug;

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
  const urlInput = byId("adminUrlInput");
  const stopBtn = byId("adminStopBtn");
  const adminStatus = byId("adminStatus");

  if (adminDetails && new URLSearchParams(window.location.search).get("admin") === "1") {
    adminDetails.open = true;
  }

  function safeGet(k) {
    try { return localStorage.getItem(k); } catch (_) { return null; }
  }
  function safeSet(k, v) {
    try { localStorage.setItem(k, v); } catch (_) {}
  }
  function safeDel(k) {
    try { localStorage.removeItem(k); } catch (_) {}
  }

  function activeUrl() {
    const saved = safeGet(urlKey);
    if (saved && validUrl(saved)) return saved;
    if (validUrl(cfg.meetingUrl)) return cfg.meetingUrl;
    return defaultRoomUrl;
  }

  function isLive() {
    return liveCfg.active === true || safeGet(storeKey) === "1";
  }

  function currentTopic() {
    return safeGet(topicKey) || liveCfg.topic || "Weekly Live Debugging & Q&A";
  }

  function updateUI() {
    const live = isLive();
    const url = activeUrl();
    if (topicEl) topicEl.textContent = currentTopic();
    if (badge) badge.textContent = live ? "LIVE NOW — Lesson started by admin" : "Waiting for admin to initiate lesson";
    if (help) {
      help.textContent = live
        ? "Lesson is unlocked. Tap 'Enter live classroom ↗' for full camera/mic/screen share, or load the player below."
        : "Students cannot start this class. Only the PRAXIA admin can initiate the lesson below.";
    }

    if (joinLink) {
      if (live) {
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

    if (playerBtn) playerBtn.hidden = !live;
    if (!live && playerWrap) {
      playerWrap.replaceChildren();
      playerWrap.hidden = true;
      if (playerBtn) playerBtn.textContent = "Load video player here";
    }
    if (stopBtn) {
      stopBtn.hidden = safeGet(storeKey) !== "1";
    }
  }

  if (joinLink) {
    joinLink.addEventListener("click", (e) => {
      if (!isLive()) {
        e.preventDefault();
        if (adminDetails) adminDetails.open = true;
        if (adminStatus) adminStatus.textContent = "Enter admin passcode below and click Initiate & launch lesson.";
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
      const url = activeUrl();
      const iframe = document.createElement("iframe");
      const sep = url.includes("?") ? "&" : "#";
      iframe.src = url + sep + "config.prejoinPageEnabled=true&config.startWithAudioMuted=true&config.disableDeepLinking=true";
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
    return null;
  }

  if (adminForm && passInput) {
    adminForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const entered = passInput.value.trim().toUpperCase();
        const expected = String(liveCfg.adminPassHash || "").trim().toLowerCase();
        if (!entered) {
          if (adminStatus) adminStatus.textContent = "Enter your admin passcode first.";
          return;
        }
        const hashed = await hashPasscode(entered);
        if (expected && hashed !== null && hashed !== expected) {
          if (adminStatus) adminStatus.textContent = "Wrong passcode. Only the PRAXIA admin can initiate the lesson.";
          return;
        }
        safeSet(storeKey, "1");
        if (topicInput && topicInput.value.trim()) {
          safeSet(topicKey, topicInput.value.trim());
        }
        if (urlInput && urlInput.value.trim() && validUrl(urlInput.value.trim())) {
          safeSet(urlKey, urlInput.value.trim());
        } else {
          safeDel(urlKey);
        }
        passInput.value = "";
        updateUI();
        if (adminStatus) {
          adminStatus.replaceChildren();
          const msg = document.createTextNode("Lesson started! ");
          const direct = document.createElement("a");
          direct.href = activeUrl();
          direct.target = "_blank";
          direct.rel = "noopener noreferrer";
          direct.className = "card-link";
          direct.textContent = "Tap here to enter the classroom now ↗";
          adminStatus.append(msg, direct);
        }
      } catch (err) {
        if (adminStatus) {
          adminStatus.textContent = "Error starting lesson: " + (err && err.message ? err.message : String(err));
        }
      }
    });
  }

  if (stopBtn) {
    stopBtn.addEventListener("click", () => {
      safeDel(storeKey);
      safeDel(topicKey);
      safeDel(urlKey);
      updateUI();
      if (adminStatus) adminStatus.textContent = "Lesson ended.";
    });
  }

  updateUI();
})();
