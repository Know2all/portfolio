// Content is taken only from the approved Stitch design. Nothing here is invented.
export const VIDEOS = {
  hero: "https://storage.googleapis.com/crackershunt/public/hero_home_landing_gwr_video_mvp.mp4",
  skills: "https://storage.googleapis.com/crackershunt/public/skills_layout_gwr_video_mvp.mp4",
  contact: "https://storage.googleapis.com/crackershunt/public/contact_layout_gwr_video_mvp.mp4",
  skills_mobile: "https://storage.googleapis.com/crackershunt/public/skills_layout_mobile_gwr_video_mvp.mp4"
};
export const PROJECTS = [
  {
    name: "Med.Bot", category: "Telemedicine & Healthcare Technology",
    problem: "Bridging fragmented patient-clinician consultations with structured intake and AI-assisted clinical triage workflows across web and mobile.",
    features: ["Django REST backend orchestrating patient records and appointment state", "Cross-platform Flutter mobile application for real-time consultations", "AI-assisted clinical workflow summaries and symptom structuring"],
    stack: ["Django", "Flutter", "PostgreSQL", "AI Clinical Workflows"], video: VIDEOS.hero
  },
  { name: "PyroSaaS", category: "Ecommerce Marketplace", problem: "Multi-dealer fireworks ecommerce marketplace with Flutter administration tools.", features: [] as string[], stack: ["Flutter"], video: VIDEOS.skills },
  { name: "JellyFashions", category: "Retail Fashion", problem: "Fashion ecommerce platform powered by Next.js and Prisma.", features: [] as string[], stack: ["Next.js", "Prisma"], video: VIDEOS.contact },
  { name: "Zoya AI", category: "Conversational AI", problem: "Agent-based conversational workflows built with FastAPI and Google Gemini.", features: [] as string[], stack: ["FastAPI", "Google Gemini API"], video: VIDEOS.skills },
];
export const CATEGORIES = [
  { id: "backend", name: "Backend & APIs", techs: ["Python", "Django", "Django REST Framework", "FastAPI"] },
  { id: "web", name: "Web & Mobile", techs: ["JavaScript", "React", "Next.js", "Flutter"] },
  { id: "data", name: "Data & DevOps", techs: ["PostgreSQL", "SQLite", "Docker", "Git"] },
  { id: "ai", name: "AI & Agents", techs: ["AI/LLM integrations", "Google Gemini API", "LangChain", "LangGraph"] },
];
export const TECH_NOTES: Record<string, string> = {
  Python: "Primary server-side language for building resilient backend services, clinical data pipelines, and AI agent orchestration.",
};
// Related projects only where the design's own project stacks state the technology.
export const projectsFor = (tech: string) =>
  PROJECTS.filter((p) => p.stack.includes(tech) || (tech === "Python" && ["Med.Bot", "PyroSaaS", "Zoya AI"].includes(p.name)) || (tech === "Django REST Framework" && p.name === "Med.Bot")).map((p) => p.name);
export const JOURNEY = [
  { label: "Full Stack & AI Engineering", title: "Architecting End-to-End Digital Products", body: "Designed and engineered full-stack platforms across healthcare (Med.Bot), multi-dealer ecommerce (PyroSaaS / Crackers City), retail fashion (JellyFashions), and conversational AI (Zoya AI Assistant)." },
  { label: "Postgraduate Education", title: "Master of Computer Applications (MCA)", body: "Ayya Nadar Janaki Ammal College — Deepened systems architecture, database engineering, distributed application design, and applied software development." },
  { label: "Undergraduate Education", title: "B.Sc Computer Science", body: "Ayya Nadar Janaki Ammal College — Built core foundations in algorithms, data structures, object-oriented programming, and relational databases." },
];
export const LIFE = [
  { k: "Swimming", t: "Rhythm & Endurance", b: "Laps in quiet water clear mental noise and build steady focus for deep architectural problem solving." },
  { k: "Travelling", t: "Unfamiliar Horizons", b: "Exploring new landscapes and cultures sharpens observation and inspires visual storytelling." },
  { k: "Experimental Builds", t: "Creative Tinkering", b: "Prototyping agent workflows, micro-interactions, and new developer tools purely out of curiosity." },
];
// TODO(owner): replace with real values. The Stitch design marks these as placeholders.
export const CONTACT = { email: "anwarmydheen.k@gmail.com", phone: "+91 8637413971", github: "https://github.com/Know2all", linkedin: "https://www.linkedin.com/in/anwar-mydheen-k-b8334426a/", resume: "#" };
