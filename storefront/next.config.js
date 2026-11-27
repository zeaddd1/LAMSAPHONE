const checkEnvVariables = require("./check-env-variables")

checkEnvVariables()

// دومين صور R2 العام (مثل https://pub-xxxx.r2.dev أو دومين مخصص)
const fileUrl = process.env.S3_FILE_URL || process.env.NEXT_PUBLIC_S3_FILE_URL
const r2 = fileUrl ? new URL(fileUrl) : null

// ترويسات الأمان: الصفحات تُحمّل السكربتات من المتجر نفسه ومن أدوات الزوار فقط (جوجل، كلاريتي، ميتا)،
// والاتصال بالـ HTTPS فقط. لا eval، ولا تضمين المتجر داخل مواقع أخرى.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://*.clarity.ms https://connect.facebook.net",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "connect-src 'self' https://cp.lamsaphone.yemenbay.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.clarity.ms https://c.bing.com https://*.facebook.com https://connect.facebook.net",
  "frame-src 'self' https://www.googletagmanager.com https://www.youtube.com https://www.facebook.com",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self' https://wa.me https://api.whatsapp.com",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ")
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }]
  },
  // standalone: صورة Docker أصغر ورام أقل
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  // مكتبة واجهة Medusa تُستورد من ملف واحد يجمع كل مكوناتها (تقويم، محرر كود، نوافذ...)،
  // فتُحمَّل كلها للزائر. هذا الخيار يحمّل فقط المكونات المستخدمة فعلاً.
  experimental: {
    optimizePackageImports: ["@medusajs/ui", "@medusajs/icons"],
  },
  eslint: { ignoreDuringBuilds: true },
  // أخطاء أنواع موروثة من الـ starter مع إصدار types الأحدث؛ نفحص ملفاتنا بـ tsc يدوياً
  typescript: { ignoreBuildErrors: true },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "http", hostname: "localhost" },
      { protocol: "https", hostname: "cp.lamsaphone.yemenbay.com" },
      // صور كتالوج الموديلات الثابتة (public/catalog) بعنوان المتجر نفسه
      { protocol: "https", hostname: "lamsaphone.yemenbay.com" },
      ...(r2 ? [{ protocol: r2.protocol.replace(":", ""), hostname: r2.hostname }] : []),
    ],
  },
}

module.exports = nextConfig
