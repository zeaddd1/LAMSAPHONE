import { whatsappLink } from "@lib/store-info"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Price from "@modules/common/components/price"
import Image from "next/image"
import { VariantPrice } from "types/global"

// الماركة من اسم المنتج نفسه (بيانات حقيقية، لا شيء مكتوب ثابتاً على المنتج)
export function brandOf(title = ""): string {
  if (/سامسونج|جالاكسي|جالكسي|samsung|galaxy/i.test(title)) return "سامسونج"
  if (/آيفون|ايفون|أبل|آبل|iphone|apple|ipad|airpods/i.test(title)) return "آبل"
  if (/شاومي|ريدمي|xiaomi|redmi|poco/i.test(title)) return "شاومي"
  if (/هواوي|huawei|honor|هونر/i.test(title)) return "هواوي"
  if (/انكر|أنكر|anker/i.test(title)) return "أنكر"
  return "لمسة فون"
}

// خلية المنتج في التصاميم الجديدة: رقم، شارة لوحة التحكم، صورة مربعة، الاسم، ثم السعر أو واتساب.
export default function DesignCell({ product, price, badge }: { product: HttpTypes.StoreProduct; price: VariantPrice | null; badge: string }) {
  const href = `/products/${product.handle}`
  const img = product.thumbnail || (product.images as any)?.[0]?.url
  return (
    <article className="lp-cell lp-card" data-testid="product-wrapper">
      <LocalizedClientLink href={href} className="lp-cell-media" aria-label={product.title} tabIndex={-1}>
        <span className="lp-cell-index lp-mono" aria-hidden="true" />
        {badge ? (
          <span className="lp-cell-tags">
            <span className="lp-tag is-accent">{badge}</span>
          </span>
        ) : null}
        {img ? (
          <Image src={img} alt={`${product.title} - لمسة فون صنعاء`} fill quality={60} sizes="(max-width: 576px) 50vw, (max-width: 1024px) 34vw, 320px" className="lp-cell-img" />
        ) : null}
      </LocalizedClientLink>
      <div className="lp-cell-body">
        <div className="lp-cell-brand">
          <span>{brandOf(product.title)}</span>
          <span className="lp-mono">LAMSA</span>
        </div>
        <h3 className="lp-cell-title" dir="auto" data-testid="product-title">
          <LocalizedClientLink href={href}>{product.title}</LocalizedClientLink>
        </h3>
        <div className="lp-cell-foot">
          {price ? (
            <>
              <span className="lp-price lp-mono" data-testid="price">
                {price.price_type === "sale" && (
                  <s className="lp-price-old">
                    <Price amount={price.original_price_number} />
                  </s>
                )}
                <Price amount={price.calculated_price_number} />
              </span>
              <LocalizedClientLink href={href} className="lp-action">
                عرض
              </LocalizedClientLink>
            </>
          ) : (
            <>
              <span className="lp-price-ask">السعر عبر واتساب</span>
              <a href={whatsappLink(`مرحباً لمسة فون، كم سعر: ${product.title}؟`)} target="_blank" rel="noopener noreferrer" className="lp-action is-wa">
                واتساب
              </a>
            </>
          )}
        </div>
      </div>
    </article>
  )
}
