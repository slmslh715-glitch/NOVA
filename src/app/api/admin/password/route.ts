import { changePassword, createSession, requireApiAdmin, verifyCurrentPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { firstIssue, passwordSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireApiAdmin(request);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = passwordSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }

  if (!verifyCurrentPassword(auth.user.id, parsed.data.current)) {
    return Response.json({ error: "Your current password is incorrect." }, { status: 400 });
  }

  changePassword(auth.user.id, parsed.data.next);
  // Sign out every other session, then issue a fresh one for this browser.
  getDb().prepare("DELETE FROM sessions WHERE user_id = ?").run(auth.user.id);
  await createSession(auth.user.id);
  return Response.json({ ok: true });
}
