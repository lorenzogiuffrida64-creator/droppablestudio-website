import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = {
  title: "Cookie Policy — Droppable Studio",
  description: "The cookies and similar technologies droppablestudio.com uses, and how to change your choice.",
};

const ROWS: { name: string; who: string; type: string; purpose: string; lasts: string }[] = [
  {
    name: "ds_consent",
    who: "Droppable Studio",
    type: "Essential",
    purpose: "Remembers your cookie choice so we don't ask on every page.",
    lasts: "6 months",
  },
  {
    name: "ds_vid",
    who: "Droppable Studio",
    type: "Analytics (consent)",
    purpose: "A random id that connects your visits, so statistics count people, not page loads, and link an inquiry to the visit it came from.",
    lasts: "13 months",
  },
  {
    name: "ds_sid, ds_attr (session storage)",
    who: "Droppable Studio",
    type: "Analytics (consent)",
    purpose: "Groups the pages of one visit and remembers which link brought you here.",
    lasts: "Until you close the tab",
  },
  {
    name: "ph_* (cookie and local storage)",
    who: "PostHog, EU Cloud",
    type: "Session recordings (consent)",
    purpose: "Anonymised session replay. Inputs are masked: what you type is never recorded.",
    lasts: "12 months",
  },
  {
    name: "Calendly cookies",
    who: "Calendly (inside the booking calendar on /inquiry)",
    type: "Essential for booking",
    purpose: "Needed by the calendar you use to book a call. Set only when the booking step loads.",
    lasts: "See calendly.com/privacy",
  },
  {
    name: "Wistia storage",
    who: "Wistia (videos on the pre-call page)",
    type: "Essential for video / analytics with consent",
    purpose: "Plays the videos you start. Wistia's own view statistics run only if you accepted analytics.",
    lasts: "See wistia.com/privacy",
  },
  {
    name: "Stripe cookies",
    who: "Stripe (checkout page)",
    type: "Essential",
    purpose: "Fraud prevention during payment for the school.",
    lasts: "Up to 1 year",
  },
];

export default function CookiePolicyPage() {
  return (
    <LegalPage eyebrow="Cookies" title="Cookie Policy" updated={LEGAL.updated}>
      <p>
        Cookies are small files a website stores on your device; session and
        local storage work in a similar way. This page lists every one
        droppablestudio.com uses. It complements the{" "}
        <Link href="/privacy-policy">Privacy Policy</Link> and follows the
        Italian Garante&apos;s cookie guidelines of 10 June 2021.
      </p>

      <h2>Your choice</h2>
      <p>
        On your first visit nothing optional is stored until you choose.
        &ldquo;Reject all&rdquo; is as easy as &ldquo;Accept all&rdquo;, and
        closing the banner with × counts as rejecting. Your choice lasts 6
        months, then we ask again. You can change it at any time:
      </p>
      <button type="button" className="btn" data-ds-consent>
        Cookie settings
      </button>

      <h2>Without consent</h2>
      <p>
        If you reject, we still count anonymous visits: which page was viewed,
        for how long, how far it was scrolled and which form step was reached,
        with country and device type. Nothing is stored on your device, no
        identifier is used and no IP address is kept, so these statistics
        cannot be linked to you.
      </p>

      <h2>Everything we use</h2>
      <div className="legal-scroll">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Set by</th>
              <th>Type</th>
              <th>Purpose</th>
              <th>Lasts</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.name}>
                <td>
                  <b>{r.name}</b>
                </td>
                <td>{r.who}</td>
                <td>{r.type}</td>
                <td>{r.purpose}</td>
                <td>{r.lasts}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        No advertising or social-media tracking cookies are used. Fonts are
        served from our own domain.
      </p>

      <h2>Browser controls</h2>
      <p>
        You can also delete or block cookies in your browser settings. Blocking
        essential cookies may stop the booking calendar or checkout from
        working.
      </p>

      <h2>Contact</h2>
      <p>
        Questions: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
      </p>
    </LegalPage>
  );
}
