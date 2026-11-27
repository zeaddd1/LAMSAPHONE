import { retrieveCart } from "@lib/data/cart"
import { listCategories } from "@lib/data/categories"
import HeaderClient from "./header-client"

// هيدر تصاميم «جاليري» و«بوتيك» و«لمسة سحرية» (كما في ملفات التصميم): شريط علوي بالعنوان والرقم والعملات،
// ثم هيدر ثابت بثلاثة أعمدة (الشعار، الأقسام، البحث والسلة) وشريط بحث ينزل عند الضغط، وقائمة جانبية للجوال.
// الشكل يختلف لكل تصميم من designs.css. يُحمَّل هذا الملف فقط عندما يكون التصميم المحفوظ غير «الحالي».
export default async function DesignHeader() {
  const [categories, cart] = await Promise.all([listCategories().catch(() => []), retrieveCart().catch(() => null)])
  const top = (categories || [])
    .filter((c) => !c.parent_category)
    .slice(0, 6)
    .map((c) => ({ name: c.name, handle: c.handle }))
  const count = (cart?.items || []).reduce((n, i) => n + (i.quantity || 0), 0)
  return <HeaderClient categories={top} cartCount={count} />
}
