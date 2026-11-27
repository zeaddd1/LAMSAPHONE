import "server-only"

const BACKEND = process.env.MEDUSA_BACKEND_URL || "http://localhost:9000"

export type HomeBanner = { id: string; badge: string; title: string; subtitle: string; cta: string; link: string; image: string; theme: string }
// تصميم الواجهة الذي اختاره المدير في «واجهة المتجر» (الحالي هو الافتراضي)
export const DESIGNS = ["classic", "gallery", "boutique", "magic"] as const
export type Design = (typeof DESIGNS)[number]
export const asDesign = (v: unknown): Design => ((DESIGNS as readonly string[]).includes(String(v)) ? (v as Design) : "classic")
export type HomeConfig = { banners: HomeBanner[]; featured: string[]; featured_title: string; design: Design }

/** إعدادات الصفحة الرئيسية (الإعلانات والمنتجات المميزة) من لوحة التحكم، كاش دقيقة */
export async function getHomeConfig(): Promise<HomeConfig> {
  const empty: HomeConfig = { banners: [], featured: [], featured_title: "", design: "classic" }
  try {
    const res = await fetch(`${BACKEND}/store/home-config`, {
      headers: { "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "" },
      next: { revalidate: 60, tags: ["home-config"] },
    })
    if (!res.ok) return empty
    const j = await res.json()
    return { banners: j.banners ?? [], featured: j.featured ?? [], featured_title: j.featured_title ?? "", design: asDesign(j.design) }
  } catch {
    return empty
  }
}
