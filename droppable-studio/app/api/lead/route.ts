/**
 * Partial-lead save from the inquiry form (components/InquiryForm.tsx).
 *
 * Called from the contact step onward, each time the visitor presses Next,
 * so a brief that is never sent still reaches the studio (the contact step
 * tells the visitor this happens). Never downgrades a lead already sent:
 * see upsert_partial_lead() in supabase/migrations/001_tracking.sql.
 */
import { after } from "next/server";
import { dbRpc } from "@/lib/db";
import { leadRow } from "@/lib/leads";
import { requestContext, str } from "@/lib/request-context";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const ctx = requestContext(req);
  if (ctx.bot) return new Response(null, { status: 204 });

  const raw = await req.text();
  if (raw.length > 64 * 1024) return new Response(null, { status: 413 });
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }

  const answers = (data.answers ?? {}) as Record<string, unknown>;
  if (typeof answers._gotcha === "string" && answers._gotcha.trim()) {
    return new Response(null, { status: 204 });
  }
  const email = str(answers["Email"], 200);
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return new Response(null, { status: 204 });
  }

  const row = {
    ...leadRow(answers, ctx),
    last_step: typeof data.step === "number" ? Math.round(data.step) : null,
    last_step_name: str(data.step_name, 120),
    steps_total: typeof data.total === "number" ? Math.round(data.total) : null,
  };
  after(() => dbRpc("upsert_partial_lead", { p: row }));
  return new Response(null, { status: 204 });
}
