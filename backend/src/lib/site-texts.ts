import { Modules } from "@medusajs/framework/utils"

// نصوص واجهة المتجر القابلة للتعديل من صفحة "نصوص المتجر" في لوحة التحكم.
// تُحفظ التعديلات فقط في store.metadata.site_texts؛ الخانة الفارغة = النص الافتراضي أدناه.
// نسخة من النصوص الافتراضية موجودة أيضاً في storefront/src/lib/data/site-texts.ts (احتياط إن تعذّر الوصول للباك إند): عدّلهما معاً.

export type SiteTextField = { key: string; group: string; label: string; default: string; multiline?: boolean }

export const SITE_TEXT_FIELDS: SiteTextField[] = [
  { key: "hero_badge", group: "الصفحة الرئيسية", label: "الشارة الصغيرة", default: "لمسة فون" },
  { key: "hero_title", group: "الصفحة الرئيسية", label: "العنوان الكبير", default: "عروض الأسبوع" },
  { key: "hero_text", group: "الصفحة الرئيسية", label: "النص تحت العنوان", default: "أفضل الأسعار على الجوالات والسماعات والإكسسوارات الأصلية. التوصيل داخل المدينة أو الاستلام من المحل.", multiline: true },
  { key: "hero_cta", group: "الصفحة الرئيسية", label: "الزر البرتقالي", default: "تسوّق الآن" },
  { key: "hero_cta2", group: "الصفحة الرئيسية", label: "الزر الثاني", default: "الجوالات" },

  { key: "contact_title", group: "صفحة تواصل معنا", label: "عنوان الصفحة", default: "تواصل معنا" },
  { key: "contact_intro", group: "صفحة تواصل معنا", label: "النص الأول", default: "يسعدنا تواصلك معنا لأي استفسار عن المنتجات أو الطلبات.", multiline: true },
  { key: "contact_note", group: "صفحة تواصل معنا", label: "النص الأخير (التوصيل)", default: "🚚 نوصل داخل صنعاء وإلى المحافظات.", multiline: true },

  { key: "about_title", group: "صفحة من نحن", label: "عنوان الصفحة", default: "من نحن" },
  { key: "about_text", group: "صفحة من نحن", label: "نص الصفحة (كل سطر فقرة)", default: "لمسة فون للهواتف الذكية متجر متخصص في جوالات سامسونج وارد أمريكا بنظافة وكالة وفحص شامل، مع إكسسوارات أصلية.\nكل جهاز يُفحص قبل التسليم، وتفحصه بنفسك. نوفر التوصيل داخل صنعاء وإلى المحافظات.", multiline: true },

  { key: "returns_title", group: "صفحة سياسة الاسترجاع", label: "عنوان الصفحة", default: "سياسة الاسترجاع والاستبدال" },
  { key: "returns_text", group: "صفحة سياسة الاسترجاع", label: "نص الصفحة (كل سطر فقرة)", default: "يمكن استبدال أو استرجاع المنتج خلال 3 أيام من الاستلام إذا كان بحالته الأصلية ومع كامل ملحقاته وعلبته.\nالأجهزة المستعملة والمجدّدة تُفحص أمامك عند الاستلام، ويُذكر ضمانها في صفحة المنتج.\nلا يشمل الاسترجاع الأضرار الناتجة عن سوء الاستخدام.\nللطلب تواصل معنا عبر واتساب مع رقم الطلب.", multiline: true },

  { key: "links_tagline", group: "صفحة الروابط (رابط إنستغرام)", label: "النص تحت الشعار", default: "جوالات وإكسسوارات أصلية في صنعاء · توصيل سريع" },

  { key: "footer_title", group: "أسفل الصفحة (الفوتر)", label: "عنوان قائمة الروابط", default: "لمسة فون" },
  { key: "footer_about", group: "أسفل الصفحة (الفوتر)", label: "رابط من نحن", default: "من نحن" },
  { key: "footer_contact", group: "أسفل الصفحة (الفوتر)", label: "رابط تواصل معنا", default: "تواصل معنا" },
  { key: "footer_returns", group: "أسفل الصفحة (الفوتر)", label: "رابط سياسة الاسترجاع", default: "سياسة الاسترجاع" },
  { key: "footer_faq", group: "أسفل الصفحة (الفوتر)", label: "رابط الأسئلة الشائعة", default: "الأسئلة الشائعة" },
  { key: "footer_privacy", group: "أسفل الصفحة (الفوتر)", label: "رابط سياسة الخصوصية", default: "سياسة الخصوصية" },
  { key: "footer_track", group: "أسفل الصفحة (الفوتر)", label: "رابط تتبع الطلب", default: "تتبع الطلب" },
  { key: "footer_copyright", group: "أسفل الصفحة (الفوتر)", label: "سطر الحقوق (بعد السنة)", default: "لمسة فون للهواتف الذكية. جميع الحقوق محفوظة." },

  // شريط المزايا في تصاميم الواجهة (جاليري، بوتيك، لمسة سحرية)
  { key: "design_hero_eyebrow", group: "شريط المزايا (في تصاميم الواجهة)", label: "سطر صغير أعلى العنوان", default: "لمسة فون · صنعاء" },
  { key: "design_hero_title", group: "شريط المزايا (في تصاميم الواجهة)", label: "العنوان الكبير في التصاميم", default: "أجهزة أصلية بفحص دقيق، وأسعار مباشرة من المحل." },
  { key: "design_hero_text", group: "شريط المزايا (في تصاميم الواجهة)", label: "النص تحت العنوان", default: "تشكيلة مختارة من أحدث الجوالات والإكسسوارات الأصلية. استلام مباشر من شارع القصر أو توصيل داخل صنعاء وإلى المحافظات.", multiline: true },
  { key: "design_hero_cta", group: "شريط المزايا (في تصاميم الواجهة)", label: "زر التصفح", default: "تصفح المنتجات" },
  { key: "design_catalog_title", group: "شريط المزايا (في تصاميم الواجهة)", label: "عنوان قائمة المنتجات", default: "جميع المنتجات المتوفرة" },
  { key: "design_footer_about", group: "شريط المزايا (في تصاميم الواجهة)", label: "وصف المتجر في أسفل الصفحة", default: "متجر متخصص في الهواتف الذكية والإكسسوارات الأصلية في صنعاء.", multiline: true },
  { key: "design_metric_1", group: "شريط المزايا (في تصاميم الواجهة)", label: "ميزة قصيرة 1 (تحت العنوان)", default: "فحص كامل قبل الاستلام" },
  { key: "design_metric_2", group: "شريط المزايا (في تصاميم الواجهة)", label: "ميزة قصيرة 2", default: "الأسعار بعملتك" },
  { key: "design_metric_3", group: "شريط المزايا (في تصاميم الواجهة)", label: "ميزة قصيرة 3", default: "توصيل أو استلام من المحل" },
  { key: "design_std_1", group: "شريط المزايا (في تصاميم الواجهة)", label: "ميزة 1 (العنوان ثم سطر الشرح)", default: "فحص قبل الاستلام\nكل جهاز يُفحص قبل التسليم، وتفحصه بنفسك عند الاستلام.", multiline: true },
  { key: "design_std_2", group: "شريط المزايا (في تصاميم الواجهة)", label: "ميزة 2", default: "الأسعار بعملتك\nاختر الدولار أو الريال السعودي أو الريال اليمني من أعلى الصفحة.", multiline: true },
  { key: "design_std_3", group: "شريط المزايا (في تصاميم الواجهة)", label: "ميزة 3", default: "استلام أو توصيل\nتفضّل بزيارة المحل في شارع القصر أمام السيفي، أو اطلب التوصيل.", multiline: true },
  { key: "design_std_4", group: "شريط المزايا (في تصاميم الواجهة)", label: "ميزة 4", default: "رد سريع عبر واتساب\nاسأل عن أي جهاز أو سعر، ونرد عليك مباشرة.", multiline: true },

  // منشورات ميتا وThreads وتيليجرام: بدايات إضافية وخواتيم جاهزة تُكتب تلقائياً (لا تظهر في صفحات المتجر)
  { key: "post_openings", group: "منشورات السوشيال: البدايات والخواتيم", label: "بدايات خاصة بلمسة فون (كل سطر بداية، {name} = اسم المنتج)", default: "✨ جديدنا في لمسة فون: {name}\nمع لمسة فون، {name} صار بين يديك\n📱 من لمسة فون إليك: {name}", multiline: true },
  { key: "post_closing_main", group: "منشورات السوشيال: البدايات والخواتيم", label: "الخاتمة الأساسية (تلقائية لكل المنتجات)", default: "✅ أصلي ومفحوص | 🛡️ ضمان | 🚚 توصيل للمحافظات\n📍 صنعاء - شارع القصر، أمام السيفي", multiline: true },
  { key: "post_closing_us", group: "منشورات السوشيال: البدايات والخواتيم", label: "خاتمة الأجهزة الوارد الأمريكي (تختارها بنفسك)", default: "🇺🇸 وارد أمريكي بنظافة وكالة | ✅ فحص شامل | 🛡️ ضمان\n📍 صنعاء - شارع القصر، أمام السيفي | 🚚 توصيل للمحافظات", multiline: true },
  { key: "post_closing_trust", group: "منشورات السوشيال: البدايات والخواتيم", label: "خاتمة الثقة", default: "💯 ثقتكم أمانة: أجهزة أصلية بضمان، وتفحصها بنفسك قبل الاستلام\n📍 صنعاء - شارع القصر | 🚚 توصيل للمحافظات", multiline: true },
]

