import { NextResponse, type NextRequest } from "next/server";
import { TRACKING_ON } from "@/config/features";

const ADMIN_PATH = /^\/(api\/)?admin(\/|$)/;

/**
 * Password gate for the audit dashboard (/admin) and its exports
 * (/api/admin/*). HTTP Basic auth against ADMIN_PASSWORD (user: ADMIN_USER,
 * default "studio"). Without ADMIN_PASSWORD set, the dashboard is closed.
 */
export function proxy(req: NextRequest) {
  /* tracking system switched off: all of its pages and endpoints are hidden */
  if (!TRACKING_ON) return new NextResponse("Not found", { status: 404 });
  if (!ADMIN_PATH.test(req.nextUrl.pathname)) return NextResponse.next();

  const pass = process.env.ADMIN_PASSWORD;
  const user = process.env.ADMIN_USER || "studio";
  if (!pass) return new NextResponse("Not found", { status: 404 });

  const header = req.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    try {
      const [u, ...rest] = atob(header.slice(6)).split(":");
      if (safeEqual(u, user) && safeEqual(rest.join(":"), pass)) {
        const res = NextResponse.next();
        res.headers.set("X-Robots-Tag", "noindex, nofollow");
        res.headers.set("Cache-Control", "no-store");
        /* whoever opens the dashboard is team: their visits to the site are
           marked internal and left out of every number */
        res.cookies.set("ds_internal", "1", { maxAge: 400 * 24 * 3600, path: "/", sameSite: "lax", secure: req.nextUrl.protocol === "https:" });
        return res;
      }
    } catch {
      /* malformed header → challenge again */
    }
  }
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Droppable audit", charset="UTF-8"' },
  });
}

/* constant-time string compare */
function safeEqual(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/api/admin/:path*",
    /* the rest of the tracking system, gated by TRACKING_ON only */
    "/api/t",
    "/api/t/:path*",
    "/api/lead",
    "/api/cron/:path*",
    "/privacy-policy",
    "/cookie-policy",
    "/ds.js",
    /* setter link tool and the short links it makes */
    "/go",
    "/api/go/:path*",
    "/m/:path*",
  ],
};
