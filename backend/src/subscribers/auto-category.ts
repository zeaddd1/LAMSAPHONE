import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { autoCategorize } from "../lib/category-rules"

// منتج جديد بلا قسم (أُضيف من صفحة المنتجات في لوحة Medusa): يوضع تلقائياً في قسمه الصحيح حسب اسمه
// (كفر ← إكسسوارات › كفرات، ساعة ← ساعات ذكية، سامسونج ← جوالات › سامسونج…). القسم الذي يختاره المدير لا يُغيَّر.
export default async function autoCategoryHandler({ event: { data }, container }: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve("logger")
  try {
    const ids = await autoCategorize(container, data.id)
    if (ids) logger.info(`auto-category: product ${data.id} placed in ${ids.length} categories`)
  } catch (e: any) {
    logger.warn(`auto-category: ${e?.message || e}`)
  }
}

export const config: SubscriberConfig = { event: "product.created" }
