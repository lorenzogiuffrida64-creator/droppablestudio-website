/**
 * The mentorship funnel (/mentorship → /apply → /book → /confirmed).
 * All copy and every video slot live here, so the pages stay layout-only.
 *
 * VIDEOS: each slot is { label, src?, poster? }. While `src` is empty the page
 * shows a branded placeholder with the label; set `src` (a path under /public,
 * e.g. "/mentorship/vsl.mp4") and the real video takes its place.
 *
 * Text in [SQUARE BRACKETS] is a fact still to be filled in before launch.
 */

export type VideoSlot = {
  label: string; // what goes here — shown on the placeholder, used as the aria-label
  src?: string;
  poster?: string;
  srcSet?: string; // photos only: responsive sources
  wistia?: string; // Wistia media id (the 10 characters after /medias/)
};

/* ---------- landing (/mentorship) ---------- */

export const HERO = {
  eyebrow: "For AI creatives who can make the work but can't sell it",
  headline: "Build your AI creative agency inside a working studio. On\u00a0day\u00a090,",
  accent: "we hand you a client.",
  sub: "Watch how Lorenzo and Matteo train you inside the studio, then put a paying client in your hands.",
  video: { label: "Intro film · Lorenzo to camera", wistia: "5zpsj7oc1m", poster: "/thumbnails/intro-film.jpg" } as VideoSlot,
  cta: "Apply now",
};

export const DAYS = [
  {
    when: "Days 1–30",
    title: "Direct",
    body: "Lorenzo rebuilds your craft around what brands buy: studio workflow, spec campaigns, agency positioning.",
  },
  {
    when: "Days 31–60",
    title: "Sell",
    body: "Matteo installs the sales side: outreach, pricing, proposals, and reviews of your recorded sales calls.",
  },
  {
    when: "Days 61–90",
    title: "Get handed a client",
    body: "You work a live brief with the studio. On day 90 we personally introduce you to a paying client.",
  },
] as const;

export const RECEIPTS: { video: VideoSlot; title: string }[] = [
  {
    video: { label: "Student story · Futuria Visual", wistia: "lyy8394ice", poster: "/thumbnails/futuria-visual-story.jpg" },
    title:
      "How Futuria Visual's owners, Raffaele & Guido went from 0 to €3.8k cash collected",
  },
  // Hidden for now, restore when the videos exist:
  // { video: { label: "Studio case · campaign + what the brand paid" }, title: "[Campaign headline, with the client's sign-off]" },
  // { video: { label: "Student story · handed a client" }, title: "[How NAME got placed on a live Droppable brief]" },
];

/* PROOF WALL: screenshots that scroll in rows (landing + booking-confirmed).
 * Images live in /public/mentorship/proof/ as resized WebP (originals in
 * "screenshots proof/" beside the repo). `w`/`h` are the WebP's pixel size;
 * `bg` is the screenshot's own background, used to pad very wide strips.
 * `landing: true` marks the best half, the ones /mentorship shows; the
 * confirmed page shows them all. Keep the order: it mixes money and chats
 * across rows. Tiles without `src` only show as placeholders in `next dev`. */
export type ProofShot = {
  kind: "Payment" | "Invoice" | "WhatsApp" | "Discord" | "Community" | "Member progress" | "Quick win";
  alt: string; // what it shows, for screen readers: "Stripe payout, €2,400 from a brand"
  src?: string;
  w?: number;
  h?: number;
  bg?: string;
  landing?: boolean;
};

const P = "/mentorship/proof/";
const WHITE = "#ffffff";
const PHONE = "#1c1c1e";
const STRIPE_APP = "#141720";

