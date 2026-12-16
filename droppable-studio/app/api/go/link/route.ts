/**
 * Setter tool: make (or re-use) the short link for one lead.
 * POST { setter, source, name?, contact? } → { code, url, reused }
 *
 * The same WhatsApp number / @handle always gives back the same code, so a
 * lead who gets the link twice is still one lead (sent_count goes up).
 * Every call is counted as "the link was sent".
 */
import { randomInt } from "node:crypto";
import { dbInsert, dbReady, dbSelect, dbUpdate } from "@/lib/db";
import { cookieOk } from "@/lib/setter-auth";
import { str } from "@/lib/request-context";
import { LEAD_SOURCES, SETTERS, type LeadSource } from "@/config/setters";

export const runtime = "nodejs";

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const newCode = () => Array.from({ length: 7 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

/** WhatsApp → digits with country code; Instagram → @handle; else nothing */
function normContact(source: LeadSource, raw: unknown) {
  const s = str(raw, 120);
  if (!s) return undefined;
  if (source === "whatsapp") {
    const d = s.replace(/[^\d]/g, "").replace(/^00/, "");
    return d.length >= 8 && d.length <= 15 ? d : undefined;
  }
  if (source === "instagram") {
    const h = s.replace(/^.*instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, "").toLowerCase();
    return /^[a-z0-9._]{1,30}$/.test(h) ? `@${h}` : undefined;
  }
  return undefined;
}

type Row = { code: string; sent_count: number };

export async function POST(req: Request) {
  if (!cookieOk(req)) return Response.json({ error: "Sign in again" }, { status: 401 });
  if (!dbReady()) return Response.json({ error: "Database not configured" }, { status: 500 });

  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const setter = SETTERS.find((x) => x === b.setter);
  const source = LEAD_SOURCES.find((x) => x.id === b.source)?.id;
  if (!setter || !source) return Response.json({ error: "Pick your name and the channel" }, { status: 400 });

  const name = str(b.name, 80);
  const contact = normContact(source, b.contact);
  if (source === "whatsapp" && !contact)
    return Response.json({ error: "Enter the WhatsApp number with its country code, e.g. +1 212 555 0100" }, { status: 400 });
  if (source === "instagram" && !contact)
    return Response.json({ error: "Enter the Instagram @handle" }, { status: 400 });
  if (source === "other" && !name) return Response.json({ error: "Enter the lead's name" }, { status: 400 });

  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || new URL(req.url).origin;
  const now = new Date().toISOString();

  /* already sent to this contact → same code */
  if (contact) {
    const found = await dbSelect<Row[]>(
      `lead_links?select=code,sent_count&contact=eq.${encodeURIComponent(contact)}&limit=1`,
    );
    if (found?.[0]) {
      const { code, sent_count } = found[0];
      await dbUpdate("lead_links", `code=eq.${code}`, {
        sent_count: sent_count + 1,
        last_sent_at: now,
        ...(name ? { lead_name: name } : {}),
      });
      return Response.json({ code, url: `${origin}/m/${code}`, reused: true });
    }
  }

  for (let i = 0; i < 4; i++) {
    const code = newCode();
    const ok = await dbInsert("lead_links", {
      code, setter, source, lead_name: name ?? null, contact: contact ?? null,
      created_at: now, last_sent_at: now,
    });
    if (ok) return Response.json({ code, url: `${origin}/m/${code}`, reused: false });
  }
  return Response.json({ error: "Could not save the link, try again" }, { status: 502 });
}
