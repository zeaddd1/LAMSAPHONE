import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import SearchBox from "@modules/layout/components/search-box"
import ProductPreview from "@modules/products/components/product-preview"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import { HttpTypes } from "@medusajs/types"

const BACKEND = process.env.MEDUSA_BACKEND_URL || "http://localhost:9000"
async function smartSearch(q: string): Promise<{ ids: string[]; approximate: boolean; suggestion?: string } | null> {
  try {
    const r = await fetch(`${BACKEND}/store/smart-search?q=${encodeURIComponent(q)}&limit=24`, {
      headers: { "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "" },
      next: { revalidate: 30 },
    })
    return r.ok ? await r.json() : null
  } catch {
    return null
  }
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
    const list = await listProducts({ countryCode, queryParams: { id: smart.ids, limit: smart.ids.length } as any }).then(({ response }) => response.products)
    const pos = new Map(smart.ids.map((id, i) => [id, i]))
    products = list.sort((x, y) => (pos.get(x.id) ?? 99) - (pos.get(y.id) ?? 99))
  } else if (q && !smart) {
    // الباك إند لم يرد: البحث العادي
    products = await listProducts({ countryCode, queryParams: { q, limit: 24 } as any }).then(({ response }) => response.products)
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
      {approximate && <p className="mb-4 text-ui-fg-subtle">لم نجد تطابقاً تاماً، وهذه أقرب المنتجات لبحثك:</p>}
      {q && !products.length && <p className="text-ui-fg-subtle">لا توجد نتائج. جرّب اسماً أقصر مثل «S24» أو «شاحن».</p>}
      <ul className="grid grid-cols-2 gap-x-6 gap-y-8 small:grid-cols-3 medium:grid-cols-4">
        {products.map((p) => (
          <li key={p.id}>
            <ProductPreview product={p} region={region} />
          </li>
        ))}
      </ul>
    </div>
  )
}