export const PROOF_WALL: ProofShot[] = [
  { kind: "Payment", alt: "Stripe: US$2,500 payment succeeded", src: P + "stripe-2500-usd.webp", w: 1113, h: 440, bg: WHITE, landing: true },
  { kind: "Payment", alt: "Stripe dashboard: €10,836.81 payment volume", src: P + "stripe-payment-volume.webp", w: 770, h: 440, bg: WHITE, landing: true },
  { kind: "Quick win", alt: "Member message: two months into the mentorship, closed my first 2 clients and made almost $2k", src: P + "member-first-2-clients.webp", w: 1760, h: 283, bg: WHITE, landing: true },
  { kind: "WhatsApp", alt: "WhatsApp: the SOPs are clear, well organised and super thorough", src: P + "whatsapp-sops.webp", w: 1278, h: 110, bg: "#0a0a0a" },
  { kind: "Community", alt: "Raffaele: a month in the community, the improvements I've been getting lately are insane", src: P + "member-raffaele.webp", w: 1760, h: 428, bg: WHITE, landing: true },
  { kind: "Payment", alt: "Stripe: US$1,250 payment succeeded, December", src: P + "stripe-1250-usd-dec.webp", w: 1113, h: 440, bg: WHITE },
  { kind: "Payment", alt: "Bank: €2,237 Stripe payout to Droppable Studio", src: P + "payout-2237-eur.webp", w: 330, h: 502, bg: PHONE, landing: true },
  { kind: "Payment", alt: "Stripe dashboard: €8.28k accepted volume", src: P + "stripe-volume.webp", w: 1196, h: 204, bg: WHITE, landing: true },
  { kind: "Payment", alt: "Stripe app: client payments from $350 to $1,000, December", src: P + "stripe-mobile-december.webp", w: 330, h: 715, bg: STRIPE_APP },
  { kind: "Member progress", alt: "Member feedback after a one-hour session: I now feel fully equipped to go all-in", src: P + "member-session-feedback.webp", w: 394, h: 440, bg: "#26292e", landing: true },
  { kind: "WhatsApp", alt: "WhatsApp: let's see what the client says. I'm hungry, I'm gonna give it everything", src: P + "whatsapp-client-work.webp", w: 1336, h: 210, bg: "#0a0a0a", landing: true },
  { kind: "Community", alt: "Alexa: it was nice to see the successes of other students, it gives hope", src: P + "member-alexa.webp", w: 1760, h: 192, bg: WHITE },
  { kind: "Invoice", alt: "Bank: US$2,050 received from InVideo across two invoices", src: P + "invoice-invideo-total.webp", w: 330, h: 504, bg: PHONE, landing: true },
  { kind: "Payment", alt: "Stripe: four €500 subscription payments", src: P + "stripe-subscriptions.webp", w: 1760, h: 314, bg: WHITE, landing: true },
  { kind: "Payment", alt: "Stripe: €1,200 payment succeeded", src: P + "stripe-1200-eur.webp", w: 1113, h: 440, bg: WHITE },
  { kind: "WhatsApp", alt: "WhatsApp: I'm genuinely happy to be building all of this with you", src: P + "whatsapp-building-together.webp", w: 1336, h: 220, bg: "#101010", landing: true },
  { kind: "Payment", alt: "Bank: Whop payouts, €1,027 received in total", src: P + "payout-whop.webp", w: 330, h: 665, bg: PHONE },
  { kind: "Payment", alt: "Stripe app: client payments from $250 to $700, January", src: P + "stripe-mobile-january.webp", w: 330, h: 530, bg: STRIPE_APP },
  { kind: "Payment", alt: "Bank: €1,096 Stripe payout to Droppable Studio", src: P + "payout-1096-eur.webp", w: 330, h: 478, bg: PHONE, landing: true },
  { kind: "Invoice", alt: "Bank: US$1,025 paid by InVideo, invoice INV-2026-002", src: P + "invoice-invideo-1025.webp", w: 330, h: 543, bg: PHONE },
  { kind: "Payment", alt: "Stripe: US$1,250 payment succeeded, October", src: P + "stripe-1250-usd-oct.webp", w: 1113, h: 440, bg: WHITE },
  { kind: "Payment", alt: "Stripe app: client payments of $412.50 and $1,500, March", src: P + "stripe-mobile-march.webp", w: 330, h: 513, bg: STRIPE_APP },
  { kind: "Payment", alt: "Stripe app: client payments from $100 to $1,000, March", src: P + "stripe-mobile-march-2.webp", w: 330, h: 672, bg: STRIPE_APP },
];

