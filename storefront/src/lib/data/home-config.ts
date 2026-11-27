import "server-only"

const BACKEND = process.env.MEDUSA_BACKEND_URL || "http://localhost:9000"

export type HomeBanner = { id: string; badge: string; title: string; subtitle: string; cta: string; link: string; image: string; theme: string }
// تصميم الواجهة الذي اختاره المدير في «واجهة المتجر» (الحالي هو الافتراضي)
export const DESIGNS = ["classic", "gallery", "boutique", "magic"] as const
export type Design = (typeof DESIGNS)[number]
export const asDesign = (v: unknown): Design => ((DESIGNS as readonly string[]).includes(String(v)) ? (v as Design) : "classic")

// روابط التواصل في الفوتر (من «واجهة المتجر» في اللوحة): الظاهرة فقط
export const SOCIALS = ["whatsapp", "instagram", "facebook", "snapchat", "tiktok", "telegram"] as const
export type SocialKey = (typeof SOCIALS)[number]
export type Social = { key: SocialKey; url: string }
const HOSTS: Record<SocialKey, RegExp> = {
  whatsapp: /^(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|(www\.)?whatsapp\.com)$/i,
  instagram: /^(www\.)?instagram\.com$/i,
  facebook: /^((www|m|web)\.)?(facebook\.com|fb\.com)$/i,
  snapchat: /^(www\.)?snapchat\.com$/i,
  tiktok: /^((www|vm|vt)\.)?tiktok\.com$/i,
  telegram: /^(t\.me|telegram\.me)$/i,
}
// فحص ثانٍ هنا أيضاً: https فقط ومن نطاق الشبكة نفسها
const cleanSocials = (raw: unknown): Social[] =>
  (Array.isArray(raw) ? raw : []).flatMap((s: any) => {
    const key = s?.key as SocialKey
    if (!(SOCIALS as readonly string[]).includes(key) || typeof s?.url !== "string") return []
    try {
      const u = new URL(s.url)
      return u.protocol === "https:" && HOSTS[key].test(u.hostname) ? [{ key, url: u.toString() }] : []
    } catch {
      return []
    }
  })
const DEFAULT_SOCIALS: Social[] = [
  { key: "whatsapp", url: "https://wa.me/967777128281" },
  { key: "instagram", url: "https://www.instagram.com/lamsaphone7/" },
]

export type HomeConfig = { banners: HomeBanner[]; featured: string[]; featured_title: string; design: Design; socials: Social[] }

/** إعدادات الصفحة الرئيسية (الإعلانات والمنتجات المميزة والتصميم وروابط التواصل) من لوحة التحكم، كاش دقيقة */
export async function getHomeConfig(): Promise<HomeConfig> {
  const empty: HomeConfig = { banners: [], featured: [], featured_title: "", design: "classic", socials: DEFAULT_SOCIALS }
  try {
    const res = await fetch(`${BACKEND}/store/home-config`, {
      headers: { "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "" },
      next: { revalidate: 60, tags: ["home-config"] },
    })
    if (!res.ok) return empty
    const j = await res.json()
    return {
      banners: j.banners ?? [],
      featured: j.featured ?? [],
      featured_title: j.featured_title ?? "",
      design: asDesign(j.design),
      socials: Array.isArray(j.socials) ? cleanSocials(j.socials) : DEFAULT_SOCIALS,
    }
  } catch {
    return empty
  }
}
