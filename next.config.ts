import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: "/",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'self' https://link.beautykendari.id http://localhost:* http://127.0.0.1:*;",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