export const FIT = {
  yes: [
    "You already make AI visuals or video people compliment, and almost nobody pays for",
    "You've done a few cheap jobs and know you're underpricing",
    "Your outreach gets no replies and your calls end in “I'll think about it”",
    "You want to run an agency, not sell one-off clips",
  ],
  no: [
    "You've never opened an AI tool. Start in the Droppable Skool instead",
    "You want the client without the 90 days of work before it",
    "You won't post, send outreach or record your sales calls for review",
    "You're after prompts and presets, not a business",
  ],
};

export const STORY = {
  photo: {
    label: "Lorenzo, Droppable Studio founder, working on his laptop outdoors at sunset",
    src: "/mentorship/lorenzo-1400.webp",
    srcSet: "/mentorship/lorenzo-800.webp 800w, /mentorship/lorenzo-1400.webp 1400w",
  } as VideoSlot,
  title: "Fail leads to success.",
  paras: [
    "I started working at 16 and was soon making $2k a month, but I understood the bigger potential of online business. I opened several faceless TikTok and YouTube pages, gained over 80k followers and 40+ million views, and sold digital products. But I was making $1–2/mo, because I had no structure and no idea how to sell. Then my fitness coaching page failed. After that I jumped into UGC content creation, and that's where I became a master of content, virality and communication. But I knew it wasn't fulfilling for me, so I asked myself:",
    "I found the answer in AI content. I started posting AI work on a page with zero followers, just because I liked it. Five months later: 10k followers and my first small clients, but still a freelancer, with the same problem: no structure. Then I met Matteo, a master at teaching, implementing systems and selling AI services. Now I do the same work, but it sells at $2k to $7k a campaign. I went from being just an artist to being a real business owner.",
    "That gap, from artist to agency, is the one you're standing in. This closes it.",
  ],
  quote: "What do I truly love doing? What would I do for hours, for nothing back?",
};

export const COMMITMENT = {
  lead: "Not a lead list. Not a job board. A real brand with a real budget, introduced by us, with our name next to yours.",
  yourSide: [
    "Show up to the calls",
    "Ship the portfolio work to the studio's standard",
    "Run the outreach and posting plan",
    "Submit your recorded sales calls for review",
  ],
  promise: "Do that, and on day 90 we introduce you to a client for a paid project.",
  fine: "A service commitment, not an income promise. What you earn after the introduction depends on the work you deliver.",
};

export const FORK = [
  {
    tag: "Place 1",
    title: "Exactly where you are now",
    body: "Better visuals, the same empty inbox. Another quote sent and ignored.",
  },
  {
    tag: "Place 2",
    title: "Delivering for a client we handed you",
    body: "A positioned agency, a sales process, and a paid brief on your desk.",
  },
] as const;

export const DISCLAIMER =
  "Results are not typical and vary with individual effort, experience and market conditions. Nothing on this page is a guarantee of income. The client introduction is subject to the programme terms.";

/* ---------- application (/mentorship/apply) ---------- */

export type Question = {
  name: string;
  title: string;
  help?: string;
  options: string[];
  required?: boolean;
};

export const QUESTIONS: Question[] = [
  {
    name: "Stage",
    title: "Where are you right now?",
    options: [
      "I make AI visuals but have never been paid for them",
      "I've done a few small paid jobs",
      "I have clients but can't get past low prices",
      "I earn from another creative or marketing skill and want to add AI",
      "I haven't started with AI tools yet",
    ],
  },
  {
    name: "Monthly income",
    title: "What do you earn from AI creative work in a typical month?",
    options: ["Nothing yet", "Under $500", "$500 to $2,000", "Over $2,000"],
  },
  {
    name: "Investment",
    title:
      "If it's the right fit, are you in a position to invest around $3k over 3 months?",
    options: ["Yes", "Yes, with a payment plan", "Not right now"],
    required: true,
  },
  {
    name: "Start",
    title: "If you're accepted, how soon could you start?",
    options: ["This week", "Within two weeks", "Within 30 days", "I'm just researching"],
    required: true,
  },
  {
    name: "Hours per week",
    title: "How many hours a week can you commit for the next 90 days?",
    options: ["Under 5", "5 to 10", "10 to 20", "20 or more"],
  },
];

