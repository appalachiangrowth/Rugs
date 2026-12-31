import type { NextConfig } from "next";

/* The website, the admin panel (/admin) and the backend all live on one address:
   /api and /uploads are passed on to the NestJS backend. */
const backend = process.env.BACKEND_URL || "http://127.0.0.1:4110";

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: __dirname },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${backend}/api/:path*` },
      { source: "/uploads/:path*", destination: `${backend}/uploads/:path*` },
    ];
  },
  async redirects() {
    /* the address of the contact page on the earlier website, still used in the legal documents */
    return [{ source: "/contact-us", destination: "/contact", permanent: true }];
  },
  async headers() {
    return [
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      { source: "/:path*", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }] },
    ];
  },
};

export default config;
