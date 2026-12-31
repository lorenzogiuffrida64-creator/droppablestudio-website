import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = {
  title: "Privacy Policy — Droppable Studio",
  description: "How Droppable Studio collects, uses and protects personal data on droppablestudio.com.",
};

const Mail = () => <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;

export default function PrivacyPolicyPage() {
  return (
    <LegalPage eyebrow="Privacy" title="Privacy Policy" updated={LEGAL.updated}>
      <p>
        This policy explains what personal data Droppable Studio collects
        through droppablestudio.com, why, on what legal basis, who it is shared
        with, how long it is kept and how you can exercise your rights. It is
        written to meet Articles 13 and 14 of the EU General Data Protection
        Regulation (GDPR) and the Italian Privacy Code (D.Lgs. 196/2003).
      </p>

      <h2>Who is responsible for your data</h2>
      <p>
        The data controller is <b>{LEGAL.controller}</b>
        {LEGAL.address ? `, ${LEGAL.address}` : ""}
        {LEGAL.vat ? ` (VAT ${LEGAL.vat})` : ""}. Contact for anything about
        your data: <Mail />.
      </p>

      <h2>What we collect and why</h2>
      <div className="legal-scroll">
        <table>
          <thead>
            <tr>
              <th>What</th>
              <th>Why</th>
              <th>Legal basis</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <b>Project inquiry</b> (/inquiry): name, email, phone,
                company, website, social profile and your answers about the
                brand and project.
              </td>
              <td>To reply, prepare a proposal and run the strategy call you ask for.</td>
              <td>Steps taken at your request before a contract (art. 6(1)(b) GDPR).</td>
            </tr>
            <tr>
              <td>
                <b>Unfinished inquiries.</b> Once you complete the contact step,
                your answers are saved as you go, even if you don&apos;t send the
                brief. The form says so at that step.
              </td>
              <td>So nothing you wrote is lost and we can follow up once about the project you started.</td>
              <td>Pre-contractual steps and our legitimate interest in answering requests (art. 6(1)(b), (f)).</td>
            </tr>
            <tr>
              <td>
                <b>Droppable Secrets</b> (/droppable-secrets): first name, email
                and your answers about your content.
              </td>
              <td>
                To pick the free guide that fits your answers and email it to
                you, then send a short series of emails about AI content and
                our services. Every email in the series has an unsubscribe link.
              </td>
              <td>
                The guide: steps taken at your request (art. 6(1)(b) GDPR). The
                series: our legitimate interest in telling you about our work
                (art. 6(1)(f)). You can unsubscribe at any time.
              </td>
            </tr>
            <tr>
              <td>
                <b>Mentorship application</b> (/mentorship/apply): name,
                email, WhatsApp number, Instagram or portfolio and your
                answers about where you are.
              </td>
              <td>To review your application, reply and run the call you book.</td>
              <td>Steps taken at your request before a contract (art. 6(1)(b) GDPR).</td>
            </tr>
            <tr>
              <td>
                <b>Booked calls</b> via Calendly: name, email, time of the call
                and any answers you give there.
              </td>
              <td>To hold the call and send the invite.</td>
              <td>Art. 6(1)(b) GDPR.</td>
            </tr>
            <tr>
              <td>
                <b>Visit statistics without cookies</b>: pages, time on page,
                how far you scroll and which parts of a page you reach, clicks
                on site buttons, videos played and how much of them, time spent
                on each form step and field (never what you type), country,
                device type, screen size and browser language. Nothing is
                stored on your device and no IP address is kept: a random id
                held only in the open browser tab links the steps of one visit
                and is gone when you close it. If you send an inquiry or a
                mentorship application during that visit, these steps are kept
                with it, so we can see how you used the page before applying.
              </td>
              <td>To know which pages, videos and form steps work, where people stop, and to prepare for your call.</td>
              <td>Legitimate interest in understanding and improving our site and answering requests (art. 6(1)(f)). You can object at any time by emailing us.</td>
            </tr>
            <tr>
              <td>
                <b>Analytics with cookies</b> (only if you accept): a random
                visitor id lets us connect your visits, your inquiry and, if
                you booked a call, how you used the pre-call page (which videos
                you watched and for how long). This joins your visits to the
                name you gave us.
              </td>
              <td>To understand how people find and use the site and to prepare for calls.</td>
              <td>Your consent (art. 6(1)(a) GDPR, art. 122 Privacy Code), which you can withdraw at any time.</td>
            </tr>
            <tr>
              <td>
                <b>Session recordings</b> (only if you accept): an anonymised
                replay of clicks, scrolling and page changes. What you type
                into fields is never recorded.
              </td>
              <td>To find and fix confusing parts of the site.</td>
              <td>Your consent (art. 6(1)(a)).</td>
            </tr>
            <tr>
              <td>
                <b>Your cookie choice</b>: what you chose, when, under which
                version of this policy.
              </td>
              <td>To respect it and be able to prove consent.</td>
              <td>Legal obligation (art. 6(1)(c), art. 7(1) GDPR).</td>
            </tr>
            <tr>
              <td>
                <b>School purchases and hiring applications</b>: the details
                you enter at checkout (processed by Stripe) or in an
                application.
              </td>
              <td>To deliver what you bought or assess your application.</td>
              <td>Contract / pre-contractual steps (art. 6(1)(b)).</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        We don&apos;t sell personal data, don&apos;t use it for advertising
        profiles and don&apos;t make automated decisions about you. Where
        statistics show where a visit came from (for example a link in an
        Instagram story), that is the link&apos;s campaign tag and the referring
        website, not your identity on that platform.
      </p>

      <h2>Who processes it for us</h2>
      <p>
        Only these providers, under data-processing agreements, and only to
        run the services above:
      </p>
      <ul>
        <li><b>Vercel</b> (website hosting): USA, EU Standard Contractual Clauses / EU-US Data Privacy Framework.</li>
        <li><b>Supabase</b> (database for inquiries and statistics): servers in the EU (Ireland).</li>
        <li><b>Resend</b> (delivers inquiry notifications to our inbox and the free guides you ask for): USA, Standard Contractual Clauses.</li>
        <li><b>Loops</b> (sends the email series after Droppable Secrets): USA, Standard Contractual Clauses.</li>
        <li><b>Calendly</b> (call booking): USA, EU-US Data Privacy Framework.</li>
        <li><b>Wistia</b> (videos on the pre-call page): USA, Standard Contractual Clauses.</li>
        <li><b>PostHog</b> (session recordings, only with consent): EU Cloud, Germany.</li>
        <li><b>Stripe</b> (payments for the school): independent controller for payment data, see stripe.com/privacy.</li>
      </ul>
      <p>
        Links to Instagram, YouTube, Discord and Skool take you to those
        platforms, which have their own privacy policies.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Inquiries you sent and guides you asked for: 24 months, longer only if we start working together (then as long as the contract and tax law require).</li>
        <li>Unfinished inquiries: 6 months.</li>
        <li>Visit statistics and visitor ids: 14 months.</li>
        <li>Session recordings: 30 days, kept by PostHog.</li>
        <li>Records of cookie choices: 5 years, to prove consent.</li>
        <li>Cookies on your device: see the <Link href="/cookie-policy">Cookie Policy</Link>.</li>
      </ul>
      <p>Older data is deleted automatically every week.</p>

      <h2>Your rights</h2>
      <p>
        You can ask to access, correct or delete your data, to restrict or
        object to its use, and to receive it in a portable format (articles
        15–21 GDPR). Where we rely on consent you can withdraw it at any time,
        without affecting what was done before. For cookies, use{" "}
        <b>Cookie settings</b> at the bottom of every page. For everything
        else, email <Mail />; we reply within one month.
      </p>
      <p>
        You also have the right to lodge a complaint with the Italian data
        protection authority, the Garante per la protezione dei dati personali
        (
        <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener">
          garanteprivacy.it
        </a>
        ), or the authority where you live.
      </p>

      <h2>Security</h2>
      <p>
        Data travels encrypted (HTTPS), the database is closed to the public
        and reachable only by our server, and access is limited to the studio.
      </p>

      <h2>Changes</h2>
      <p>
        If this policy changes, the new version is published here with a new
        date. If the change affects cookies, we ask for your choice again.
      </p>
    </LegalPage>
  );
}
