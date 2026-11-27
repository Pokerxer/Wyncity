import type { NextConfig } from 'next';
const config: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/ds1sacenk/image/upload/**',
        search: '',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/dpydlvp2h/image/upload/**',
        search: '',
      },
    ],
  },
  distDir: process.env.WYN_E2E === '1' ? '.next-e2e' : process.env.WYN_E2E === 'live' ? '.next-live-e2e' : '.next',
};
export default config;
