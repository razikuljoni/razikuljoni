// Shared data loaders — single source of truth for all sections.
// Guarantees:
//  - versioned cache keys (bust stale prod caches on deploy)
//  - empty results are NEVER cached (a transient DB failure can't poison the cache)
//  - L1 in-memory (30s) → L2 Redis → L3 DB, always with a safe fallback
import { db, isRealDbConfigured, projects, experiences, education, publications, skills, uses, projectCategories, testimonials, heroMetrics, languages, certifications, galleryPhotos, books, workshopProjects, achievements, interests } from "../db";
import { asc, desc } from "drizzle-orm";
import { getCachedData, setCachedData } from "./redis";

export const CACHE_VERSION = "v2";

function safeParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

interface ProjectRow {
  id: number;
  name: string;
  slug: string;
  description: string;
  content: string | null;
  url: string;
  github: string | null;
  image: string | null;
  tags: string[];
  category: string | null;
  featured: boolean;
  status: string | null;
  projectDate: string | null;
  stars: number;
  techStack: string[];
  metrics: Record<string, string>;
  gallery: string[];
  demoUrl: string | null;
  documentation: string | null;
  duration: string | null;
  role: string | null;
  challenges: string | null;
  outcomes: string | null;
  lessonsLearned: string | null;
  teamSize: number | null;
}

export interface Project extends ProjectRow {}

function mapProject(r: any): Project {
  return {
    ...r,
    tags: safeParse<string[]>(r.tags, []),
    techStack: safeParse<string[]>(r.techStack, []),
    metrics: safeParse<Record<string, string>>(r.metrics, {}),
    gallery: safeParse<string[]>(r.gallery, []),
  };
}

const loaderCaches = new Set<{ clear: () => void }>();

function makeLoader<T>(
  key: string,
  fetchFn: () => Promise<T[]>,
  fallback: T[] = [],
  validate: (rows: T[] | null | undefined) => boolean = (rows) => Array.isArray(rows) && rows.length > 0,
) {
  let mem: T[] | null = null;
  let memTs = 0;
  const MEM_TTL = 30_000;
  loaderCaches.add({
    clear: () => {
      mem = null;
      memTs = 0;
    },
  });

  return async (): Promise<T[]> => {
    if (mem && Date.now() - memTs < MEM_TTL) return mem;
    if (!isRealDbConfigured) return mem || fallback;
    const [rows, cached] = await Promise.all([
      fetchFn().catch(() => null as unknown as T[]),
      getCachedData(`${CACHE_VERSION}:${key}`),
    ]);
    if (validate(rows)) {
      mem = rows;
      memTs = Date.now();
      setCachedData(`${CACHE_VERSION}:${key}`, rows, 600).catch(() => {});
      return rows;
    }
    if (validate(cached)) {
      mem = cached;
      memTs = Date.now();
      return cached;
    }
    return rows || mem || fallback;
  };
}

