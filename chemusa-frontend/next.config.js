/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Cache visited dynamic pages in the client router for 60s so
    // back/forward navigation and repeat visits load instantly.
    staleTimes: {
      dynamic: 60,
      static: 180,
    },
  },
};
module.exports = nextConfig;
