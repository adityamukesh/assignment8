import type { NextConfig } from "next";

const config: NextConfig = {
  // PGlite is the local development database. It loads a .wasm file from disk,
  // so it must stay outside the bundle.
  serverExternalPackages: ["@electric-sql/pglite"],
  agentRules: false,
  experimental: { agentUpgrade: false },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default config;
