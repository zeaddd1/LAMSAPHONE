// قواعد «كل منتج في قسمه»: من اسم المنتج وماركته تُحدَّد مسارات أقسامه (الرئيسي ثم الفرعي).
// تُستخدم مرة واحدة لإصلاح المنتجات السابقة (migration-scripts/fix-product-categories).
// الترتيب مهم: الإكسسوارات أولاً، لأن «كفرات Samsung S23» فيها اسم سامسونج لكنها كفر وليست جوالاً.

export type CatPath = string[]

const has = (s: string, re: RegExp) => re.test(s)

export function categoryPathsFor(title: string, brand?: string | null): CatPath[] | null {
  const t = (title || "").toLowerCase()
  const apple = /apple/i.test(brand || "") || has(t, /آبل|ابل|apple|iphone|آيفون|ايفون|airpods|إيربودز|ايربودز/)
  if (has(t, /ساعة|ساعه|watch/)) return [["ساعات ذكية", ...(apple ? ["آبل"] : [])]]
  if (has(t, /إيرتاغ|ايرتاغ|airtag/)) return [["إكسسوارات"]]
  if (has(t, /كفر|كفرات|غلاف|اغلفه|أغلفة|اغلفة|جراب|case|cover/)) return [["إكسسوارات", "كفرات"]]
  if (has(t, /باور|power\s*bank|powerbank/)) return [["إكسسوارات", "باور بانك"]]
  if (has(t, /شاحن|شواحن|كيبل|كابل|charger|cable|magsafe/)) return [["إكسسوارات", "شواحن وكابلات"]]
  if (has(t, /سماع|إيربودز|ايربودز|airpods|buds|earbud|headphone/)) return [["سماعات", ...(apple ? ["آبل"] : [])]]
  if (has(t, /سامسونج|samsung|galax|جالاكسي|جالكسي/) || /^s\d{1,2}\b/i.test(title.trim())) return [["جوالات", "سامسونج"]]
  if (has(t, /آيفون|ايفون|iphone/)) return [["جوالات", "آيفون"]]
  return null
}
