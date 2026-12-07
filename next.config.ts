import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Which version this build is, baked into the page and the /api/version route
  // alike, so an open page can notice that a newer one is live (UpdateBar).
  env: {
    NEXT_PUBLIC_BUILD: process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || "dev",
  },
  partialPrefetching: true,
  // Security audit, December 2026: instructions to the browser on every
  // response. No other site may show these pages inside a frame (a disguised
  // button could trick a tap), a file is never read as a different type than
  // it says, other sites are told only our address on a link, and forms post
  // only back here. Location is for "Use my location" on Venues; nothing uses
  // the microphone. Scripts are not restricted here: Next's own inline scripts
  // would need a per-request nonce, a bigger change than this one.
  // Wax-along was removed (the owner's call: the step-by-step list is enough);
  // an old link or bookmark to it opens the session.
  async redirects() {
    return [
      { source: "/session/:id/wax", destination: "/session/:id", permanent: false },
      // The Shopping list had its own screen for a day; it is a fold on Wax box now.
      { source: "/wax-box/shopping", destination: "/wax-box", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "geolocation=(self), microphone=(), payment=(), usb=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
