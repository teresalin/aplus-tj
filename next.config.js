module.exports = {
  watchOptions: { pollIntervalMs: 800 },
  reactStrictMode: true,
  // next/image is unused; this turns off its public /_next/image endpoint.
  images: { unoptimized: true },
  // Keep `next dev` from adding its own sections to AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
};
