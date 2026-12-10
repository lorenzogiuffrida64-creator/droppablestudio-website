"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { NEW_DAYS, type VaultGuide } from "@/config/vault";
import { track, identify } from "@/lib/track";
import s from "@/app/vault/vault.module.css";

const STORE = "ds_vault";

/* storage can be blocked (some in-app browsers): never let that break the page */
const store = {
  get: () => {
    try {
      return localStorage.getItem(STORE) === "1";
    } catch {
      return false;
    }
  },
  set: () => {
    try {
      localStorage.setItem(STORE, "1");
    } catch {}
  },
};

export default function VaultClient({
  guides,
  requestedKeyword,
}: {
  guides: VaultGuide[];
  requestedKeyword: string | null;
}) {
  const requested = guides.find((g) => g.keyword === requestedKeyword);
  const [unlocked, setUnlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cat, setCat] = useState("All");
  const [now, setNow] = useState<number | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setUnlocked(store.get());
    setNow(Date.now());
    track("vault_view", { guide: requestedKeyword ?? "library" });
  }, [requestedKeyword]);

  const cats = ["All", ...Array.from(new Set(guides.map((g) => g.category)))];
  const list = guides.filter((g) => cat === "All" || g.category === cat);
  const isNew = (g: VaultGuide) => now !== null && (now - Date.parse(g.date)) / 864e5 <= NEW_DAYS;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setError("That email doesn't look right. Check it and try again.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/vault", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, guide: requestedKeyword, _gotcha: form.get("_gotcha") }),
      });
      if (!res.ok) throw new Error(String(res.status));
      store.set();
      setUnlocked(true);
      identify(email, undefined, "vault");
      track("vault_unlock", { guide: requestedKeyword ?? "library" });
    } catch {
      setError("Something went wrong. Please try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  function goToForm() {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => emailRef.current?.focus({ preventScroll: true }), 450);
  }

  return (
    <>
      <section className={s.hero}>
        {requested ? (
          <>
            <p className={`eyebrow ${s.eyebrow}`}>Your guide is ready</p>
            <h1>
              Unlock your guide, <em>plus {guides.length - 1} more.</em>
            </h1>
            <p className={s.sub}>
              Enter your email and the guide opens. You also get every guide I&apos;ve posted
              before, and every new one first.
            </p>
            <div className={s.requested}>
              <img src={requested.image} alt="" />
              <div>
                <small>You asked for</small>
                <strong>{requested.title}</strong>
              </div>
            </div>
          </>
        ) : (
          <>
            <p className={`eyebrow ${s.eyebrow}`}>The Vault · Free guides</p>
            <h1>
              Every guide I&apos;ve posted. <em>One place.</em>
            </h1>
            <p className={s.sub}>
              The workflows, prompts and tools behind our AI visuals. Enter your email once and
              you get all of them, plus every new one first.
            </p>
          </>
        )}

        {unlocked ? (
          <div className={s.done} aria-live="polite">
            {requested && (
              <a className="btn" href={requested.url} target="_blank" rel="noopener noreferrer">
                Open your guide <span className="arr" aria-hidden="true">→</span>
              </a>
            )}
            <p>You&apos;re in. Every guide below is unlocked. Check your inbox for a welcome email.</p>
          </div>
        ) : (
          <div className={s.gate}>
            <form className={s.form} onSubmit={onSubmit} noValidate>
              <label htmlFor="vault-email" className={s.srOnly}>
                Email
              </label>
              <input
                ref={emailRef}
                id="vault-email"
                name="email"
                type="email"
                placeholder="your@email.com"
                autoComplete="email"
                required
              />
              <input name="_gotcha" tabIndex={-1} autoComplete="off" className={s.hp} aria-hidden="true" />
              <button type="submit" className="btn" disabled={busy}>
                {busy ? "Unlocking…" : "Unlock the guides"} <span className="arr" aria-hidden="true">→</span>
              </button>
            </form>
            <p className={s.consent}>
              By unlocking you also get the Droppable Studio newsletter, about one email a week.
              Unsubscribe anytime. <Link href="/privacy">Privacy policy</Link>
            </p>
            <p className={s.error} role="alert">
              {error}
            </p>
          </div>
        )}
      </section>

      <section className={s.library} aria-labelledby="vault-lib">
        <div className={s.libHead}>
          <h2 id="vault-lib">
            The <em>library.</em>
          </h2>
          <div className={s.filters} role="group" aria-label="Filter by category">
            {cats.map((c) => (
              <button
                key={c}
                type="button"
                className={`${s.chip} ${c === cat ? s.chipOn : ""}`}
                aria-pressed={c === cat}
                onClick={() => setCat(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className={`${s.grid} ${unlocked ? s.open : ""}`}>
          {list.map((g) => {
            const inner = (
              <>
                {isNew(g) && <span className={s.new}>New</span>}
                {!unlocked && (
                  <span className={s.lock} aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                      <rect x="5" y="11" width="14" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>
                  </span>
                )}
                <span className={s.thumb} style={{ backgroundImage: `url(${g.image})` }} />
                <span className={s.meta}>
                  <span className={s.cat}>{g.category}</span>
                  <span className={s.title}>{g.title}</span>
                </span>
              </>
            );
            const cls = `${s.card} ${g === requested ? s.highlight : ""}`;
            return unlocked ? (
              <a key={g.keyword} className={cls} href={g.url} target="_blank" rel="noopener noreferrer">
                {inner}
              </a>
            ) : (
              <button
                key={g.keyword}
                type="button"
                className={cls}
                onClick={goToForm}
                aria-label={`${g.title}: locked, enter your email to unlock`}
              >
                {inner}
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