const defaultProjects: Project[] = [
  {
    id: 1,
    name: "Circuit-Retail-ERP",
    slug: "circuit-retail-erp",
    description: "Production-ready retail operations suite — POS invoicing, inventory & stock ledger, expenses, and a live daily sales dashboard.",
    content: "Production-ready retail operations suite featuring POS invoicing, inventory management, stock ledger reconciliation, expense tracking, and a live daily sales dashboard built for Dhaka-time retail operations.",
    url: "https://circuit-retail-erp.vercel.app",
    github: "https://github.com/razikuljoni/Circuit-Retail-ERP",
    image: null,
    tags: ["Next.js", "React", "TypeScript", "Prisma", "SQLite", "Tailwind CSS"],
    category: "web",
    featured: true,
    status: "completed",
    projectDate: "2026-09-27",
    stars: 0,
    techStack: ["Next.js", "React", "TypeScript", "Prisma", "SQLite", "Tailwind CSS", "Zustand"],
    metrics: {},
    gallery: [],
    demoUrl: "https://circuit-retail-erp.vercel.app",
    documentation: null,
    duration: "2 months",
    role: "Full-Stack Developer",
    challenges: "Handling real-time POS transaction processing, stock ledger reconciliation, and daily sales dashboard analytics.",
    outcomes: "Streamlined POS checkout, automated inventory tracking, expense management, and real-time sales reporting.",
    lessonsLearned: "Optimizing serverless SQLite queries with Prisma and managing complex form state for multi-item invoices.",
    teamSize: 1,
  },
  {
    id: 2,
    name: "SensorGrid",
    slug: "sensorgrid",
    description: "Real-Time IoT Dashboard for monitoring 10,000+ connected sensors with sub-second WebSocket updates and geospatial mapping.",
    content: "Real-Time IoT Dashboard for monitoring 10,000+ connected sensors with sub-second WebSocket updates and geospatial mapping.",
    url: "https://sensor-grid-gamma.vercel.app",
    github: "https://github.com/razikuljoni/SensorGrid",
    image: null,
    tags: ["Next.js", "React", "TypeScript", "WebSocket", "Zustand", "Tailwind CSS"],
    category: "realtime-iot",
    featured: true,
    status: "completed",
    projectDate: "2024-06-01",
    stars: 12,
    techStack: ["Next.js", "React", "TypeScript", "WebSocket", "Tailwind CSS", "Recharts"],
    metrics: {},
    gallery: [],
    demoUrl: "https://sensor-grid-gamma.vercel.app",
    documentation: null,
    duration: "3 months",
    role: "Frontend Developer",
    challenges: "Handling high-frequency WebSocket updates without UI lag.",
    outcomes: "Sub-second update latency across 10,000 live data points.",
    lessonsLearned: "Canvas rendering and virtualized lists are essential for high-throughput data streams.",
    teamSize: 3,
  },
  {
    id: 3,
    name: "Z Shop",
    slug: "z-shop",
    description: "AI-Powered E-Commerce Platform featuring personalized recommendations, dynamic pricing, and seamless checkout.",
    content: "AI-Powered E-Commerce Platform featuring personalized recommendations, dynamic pricing, and seamless checkout.",
    url: "https://z-shop-online.vercel.app",
    github: "https://github.com/razikuljoni/z-shop",
    image: null,
    tags: ["Next.js", "React", "TypeScript", "Node.js", "PostgreSQL", "Prisma", "Tailwind CSS"],
    category: "web",
    featured: true,
    status: "completed",
    projectDate: "2024-10-01",
    stars: 8,
    techStack: ["Next.js 15", "React 19", "TypeScript", "Gemini AI", "Tailwind CSS v4"],
    metrics: {},
    gallery: [],
    demoUrl: "https://z-shop-online.vercel.app",
    documentation: null,
    duration: "4 months",
    role: "Full-Stack Developer",
    challenges: "Building fast product recommendations with minimal query overhead.",
    outcomes: "Integrated vector similarity search in PostgreSQL.",
    lessonsLearned: "PostgreSQL pgvector simplifies hybrid full-text and semantic search.",
    teamSize: 2,
  },
  {
    id: 4,
    name: "InsightDoc",
    slug: "insightdoc",
    description: "Enterprise RAG Platform for PDF Analytics with semantic vector search and automated document summarization.",
    content: "Enterprise RAG Platform for PDF Analytics with semantic vector search and automated document summarization.",
    url: "https://insightdoc-nine.vercel.app",
    github: "https://github.com/razikuljoni/insightdoc",
    image: null,
    tags: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Python", "Prisma"],
    category: "ai-rag",
    featured: true,
    status: "completed",
    projectDate: "2025-01-01",
    stars: 15,
    techStack: ["Next.js 16", "React 19", "TypeScript", "RAG", "Embeddings", "Prisma"],
    metrics: {},
    gallery: [],
    demoUrl: "https://insightdoc-nine.vercel.app",
    documentation: null,
    duration: "2 months",
    role: "Full-Stack Developer",
    challenges: "Accurate chunking and table extraction from multi-page PDFs.",
    outcomes: "High precision RAG queries over 100+ page technical documents.",
    lessonsLearned: "Layout-aware parsing beats plain text extraction.",
    teamSize: 1,
  },
  {
    id: 4,
    name: "Nexora POS",
    slug: "nexora-pos",
    description: "Enterprise-grade, offline-first Point of Sale and predictive inventory management system built for high-throughput retail.",
    content: "Enterprise-grade, offline-first Point of Sale and predictive inventory management system built for high-throughput retail.",
    url: "https://nexora-pos-tau.vercel.app",
    github: "https://github.com/razikuljoni/nexora-pos",
    image: null,
    tags: ["Next.js", "TypeScript", "React", "Tailwind CSS", "Zustand"],
    category: "web",
    featured: true,
    status: "completed",
    projectDate: "2026-09-21",
    stars: 0,
    techStack: ["Next.js", "TypeScript", "React", "Tailwind CSS", "Zustand"],
    metrics: {},
    gallery: [],
    demoUrl: "https://nexora-pos-tau.vercel.app",
    documentation: null,
    duration: "2 months",
    role: "Full-Stack Developer",
    challenges: "Building an offline-first sync mechanism for high-volume retail checkout.",
    outcomes: "Sub-second barcode lookup and seamless offline transaction queueing.",
    lessonsLearned: "Local storage persistence with conflict-free state resolution works best for POS applications.",
    teamSize: 1,
  },
  {
    id: 5,
    name: "Chronos Luxe 3D",
    slug: "chronos-3d",
    description: "WebGL luxury smartwatch experience featuring procedural 3D watch rendering, sapphire glass reflections, and 5-stage scroll choreography.",
    content: "WebGL luxury smartwatch experience featuring procedural 3D watch rendering, sapphire glass reflections, and 5-stage scroll choreography.",
    url: "https://chronos-3d-gamma.vercel.app",
    github: "https://github.com/razikuljoni/chronos-3d",
    image: null,
    tags: ["Three.js", "WebGL", "TypeScript", "React", "Tailwind CSS"],
    category: "web",
    featured: true,
    status: "completed",
    projectDate: "2026-09-13",
    stars: 0,
    techStack: ["Three.js", "WebGL", "TypeScript", "React", "Tailwind CSS", "Framer Motion"],
    metrics: {},
    gallery: [],
    demoUrl: "https://chronos-3d-gamma.vercel.app",
    documentation: null,
    duration: "1 month",
    role: "Frontend Developer",
    challenges: "Optimizing WebGL shader performance across mobile devices.",
    outcomes: "60 FPS 3D rendering with responsive scroll-linked animations.",
    lessonsLearned: "Pre-compiling shaders and optimizing geometry counts are essential for smooth WebGL scenes.",
    teamSize: 1,
  },
];

