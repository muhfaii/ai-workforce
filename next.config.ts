import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // /demo/* reads Dataset A/B CSVs via fs.readFileSync with a computed path
  // (src/lib/demo/load.ts), not a static import — Next's build-time file
  // tracer can miss dynamically-constructed fs paths, which would mean the
  // CSVs silently don't ship in the serverless bundle. Force-include them.
  outputFileTracingIncludes: {
    "/demo/*": ["./data/**/*"],
  },
};

export default nextConfig;
