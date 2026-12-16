/**
 * Setter tool sign-in: POST { pin }. A correct PIN sets the ds_go cookie
 * (httpOnly) and ds_internal=1, which marks the setter's phone as a team
 * device so his own clicks on the links never count as lead visits.
 */
import { GO_COOKIE, pinOk, pinToken } from "@/lib/setter-auth";

export const runtime = "nodejs";

const YEAR = 400 * 24 * 3600;

export async function POST(req: Request) {
  let pin: unknown;
  try {
    pin = (await req.json())?.pin;
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  if (!pinOk(pin)) {
    await new Promise((r) => setTimeout(r, 800)); // slows down guessing
    return Response.json({ ok: false }, { status: 401 });
  }
  const secure = new URL(req.url).protocol === "https:" ? "; Secure" : "";
  const headers = new Headers({ "Content-Type": "application/json" });
  headers.append("Set-Cookie", `${GO_COOKIE}=${pinToken()}; Max-Age=${YEAR}; Path=/; HttpOnly; SameSite=Lax${secure}`);
  headers.append("Set-Cookie", `ds_internal=1; Max-Age=${YEAR}; Path=/; SameSite=Lax${secure}`);
  return new Response(JSON.stringify({ ok: true }), { headers });
}
