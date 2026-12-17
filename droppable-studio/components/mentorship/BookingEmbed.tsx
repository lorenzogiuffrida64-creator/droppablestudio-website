"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BOOKING_URL } from "@/config/mentorship";
import { attribution, leadCode } from "@/lib/track";

/* Calendly inline embed; once a slot is booked, go to the confirmation page.
   While BOOKING_URL is empty a placeholder holds the space. */
export default function BookingEmbed() {
  const router = useRouter();
  const [height, setHeight] = useState<number | null>(null);
  const [host, setHost] = useState<string | null>(null);

  useEffect(() => {
    if (!BOOKING_URL) return;
    setHost(window.location.hostname);
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== "https://calendly.com") return;
      if (e.data?.event === "calendly.page_height") {
        const h = parseInt(String(e.data.payload?.height), 10);
        if (h > 0) setHeight(h);
      } else if (e.data?.event === "calendly.event_scheduled") {
        router.push("/mentorship/confirmed");
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [router]);

  if (!BOOKING_URL) {
    return (
      <div className="mt-book">
        <div className="mt-book-empty">
          <p className="mt-tag">Calendar</p>
          <p>The booking calendar goes here: 45-minute slots over the next 3 days.</p>
          <Link href="/mentorship/confirmed" className="btn ghost">
            Preview the confirmation page
          </Link>
        </div>
      </div>
    );
  }

  /* the iframe needs the page's hostname, so it mounts client-side only */
  if (!host) return <div className="mt-book mt-book-frame" aria-busy="true" />;

  /* the lead's link code rides along as a Calendly UTM, so the booking (and
     its call date, fetched later from the Calendly API) joins back to the lead */
  const lc = leadCode();
  const ad = attribution();
  const utm = lc
    ? `&utm_source=setter&utm_campaign=mentorship&utm_content=${lc}`
    : (["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const)
        .filter((k) => ad[k])
        .map((k) => `&${k}=${encodeURIComponent(ad[k])}`)
        .join("");
  const src = `${BOOKING_URL}${BOOKING_URL.includes("?") ? "&" : "?"}embed_type=Inline&background_color=cfd7c7&text_color=1b2c40&primary_color=355070&embed_domain=${host}${utm}`;

  return (
    <div className="mt-book">
      <iframe
        className="mt-book-frame"
        src={src}
        title="Book your mentorship call"
        style={height ? { height } : undefined}
      />
    </div>
  );
}
