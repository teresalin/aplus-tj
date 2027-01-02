// Stops the build or start with a clear error when the timezone is misspelled.
new Intl.DateTimeFormat("en", {
  timeZone: process.env.SCHOOL_TIMEZONE || undefined,
});

const withNextIntl = require("next-intl/plugin")();

module.exports = withNextIntl({
  watchOptions: { pollIntervalMs: 800 },
  // Browsers need it too. The build fixes its value, so both sides agree.
  env: { SCHOOL_TIMEZONE: process.env.SCHOOL_TIMEZONE || "" },
  reactStrictMode: true,
  // next/image is unused; this turns off its public /_next/image endpoint.
  images: { unoptimized: true },
  // Keep `next dev` from adding its own sections to AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
});
