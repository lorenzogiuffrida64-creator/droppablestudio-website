import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* pre-call page (static HTML in public/), reachable only by its link */
  async rewrites() {
    return [
      {
        source: "/thank-you-confirmation",
        destination: "/thank-you-confirmation/index.html",
      },
    ];
  },
  /* the old pre-order page lives on in bios and DMs */
  async redirects() {
    return [
      { source: "/preorder", destination: "/school", permanent: true },
      { source: "/preorder/:path*", destination: "/school", permanent: true },
    ];
  },
};

export default nextConfig;
