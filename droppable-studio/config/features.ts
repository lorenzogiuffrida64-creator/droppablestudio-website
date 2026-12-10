/**
 * Master switch for the tracking / consent / audit system.
 *
 * OFF by default: no cookie banner, no tracker (public/ds.js), no legal links,
 * no partial-lead saving, no database writes, and /admin, /api/t, /api/lead,
 * /api/cron, /privacy-policy and /cookie-policy answer 404 (see proxy.ts).
 * All the code stays in place. To turn it on, set NEXT_PUBLIC_TRACKING=on in
 * Vercel, rename vercel.tracking.json to vercel.json (weekly/monthly report
 * crons) and re-enable the two marked blocks in
 * public/thank-you-confirmation/index.html.
 */
export const TRACKING_ON = process.env.NEXT_PUBLIC_TRACKING === "on";
