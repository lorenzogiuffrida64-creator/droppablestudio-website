/* CSV of every lead in the period (sent + unfinished). Password-gated by proxy.ts. */
import { getAudit } from "@/lib/audit";

export const runtime = "nodejs";

const COLS = [
  "created_at", "status", "type", "name", "email", "phone", "company", "website",
  "social", "industry", "urgency", "start", "call_at", "last_step", "source", "country",
] as const;

const cell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  /* no formula injection when opened in Excel / Sheets */
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const period = q.get("p") === "month" ? "month" : "week";
  const offset = Math.max(0, Math.min(60, parseInt(q.get("o") ?? "0", 10) || 0));
  const audit = await getAudit(period, offset);
  if (!audit) return new Response("Database not available", { status: 503 });

  const lines = [
    COLS.join(","),
    ...audit.current.leads.map((l) => COLS.map((c) => cell(l[c])).join(",")),
  ];
  const day = audit.current.from.slice(0, 10);
  return new Response("﻿" + lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="droppable-leads-${period}-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
