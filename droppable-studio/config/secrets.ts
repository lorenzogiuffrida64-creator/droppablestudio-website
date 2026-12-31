/**
 * Droppable Secrets for Brands (/droppable-secrets): the questions, the five
 * guides, and the rule that matches one to the other.
 *
 * The guides build on each other ("the order matters"), so the match follows
 * their order:
 *   1. Brand look not solved yet → Secret 1. The other four need it first.
 *   2. Otherwise the first Secret, in order, where they have a real problem.
 *   3. No problem, but something they haven't tried → the first of those.
 *   4. Everything solved → Secret 5, the last one.
 *
 * SECRETS is the one place for the numbers, names and PDF links. The welcome
 * email, the Loops event and the result screen all read it. The PDFs are
 * public files in public/secrets/; to change a guide, replace the file there.
 */
export type SecretNo = 1 | 2 | 3 | 4 | 5;

/* problem: it goes wrong · solved: nothing to fix · untried: no experience yet */
type State = "problem" | "solved" | "untried";

export type SecretOption = { label: string; state?: State; why?: string };
export type SecretQuestion = {
  id: string;
  q: string;
  /* the Secret this question checks; the first two only describe the brand */
  secret?: SecretNo;
  options: SecretOption[];
};

const PDF_BASE = "https://www.droppablestudio.com/secrets";

export const SECRETS: Record<SecretNo, { title: string; url: string }> = {
  1: { title: "Brand Look", url: `${PDF_BASE}/brand-look.pdf` },
  2: { title: "Consistent Characters", url: `${PDF_BASE}/consistent-characters.pdf` },
  3: { title: "Consistent Products", url: `${PDF_BASE}/consistent-products.pdf` },
  4: { title: "No AI-Slop", url: `${PDF_BASE}/no-ai-slop.pdf` },
  5: { title: "The Story", url: `${PDF_BASE}/the-story.pdf` },
};

export const SECRET_QUESTIONS: SecretQuestion[] = [
  {
    id: "maker",
    q: "Who makes your content today?",
    options: [
      { label: "Just me" },
      { label: "Someone on our team" },
      { label: "A freelancer or agency" },
      { label: "Nobody yet" },
    ],
  },
  {
    id: "usage",
    q: "How do you use AI for your content today?",
    options: [
      { label: "We don't use it yet" },
      { label: "We've tried it, but haven't posted anything" },
      { label: "We post AI images" },
      { label: "We post AI videos" },
      { label: "We run ads made with AI" },
    ],
  },
  {
    id: "look",
    secret: 1,
    q: "Do your AI images look like the same brand?",
    options: [
      {
        label: "No, every image looks different",
        state: "problem",
        why: "Every image looks different, so people can't tell it's all one brand. This guide shows you how to give every image the same look.",
      },
      {
        label: "Sometimes, but the colours, light or vibe change",
        state: "problem",
        why: "Your colours, light or vibe keep changing from one image to the next. This guide shows you how to lock them in.",
      },
      { label: "Yes, we use a mood board for every image", state: "solved" },
      {
        label: "We haven't made any yet",
        state: "untried",
        why: "You haven't made any AI images yet, so start with the look of your brand. This guide shows you how to set it before you make the first one.",
      },
    ],
  },
  {
    id: "person",
    secret: 2,
    q: "Does the same person stay the same in every shot?",
    options: [
      {
        label: "No, the face, hair or clothes change",
        state: "problem",
        why: "The person changes from shot to shot. This guide shows you how to keep the same face, hair and clothes every time.",
      },
      {
        label: "Mostly, but we have to fix it a lot",
        state: "problem",
        why: "You spend too much time fixing the person in your shots. This guide shows you how to get them right from the start.",
      },
      { label: "Yes, we use a character sheet", state: "solved" },
      {
        label: "We haven't tried yet",
        state: "untried",
        why: "Your brand look is in place. The next step is a person who stays the same in every shot, and this guide shows you how.",
      },
    ],
  },
  {
    id: "product",
    secret: 3,
    q: "Does your product look exactly like the real one?",
    options: [
      {
        label: "No, the label, logo or shape changes",
        state: "problem",
        why: "The AI changes your label, logo or shape. This guide shows you how to keep your product exactly as it is.",
      },
      {
        label: "Close, but the small details are wrong",
        state: "problem",
        why: "Your product is close, but the small details are wrong. This guide shows you how to get them right from every angle.",
      },
      { label: "Yes, from every angle", state: "solved" },
      {
        label: "We haven't tried yet",
        state: "untried",
        why: "You haven't put your product in an AI shot yet. This guide shows you how to do it without changing the label, logo or shape.",
      },
    ],
  },
  {
    id: "real",
    secret: 4,
    q: "Can people tell your videos are made with AI?",
    options: [
      {
        label: "Yes, straight away",
        state: "problem",
        why: "People can tell your videos are AI straight away. This guide shows you the five signs that give it away, and how to fix each one.",
      },
      {
        label: "Sometimes, the skin, light or movement looks off",
        state: "problem",
        why: "The skin, light or movement still looks off. This guide shows you how to direct every shot so it looks filmed.",
      },
      { label: "No, they look filmed", state: "solved" },
      {
        label: "We haven't made any yet",
        state: "untried",
        why: "You haven't made any AI videos yet. This guide shows you how to make them look filmed from the first one.",
      },
    ],
  },
  {
    id: "story",
    secret: 5,
    q: "Do people keep watching your videos?",
    options: [
      {
        label: "No, they leave in the first few seconds",
        state: "problem",
        why: "People leave in the first few seconds. This guide shows you how to give them a reason to stay.",
      },
      {
        label: "Some do, but the videos are mostly nice shots",
        state: "problem",
        why: "Your videos are mostly nice shots, and nice shots don't keep people watching. This guide shows you how to turn them into a story.",
      },
      {
        label: "Yes, every video tells a story",
        state: "solved",
        why: "You already have the basics covered. This guide gives you six questions to make your next story even stronger.",
      },
      {
        label: "We don't know, or haven't posted any yet",
        state: "untried",
        why: "You don't know yet if people keep watching. This guide shows you how to plan a video they'll want to finish.",
      },
    ],
  },
];

/** question id → index of the chosen option */
export type SecretAnswers = Record<string, number>;

export function answersComplete(a: SecretAnswers): boolean {
  return SECRET_QUESTIONS.every(
    (q) => Number.isInteger(a[q.id]) && a[q.id] >= 0 && a[q.id] < q.options.length,
  );
}

export type SecretMatch = { no: SecretNo; title: string; why: string; more: boolean };

export function matchSecret(a: SecretAnswers): SecretMatch {
  const checks = SECRET_QUESTIONS.flatMap((q) =>
    q.secret ? [{ no: q.secret, ...q.options[a[q.id]] }] : [],
  );
  const [look] = checks;
  const pick =
    (look.state !== "solved" ? look : undefined) ??
    checks.find((c) => c.state === "problem") ??
    checks.find((c) => c.state === "untried") ??
    checks[checks.length - 1];
  return {
    no: pick.no,
    title: SECRETS[pick.no].title,
    why: pick.why ?? "",
    /* they have another problem further down the order */
    more: checks.some((c) => c.no > pick.no && c.state === "problem"),
  };
}

export const ORDER_NOTE =
  "You have more than one thing to fix. Start with this one, because the others build on it.";
