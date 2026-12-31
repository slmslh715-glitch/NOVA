import { apiRoute } from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { getSettings, saveSettings } from "@/lib/queries";
import { normalizeSettings, type Settings } from "@/lib/settings";
import { isEmail, isHttpUrl } from "@/lib/utils";

export const runtime = "nodejs";

export const PATCH = apiRoute(async (request: Request) => {
  const auth = await requireApiAdmin(request);
  if (auth.error) return auth.error;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const current = await getSettings();
  const incomingSocials =
    typeof body.socials === "object" && body.socials !== null ? (body.socials as Record<string, unknown>) : {};
  const next = normalizeSettings({
    ...current,
    ...body,
    socials: { ...current.socials, ...incomingSocials },
    stats: Array.isArray(body.stats) ? body.stats : current.stats,
  });

  if (!isEmail(next.email)) {
    return Response.json({ error: "Enter a valid contact email address." }, { status: 400 });
  }
  const socialKeys: Array<keyof Settings["socials"]> = ["github", "linkedin", "dribbble", "x", "instagram", "facebook"];
  for (const key of socialKeys) {
    const value = next.socials[key];
    if (value && !isHttpUrl(value)) {
      return Response.json({ error: `The ${key} link must start with http:// or https://` }, { status: 400 });
    }
  }

  const saved = await saveSettings(next);
  return Response.json({ settings: saved });
});
