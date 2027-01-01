(() => {
  const cfg = window.PRAXI_CONFIG || {};

  // Mobile navigation toggle
  const hamb = document.getElementById("hamb");
  const links = document.getElementById("links");

  if (hamb && links) {
    hamb.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      hamb.setAttribute("aria-expanded", String(open));
      hamb.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    });

    links.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        links.classList.remove("open");
        hamb.setAttribute("aria-expanded", "false");
        hamb.setAttribute("aria-label", "Open navigation");
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && links.classList.contains("open")) {
        links.classList.remove("open");
        hamb.setAttribute("aria-expanded", "false");
        hamb.setAttribute("aria-label", "Open navigation");
        hamb.focus();
      }
    });
  }

  // Highlight active navigation link
  const currentFile = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.querySelectorAll("#links a[href]").forEach((a) => {
    const href = a.getAttribute("href") || "";
    if (!href.startsWith("./")) return;
    const target = href.replace("./", "").split("#")[0].toLowerCase();
    if (target === currentFile) {
      a.setAttribute("aria-current", "page");
    }
  });

  // Apply waitlist and WhatsApp links from config.js
  if (cfg.waitlistFormUrl) {
    document.querySelectorAll("[data-waitlist-link]").forEach((a) => {
      a.href = cfg.waitlistFormUrl;
    });
  }

  if (cfg.whatsappGroup) {
    document.querySelectorAll("[data-whatsapp-link]").forEach((a) => {
      a.href = cfg.whatsappGroup;
    });
  }

  // Live class link on programme.html
 

  // Low-data text-based tutorials
  const tutorialList = $("tutorialList");
  if (tutorialList) {
    tutorialList.replaceChildren();
    const lessons = Array.isArray(cfg.tutorials) ? cfg.tutorials : [];
    if (!lessons.length) {
      const empty = document.createElement("p");
      empty.className = "note";
      empty.textContent = "New text tutorials will appear here as each task day opens.";
      tutorialList.append(empty);
    } else {
      lessons.forEach((lesson, index) => {
        if (!lesson || !lesson.title) return;
        const item = document.createElement("details");
        item.className = "tutorial-item";
        if (index === 0) item.open = true;

        const summary = document.createElement("summary");
        const meta = [lesson.week, lesson.readTime].filter(Boolean).join(" • ");
        const metaSpan = document.createElement("span");
        metaSpan.className = "tutorial-meta";
        metaSpan.textContent = meta;

        const titleSpan = document.createElement("span");
        titleSpan.className = "tutorial-title";
        titleSpan.textContent = String(lesson.title);
        summary.append(metaSpan, titleSpan);

        const body = document.createElement("div");
        body.className = "tutorial-body";

        if (lesson.summary) {
          const desc = document.createElement("p");
          desc.textContent = String(lesson.summary);
          body.append(desc);
        }

        if (Array.isArray(lesson.steps) && lesson.steps.length) {
          const list = document.createElement("ol");
          lesson.steps.forEach((stepText) => {
            const li = document.createElement("li");
            li.textContent = String(stepText);
            list.append(li);
          });
          body.append(list);
        }

        if (lesson.code) {
          const pre = document.createElement("pre");
          const codeEl = document.createElement("code");
          codeEl.textContent = String(lesson.code);
          pre.append(codeEl);
          body.append(pre);
        }

        item.append(summary, body);
        tutorialList.append(item);
      });
    }
  }


  // Social links on index.html
  const socialWrap = document.getElementById("socialLinks");
  if (socialWrap) {
    const items = Array.isArray(cfg.socials)
      ? cfg.socials.filter((item) => item && item.label && item.url)
      : [];

    socialWrap.innerHTML = "";
    if (items.length > 0) {
      items.forEach((item) => {
        const a = document.createElement("a");
        a.href = item.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = `${item.label} ↗`;
        socialWrap.appendChild(a);
      });
    } else {
      const span = document.createElement("span");
      span.className = "social-placeholder";
      span.textContent = "Official social links coming soon";
      socialWrap.appendChild(span);
    }
  }

  // Payment transfer form on payments.html
  const paymentForm = document.getElementById("paymentForm");
  const paymentStatus = document.getElementById("paymentStatus");
  if (paymentForm) {
    paymentForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!paymentForm.checkValidity()) {
        paymentForm.reportValidity();
        return;
      }

      const data = new FormData(paymentForm);
      const to = cfg.paymentContactEmail || "praxia21@gmail.com";
      const email = String(data.get("email") || "").trim();
      const plan = String(data.get("plan") || "").trim();
      const amount = String(data.get("amount") || "").trim();
      const reference = String(data.get("reference") || "").trim();
      const date = String(data.get("date") || "").trim();

      const subject = `PRAXI Cohort 1 Payment Verification - ${reference}`;
      const body = [
        "Hello PRAXIA Admin,",
        "",
        "Please verify my transfer:",
        `Registered student email: ${email}`,
        `Payment plan: ${plan}`,
        `Amount transferred (NGN): ${amount}`,
        `Transfer reference: ${reference}`,
        `Transfer date: ${date}`,
        "",
        "I will attach my transfer receipt if requested."
      ].join("\n");

      const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      if (paymentStatus) {
        paymentStatus.textContent = `Opening email draft to ${to}. If your email app does not open, send these details manually.`;
      }
      window.location.href = mailto;
    });
  }
    if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(() => {});
    });
  }

})();





// praxi-sw-auto-update: check for new app versions and reload once updated
if ("serviceWorker" in navigator) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js", { updateViaCache: "none" })
      .then((reg) => {
        reg.update();
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") reg.update();
        });
      })
      .catch(() => {});
  });
}
// praxi-nav-auth-state: hide Account link in navbar when already signed in
(() => {
try {
const signedIn = localStorage.getItem("praxi_signed_in") === "1";
const onAuthPage = (window.location.pathname.split("/").pop() || "").toLowerCase() === "auth.html";
if (signedIn && !onAuthPage) {
document.querySelectorAll('#links a[href="./auth.html"]').forEach((link) => {
link.hidden = true;
});
}
} catch (_) {}
})();
