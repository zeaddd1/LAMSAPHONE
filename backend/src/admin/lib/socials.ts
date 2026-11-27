// نسخة لوحة التحكم من قواعد روابط التواصل (مطابقة لـ src/lib/home-config.ts؛ عدّلهما معاً)
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")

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