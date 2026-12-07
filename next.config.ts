import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fotos de tickets: el navegador las reduce, pero dejamos margen
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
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
