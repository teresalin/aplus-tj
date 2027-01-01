// Stops the build or start with a clear error when the timezone is misspelled.
new Intl.DateTimeFormat("en", {
  timeZone: process.env.SCHOOL_TIMEZONE || undefined,
});

module.exports = {
  // Browsers need it too. The build fixes its value, so both sides agree.
  env: { SCHOOL_TIMEZONE: process.env.SCHOOL_TIMEZONE || "" },
  webpack: (config, _) => ({
    ...config,
    watchOptions: {
      ...config.watchOptions,
      poll: 800,
      aggregateTimeout: 300,
    },
  }),
  reactStrictMode: true,
  // next/image is unused; this turns off its public /_next/image endpoint.
  images: { unoptimized: true },
}