const defaultExperiences = [
  {
    id: 1,
    company: "HawkEyes Digital Monitoring Ltd.",
    role: "Jr. Frontend Developer",
    url: "https://hawkeyesbd.com",
    logoUrl: null,
    startDate: "2024-02-01",
    endDate: "2026-04-01",
    details: "Architected and delivered responsive, high-performance web applications using React.js, Next.js, and TypeScript, translating complex Figma designs into accessible, pixel-perfect UI/UX interfaces.\nIntegrated complex REST APIs and WebSockets, utilizing Redux Toolkit, RTK Query, and Zustand for state management and seamless data synchronization.\nCollaborated closely with backend engineers, UX designers, and project stakeholders to establish API contracts, improve page load times, and ship features on schedule.\nEngineered reusable component systems and spearheaded frontend performance optimizations, boosting Core Web Vitals and user engagement across core web properties.",
    order: 0,
  },
];

const defaultEducation = [
  {
    id: 1,
    institution: "Green University of Bangladesh",
    degree: "B.Sc. in Computer Science and Engineering",
    startDate: "2020-01-01",
    endDate: "2023-12-31",
    details: "Focused on web development, database management systems, algorithms, object-oriented programming, and software engineering.",
    order: 1,
  },
  {
    id: 2,
    institution: "Vashantek Government College",
    degree: "Higher Secondary Certificate (HSC) · Science",
    startDate: "2018-01-01",
    endDate: "2020-01-01",
    details: "Science concentration (Physics, Chemistry, Higher Mathematics, ICT).",
    order: 2,
  },
  {
    id: 3,
    institution: "Programming Hero",
    degree: "Web Development & Next Level Web Development",
    startDate: "2020-01-01",
    endDate: "2023-12-31",
    details: "Comprehensive web development covering modern JavaScript, React, Redux, Node.js, Express, MongoDB, TypeScript, Next.js, and backend architecture.",
    order: 3,
  },
];

const defaultSkills = [
  { id: 1, name: "Next.js", category: "framework", description: "React Framework for Production", order: 1 },
  { id: 2, name: "React", category: "framework", description: "UI Library", order: 2 },
  { id: 3, name: "TypeScript", category: "language", description: "Typed JavaScript", order: 3 },
  { id: 4, name: "Node.js", category: "framework", description: "JavaScript Runtime", order: 4 },
  { id: 5, name: "Express.js", category: "framework", description: "Web Framework", order: 5 },
  { id: 6, name: "PostgreSQL", category: "database", description: "Relational Database", order: 6 },
  { id: 7, name: "MongoDB", category: "database", description: "NoSQL Database", order: 7 },
  { id: 8, name: "Tailwind CSS", category: "framework", description: "Utility-first CSS", order: 8 },
  { id: 9, name: "Docker", category: "devops", description: "Containerization", order: 9 },
  { id: 10, name: "Zod", category: "general", description: "Schema Validation", order: 10 },
];

