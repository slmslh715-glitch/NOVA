export type StatItem = { value: string; label: string };

export type Settings = {
  brandName: string;
  role: string;
  heroLeft: string;
  heroRight: string;
  tagline: string;
  availability: string;
  location: string;
  email: string;
  bio: string;
  socials: {
    github: string;
    linkedin: string;
    dribbble: string;
    x: string;
    instagram: string;
    facebook: string;
  };
  stats: StatItem[];
};

export const DEFAULT_SETTINGS: Settings = {
  brandName: "NOVA",
  role: "Design Engineer",
  heroLeft: "DESIGN",
  heroRight: "ENGINEER",
  tagline:
    "I turn product ideas into interfaces that feel alive — thoughtful UX, sharp visuals, and production-ready code.",
  availability: "Available for new projects",
  location: "Remote — working worldwide",
  email: "hello@nova.studio",
  bio: "I'm a product designer and front-end engineer working at the intersection of interaction design and code. For the past six years I've helped startups and studios turn rough ideas into interfaces people actually enjoy using — from the first sketch to the shipped product.\n\nMy approach is simple: strip away the noise, find the one idea that makes the product worth remembering, then obsess over the details until it feels effortless.",
  socials: {
    github: "https://github.com/",
    linkedin: "https://www.linkedin.com/",
    dribbble: "https://dribbble.com/",
    x: "",
    instagram: "",
    facebook: "",
  },
  stats: [
    { value: "24", label: "Projects shipped" },
    { value: "18", label: "Happy clients" },
    { value: "06", label: "Years crafting" },
    { value: "98", label: "Avg. Lighthouse" },
  ],
};

export function normalizeSettings(input: unknown): Settings {
  const raw = (input ?? {}) as Partial<Settings>;
  const socials = { ...DEFAULT_SETTINGS.socials, ...(raw.socials ?? {}) };
  const statsRaw = Array.isArray(raw.stats) ? raw.stats : DEFAULT_SETTINGS.stats;
  const stats = statsRaw
    .slice(0, 4)
    .map((s) => ({
      value: String((s as StatItem)?.value ?? "").slice(0, 12),
      label: String((s as StatItem)?.label ?? "").slice(0, 40),
    }))
    .filter((s) => s.value || s.label);
  while (stats.length < 4) {
    stats.push(DEFAULT_SETTINGS.stats[stats.length]);
  }

  const str = (value: unknown, fallback: string, max: number) =>
    typeof value === "string" ? value.trim().slice(0, max) || fallback : fallback;

  return {
    brandName: str(raw.brandName, DEFAULT_SETTINGS.brandName, 24).toUpperCase(),
    role: str(raw.role, DEFAULT_SETTINGS.role, 60),
    heroLeft: str(raw.heroLeft, DEFAULT_SETTINGS.heroLeft, 16).toUpperCase(),
    heroRight: str(raw.heroRight, DEFAULT_SETTINGS.heroRight, 16).toUpperCase(),
    tagline: str(raw.tagline, DEFAULT_SETTINGS.tagline, 320),
    availability: str(raw.availability, DEFAULT_SETTINGS.availability, 80),
    location: str(raw.location, DEFAULT_SETTINGS.location, 80),
    email: str(raw.email, DEFAULT_SETTINGS.email, 120),
    bio: str(raw.bio, DEFAULT_SETTINGS.bio, 2400),
    socials: {
      github: str(socials.github, "", 200),
      linkedin: str(socials.linkedin, "", 200),
      dribbble: str(socials.dribbble, "", 200),
      x: str(socials.x, "", 200),
      instagram: str(socials.instagram, "", 200),
      facebook: str(socials.facebook, "", 200),
    },
    stats,
  };
}
