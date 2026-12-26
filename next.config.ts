import type { NextConfig } from "next";

// Static export (GitHub Pages) is opt-in via scripts/build-static.mjs,
// which sets NEXT_STATIC_EXPORT=1 and temporarily moves src/app/api
// aside (route handlers that read the Request cannot be exported).
const isStaticExport = process.env.NEXT_STATIC_EXPORT === "1";
const basePath = process.env.NEXT_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  ...(isStaticExport ? { output: "export" as const } : {}),
  ...(basePath ? { basePath } : {}),
  ...(isStaticExport ? { images: { unoptimized: true } } : {}),
  // @react-pdf/renderer's bundled deps don't bundle cleanly with Turbopack;
  // load it from node_modules in the PDF route (server-only) and as a
  // lazy client chunk in the static export.
  serverExternalPackages: ["@react-pdf/renderer"],
};

export default nextConfig;
