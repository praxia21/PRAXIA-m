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

  // Add your Google Meet or Zoom meeting link when ready.
  meetingUrl: "",

  // Add your official social media links.
  socials: [
    // { label: "Instagram", url: "https://instagram.com" },
    // { label: "TikTok", url: "https://tiktok.com" },
    // { label: "Facebook", url: "https://facebook.com" },
    // { label: "X", url: "https://x.com" }
  ],
  certIssuerUrl: "https://script.google.com/macros/s/AKfycbxn8Nv7YYkxFimcAAfcTbYxg38GYvPT_CEfSepuY_xnzACO334Q085APfD470V5A2HV2A/exec",

  // Built-in free video conferencing (Jitsi Meet)
  liveClass: {
    active: false,
    roomName: "PRAXI-Cohort1-2027-7K9M2Q",
    topic: "Weekly Live Debugging & Q&A",
    adminPassHash: "d2df6ecbeded04699d8753963997e03c05ec3f0c2c5ba1553340857a715cc1a3"
  },

  // Read-only, low-data text tutorials. Copy one block to add a new lesson.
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
      code: ""
    }
  ]
};




