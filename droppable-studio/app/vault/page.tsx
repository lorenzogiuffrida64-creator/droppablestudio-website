import type { Metadata } from "next";
import Link from "next/link";
import { LINKS } from "@/config/links";
import { SCHOOL_ON } from "@/config/features";
import { VAULT_GUIDES, findGuide } from "@/config/vault";
import VaultClient from "@/components/vault/VaultClient";
import s from "./vault.module.css";

const title = "The Vault: every free AI guide | Droppable Studio";
const description =
  "The workflows, prompts and tools behind Droppable Studio's AI visuals. Every free guide in one place.";

export const metadata: Metadata = {
  metadataBase: new URL("https://droppablestudio.com"),
  title,
  description,
  alternates: { canonical: "/vault" },
  openGraph: { title, description, url: "/vault", type: "website" },
};

export default async function VaultPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const g = (await searchParams).g;
  const requested = findGuide(Array.isArray(g) ? g[0] : g);

  return (
    <>
      <header className="m-head">
        <Link href="/" className="brand">
          <img src="/logo-blue.png" alt="Droppable Studio logo" />
          Droppable&nbsp;Studio
        </Link>
        <Link href="/" className="inq-back">
          <span className="arr" aria-hidden="true">←</span> Main site
        </Link>
      </header>

      <main className={s.page}>
        <VaultClient guides={VAULT_GUIDES} requestedKeyword={requested?.keyword ?? null} />

        {SCHOOL_ON && (
        <section className={s.skool}>
          <div>
            <p className="eyebrow">Go further</p>
            <h2>
              The guides are the start. <em>The method is the rest.</em>
            </h2>
            <p className={s.skoolSub}>
              The full workflow behind every campaign: a 7-day challenge, the classroom and a
              community of AI creators.
            </p>
          </div>
          <Link href={LINKS.school} className="btn">
            See the Masterclass <span className="arr" aria-hidden="true">→</span>
          </Link>
        </section>
        )}
      </main>

      <div className={s.foot} role="contentinfo">
        <span>© {new Date().getFullYear()} Droppable Studio</span>
        <span>
          <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>
        </span>
      </div>
    </>
  );
}
