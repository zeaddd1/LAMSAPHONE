import { listProducts } from "@lib/data/products"
import { getSiteTexts, paragraphs } from "@lib/data/site-texts"
import type { Design, HomeConfig } from "@lib/data/home-config"
import { STORE, whatsappLink } from "@lib/store-info"
import { getProductPrice } from "@lib/util/get-product-price"
import { PREVIEW_FIELDS } from "@lib/util/product-fields"
import { sortProducts } from "@lib/util/sort-products"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import BannerCarousel from "@modules/home/components/banner-carousel"
import FeaturedPicks from "@modules/home/components/featured-picks"
import LatestProducts from "@modules/home/components/latest-products"
import PreviewPrice from "@modules/products/components/product-preview/price"
import Image from "next/image"

// الصفحة الرئيسية لتصاميم «جاليري» و«بوتيك» و«لمسة سحرية»: نفس المحتوى الحقيقي من المتجر
// (النصوص من «نصوص المتجر»، والمنتجات المرتّبة، والعروض، والأقسام)، والشكل من designs.css حسب التصميم.

const ranked = (p: HttpTypes.StoreProduct) => {
  const r = (p.metadata as any)?.rank
  return r !== null && r !== undefined && r !== "" && Number.isFinite(Number(r))
}

// أول 3 منتجات في ترتيب العرض (أو الأحدث) للعرض الكبير أعلى الصفحة
async function spotlight(region: HttpTypes.StoreRegion) {
  const {
    response: { products },
  } = await listProducts({ regionId: region.id, queryParams: { limit: 100, fields: PREVIEW_FIELDS } as any })
  const top = sortProducts(products.filter(ranked), "created_at")
  return (top.length ? top : sortProducts(products, "created_at")).slice(0, 3)
}

function Stage({ products }: { products: HttpTypes.StoreProduct[] }) {
  if (!products.length) return null
  return (
    <div className="lp-stage">
      {/* مبدّل بلا JavaScript: أزرار راديو و CSS فقط */}
      {products.map((p, i) => (
        <input key={p.id} className="lp-stage-radio" type="radio" name="lp-stage" id={`lp-st-${i}`} defaultChecked={i === 0} aria-label={p.title} />
      ))}
      <div className="lp-stage-panels">
        {products.map((p, i) => {
          const { cheapestPrice } = getProductPrice({ product: p })
          const img = p.thumbnail || (p.images as any)?.[0]?.url
          return (
            <div key={p.id} className={`lp-stage-panel lp-stage-panel-${i}`}>
              <LocalizedClientLink href={`/products/${p.handle}`} className="lp-stage-media" aria-label={p.title}>
                {img ? (
                  <Image src={img} alt={`${p.title} - لمسة فون`} fill sizes="(max-width: 1024px) 70vw, 420px" priority={i === 0} className="object-contain" />
                ) : null}
              </LocalizedClientLink>
              <div className="lp-stage-info">
                <span className="lp-stage-code">{String(i + 1).padStart(2, "0")}</span>
                <h3 dir="auto">{p.title}</h3>
                {(p.metadata as any)?.badge ? <span className="lp-stage-badge">{String((p.metadata as any).badge).slice(0, 24)}</span> : null}
                <div className="lp-stage-price">
                  {cheapestPrice ? (
                    <PreviewPrice price={cheapestPrice} />
                  ) : (
                    <a href={whatsappLink(`مرحباً لمسة فون، كم سعر ${p.title}؟`)} target="_blank" rel="noopener noreferrer" className="lp-btn lp-btn-wa">
                      السعر عبر واتساب
                    </a>
                  )}
                </div>
                <LocalizedClientLink href={`/products/${p.handle}`} className="lp-btn lp-btn-ghost">
                  عرض المنتج
                </LocalizedClientLink>
              </div>
            </div>
          )
        })}
      </div>
      {products.length > 1 && (
        <div className="lp-stage-tabs" role="tablist">
          {products.map((p, i) => (
            <label key={p.id} htmlFor={`lp-st-${i}`} className={`lp-stage-tab lp-stage-tab-${i}`}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              <strong dir="auto">{p.title}</strong>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

export default async function DesignedHome({ design, home, region }: { design: Exclude<Design, "classic">; home: HomeConfig; region: HttpTypes.StoreRegion }) {
  const [t, stage] = await Promise.all([getSiteTexts(), spotlight(region)])
  const hasOffers = home.banners.length > 0
  const metrics = [t.design_metric_1, t.design_metric_2, t.design_metric_3].filter(Boolean)
  const standards = [t.design_std_1, t.design_std_2, t.design_std_3, t.design_std_4]
    .map((s) => paragraphs(s))
    .filter((p) => p.length)
  return (
    <div className={`lp-home lp-home-${design}`}>
      {/* نافذة «عروض الأسبوع» (نصوص البطل) تظهر فقط عند وجود عرض مفعّل في «واجهة المتجر»، وإلا تبقى المنتجات فقط */}
      {!hasOffers && <h1 className="sr-only">{STORE.name}</h1>}
      {(hasOffers || stage.length > 0) && (
      <section className={`lp-hero lp-reveal${hasOffers ? "" : " lp-hero-solo"}`}>
        {design === "magic" && (
          <div className="lp-aurora" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        )}
        {hasOffers && (
        <div className="lp-hero-copy">
          <div>
            <span className="lp-eyebrow">
              <span className="lp-dot" />
              {t.hero_badge}
            </span>
            <h1 className="lp-h1">{t.hero_title}</h1>
            <p className="lp-lead">{t.hero_text}</p>
            <div className="lp-cta">
              <LocalizedClientLink href="/store" className="lp-btn lp-btn-solid">
                {t.hero_cta}
              </LocalizedClientLink>
              <a href={whatsappLink("مرحباً لمسة فون، أرغب بالاستفسار عن الأجهزة المتوفرة")} target="_blank" rel="noopener noreferrer" className="lp-btn lp-btn-ghost">
                استفسار عبر واتساب
              </a>
            </div>
          </div>
          {metrics.length > 0 && (
            <div className="lp-metrics">
              {metrics.map((m, i) => (
                <div key={i} className="lp-metric">
                  <small>{String(i + 1).padStart(2, "0")}</small>
                  <strong>{m}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
        )}
        <Stage products={stage} />
      </section>
      )}

      {home.banners.length > 0 && (
        <div className="lp-banners lp-reveal">
          <BannerCarousel banners={home.banners} />
        </div>
      )}
      <FeaturedPicks title={home.featured_title} region={region} />
      <LatestProducts region={region} />

      {standards.length > 0 && (
        <section className="lp-standards lp-reveal">
          {standards.map((p, i) => (
            <div key={i} className="lp-standard">
              <span>{String(i + 1).padStart(2, "0")}</span>
              <h4>{p[0]}</h4>
              {p.slice(1).map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
