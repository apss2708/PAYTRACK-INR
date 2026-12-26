import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @react-pdf/renderer's bundled deps don't bundle cleanly with Turbopack;
  // load it from node_modules in the PDF route (server-only).
  serverExternalPackages: ["@react-pdf/renderer"],
};

export default nextConfig;
