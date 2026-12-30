import type { Settings } from "@/lib/settings";

export const SOCIAL_META: Array<{ key: keyof Settings["socials"]; label: string; code: string }> = [
  { key: "github", label: "GitHub", code: "GH" },
  { key: "linkedin", label: "LinkedIn", code: "IN" },
  { key: "dribbble", label: "Dribbble", code: "DR" },
  { key: "x", label: "X", code: "X" },
  { key: "instagram", label: "Instagram", code: "IG" },
  { key: "facebook", label: "Facebook", code: "FB" },
];

export function activeSocials(settings: Settings) {
  return SOCIAL_META.filter((s) => settings.socials[s.key]);
}
