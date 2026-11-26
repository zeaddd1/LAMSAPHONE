// قواعد «كل منتج في قسمه»: من اسم المنتج وماركته تُحدَّد مسارات أقسامه (الرئيسي ثم الفرعي).
// تُستخدم مرة واحدة لإصلاح المنتجات السابقة (migration-scripts/fix-product-categories).
// الترتيب مهم: الإكسسوارات أولاً، لأن «كفرات Samsung S23» فيها اسم سامسونج لكنها كفر وليست جوالاً.

import { Modules } from "@medusajs/framework/utils"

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

// ---------- تطبيق القواعد على منتج ----------
type Scope = { resolve: (key: string) => any }
const normName = (x: string) => x.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/\s+/g, "").toLowerCase()

// يجد مسار الأقسام أو يُنشئ الناقص منه (الرابط = المسار، مثل الإضافة السريعة) ويعيد المعرّفات
export async function ensureCategoryPath(scope: Scope, path: CatPath): Promise<string[]> {
  const products = scope.resolve(Modules.PRODUCT)
  const cats = await products.listProductCategories({}, { take: 500, select: ["id", "name", "parent_category_id"] })
  const ids: string[] = []
  let parent: string | null = null
  for (let i = 0; i < path.length; i++) {
    let c: any = cats.find((x: any) => (x.parent_category_id || null) === parent && normName(x.name) === normName(path[i]))
    if (!c) {
      c = await products.createProductCategories({ name: path[i], handle: path.slice(0, i + 1).join("-").replace(/\s+/g, "-"), is_active: true, is_internal: false, ...(parent ? { parent_category_id: parent } : {}) } as any)
      cats.push(c)
    }
    parent = c.id
    ids.push(c.id)
  }
  return ids
}

// منتج أُضيف بلا قسم (من صفحة المنتجات الأصلية في Medusa مثلاً): يوضع في قسمه حسب اسمه. لا يغيّر قسماً اختاره المدير.
export async function autoCategorize(scope: Scope, productId: string): Promise<string[] | null> {
  const products = scope.resolve(Modules.PRODUCT)
  const p: any = await products.retrieveProduct(productId, { select: ["id", "title", "metadata"], relations: ["categories"] }).catch(() => null)
  if (!p || (p.categories || []).length) return null
  const paths = categoryPathsFor(p.title, p.metadata?.brand)
  if (!paths) return null
  const ids: string[] = []
  for (const path of paths) ids.push(...(await ensureCategoryPath(scope, path)))
  await products.updateProducts(p.id, { category_ids: Array.from(new Set(ids)) } as any)
  return ids
}
