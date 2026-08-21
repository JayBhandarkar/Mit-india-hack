/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  webpack: (config, { dev }) => {
    if (dev) {
      // Use in-memory cache to prevent Windows file-locking rename ENOENT errors
      config.cache = false;
    }
    return config;
  },
};

module.exports = nextConfig;
