import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The storefront revalidates product pages when the admin saves changes,
  // so we use the classic caching model (route segment config + revalidatePath).
  cacheComponents: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  serverExternalPackages: ["@libsql/client"],
  experimental: {
    serverActions: { bodySizeLimit: "12mb" },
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
