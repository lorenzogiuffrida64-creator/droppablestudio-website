import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { GO_COOKIE, pinToken, setterPinSet } from "@/lib/setter-auth";
import { LEAD_SOURCES, SETTERS } from "@/config/setters";
import GoClient from "./GoClient";
import s from "./go.module.css";

/* Setter link tool: one short tracked link per lead, sent on WhatsApp.
   Gated by SETTER_PIN; hidden with the rest of tracking (proxy.ts). */
export const metadata: Metadata = {
  title: "Send a link — Droppable Studio",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Droppable links", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#cfd7c7" };

export default async function GoPage() {
  if (!setterPinSet()) notFound();
  const jar = await cookies();
  const signedIn = jar.get(GO_COOKIE)?.value === pinToken();
  return (
    <main className={s.page}>
      <div className={s.wrap}>
        <p className={s.eyebrow}>Droppable Studio · setters</p>
        <h1 className={s.h1}>
          Send the <em>link.</em>
        </h1>
        <GoClient
          signedIn={signedIn}
          setters={[...SETTERS]}
          sources={LEAD_SOURCES.map((x) => ({ ...x }))}
        />
      </div>
    </main>
  );
}
