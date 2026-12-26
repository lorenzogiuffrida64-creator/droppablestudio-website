/**
 * /services. The five lines follow the kinds of films in config/films.ts; the
 * promises repeat what config/faq.ts and the home page already say. Do not add
 * a number, price or guarantee here that is not already on the site.
 */
export const SERVICES: { title: string; body: string; tags: string[]; film: string }[] = [
  {
    title: "Brand campaigns",
    body: "One idea, art-directed from concept to final cut, in worlds no location scout could book.",
    tags: ["Concept", "Art direction", "Sound", "Edit"],
    film: "gucci",
  },
  {
    title: "Fashion films",
    body: "Your collection worn, moving and lit like a real set. No casting and no studio to book.",
    tags: ["Fashion", "Streetwear", "Outerwear"],
    film: "reel-0507",
  },
  {
    title: "Product commercials",
    body: "Built from your real packshots, so labels, colours and textures stay true to the product.",
    tags: ["Skincare", "Watches", "Tech"],
    film: "rolex",
  },
  {
    title: "Music visuals",
    body: "A visual world for a release, with one look that holds from the first frame to the last.",
    tags: ["Artists", "Releases"],
    film: "reel-0516",
  },
  {
    title: "Hook variations",
    body: "New openings from a single master, so the same campaign can win the feed again.",
    tags: ["Paid social", "Testing"],
    film: "reel-v2",
  },
];

export const HOW: { title: string; body: string }[] = [
  { title: "Brief", body: "One call to brief us. We come back with a fixed price, agreed before we start." },
  { title: "Direction", body: "You sign off on the direction before we render a single frame." },
  { title: "First cut", body: "You review the cut before delivery. Revisions are part of the process." },
  { title: "Delivery", body: "72 hours from an approved brief for a standard campaign. You own every final asset." },
];
