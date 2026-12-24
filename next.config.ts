import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "3000",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "img.youtube.com",
        pathname: "/vi/**",
      },
      ...(process.env.CLOUDINARY_CLOUD_NAME
        ? [
            {
              protocol: "https" as const,
              hostname: "res.cloudinary.com",
              pathname: `/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/**`,
            },
          ]
        : []),
      {
        protocol: "https",
        hostname: "cpsacademy-backend-production-cefb.up.railway.app",
        pathname: "/uploads/**",
      },
    ],
  },
};

export default nextConfig;
