import { Metadata } from "next"

import FeaturedProducts from "@modules/home/components/featured-products"
import { STORE } from "@lib/store-info"
import BannerCarousel from "@modules/home/components/banner-carousel"
import FeaturedPicks from "@modules/home/components/featured-picks"
import { asDesign, getHomeConfig } from "@lib/data/home-config"
import LatestProducts from "@modules/home/components/latest-products"
import { listCollections } from "@lib/data/collections"
import { getRegion } from "@lib/data/regions"

export const metadata: Metadata = {
  title: "لمسة فون | جوالات وإكسسوارات",
  description: "جوالات جديدة ومستعملة ومجددة وإكسسوارات أصلية، مع فحص شامل وتوصيل سريع.",
}

// الصفحة تقرأ الكوكيز فتُعرض ديناميكياً، وبيانات المنتجات مخزّنة 60 ثانية
export const dynamic = "force-dynamic"

export default async function Home(props: { params: Promise<{ countryCode: string }>; searchParams: Promise<{ preview_design?: string }> }) {
  const [{ countryCode }, sp] = await Promise.all([props.params, props.searchParams])
  const [region, { collections }, home] = await Promise.all([getRegion(countryCode), listCollections({ fields: "id, handle, title" }), getHomeConfig()])
  if (!region) return null

  // التصميم المختار في «واجهة المتجر»، أو معاينة المدير (?preview_design=) قبل الحفظ
  const design = sp.preview_design ? asDesign(sp.preview_design) : home.design
  if (design !== "classic") {
    // يُحمَّل كود التصميم المختار فقط
    const { default: DesignedHome } = await import("@modules/designs/designed-home")
    return (
      <>
        <DesignedHome design={design} home={home} region={region} />
        {collections?.length ? (
          <div className="py-12">
            <ul className="flex flex-col gap-x-6">
              <FeaturedProducts collections={collections} region={region} />
            </ul>
          </div>
        ) : null}
      </>
    )
  }

  return (
    <>
      {/* العروض من «واجهة المتجر» في اللوحة تظهر فقط إن وُجد عرض مفعّل؛ بدونها تبدأ الصفحة بالمنتجات مباشرة */}
      {home.banners.length ? <BannerCarousel banners={home.banners} /> : <h1 className="sr-only">{STORE.name}</h1>}
      <FeaturedPicks title={home.featured_title} region={region} />
      <LatestProducts region={region} />
      {collections?.length ? (
        <div className="py-12">
          <ul className="flex flex-col gap-x-6">
            <FeaturedProducts collections={collections} region={region} />
          </ul>
        </div>
      ) : null}
    </>
  )
}
