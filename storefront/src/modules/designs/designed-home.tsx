import { listCategories } from "@lib/data/categories"
import { listProducts } from "@lib/data/products"
import { getSiteTexts, paragraphs } from "@lib/data/site-texts"
import type { Design, HomeConfig } from "@lib/data/home-config"
import { whatsappLink } from "@lib/store-info"
import { getProductPrice } from "@lib/util/get-product-price"
import { PREVIEW_FIELDS } from "@lib/util/product-fields"
import { sortProducts } from "@lib/util/sort-products"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Price from "@modules/common/components/price"
import BannerCarousel from "@modules/home/components/banner-carousel"
import ProductPreview from "@modules/products/components/product-preview"
import Image from "next/image"
import { brandOf } from "./design-cell"

// الصفحة الرئيسية لتصاميم «جاليري» و«بوتيك» و«لمسة سحرية» بنفس أقسام ملفات التصميم:
// الواجهة غير المتماثلة (النص والمزايا + عرض 3 منتجات بمبدّل)، العروض المفعّلة فقط، شريط الأقسام،
// شبكة المنتجات، ثم شريط المزايا. كل المحتوى حقيقي من المتجر ومن «نصوص المتجر».

const ranked = (p: HttpTypes.StoreProduct) => {
  const r = (p.metadata as any)?.rank
  return r !== null && r !== undefined && r !== "" && Number.isFinite(Number(r))
}
const GRID = 12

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
          const badge = String((p.metadata as any)?.badge || "").trim().slice(0, 24)
          return (
            <div key={p.id} className={`lp-stage-panel lp-stage-panel-${i}`}>
              <div className="lp-stage-top lp-mono">
                <span>FEATURED // {String(i + 1).padStart(2, "0")}</span>
                <span>{badge || "LAMSA · SANAA"}</span>
              </div>
              <div className="lp-stage-visual">
                <LocalizedClientLink href={`/products/${p.handle}`} className="lp-stage-media" aria-label={p.title}>
                  {img ? <Image src={img} alt={`${p.title} - لمسة فون`} fill sizes="(max-width: 1024px) 60vw, 300px" priority={i === 0} className="object-contain" /> : null}
                </LocalizedClientLink>
                <div className="lp-stage-info">
                  <h3 dir="auto">
                    <LocalizedClientLink href={`/products/${p.handle}`}>{p.title}</LocalizedClientLink>
                  </h3>
                  <p>{p.subtitle || brandOf(p.title)}</p>
                  {cheapestPrice ? (
                    <LocalizedClientLink href={`/products/${p.handle}`} className="lp-action">
                      <span className="lp-mono">
                        <Price amount={cheapestPrice.calculated_price_number} />
                      </span>
                      <span>عرض المنتج</span>
                    </LocalizedClientLink>
                  ) : (
                    <a href={whatsappLink(`مرحباً لمسة فون، كم سعر ${p.title}؟`)} target="_blank" rel="noopener noreferrer" className="lp-action is-wa">
                      السعر عبر واتساب
                    </a>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
      {products.length > 1 && (
        <div className="lp-stage-tabs">
          {products.map((p, i) => (
            <label key={p.id} htmlFor={`lp-st-${i}`} className={`lp-stage-tab lp-stage-tab-${i}`}>
              <span className="lp-mono">{String(i + 1).padStart(2, "0")}</span>
              <strong dir="auto">{p.title}</strong>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

export default async function DesignedHome({ design, home, region }: { design: Exclude<Design, "classic">; home: HomeConfig; region: HttpTypes.StoreRegion }) {
  const [t, categories, list] = await Promise.all([
    getSiteTexts(),
    listCategories().catch(() => []),
    listProducts({ regionId: region.id, queryParams: { limit: 100, fields: PREVIEW_FIELDS } as any }),
  ])
  const products = list.response.products
  const top = sortProducts(products.filter(ranked), "created_at")
  const stage = (top.length ? top : sortProducts(products, "created_at")).slice(0, 3)
  // ترتيب العرض أولاً (من تبويب المنتجات) ثم الأحدث
  const rest = sortProducts(products.filter((p) => !ranked(p)), "created_at")
  const grid = [...top, ...rest].slice(0, GRID)
  const cats = (categories || []).filter((c) => !c.parent_category).slice(0, 6)
  const metrics = [t.design_metric_1, t.design_metric_2, t.design_metric_3].filter(Boolean)
  const standards = [t.design_std_1, t.design_std_2, t.design_std_3, t.design_std_4].map((s) => paragraphs(s)).filter((p) => p.length)

  return (
    <div className={`lp-home lp-home-${design}`}>
      <section className="lp-hero lp-reveal">
        {design === "magic" && (
          <div className="lp-aurora" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        )}
        <div className="lp-hero-copy">
          <div>
            <div className="lp-eyebrow">
              <span className="lp-dot" />
              <span>{t.design_hero_eyebrow}</span>
            </div>
            <h1 className="lp-h1">{t.design_hero_title}</h1>
            <p className="lp-lead">{t.design_hero_text}</p>
            <div className="lp-cta">
              <a href="#lp-catalog" className="lp-btn lp-btn-solid">
                <span>{t.design_hero_cta}</span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
              </a>
              <a href={whatsappLink("مرحباً لمسة فون، أرغب بالاستفسار عن الأجهزة المتوفرة اليوم")} target="_blank" rel="noopener noreferrer" className="lp-btn lp-btn-ghost">
                استفسار فوري عبر واتساب
              </a>
            </div>
          </div>
          {metrics.length > 0 && (
            <div className="lp-metrics">
              {metrics.map((m, i) => (
                <div key={i} className="lp-metric">
                  <small className="lp-mono">{String(i + 1).padStart(2, "0")} / 03</small>
                  <strong>{m}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
        <Stage products={stage} />
      </section>

      {/* العروض: تظهر فقط عند وجود عرض مفعّل في «واجهة المتجر» */}
      {home.banners.length > 0 && (
        <div className="lp-banners lp-reveal">
          <BannerCarousel banners={home.banners} />
        </div>
      )}

      {grid.length > 0 && (
        <section id="lp-catalog" className="lp-catalog">
          <div className="lp-catalog-bar">
            <div className="lp-catalog-title">
              <h2>{t.design_catalog_title}</h2>
              <span className="lp-mono">({products.length})</span>
            </div>
            {cats.length > 0 && (
              <nav className="lp-pills" aria-label="الأقسام">
                <LocalizedClientLink href="/store" className="lp-pill is-on">
                  الكل
                </LocalizedClientLink>
                {cats.map((c) => (
                  <LocalizedClientLink key={c.id} href={`/categories/${c.handle}`} className="lp-pill">
                    {c.name}
                  </LocalizedClientLink>
                ))}
              </nav>
            )}
          </div>
          <ul className="lp-grid">
            {grid.map((p) => (
              <li key={p.id}>
                <ProductPreview product={p} region={region} />
              </li>
            ))}
          </ul>
          {products.length > grid.length && (
            <div className="lp-more">
              <LocalizedClientLink href="/store" className="lp-btn lp-btn-ghost">
                عرض كل المنتجات ({products.length})
              </LocalizedClientLink>
            </div>
          )}
        </section>
      )}

      {standards.length > 0 && (
        <section className="lp-standards lp-reveal">
          {standards.map((p, i) => (
            <div key={i} className="lp-standard">
              <span className="lp-mono">{String(i + 1).padStart(2, "0")}</span>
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
