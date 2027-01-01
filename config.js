/*
  PRAXI public-site settings.
  Never put passwords, private API keys or admin credentials here.
*/
window.PRAXI_CONFIG = {
  whatsappGroup: "https://chat.whatsapp.com/L5VvHhLlQg7BJpgCGLiM5b",

  // Official Cohort 1 waitlist Google Form.
  waitlistFormUrl: "https://docs.google.com/forms/d/e/1FAIpQLSfGzXdqtj0ZhtSMsWZp_GT1qNJsQ69sSA3OqTctVYKYXeOpkw/viewform",

  // Official PRAXIA email for payment verification, certificates and inquiries.
  paymentContactEmail: "praxia21@gmail.com",

  // Optional permanent Google Meet / Zoom link (leave empty to use the built-in free room)
  meetingUrl: "",

  // Public Firebase web app config (permissions are enforced on Google's servers by Firestore rules)
  firebase: {
    apiKey: "AIzaSyAVLGpyJIBwjJmDkJ5lwddQ0OqYVoEdx1c",
    authDomain: "praxi-cohort.firebaseapp.com",
    projectId: "praxi-cohort",
    storageBucket: "praxi-cohort.firebasestorage.app",
    messagingSenderId: "669733840961",
    appId: "1:669733840961:web:9b876eeff22600abb1bec0",
    measurementId: "G-17CSMQR4L1"
  },

  // Official social media links
  socials: [
    // { label: "Instagram", url: "https://instagram.com" },
    // { label: "TikTok", url: "https://tiktok.com" },
    // { label: "Facebook", url: "https://facebook.com" },
    // { label: "X", url: "https://x.com" }
  ],

  certIssuerUrl: "https://script.google.com/macros/s/AKfycbxn8Nv7YYkxFimcAAfcTbYxg38GYvPT_CEfSepuY_xnzACO334Q085APfD470V5A2HV2A/exec",

  liveClass: {
    roomName: "PRAXI-Cohort1-2027-7K9M2Q",
    topic: "Weekly Live Debugging & Q&A"
  },

  tutorials: [
    {
      week: "Week 1 • Day 1",
      title: "Setting up your coding workspace",
      readTime: "4 min read",
      summary: "Install VS Code on laptop or set up a mobile code editor so you can follow every task day.",
      steps: [
        "Create one folder named PRAXI-Projects for all cohort tasks.",
        "Inside that folder, create index.html, styles.css, and app.js.",
        "Write a simple heading in index.html and open it in your browser to test."
      ],
      videoUrl: "",
      code: "<h1>Hello from PRAXI Cohort 1</h1>"
    },
    {
      week: "Week 1 • Day 2",
      title: "Using AI coding tools without getting stuck",
      readTime: "5 min read",
      summary: "How to ask clear questions, read error messages, and test generated code step by step.",
      steps: [
        "State what you are building, which file you are editing, and the exact error message.",
        "Ask for one small change at a time instead of rewriting your whole project.",
        "Refresh your browser and test on mobile width after every change."
      ],
      videoUrl: "",
      code: ""
    }
  ]
};



