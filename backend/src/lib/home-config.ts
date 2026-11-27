// إعدادات واجهة المتجر (الإعلانات والمنتجات المميزة) تُحفظ في store.metadata.lamsa_home
// من صفحة "واجهة المتجر" في لوحة التحكم، وتُقرأ هنا بعد تنظيفها (لا تُرجع أي بيانات أخرى من المتجر).

export type HomeBanner = {
  id: string
  active: boolean
  badge: string
  title: string
  subtitle: string
  cta: string
  link: string
  image: string
  theme: "navy" | "orange" | "dark" | "light"
}
// تصميم واجهة المتجر الذي يختاره المدير من «واجهة المتجر»: classic الحالي (الافتراضي)، gallery، boutique، magic
export const STORE_DESIGNS = ["classic", "gallery", "boutique", "magic"] as const
export type StoreDesign = (typeof STORE_DESIGNS)[number]
export type HomeConfig = { banners: HomeBanner[]; featured: string[]; featured_title: string; design: StoreDesign; socials: SocialLink[] }

const THEMES = ["navy", "orange", "dark", "light"]
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")
// الروابط: داخلية تبدأ بـ / أو https فقط (لا javascript: ولا غيره)
const safeLink = (v: unknown) => {
  const s = str(v, 300)
  return s.startsWith("/") && !s.startsWith("//") ? s : /^https:\/\//i.test(s) ? s : ""
}
const safeImage = (v: unknown) => {
  const s = str(v, 500)
  return /^https?:\/\//i.test(s) ? s : ""
}

export function cleanHomeConfig(raw: any, telegramChat?: unknown): HomeConfig {
  const banners = (Array.isArray(raw?.banners) ? raw.banners : []).slice(0, 8).map((b: any, i: number) => ({
    id: str(b?.id, 40) || `b${i}`,
    active: b?.active !== false,
    badge: str(b?.badge, 40),
    title: str(b?.title, 90),
    subtitle: str(b?.subtitle, 200),
    cta: str(b?.cta, 30),
    link: safeLink(b?.link),
    image: safeImage(b?.image),
    // الخلفية البيضاء هي الافتراضية (الكحلي القديم صار أبيض بطلب صاحب المتجر)
    theme: b?.theme === "navy" || !THEMES.includes(b?.theme) ? "light" : b.theme,
  }))
  const featured = (Array.isArray(raw?.featured) ? raw.featured : [])
    .filter((id: unknown) => typeof id === "string" && /^prod_[A-Za-z0-9]+$/.test(id))
    .slice(0, 24)
  const design: StoreDesign = (STORE_DESIGNS as readonly string[]).includes(raw?.design) ? raw.design : "classic"
  return { banners: banners.filter((b: HomeBanner) => b.title), featured, featured_title: str(raw?.featured_title, 60), design, socials: cleanSocials(raw?.socials, telegramChat) }
}

// روابط التواصل في فوتر المتجر: رابط + تشغيل/إخفاء لكل شبكة. https فقط، ونطاق الشبكة الصحيح فقط.
export const SOCIALS = ["whatsapp", "instagram", "facebook", "snapchat", "tiktok", "telegram"] as const
export type SocialKey = (typeof SOCIALS)[number]
export type SocialLink = { key: SocialKey; url: string; on: boolean }
const SOCIAL_HOSTS: Record<SocialKey, RegExp> = {
  whatsapp: /^(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|(www\.)?whatsapp\.com)$/i,
  instagram: /^(www\.)?instagram\.com$/i,
  facebook: /^((www|m|web)\.)?(facebook\.com|fb\.com)$/i,
  snapchat: /^(www\.)?snapchat\.com$/i,
  tiktok: /^((www|vm|vt)\.)?tiktok\.com$/i,
  telegram: /^(t\.me|telegram\.me)$/i,
}
/** يقبل الرابط فقط إن كان https ومن نطاق الشبكة نفسها، وإلا يرجع "" */
export function safeSocialUrl(key: SocialKey, v: unknown): string {
  const s = str(v, 300)
  if (!s) return ""
  try {
    const u = new URL(s)
    if (u.protocol !== "https:" || u.username || u.password || !SOCIAL_HOSTS[key].test(u.hostname)) return ""
    return u.toString()
  } catch {
    return ""
  }
}
export const DEFAULT_SOCIALS: SocialLink[] = [
  { key: "whatsapp", url: "https://wa.me/967777128281", on: true },
  { key: "instagram", url: "https://www.instagram.com/lamsaphone7/", on: true },
  { key: "facebook", url: "", on: false },
  { key: "snapchat", url: "", on: false },
  { key: "tiktok", url: "", on: false },
  { key: "telegram", url: "", on: false },
]
/** قناة تيليجرام من تبويب تيليجرام (إن كانت عامة باسم @...) لتعبئة رابطها تلقائياً */
export function telegramFromChat(chatId: unknown): string {
  const m = typeof chatId === "string" ? chatId.trim().match(/^@([A-Za-z][A-Za-z0-9_]{3,31})$/) : null
  return m ? `https://t.me/${m[1]}` : ""
}
export function cleanSocials(raw: unknown, telegramChat?: unknown): SocialLink[] {
  const saved = Array.isArray(raw) ? raw : null
  return SOCIALS.map((key) => {
    const def = DEFAULT_SOCIALS.find((d) => d.key === key)!
    const r = saved?.find((x: any) => x?.key === key)
    if (!r) {
      // لم يُحفظ بعد: القيم الافتراضية، وتيليجرام من القناة المربوطة
      const tg = key === "telegram" ? telegramFromChat(telegramChat) : ""
      return tg ? { key, url: tg, on: true } : { ...def }
    }
    const url = safeSocialUrl(key, r.url)
    return { key, url, on: Boolean(r.on) && Boolean(url) }
  })
}