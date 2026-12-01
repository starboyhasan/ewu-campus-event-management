import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Every panel page is per-user (auth cookies + RLS), so static prerendering is not useful. See docs/DECISIONS.md D-10.
  cacheComponents: false,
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
