/**
 * The setters who send the mentorship link to leads (droppablestudio.com/go).
 * Add a name here and redeploy; the name is stored with every link they make.
 * Access to /go is protected by SETTER_PIN (Vercel env var).
 */
export const SETTERS = ["Matteo Favoccia"] as const;

export const LEAD_SOURCES = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "instagram", label: "Instagram" },
  { id: "other", label: "Other" },
] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number]["id"];

/* short link codes: no 0/o/1/l so they can't be misread */
export const CODE_RE = /^[a-hjkmnp-z2-9]{7}$/;