// البدايات الإضافية والخواتيم للمنشورات (من «نصوص المتجر»، وإلا الافتراضي)
export type PostTexts = { openings: string[]; closings: { key: string; label: string; text: string }[] }
export function postTextsFrom(texts: Record<string, string>): PostTexts {
  return {
    openings: (texts.post_openings || "").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 8),
    closings: [
      { key: "main", label: "✅ الأساسية", text: texts.post_closing_main || "" },
      { key: "us", label: "🇺🇸 وارد أمريكي", text: texts.post_closing_us || "" },
      { key: "trust", label: "💯 الثقة", text: texts.post_closing_trust || "" },
    ].filter((c) => c.text.trim()),
  }
}
export async function getPostTexts(scope: { resolve: (key: string) => any }): Promise<PostTexts> {
  return postTextsFrom(mergeSiteTexts(await getSiteTextOverrides(scope)))
}
// الخاتمة التلقائية دائماً «الأساسية» لكل المنتجات. «وارد أمريكي» و«الثقة» يختارهما المدير بنفسه فقط.
export function autoClosing(pt: PostTexts, _brand?: string | null): string {
  return pt.closings.find((c) => c.key === "main")?.text || ""
}

const KEYS = new Set(SITE_TEXT_FIELDS.map((f) => f.key))
const MAX = 2000

