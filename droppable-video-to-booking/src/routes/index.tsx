import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Brand, Eyebrow, Placeholder, h2 } from "@/components/funnel";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Droppable Studio — Build your AI creative agency" },
      { name: "description", content: "Build your AI creative agency inside a working studio. On day 90, we personally hand you a client." },
      { property: "og:title", content: "Droppable Studio — Build your AI creative agency" },
      { property: "og:description", content: "Build your AI creative agency inside a working studio. On day 90, we personally hand you a client." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const band = "border-y border-border bg-card";
const h3 = "m-0 font-display font-bold text-heading";
const tag = "font-display text-[13px] font-semibold tracking-[0.14em]";

function SectionHead({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className={h2}>{title}</h2>
      {children}
    </div>
  );
}

function Panel({ hi, className = "", children }: { hi?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={`rounded-[14px] border ${hi ? "border-primary bg-highlight" : "border-border bg-card"} ${className}`}>
      {children}
    </div>
  );
}

const ApplyCta = () => (
  <a className="cta" href="#apply">
    Apply for Droppable Studio
  </a>
);

function Index() {
  return (
    <div>
      <header className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-4 px-6 py-[22px]">
        <Brand />
        <a
          href="#apply"
          className="rounded-lg border border-border-strong px-[22px] py-3 font-display text-sm font-semibold uppercase tracking-[0.08em] text-heading no-underline hover:text-heading"
        >
          Apply
        </a>
      </header>

      <section id="top" className="mx-auto flex max-w-[980px] flex-col items-center gap-[22px] px-6 pt-10 pb-[72px] text-center">
        <Eyebrow>For AI creatives who can make the work but can't sell it</Eyebrow>
        <h1 className="m-0 font-display text-[clamp(34px,5vw,58px)] font-bold leading-[1.08] text-heading">
          Build Your AI Creative Agency Inside a Working Studio.{" "}
          <span className="text-link">On Day 90, We Personally Hand You a Client.</span>
        </h1>
        <p className="m-0 max-w-[680px] text-[19px]">
          Watch how Lorenzo and Matteo train you inside the studio, then put a paying client in your hands.
        </p>
        <div className="flex aspect-video w-full max-w-[860px] flex-col items-center justify-center gap-3.5 rounded-2xl border border-border bg-card">
          <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true" className="text-heading">
            <circle cx="36" cy="36" r="35" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M29 23 L51 36 L29 49 Z" fill="currentColor" />
          </svg>
          <div className="font-display text-sm font-medium uppercase tracking-[0.12em] text-heading">
            [VSL — Lorenzo to camera, 8 to 12 min]
          </div>
        </div>
        <ApplyCta />
      </section>

      <section id="apply" className={band}>
        <div className="mx-auto flex max-w-[860px] flex-col items-center gap-[18px] px-6 py-16 text-center">
          <h2 className="m-0 font-display text-[clamp(28px,3.6vw,40px)] font-bold leading-[1.15] text-heading">
            Apply for Droppable Studio
          </h2>
          <p className="m-0 max-w-[620px]">Two minutes. It makes sure the call is worth both of our time.</p>
          <Link className="cta" to="/apply">
            Start My Application
          </Link>
        </div>
      </section>

      <section className="mx-auto flex max-w-[1120px] flex-col gap-9 px-6 py-[88px]">
        <SectionHead eyebrow="The 90 days" title="Direct. Sell. Get Handed a Client." />
        <div className="flex flex-wrap gap-5">
          {[
            ["DAYS 1–30", "Direct", "Lorenzo rebuilds your craft around what brands buy: studio workflow, spec campaigns, agency positioning.", false],
            ["DAYS 31–60", "Sell", "Matteo installs the sales side: outreach, pricing, proposals, and review of your recorded sales calls.", false],
            ["DAYS 61–90", "Get handed a client", "You work a live brief with the studio. On day 90 we personally introduce you to a paying client.", true],
          ].map(([d, t, p, hi]) => (
            <Panel key={String(d)} hi={Boolean(hi)} className="flex flex-[1_1_300px] flex-col gap-3 p-[30px]">
              <div className={`${tag} ${hi ? "text-link" : "text-muted-foreground"}`}>{d}</div>
              <h3 className={`${h3} text-[26px]`}>{t}</h3>
              <p className="m-0 text-base">{p}</p>
            </Panel>
          ))}
        </div>
      </section>

      <section className={band}>
        <div className="mx-auto flex max-w-[1120px] flex-col gap-8 px-6 py-[88px]">
          <SectionHead eyebrow="The receipts" title="We Can Hand You Clients Because We Have Them." />
          <div className="flex flex-wrap gap-3.5">
            {[1, 2, 3, 4].map((n) => (
              <Placeholder key={n} className="h-[84px] flex-[1_1_180px] rounded-[10px] bg-transparent">
                [CLIENT LOGO {n}]
              </Placeholder>
            ))}
          </div>
          <div className="flex flex-wrap gap-5">
            {[
              ["[STUDIO CASE REEL — campaign + what the brand paid]", "[Campaign headline, with the client's sign-off]"],
              ['[STUDENT STORY 1 — "first client" case study]', "[How NAME went from STARTING POINT to first paid campaign]"],
              ['[STUDENT STORY 2 — "handed a client" case study]', "[How NAME got placed on a live Droppable brief]"],
            ].map(([v, t]) => (
              <div key={v} className="flex flex-[1_1_320px] flex-col gap-3">
                <Placeholder className="aspect-video rounded-[14px] bg-background">{v}</Placeholder>
                <h3 className="m-0 font-display text-[19px] font-semibold text-heading">{t}</h3>
              </div>
            ))}
          </div>
          <p className="m-0 text-center text-sm text-muted-foreground">
            Student results are real examples of what's possible with the process, not guarantees of what will happen. Outcomes depend on individual effort.
          </p>
          <div className="text-center">
            <ApplyCta />
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-[1120px] flex-col gap-8 px-6 py-[88px]">
        <SectionHead eyebrow="Is this actually for you?" title="Droppable Studio Is Selective For a Reason">
          <p className="m-0 max-w-[700px]">We put our name on every creative we introduce to a brand.</p>
        </SectionHead>
        <div className="flex flex-wrap gap-5">
          <Panel hi className="flex-[1_1_380px] p-8">
            <h3 className={`${h3} mb-4 text-[22px]`}>This is for you if:</h3>
            <ul className="m-0 flex list-disc flex-col gap-3 pl-5 text-base">
              <li>You already make AI visuals or video people compliment, and almost nobody pays for</li>
              <li>You've done a few cheap jobs and know you're underpricing</li>
              <li>Your outreach gets no replies and your calls end in "I'll think about it"</li>
              <li>You want to run an agency, not sell one-off clips</li>
            </ul>
          </Panel>
          <Panel className="flex-[1_1_380px] p-8">
            <h3 className={`${h3} mb-4 text-[22px]`}>This is not for you if:</h3>
            <ul className="m-0 flex list-disc flex-col gap-3 pl-5 text-base">
              <li>You've never opened an AI tool. Start in the Droppable Skool instead</li>
              <li>You want the client without the 90 days of work before it</li>
              <li>You won't post, send outreach or record your sales calls for review</li>
              <li>You're after prompts and presets, not a business</li>
            </ul>
          </Panel>
        </div>
      </section>

      <section className={band}>
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-start gap-10 px-6 py-[88px]">
          <Placeholder className="aspect-[4/5] flex-[1_1_300px] rounded-[14px] bg-background">[PHOTO — Lorenzo, in the studio]</Placeholder>
          <div className="flex flex-[2_1_480px] flex-col gap-4">
            <Eyebrow>My story</Eyebrow>
            <h2 className="m-0 font-display text-[clamp(26px,3.2vw,38px)] font-bold leading-[1.15] text-heading">
              Six Tries Chasing Money. The Seventh Worked When I Stopped.
            </h2>
            <p className="m-0">
              I started at 16 with nothing. A TikTok page with 40k followers and 23 million views paid about $5k, because I had attention and no idea how to sell. Then a failed fitness page, a failed creator agency, and cold calls to sell one $500 website. Broke.
            </p>
            <p className="m-0 font-display text-[21px] font-semibold leading-[1.4] text-heading">"What would I do for hours, for nothing?"</p>
            <p className="m-0">
              I posted AI work on a page with zero followers because I liked it. Five months later: 10k followers, first clients, still a freelancer. The same work only sold at $2k to $7k a campaign once I learned positioning and sales. That's my result, not a promise of yours.
            </p>
            <p className="m-0">That gap, from artist to agency, is the one you're standing in. Droppable Studio closes it.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-[860px] flex-col items-center gap-[18px] px-6 py-[88px] text-center">
        <SectionHead eyebrow="The commitment" title="Do the 90 Days. We Personally Hand You a Client." />
        <p className="m-0">Not a lead list. Not a job board. A real brand with a real budget, introduced by us, with our name next to yours.</p>
        <Panel hi className="flex w-full flex-col gap-3 p-[30px] text-left">
          <div className="font-display text-[17px] font-bold text-heading">Your side of it</div>
          <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-base">
            <li>Show up to the calls</li>
            <li>Ship the portfolio work to the studio's standard</li>
            <li>Run the outreach and posting plan: [AGREED WEEKLY VOLUME]</li>
            <li>Submit your recorded sales calls for review</li>
          </ul>
          <div className="text-base">Do that, and at day 90 we introduce you to a client for a paid project worth at least [MINIMUM PROJECT VALUE].</div>
        </Panel>
        <p className="m-0 text-sm text-muted-foreground">
          A service commitment, not an income promise. What you earn after the introduction depends on the work you deliver.
        </p>
      </section>

      <section className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-[1120px] flex-col items-center gap-8 px-6 py-[88px]">
          <SectionHead eyebrow="The fork in the road" title="Ninety Days From Now, You'll Be in One of Two Places" />
          <div className="flex w-full flex-wrap gap-5">
            <div className="flex flex-[1_1_380px] flex-col gap-2.5 rounded-[14px] border border-border bg-background p-8">
              <div className={`${tag} text-muted-foreground`}>PLACE 1</div>
              <h3 className={`${h3} text-[23px]`}>Exactly Where You Are Right Now</h3>
              <p className="m-0 text-base">Better visuals, the same empty inbox. Another quote sent and ignored.</p>
            </div>
            <Panel hi className="flex flex-[1_1_380px] flex-col gap-2.5 p-8">
              <div className={`${tag} text-link`}>PLACE 2</div>
              <h3 className={`${h3} text-[23px]`}>Delivering for a Client We Handed You</h3>
              <p className="m-0 text-base">A positioned agency, a sales process, and a paid brief on your desk.</p>
            </Panel>
          </div>
          <ApplyCta />
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1120px] flex-col gap-3.5 px-6 pt-10 pb-14 text-center text-[13px] text-muted-foreground">
        <div>
          <a href="#top">Privacy Policy</a> · <a href="#top">Terms &amp; Conditions</a> · <a href="#top">Contact</a>
        </div>
        <div>
          Income disclaimer: results are not typical and vary with individual effort, experience and market conditions. Nothing on this page is a guarantee of income. The client introduction is subject to the programme terms. © 2026 Droppable Studio.
        </div>
      </footer>
    </div>
  );
}
