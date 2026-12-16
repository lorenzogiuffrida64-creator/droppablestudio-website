"use client";

import { useEffect, useState, type FormEvent } from "react";
import CountryPicker from "@/components/CountryPicker";
import s from "./go.module.css";

type Source = { id: string; label: string };
type Result = { url: string; reused: boolean; name?: string };

/* the setter's own phone remembers his name (his tool, not a lead's device) */
const KEY_SETTER = "ds_go_setter";

export default function GoClient({
  signedIn,
  setters,
  sources,
}: {
  signedIn: boolean;
  setters: string[];
  sources: Source[];
}) {
  const [authed, setAuthed] = useState(signedIn);
  if (!authed) return <Pin onDone={() => setAuthed(true)} />;
  return <Tool setters={setters} sources={sources} />;
}

function Pin({ onDone }: { onDone: () => void }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const r = await fetch("/api/go/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    }).catch(() => null);
    setBusy(false);
    if (r?.ok) onDone();
    else setErr("Wrong PIN");
  }
  return (
    <form className={s.card} onSubmit={submit}>
      <label className={s.label} htmlFor="go-pin">PIN</label>
      <input
        id="go-pin"
        className={s.input}
        inputMode="numeric"
        autoComplete="one-time-code"
        value={pin}
        onChange={(e) => setPin(e.target.value)}
        autoFocus
      />
      {err && <p className={s.err} role="alert">{err}</p>}
      <button className={s.btn} disabled={busy || !pin}>{busy ? "Checking…" : "Open"}</button>
    </form>
  );
}

function Tool({ setters, sources }: { setters: string[]; sources: Source[] }) {
  const [setter, setSetter] = useState(setters[0] ?? "");
  const [source, setSource] = useState("whatsapp");
  const [name, setName] = useState("");
  const [dial, setDial] = useState("+1"); // the ICP is American
  const [number, setNumber] = useState("");
  const [handle, setHandle] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const st = localStorage.getItem(KEY_SETTER);
      if (st && setters.includes(st)) setSetter(st);
    } catch {}
  }, [setters]);

  const firstName = name.trim().split(/\s+/)[0] ?? "";

  async function make(e: FormEvent) {
    e.preventDefault();
    setErr("");
    setResult(null);
    setCopied(false);
    const contact = source === "whatsapp" ? `${dial}${number}` : source === "instagram" ? handle : "";
    setBusy(true);
    const r = await fetch("/api/go/link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ setter, source, name, contact }),
    }).catch(() => null);
    setBusy(false);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (!r?.ok) {
      setErr(j.error || "Something went wrong, try again");
      return;
    }
    try {
      localStorage.setItem(KEY_SETTER, setter);
    } catch {}
    setResult({ url: j.url, reused: j.reused, name: firstName });
    if (source === "whatsapp") {
      const digits = contact.replace(/\D/g, "").replace(/^00/, "");
      /* WhatsApp opens on the lead's chat with just the link typed in */
      window.location.href = `https://wa.me/${digits}?text=${encodeURIComponent(j.url)}`;
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function next() {
    setResult(null);
    setName("");
    setNumber("");
    setHandle("");
    setCopied(false);
  }

  return (
    <>
      <form className={s.card} onSubmit={make}>
        {setters.length > 1 && (
          <>
            <label className={s.label} htmlFor="go-setter">You are</label>
            <select id="go-setter" className={s.input} value={setter} onChange={(e) => setSetter(e.target.value)}>
              {setters.map((x) => <option key={x}>{x}</option>)}
            </select>
          </>
        )}
        {setters.length === 1 && <p className={s.muted}>Sending as <b>{setter}</b></p>}

        <p className={s.label}>Channel</p>
        <div className={s.seg} role="radiogroup" aria-label="Channel">
          {sources.map((x) => (
            <button
              type="button"
              key={x.id}
              role="radio"
              aria-checked={source === x.id}
              className={source === x.id ? s.segOn : ""}
              onClick={() => setSource(x.id)}
            >
              {x.label}
            </button>
          ))}
        </div>

        <label className={s.label} htmlFor="go-name">
          Lead&apos;s name {source !== "other" && <span className={s.muted}>(optional)</span>}
        </label>
        <input id="go-name" className={s.input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" placeholder="Jake Miller" />

        {source === "whatsapp" && (
          <>
            <label className={s.label} htmlFor="go-num">WhatsApp number</label>
            <div className={s.phone}>
              <CountryPicker id="go-dial" value={dial} onChange={setDial} />
              <input id="go-num" className={s.input} type="tel" inputMode="tel" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="212 555 0100" autoComplete="off" />
            </div>
          </>
        )}
        {source === "instagram" && (
          <>
            <label className={s.label} htmlFor="go-ig">Instagram handle</label>
            <input id="go-ig" className={s.input} value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="@jakemiller" autoCapitalize="off" autoComplete="off" />
          </>
        )}

        {err && <p className={s.err} role="alert">{err}</p>}
        <button className={s.btn} disabled={busy}>
          {busy ? "Making the link…" : source === "whatsapp" ? "Open WhatsApp with the link" : "Make the link"}
        </button>
      </form>

      {result && (
        <div className={s.card} aria-live="polite">
          <p className={s.label}>{result.reused ? "Same lead as before, same link" : "Link ready"}</p>
          <p className={s.url}>{result.url}</p>
          <div className={s.row}>
            <button type="button" className={s.btn} onClick={() => copy(result.url)}>
              {copied ? "Copied" : "Copy link"}
            </button>
            <button type="button" className={`${s.btn} ${s.ghost}`} onClick={next}>Next lead</button>
          </div>
        </div>
      )}
    </>
  );
}
