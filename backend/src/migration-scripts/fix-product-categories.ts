import type { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { categoryPathsFor } from "../lib/category-rules"

// يعمل مرة واحدة عند النشر: يعيد كل منتج سابق إلى قسمه الصحيح (جوالات › سامسونج، جوالات › آيفون، سماعات › آبل،
// إكسسوارات › كفرات/شواحن وكابلات/باور بانك، ساعات ذكية › آبل). يحفظ نسخة من الأقسام القديمة في بيانات المتجر
// (store.metadata.category_backup) قبل أي تغيير، والمنتجات غير الواضحة لا تُلمس وتُذكر في السجل.
export default async function fixProductCategories({ container }: ExecArgs) {
  const logger = container.resolve("logger")
  const products = container.resolve(Modules.PRODUCT)
  const storeSvc = container.resolve(Modules.STORE)

  // الأقسام الحالية، وإنشاء الناقص منها بنفس أسلوب الإضافة السريعة (الرابط = المسار)
  const cats = await products.listProductCategories({}, { take: 500, select: ["id", "name", "handle", "parent_category_id"] })
  const norm = (x: string) => x.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/\s+/g, "").toLowerCase()
  const ALIAS: Record<string, string[]> = { آبل: ["ابل", "آيفون", "ايفون"] }
  const find = (name: string, parent: string | null) =>
    cats.find((c: any) => (c.parent_category_id || null) === parent && [name, ...(ALIAS[name] || [])].some((n) => norm(c.name) === norm(n)))
  const ensure = async (path: string[]): Promise<string[]> => {
    const ids: string[] = []
    let parent: string | null = null
    for (let i = 0; i < path.length; i++) {
      let c: any = find(path[i], parent)
      if (!c) {
        c = await products.createProductCategories({ name: path[i], handle: path.slice(0, i + 1).join("-").replace(/\s+/g, "-"), is_active: true, is_internal: false, ...(parent ? { parent_category_id: parent } : {}) } as any)
        cats.push(c)
        logger.info(`fix-product-categories: created category ${path.slice(0, i + 1).join(" › ")}`)
      }
      parent = c.id
      ids.push(c.id)
    }
    return ids
  }

  const list = await products.listProducts({}, { take: 2000, select: ["id", "title", "metadata"], relations: ["categories"] })

  // نسخة احتياطية أولاً
  const [store] = await storeSvc.listStores({}, { take: 1, select: ["id", "metadata"] })
  if (store && !(store.metadata as any)?.category_backup) {
    const backup = { taken_at: new Date().toISOString(), products: list.map((p: any) => ({ id: p.id, title: p.title, category_ids: (p.categories || []).map((c: any) => c.id) })) }
    await storeSvc.updateStores(store.id, { metadata: { ...(store.metadata || {}), category_backup: backup } })
  }

  let changed = 0
  const unsure: string[] = []
  for (const p of list as any[]) {
    const paths = categoryPathsFor(p.title, p.metadata?.brand)
    if (!paths) {
      unsure.push(p.title)
      continue
    }
    const target = Array.from(new Set((await Promise.all(paths.map(ensure))).flat())).sort()
    const current = (p.categories || []).map((c: any) => c.id).sort()
    if (JSON.stringify(target) === JSON.stringify(current)) continue
    await products.updateProducts(p.id, { category_ids: target } as any)
    changed++
  }

  // قسم «شواحن» الرئيسي مكرر لـ «إكسسوارات › شواحن وكابلات»: يُحذف فقط إن كان فارغاً
  const removed: string[] = []
  const dup: any = cats.find((c: any) => !c.parent_category_id && norm(c.name) === norm("شواحن"))
  if (dup) {
    const inDup = await products.listProducts({ categories: { id: [dup.id] } } as any, { take: 1, select: ["id"] })
    const kids = cats.filter((c: any) => c.parent_category_id === dup.id)
    if (!inDup.length && !kids.length) {
      await products.deleteProductCategories([dup.id])
      removed.push(dup.name)
    }
  }

  logger.info(`fix-product-categories: ${changed} of ${list.length} products moved; unsure (unchanged): ${unsure.length ? unsure.join(" | ") : "none"}; removed empty: ${removed.join(", ") || "none"}`)
  if (store) {
    const [s] = await storeSvc.listStores({}, { take: 1, select: ["id", "metadata"] })
    await storeSvc.updateStores(s.id, { metadata: { ...(s.metadata || {}), category_fix_report: { at: new Date().toISOString(), changed, total: list.length, unsure, removed } } })
  }
}
