import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  /* config options here */
  images:{
  remotePatterns: [
    // Private customer photos, served through the API's expiring media links.
    { protocol: 'https', hostname: 'api.trymystyle.co.in', pathname: '/api/media/p/**' },
    {
      protocol: 'https',
      hostname: 'fluxv2-salon-products.s3.us-east-1.amazonaws.com',
    },
    {
      protocol: 'https',
      hostname: 'via.placeholder.com',
    },
    {
      protocol: 'https',
      hostname: 'utfs.io',
    },
    {
      protocol: 'https',
      hostname: 'i.ibb.co',
    },
  ],
  }
};

export default withNextIntl(nextConfig);