export const BOTTLENECK = {
  name: "Bottleneck",
  title: "What's stopping you from signing clients today?",
  help: "Outreach, pricing, sales calls, positioning, confidence. Be specific.",
};

export const DECISION: Question = {
  name: "Decision",
  title: "If we're a fit, does anyone else need to agree before you invest?",
  help: "A partner, parent or co-founder. If yes, bring them to the call.",
  options: [
    "No, it's my decision",
    "Yes, and they can join the call",
    "Yes, and they can't join the call",
  ],
};

/* ---------- booking (/mentorship/book) ---------- */

/* The 45-min mentorship call. Leave empty to show a placeholder; paste the
   Calendly event URL (e.g. "https://calendly.com/droppablestudio/mentorship")
   to embed it. Booking a slot sends the visitor to /mentorship/confirmed. */
export const BOOKING_URL: string =
  "https://calendly.com/droppablestudio/1-1-strategycall?hide_event_type_details=1&hide_gdpr_banner=1";

/* ---------- confirmation (/mentorship/confirmed) ---------- */

/* the Urgency video — Lorenzo alone, ~3 min: why this call should happen now */
export const CONFIRM_VIDEO: VideoSlot = {
  label: "Urgency video · Lorenzo · 2 min",
  wistia: "l2yhyq1hwl", poster: "/thumbnails/urgency-video.jpg",
};

export const TOPICS: { video: VideoSlot; title: string; body: string }[] = [
  {
    video: { label: "FAQ 1 · What happens on the call", wistia: "elb7ywgobj", poster: "/thumbnails/faq-1-what-happens-on-the-call.jpg" },
    title: "What happens on the call",
    body: "How the 45 minutes go, who you'll speak with, and what we decide together.",
  },
  {
    video: { label: "FAQ 2 · Not experienced enough", wistia: "oc9yf5vwpo", poster: "/thumbnails/faq-2-not-experienced-enough.jpg" },
    title: "\u201cI'm not experienced enough\u201d",
    body: "Why you don't need a background in AI, editing or sales to start.",
  },
  {
    video: { label: "FAQ 3 · How fast can you earn", wistia: "ymw6pwchu8", poster: "/thumbnails/faq-3-how-fast-can-you-earn.jpg" },
    title: "How fast can you earn",
    body: "A realistic timeline from day one to your first paid project.",
  },
  {
    video: { label: "FAQ 4 · Skills you will learn", wistia: "qyoskg0qtv", poster: "/thumbnails/faq-4-skills-you-will-learn.jpg" },
    title: "The skills you'll learn",
    body: "What you'll be able to make, pitch and deliver by the end.",
  },
  {
    video: { label: "FAQ 5 · What client placement means", wistia: "slo8jq7nnb", poster: "/thumbnails/faq-5-what-client-placement-means.jpg" },
    title: "What client placement means",
    body: "What we mean when we say we hand you a real paying client.",
  },
  {
    video: { label: "FAQ 6 · What to prepare", wistia: "2pei1v4uwe", poster: "/thumbnails/faq-6-what-to-prepare.jpg" },
    title: "What to prepare for the call",
    body: "The few things to have ready so the call is worth your time.",
  },
];

export const RESULTS: { tag: string; video: VideoSlot; body: string }[] = [
  {
    tag: "Student story",
    video: { label: "Student story · Futuria Visual", wistia: "lyy8394ice", poster: "/thumbnails/futuria-visual-story.jpg" },
    body: "How Futuria Visual's owners, Raffaele & Guido went from 0 to €3.8k cash collected",
  },
  // Hidden for now, restore when the interviews exist:
  // { tag: "The big win", video: { label: "Interview · best student result" }, body: "[NAME, starting point, result, timeframe]" },
  // { tag: "The typical result", video: { label: "Interview · an average student" }, body: "[NAME, starting point, result, timeframe]" },
  // { tag: "When it went slower", video: { label: "Interview · a student who took longer" }, body: "[NAME, what happened, what they still got from it]" },
];

