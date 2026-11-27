import { listProducts } from "@lib/data/products"
import { PREVIEW_FIELDS } from "@lib/util/product-fields"
import { getRegion } from "@lib/data/regions"
import SearchBox from "@modules/layout/components/search-box"
import ProductPreview from "@modules/products/components/product-preview"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import { HttpTypes } from "@medusajs/types"
import { whatsappLink } from "@lib/store-info"

const BACKEND = process.env.MEDUSA_BACKEND_URL || "http://localhost:9000"
type Smart = { ids: string[]; approximate: boolean; suggestion?: string; service?: { key: string; label: string } }
async function smartSearch(q: string): Promise<Smart | null> {
  // محاولتان: إن كان الخادم يعيد التشغيل لحظياً نعيد بعد ثانية بدل إظهار خطأ
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(`${BACKEND}/store/smart-search?q=${encodeURIComponent(q)}&limit=24`, {
        headers: { "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "" },
        // بلا تخزين: نتيجة البحث دائماً من آخر نسخة (الباك إند نفسه يخزّن الفهرس دقيقتين)
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      })
      if (r.ok) return await r.json()
      if (r.status < 500) return null
    } catch {}
    if (attempt === 0) await new Promise((res) => setTimeout(res, 1000))
  }
  return null
}

export const metadata: Metadata = { title: "بحث", robots: { index: false } }
export const dynamic = "force-dynamic"

type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ q?: string }>
}

// صفحة نتائج البحث: بحث ذكي يتحمّل الأخطاء الإملائية ويفهم العربي والإنجليزي (سامسنج، ايفن 15، سماعه…)
export default async function SearchPage(props: Props) {
  const { countryCode } = await props.params
  const q = ((await props.searchParams).q || "").trim().slice(0, 80)
  const region = await getRegion(countryCode)
  if (!region) notFound()

  // بحث ذكي من الباك إند (تصحيح الأخطاء، عربي/إنجليزي، أقرب النتائج)، ثم المنتجات بأسعار منطقة الزبون وبنفس الترتيب
  const smart = q ? await smartSearch(q) : null
  let products: HttpTypes.StoreProduct[] = []
  if (smart?.ids.length) {
    // إن تعذّر الوصول للمتجر لحظياً (أثناء إعادة تشغيل الخادم) تظهر بطاقة واتساب بدل صفحة خطأ
    const list = await listProducts({ countryCode, queryParams: { id: smart.ids, limit: smart.ids.length, fields: PREVIEW_FIELDS } as any })
      .then(({ response }) => response.products)
      .catch(() => [] as HttpTypes.StoreProduct[])
    const pos = new Map(smart.ids.map((id, i) => [id, i]))
    products = list.sort((x, y) => (pos.get(x.id) ?? 99) - (pos.get(y.id) ?? 99))
  } else if (q && !smart) {
    // الباك إند لم يرد: البحث العادي
    products = await listProducts({ countryCode, queryParams: { q, limit: 24, fields: PREVIEW_FIELDS } as any })
      .then(({ response }) => response.products)
      .catch(() => [])
  }
  const approximate = Boolean(smart?.approximate && products.length)

  return (
    <div className="content-container py-8">
      <h1 className="mb-4 text-2xl font-bold text-brand-navy">{q ? `نتائج البحث عن «${q}»` : "ابحث في المتجر"}</h1>
      <SearchBox initial={q} className="mb-6 max-w-md" />
      {smart?.suggestion && (
        <p className="mb-3 text-sm">
          هل تقصد:{" "}
          <a className="font-bold text-brand-orange underline" href={`/${countryCode}/search?q=${encodeURIComponent(smart.suggestion)}`}>
            {smart.suggestion}
          </a>
          ؟
        </p>
      )}
      {/* خدمة (صيانة، برمجة، تقسيط…) أو لا توجد نتيجة: بطاقة تواصل عبر واتساب بدل الصفحة الفارغة */}
      {q && (smart?.service || !products.length) && (
        <div className="mb-6 flex flex-col gap-2 rounded-xl border border-[#25D366]/40 bg-[#25D366]/5 p-4">
          <p className="font-bold text-brand-navy">
            {smart?.service ? `تسأل عن ${smart.service.label}؟` : "لم نجد ما تبحث عنه في المتجر الآن"}
          </p>
          <p className="text-sm text-ui-fg-subtle">
            {smart?.service ? "تواصل معنا عبر واتساب ونجيبك بكل التفاصيل." : "راسلنا عبر واتساب واكتب ما تحتاجه، ونوفره لك أو نقترح عليك الأنسب."}
          </p>
          <a
            href={whatsappLink(`مرحباً لمسة فون، أسأل عن: ${q}`)}
            target="_blank"
            rel="noopener noreferrer"
            className="self-start rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white"
          >
            💬 تواصل معنا عبر واتساب
          </a>
        </div>
      )}
      {approximate && <p className="mb-4 text-ui-fg-subtle">لم نجد تطابقاً تاماً، وهذه أقرب المنتجات لبحثك:</p>}
      <ul className="lp-grid grid grid-cols-2 gap-x-6 gap-y-8 small:grid-cols-3 medium:grid-cols-4">
        {products.map((p) => (
          <li key={p.id}>
            <ProductPreview product={p} region={region} />
          </li>
        ))}
      </ul>
    </div>
  )
}