const defaultAchievements = [
  { id: 1, name: "Real-Time IoT Dashboard", icon: "zap", description: "Engineered real-time map & chart data stream handling 10,000+ live IoT devices.", order: 1 },
  { id: 2, name: "Enterprise RAG Search", icon: "search", description: "Implemented vector semantic search over PDF documents using Next.js & PostgreSQL.", order: 2 },
  { id: 3, name: "2,000+ GitHub Contributions", icon: "github", description: "Maintained active open-source contribution record across full-stack repositories.", order: 3 },
];

const defaultInterests = [
  { id: 1, name: "Music for focus", description: "Ambient and lo-fi soundscapes for deep focus and uninterrupted coding flow.", order: 1 },
  { id: 2, name: "Movies for new perspectives", description: "Cinema and visual storytelling that push perspective and creative problem-solving.", order: 2 },
  { id: 3, name: "Long walks & open air", description: "Exploring new places and clearing the mind as the essential reset button.", order: 3 },
  { id: 4, name: "Quiet systems & full-stack craft", description: "Architecting resilient, calm software where complex workflows feel inevitable.", order: 4 },
];

export const getProjects = makeLoader<Project>("projects", async () => {
  const rows = await db.select().from(projects).orderBy(asc(projects.order), desc(projects.stars));
  return rows.length > 0 ? rows.map(mapProject) : defaultProjects;
});

export const getExperiences = makeLoader("experiences", async () => {
  const rows = await db.select().from(experiences).orderBy(desc(experiences.startDate));
  return (rows.length > 0 ? rows : defaultExperiences) as any;
});

export const getEducation = makeLoader("education", async () => {
  const rows = await db.select().from(education).orderBy(asc(education.order));
  return (rows.length > 0 ? rows : defaultEducation) as any;
});

export const getAchievements = makeLoader("achievements", async () => {
  const rows = await db.select().from(achievements).orderBy(asc(achievements.order));
  return (rows.length > 0 ? rows : defaultAchievements) as any;
});

export const getInterests = makeLoader("interests", async () => {
  const rows = await db.select().from(interests).orderBy(asc(interests.order));
  return (rows.length > 0 ? rows : defaultInterests) as any;
});

export const getPublications = makeLoader("publications", async () => {
  return db.select().from(publications).orderBy(desc(publications.date));
});

export const getSkills = makeLoader("skills", async () => {
  const rows = await db.select().from(skills).orderBy(asc(skills.order));
  return (rows.length > 0 ? rows : defaultSkills) as any;
});

export const getUses = makeLoader("uses", async () => {
  return db.select().from(uses).orderBy(asc(uses.order));
});

export const getCategories = makeLoader("categories", async () => {
  return db.select().from(projectCategories).orderBy(asc(projectCategories.order));
});

export const getTestimonials = makeLoader("testimonials", async () => {
  return db.select().from(testimonials).orderBy(asc(testimonials.order));
});

export const getHeroMetrics = makeLoader("hero_metrics", async () => {
  return db.select().from(heroMetrics).orderBy(asc(heroMetrics.order));
});

export const getLanguages = makeLoader("languages", async () => {
  return db.select().from(languages).orderBy(asc(languages.order));
});

export const getCertifications = makeLoader("certifications", async () => {
  return db.select().from(certifications).orderBy(asc(certifications.order));
});

export const getGalleryPhotos = makeLoader("gallery_photos", async () => {
  return db.select().from(galleryPhotos).orderBy(asc(galleryPhotos.order));
});

export const getBooks = makeLoader("books", async () => {
  return db.select().from(books).orderBy(asc(books.order));
});

