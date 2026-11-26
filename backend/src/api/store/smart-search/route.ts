import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { Indexed, indexDocs, search } from "../../../lib/smart-search"

// بحث ذكي للمتجر: يعيد أرقام المنتجات مرتبة حسب الأقرب، مع «هل تقصد» عند الخطأ الإملائي.
// الفهرس في الذاكرة ويُحدَّث كل دقيقتين (عدد المنتجات صغير، فلا حاجة لخدمة بحث منفصلة).
let cache: { at: number; index: Indexed[] } | null = null
const TTL = 120_000

async function getIndex(req: MedusaRequest): Promise<Indexed[]> {
  if (cache && Date.now() - cache.at < TTL) return cache.index
  const products = req.scope.resolve(Modules.PRODUCT)
  const list = await products.listProducts({ status: "published" }, { take: 2000, select: ["id", "title", "subtitle", "handle", "description", "metadata"], relations: ["categories", "options", "options.values"] })
  const docs = list.map((p: any) => ({
    id: p.id,
    title: p.title || "",
    subtitle: p.subtitle || "",
    handle: p.handle || "",
    description: p.description || "",
    categories: (p.categories || []).map((c: any) => c.name),
    // الألوان والسعات من خيارات المنتج (أحمر، 256GB…) حتى يجدها البحث
    options: [p.metadata?.storage, p.metadata?.condition, ...(p.options || []).flatMap((o: any) => (o.values || []).map((v: any) => v.value))].filter((x) => typeof x === "string") as string[],
    extra: [p.metadata?.brand, p.metadata?.model, ...Object.values(p.metadata?.specs || {})].filter((x) => typeof x === "string") as string[],
  }))
  cache = { at: Date.now(), index: indexDocs(docs) }
  return cache.index
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const q = String((req.query as any)?.q || "").slice(0, 80)
  const limit = Math.min(48, Math.max(1, Number((req.query as any)?.limit) || 24))
  if (!q.trim()) {
    res.json({ ids: [], approximate: false })
    return
  }
  const r = search(await getIndex(req), q, limit)
  res.setHeader("Cache-Control", "public, max-age=30")
  res.json(r)
}