/* "Check us yourself" (the refund block is dropped for now) */
export const PROOF = [
  { title: "New clients", body: "[Client logos, with their sign-off]" },
  { title: "Public reviews", body: "[Link to where students post unprompted]" },
] as const;

/* the checklist at the top of /confirmed — four steps, each with "Mark done" */
export const CONFIRM_STEPS = {
  watch: {
    title: "Watch this video",
    body: "A short message from Lorenzo. 2 minutes.",
  },
  accept: {
    title: "Confirm your call in your calendar",
    body: "Open your inbox or Google Calendar and hit Yes on the invite to lock your slot.",
    shot: { src: "/thank-you-confirmation/assets/accept-invite.png", w: 1920, h: 618, alt: "Calendar invite with the Yes button circled" },
  },
  save: {
    title: "Save this number. We'll call you.",
    body: "It may show as an unknown number. It's us. If you miss it, we'll text you.",
  },
  story: {
    title: "Watch this before the call",
    body: "How Futuria Visual went from 0 to €3.8k cash collected",
    video: { label: "Student story · Futuria Visual", wistia: "lyy8394ice", poster: "/thumbnails/futuria-visual-story.jpg" } as VideoSlot,
  },
};

/* who calls the lead: shown in step 3 of the /confirmed checklist */
export const CALLER = {
  name: "Matteo Favoccia",
  role: "Partner & setter Droppablestudio",
  phone: "+353 83 898 1822",
  saveAs: "Matteo Favoccia Droppable",
  whatsapp: { src: "/mentorship/matteo-whatsapp.webp", w: 908, h: 628, alt: "Matteo Favoccia's WhatsApp profile, +353 83 898 1822" },
};

/* "Proof we're who we say we are": deals Lorenzo and Matteo closed themselves.
   Small / average / big, with the full numbers. Set `shot.src` to the
   screenshot (invoice, Stripe, bank) and `amount` to the real figure. */
export const STUDIO_PROOF: { tag: string; amount: string; what: string; shot: VideoSlot; hi?: boolean }[] = [
  { tag: "Small deal", amount: "[€X,XXX]", what: "[Single video · client type]", shot: { label: "Screenshot · small deal" } },
  { tag: "Average deal", amount: "[€X,XXX]", what: "[Campaign · client type]", shot: { label: "Screenshot · average deal" }, hi: true },
  { tag: "Big deal", amount: "[€XX,XXX]", what: "[Retainer · client type]", shot: { label: "Screenshot · big deal" } },
];

/* client case studies: ~3–5 min each, direct, like Ivano's Airbnb example:
   why the client came, what they wanted, what they paid, what we delivered */
export const CASE_STUDIES: { video: VideoSlot; title: string }[] = [1, 2, 3].map((n) => ({
  video: { label: `Client case study ${n} · 3–5 min` },
  title: `[How CLIENT ${n} got WHAT, for €X,XXX]`,
}));

export const HOW_IT_WORKS = [
  {
    k: "What you do",
    v: "The calls, the portfolio work, the outreach plan and your recorded sales calls, for 90 days.",
  },
  {
    k: "What we do",
    v: "On day 90, introduce you to a brand for a paid project.",
  },
  {
    k: "Why we can",
    v: "The studio sells campaigns to brands every month. [HOW HANDOVER CLIENTS ARE SOURCED]",
  },
  {
    k: "If we can't deliver on time",
    v: "[WHAT HAPPENS, written into your agreement]",
  },
] as const;

export const BEFORE_CALL = [
  {
    title: "Watch the videos above",
    body: "Cost and the handover first. Bring whatever is still unclear.",
  },
  {
    title: "Send your three best pieces",
    body: "Reply to the confirmation email with links. Lorenzo reviews them first.",
  },
  {
    title: "Bring your decision-maker",
    body: "If a partner or parent has a say, have them on the call.",
  },
] as const;