export const getWorkshopProjects = makeLoader("workshop_projects", async () => {
  const rows = await db.select().from(workshopProjects).orderBy(asc(workshopProjects.order));
  if (rows && rows.length > 0) return rows;
  return [
    {
      id: 1,
      slug: "alice-split-keyboard",
      title: "Alice Split Mechanical Keyboard (QMK/VIA)",
      badge: "Daily Driver",
      timeframe: "3 Weeks",
      categoryKey: "keyboards",
      category: "Keyboards & Input",
      icon: "keyboard",
      summary: "Ergonomic 65% split Alice layout keyboard with custom brass plate, 3D-printed tenting case, and hotswap PCB running QMK.",
      image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80",
      highlights: JSON.stringify(["Custom QMK matrix configuration and custom layers", "Gasket-mounted brass plate for softer bottom out", "Tenting angle optimized for wrist alignment"]),
      bom: JSON.stringify([{ item: "PCB", spec: "Custom Alice Hotswap PCB" }, { item: "Switches", spec: "Lubed Boba U4T tactile" }, { item: "Keycaps", spec: "PBT Dye-Sub Dolch" }]),
      tools: JSON.stringify(["Soldering station", "Multimeter", "QMK Configurator"]),
      learnings: "Achieving correct matrix polling with split serial communication over TRRS required careful debounce tuning in firmware.",
      github: "https://github.com/razikuljoni",
      demo: "",
      featured: true,
      order: 1
    },
    {
      id: 2,
      slug: "raspberry-pi-homelab",
      title: "3-Node RPi 5 Silent Homelab Cluster",
      badge: "Active",
      timeframe: "1 Weekend",
      categoryKey: "homelab",
      category: "Infrastructure",
      icon: "server",
      summary: "Compact 3-node Raspberry Pi 5 cluster housed in a custom stacked 3D-printed enclosure running K3s lightweight Kubernetes.",
      image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80",
      highlights: JSON.stringify(["K3s multi-node control plane with MetalLB", "Custom 5V PWM fan controller tied to core temps", "NFS shared storage via USB3 SSD enclosure"]),
      bom: JSON.stringify([{ item: "Compute", spec: "3x Raspberry Pi 5 (8GB)" }, { item: "Storage", spec: "3x 500GB NVMe SSD over PCIe HAT" }, { item: "Power", spec: "Anker 100W USB-C GaN charger" }]),
      tools: JSON.stringify(["PrusaSlicer", "Ansible", "Kubectl"]),
      learnings: "Passive and active thermal management requires aggressive fan curves on Pi 5 under sustained build loads to prevent thermal throttling.",
      github: "https://github.com/razikuljoni",
      demo: "",
      featured: true,
      order: 2
    },
    {
      id: 3,
      slug: "esp32-co2-sentry",
      title: "ESP32 SCD40 Air Quality Sentry",
      badge: "Deployed",
      timeframe: "1 Weekend",
      categoryKey: "iot",
      category: "IoT & Sensors",
      icon: "cpu",
      summary: "Desk air quality monitor using an ESP32 microcontroller and Sensirion SCD40 photoacoustic CO2 sensor with e-ink display.",
      image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
      highlights: JSON.stringify(["Real-time CO2, temperature, and humidity logging", "MQTT publishing to Home Assistant over Wi-Fi", "Low-power E-ink display update cycle"]),
      bom: JSON.stringify([{ item: "MCU", spec: "ESP32-C3 SuperMini" }, { item: "Sensor", spec: "Sensirion SCD40 True CO2" }, { item: "Display", spec: "2.13\" Waveshare e-Paper" }]),
      tools: JSON.stringify(["PlatformIO", "C++", "Home Assistant"]),
      learnings: "SCD40 periodic background calibration needs to be accounted for when placing sensors near closed windows or direct breath paths.",
      github: "https://github.com/razikuljoni",
      demo: "",
      featured: true,
      order: 3
    }
  ];
});

// Reset all in-process loader caches — called after admin mutations so
// content changes (create/edit/delete) are visible immediately.
export function clearLoaderCaches() {
  for (const c of loaderCaches) c.clear();
}

export function slugify(name: string): string {
  return name.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}

export function projectUrl(p: { slug?: string | null; name: string }): string {
  return `/projects/${p.slug || slugify(p.name)}/`;
}

export function formatDate(s?: string | null, fallback = "Present"): string {
  if (!s) return fallback;
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function parseList(val: unknown): string[] {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  const str = String(val);
  try {
    const parsed = JSON.parse(str);
    if (Array.isArray(parsed)) return parsed;
  } catch {}
  // Fallback: pipe- or newline-separated plain text (admin-friendly input)
  return str.split(/\||\n/).map((l) => l.trim()).filter(Boolean);
}
