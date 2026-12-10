/**
 * The Vault (/vault): every free guide from the Instagram ManyChat keywords.
 *
 * ManyChat's last message sends two links:
 *   droppablestudio.com/vault?g=KEYWORD  → that guide first, plus the library
 *   droppablestudio.com/vault            → the whole library
 * The email goes to Kit through /api/vault (KIT_API_KEY, KIT_FORM_ID).
 *
 * To add a guide: one entry at the TOP of VAULT_GUIDES.
 *   keyword  same word as the ManyChat comment keyword, lowercase
 *   url      where the guide lives (Drive/Notion/PDF), viewable with the link
 *   image    4:5 cover in /public (or a full URL)
 *   date     YYYY-MM-DD; guides newer than NEW_DAYS get a "New" badge
 *   tagId    optional Kit tag id, to see which reel brought each subscriber
 *
 * PLACEHOLDER entries below must be replaced with the real guides.
 */
export type VaultGuide = {
  keyword: string;
  title: string;
  category: string;
  url: string;
  image: string;
  date: string;
  tagId?: string;
};

export const NEW_DAYS = 14;

export const VAULT_GUIDES: VaultGuide[] = [
  { keyword: "cinema", title: "Cinematic AI shots, start to finish", category: "Video", url: "https://example.com/PLACEHOLDER-cinema", image: "/posters/reel-cold-culture.jpg", date: "2026-12-05" },
  { keyword: "soul", title: "Consistent characters, every frame", category: "Images", url: "https://example.com/PLACEHOLDER-soul", image: "/posters/artistic.jpg", date: "2026-11-28" },
  { keyword: "seedance", title: "The Seedance prompt framework", category: "Video", url: "https://example.com/PLACEHOLDER-seedance", image: "/posters/reel-dji.jpg", date: "2026-11-20" },
  { keyword: "fashion", title: "AI fashion editorials", category: "Images", url: "https://example.com/PLACEHOLDER-fashion", image: "/posters/vemueclo.jpg", date: "2026-11-10" },
  { keyword: "edit", title: "Kinetic editing in DaVinci", category: "Editing", url: "https://example.com/PLACEHOLDER-edit", image: "/posters/nike.jpg", date: "2026-10-30" },
  { keyword: "brand", title: "A brand kit, built with AI", category: "Branding", url: "https://example.com/PLACEHOLDER-brand", image: "/posters/rolex.jpg", date: "2026-10-18" },
];

export function findGuide(keyword: string | undefined | null) {
  const k = (keyword ?? "").toLowerCase().trim();
  return k ? VAULT_GUIDES.find((g) => g.keyword === k) : undefined;
}
