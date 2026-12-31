/**
 * The Droppable Secrets PDFs, read from a private Supabase Storage bucket so
 * they are not downloadable from the site or its public repo. Kept in memory
 * for 10 minutes: replacing a file in the bucket goes live without a deploy.
 */
import "server-only";

const BUCKET = "droppable-secrets";
const TTL = 10 * 60 * 1000;
const cache = new Map<string, { at: number; base64: string }>();

/** the PDF as base64, or null (logged) when it can't be read */
export async function secretPdf(file: string): Promise<string | null> {
  const hit = cache.get(file);
  if (hit && Date.now() - hit.at < TTL) return hit.base64;

  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    console.error("[secrets] SUPABASE_URL / SUPABASE_SECRET_KEY not set");
    return null;
  }
  try {
    const res = await fetch(`${url}/storage/v1/object/${BUCKET}/${file}`, {
      headers: { apikey: key },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.subarray(0, 5).toString() !== "%PDF-") throw new Error("not a PDF");
    const base64 = bytes.toString("base64");
    cache.set(file, { at: Date.now(), base64 });
    return base64;
  } catch (err) {
    console.error("[secrets] could not read", file, err);
    return hit?.base64 ?? null;
  }
}
