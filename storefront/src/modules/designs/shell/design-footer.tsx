import { listCategories } from "@lib/data/categories"
import { getHomeConfig } from "@lib/data/home-config"
import { getSiteTexts } from "@lib/data/site-texts"
import { STORE } from "@lib/store-info"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import SocialLinks from "@modules/designs/social-links"

// فوتر التصاميم الجديدة (4 أعمدة كما في ملفات التصميم) مع أيقونات التواصل المفعّلة من «واجهة المتجر».
export default async function DesignFooter() {
  const [categories, tx, home] = await Promise.all([listCategories().catch(() => []), getSiteTexts(), getHomeConfig()])
  const top = (categories || []).filter((c) => !c.parent_category).slice(0, 6)
  return (
    <footer className="lp-site-footer">
      <div className="lp-footer-top">
        <div className="lp-footer-col lp-footer-brand">
          <h5>
            {STORE.shortName} — <span className="lp-mono">LAMSA PHONE</span>
          </h5>
          <p>{tx.design_footer_about}</p>
          <div className="lp-footer-contact">
            <span>{STORE.address.replace(" - ", " — ")}</span>
            <a className="lp-mono" dir="ltr" href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noopener noreferrer">
              {STORE.phoneDisplay}
            </a>
          </div>
          <SocialLinks socials={home.socials} />
        </div>
        {top.length > 0 && (
          <div className="lp-footer-col">
            <h5>الأقسام</h5>
            <ul>
              {top.map((c) => (
                <li key={c.id}>
                  <LocalizedClientLink href={`/categories/${c.handle}`}>{c.name}</LocalizedClientLink>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="lp-footer-col">
          <h5>{tx.footer_title}</h5>
          <ul>
            <li>
              <LocalizedClientLink href="/about">{tx.footer_about}</LocalizedClientLink>
            </li>
            <li>
              <LocalizedClientLink href="/track-order">{tx.footer_track}</LocalizedClientLink>
            </li>
            <li>
              <LocalizedClientLink href="/faq">{tx.footer_faq}</LocalizedClientLink>
            </li>
            <li>
              <LocalizedClientLink href="/contact">{tx.footer_contact}</LocalizedClientLink>
            </li>
          </ul>
        </div>
        <div className="lp-footer-col">
          <h5>السياسات</h5>
          <ul>
            <li>
              <LocalizedClientLink href="/returns">{tx.footer_returns}</LocalizedClientLink>
            </li>
            <li>
              <LocalizedClientLink href="/privacy">{tx.footer_privacy}</LocalizedClientLink>
            </li>
          </ul>
        </div>
      </div>
      <div className="lp-footer-bottom">
        <span>
          © {new Date().getFullYear()} {tx.footer_copyright}
        </span>
        <span className="lp-mono">SANAA — YEMEN</span>
      </div>
    </footer>
  )
}