/** يقبل فقط المفاتيح المعروفة، نصوصاً عادية بطول معقول. الفارغ يُحذف فيعود الافتراضي. */
export function cleanSiteTexts(input: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  if (!input || typeof input !== "object") return out
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (!KEYS.has(k) || typeof v !== "string") continue
    const s = v.replace(/\r\n/g, "\n").trim().slice(0, MAX)
    if (s) out[k] = s
  }
  return out
}

/** النصوص النهائية للواجهة: التعديل إن وُجد، وإلا الافتراضي */
export function mergeSiteTexts(overrides: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const f of SITE_TEXT_FIELDS) out[f.key] = overrides[f.key] || f.default
  return out
}

type Scope = { resolve: (key: string) => any }

export async function getSiteTextOverrides(scope: Scope): Promise<Record<string, string>> {
  const [store] = await scope.resolve(Modules.STORE).listStores({}, { take: 1, select: ["id", "metadata"] })
  return cleanSiteTexts((store?.metadata as any)?.site_texts)
}

export async function saveSiteTextOverrides(scope: Scope, input: unknown): Promise<Record<string, string>> {
  const storeService = scope.resolve(Modules.STORE)
  const [store] = await storeService.listStores({}, { take: 1, select: ["id", "metadata"] })
  if (!store) throw new Error("no store")
  const next = cleanSiteTexts(input)
  await storeService.updateStores(store.id, { metadata: { ...(store.metadata || {}), site_texts: next } })
  return next
}
