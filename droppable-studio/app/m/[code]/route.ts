/**
 * Short link a setter sends: droppablestudio.com/m/<code> → /mentorship?l=<code>.
 * The code then travels in the URL through the whole funnel (public/ds.js),
 * so nothing is stored on the lead's device. Unknown codes still land on the
 * page, just without attribution.
 */
import { CODE_RE } from "@/config/setters";

export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const url = new URL("/mentorship", req.url);
  const c = code.toLowerCase();
  if (CODE_RE.test(c)) url.searchParams.set("l", c);
  return Response.redirect(url, 307);
}
