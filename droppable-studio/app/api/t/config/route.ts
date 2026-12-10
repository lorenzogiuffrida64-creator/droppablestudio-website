/* Public tracker config, fetched by public/ds.js only after the visitor
   accepts session recordings. The PostHog project key is public by design. */
export function GET() {
  return Response.json(
    {
      posthogKey: process.env.NEXT_PUBLIC_POSTHOG_KEY || null,
      posthogHost: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com",
    },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
