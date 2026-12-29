import type { NextConfig } from "next";
const headers = [
  { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Content-Security-Policy", value: `default-src 'self'; script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' wss://ws-subscriptions-clob.polymarket.com; frame-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'` },
];
export default {
  poweredByHeader: false,
  // Market photos arrive at full size, so they are resized once and kept for a week.
  images: { remotePatterns: [{ protocol: "https", hostname: "polymarket-upload.s3.us-east-2.amazonaws.com" }], imageSizes: [64, 128, 256], deviceSizes: [640, 1080], minimumCacheTTL: 604800, qualities: [75] },
  async headers() { return [{ source: "/:path*", headers }]; },
} satisfies NextConfig;
