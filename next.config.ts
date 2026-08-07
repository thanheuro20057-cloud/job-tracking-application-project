import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A stray package-lock.json in the parent directory made Turbopack infer the
  // wrong workspace root, which produced a startup warning and could resolve
  // modules from outside the app. Pin the root to this directory.
  turbopack: {
    root: path.resolve(process.cwd()),
  },

  // Surfaces accessibility and hydration problems during development.
  reactStrictMode: true,

  // Don't advertise the framework to attackers.
  poweredByHeader: false,

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        // API responses are per-user and must never be cached by a CDN.
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
