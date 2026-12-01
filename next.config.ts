import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Container builds set NEXT_OUTPUT=standalone to get a small self-contained server.
  // Without it `npm run dev`, `npm run build` and `npm run start` behave exactly as before.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
};

export default nextConfig;
