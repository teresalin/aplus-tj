module.exports = {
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