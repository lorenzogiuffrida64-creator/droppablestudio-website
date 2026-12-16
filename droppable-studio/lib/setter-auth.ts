/**
 * PIN gate for the setter link tool (/go). The PIN is SETTER_PIN; a correct
 * PIN sets an httpOnly cookie holding a hash of it, so changing the PIN in
 * Vercel logs every phone out.
 */
import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

export const GO_COOKIE = "ds_go";

export const setterPinSet = () => Boolean(process.env.SETTER_PIN);

export function pinToken() {
  return createHash("sha256").update(`droppable-go:${process.env.SETTER_PIN ?? ""}`).digest("hex");
}

export function pinOk(pin: unknown) {
  const real = process.env.SETTER_PIN;
  if (!real || typeof pin !== "string") return false;
  const a = Buffer.from(pin.trim());
  const b = Buffer.from(real);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function cookieOk(req: Request) {
  if (!setterPinSet()) return false;
  const m = (req.headers.get("cookie") ?? "").match(/(?:^|;\s*)ds_go=([a-f0-9]{64})/);
  if (!m) return false;
  const a = Buffer.from(m[1]);
  const b = Buffer.from(pinToken());
  return a.length === b.length && timingSafeEqual(a, b);
}
