"use client"

import { useCurrency } from "@lib/currency/context"
import { DISPLAY_CURRENCIES, SUFFIX, type DisplayCurrency } from "@lib/currency/format"
import { STORE } from "@lib/store-info"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Image from "next/image"
import { useParams, usePathname, useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

type Cat = { name: string; handle: string }

const SearchIcon = ({ size = 15 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
)
const BagIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
)
const MenuIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <line x1="4" y1="7" x2="20" y2="7" />
    <line x1="4" y1="12" x2="20" y2="12" />
    <line x1="4" y1="17" x2="20" y2="17" />
  </svg>
)

// اسم العملة القصير في التبويب (الريال اليمني بنوعيه يبقى مفهوماً)
const TAB: Record<DisplayCurrency, string> = { USD: "USD $", SAR: SUFFIX.SAR, YER_OLD: "ر.ي قديم", YER_NEW: "ر.ي جديد" }

function CurrencyTabs() {
  const { currency, rates, setCurrency } = useCurrency()
  const available = DISPLAY_CURRENCIES.filter((c) => c === "USD" || rates.some((r) => r.code === c))
  if (available.length < 2) return null
  return (
    <div className="lp-curr" role="group" aria-label="العملة">
      {available.map((c) => (
        <button key={c} type="button" className={`lp-curr-tab${c === currency ? " is-on" : ""}${c === "USD" ? " lp-mono" : ""}`} aria-pressed={c === currency} onClick={() => setCurrency(c)}>
          {TAB[c]}
        </button>
      ))}
    </div>
  )
}

export default function HeaderClient({ categories, cartCount }: { categories: Cat[]; cartCount: number }) {
  const [search, setSearch] = useState(false)
  const [menu, setMenu] = useState(false)
  const [q, setQ] = useState("")
  const input = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const pathname = usePathname() || ""
  const { countryCode } = useParams() as { countryCode?: string }
  const cc = countryCode || "ye"
  const path = decodeURIComponent(pathname)

  // إغلاق القائمة والبحث عند الانتقال لصفحة أخرى، وبزر Esc
  useEffect(() => {
    setMenu(false)
  }, [pathname])
  useEffect(() => {
    if (search) input.current?.focus()
  }, [search])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (setMenu(false), setSearch(false))
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])
  useEffect(() => {
    document.documentElement.style.overflow = menu ? "hidden" : ""
    return () => {
      document.documentElement.style.overflow = ""
    }
  }, [menu])

  const isCat = (h: string) => path.includes(`/categories/${h}`)
  const allOn = path.endsWith("/store")

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const term = q.trim()
    if (term) {
      router.push(`/${cc}/search?q=${encodeURIComponent(term)}`)
      setSearch(false)
      setMenu(false)
    }
  }

  return (
    <>
      <div className="lp-util">
        <div className="lp-util-meta">
          <span>
            <i className="lp-dot" /> {STORE.address.replace(" - ", " — ")}
          </span>
          <a className="lp-mono" dir="ltr" href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noopener noreferrer">
            {STORE.phoneDisplay}
          </a>
        </div>
        <CurrencyTabs />
      </div>

      <header className="lp-site-header">
        <LocalizedClientLink href="/" className="lp-brand" aria-label={STORE.name}>
          <Image src="/logo.png" alt="لمسة فون - Lamsa Phone" width={1379} height={1069} priority quality={90} sizes="56px" className="lp-brand-logo" />
          <span className="lp-wordmark">
            <strong>{STORE.shortName}</strong>
            <span className="lp-mono">LAMSA PHONE</span>
          </span>
        </LocalizedClientLink>

        <nav aria-label="الأقسام">
          <ul className="lp-nav">
            <li>
              <LocalizedClientLink href="/store" className={`lp-nav-btn${allOn ? " is-on" : ""}`}>
                الكل
              </LocalizedClientLink>
            </li>
            {categories.map((c) => (
              <li key={c.handle}>
                <LocalizedClientLink href={`/categories/${c.handle}`} className={`lp-nav-btn${isCat(c.handle) ? " is-on" : ""}`}>
                  {c.name}
                </LocalizedClientLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="lp-tools">
          <button type="button" className="lp-tool" onClick={() => setSearch((s) => !s)} aria-expanded={search} aria-controls="lp-search-strip" aria-label="بحث">
            <SearchIcon />
            <span className="lp-tool-label">بحث</span>
          </button>
          <LocalizedClientLink href="/cart" className="lp-tool" data-testid="nav-cart-link" aria-label={`السلة (${cartCount})`}>
            <BagIcon />
            <span className="lp-tool-label">السلة</span>
            <span className="lp-bag lp-mono">{cartCount}</span>
          </LocalizedClientLink>
          <button type="button" className="lp-tool lp-menu-btn" onClick={() => setMenu(true)} aria-expanded={menu} aria-controls="lp-drawer" aria-label="القائمة">
            <MenuIcon />
          </button>
        </div>
      </header>

      <div id="lp-search-strip" className={`lp-search-strip${search ? " is-open" : ""}`}>
        <form role="search" className="lp-search-inner" onSubmit={submit}>
          <SearchIcon size={18} />
          <input
            ref={input}
            type="search"
            dir="auto"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث بالموديل: S24 ألترا، آيفون 15، شاحن، كفر..."
            aria-label="بحث في المنتجات"
          />
          <button type="button" className="lp-close" onClick={() => setSearch(false)} aria-label="إغلاق البحث">
            ✕
          </button>
        </form>
      </div>

      <div className={`lp-backdrop${menu ? " is-open" : ""}`} onClick={() => setMenu(false)} aria-hidden="true" />
      <aside id="lp-drawer" className={`lp-drawer${menu ? " is-open" : ""}`} aria-hidden={!menu} aria-label="القائمة">
        <div className="lp-drawer-head">
          <strong>القائمة</strong>
          <button type="button" className="lp-close" onClick={() => setMenu(false)} aria-label="إغلاق القائمة">
            ✕
          </button>
        </div>
        <div className="lp-drawer-body">
          <form role="search" className="lp-drawer-search" onSubmit={submit}>
            <SearchIcon />
            <input type="search" dir="auto" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن جهاز أو إكسسوار" aria-label="بحث في المنتجات" />
          </form>
          <p className="lp-drawer-label">الأقسام</p>
          <ul className="lp-drawer-list">
            <li>
              <LocalizedClientLink href="/store">كل المنتجات</LocalizedClientLink>
            </li>
            {categories.map((c) => (
              <li key={c.handle}>
                <LocalizedClientLink href={`/categories/${c.handle}`}>{c.name}</LocalizedClientLink>
              </li>
            ))}
          </ul>
          <p className="lp-drawer-label">المتجر</p>
          <ul className="lp-drawer-list">
            <li>
              <LocalizedClientLink href="/cart">السلة ({cartCount})</LocalizedClientLink>
            </li>
            <li>
              <LocalizedClientLink href="/account">حسابي</LocalizedClientLink>
            </li>
            <li>
              <LocalizedClientLink href="/track-order">تتبع الطلب</LocalizedClientLink>
            </li>
            <li>
              <LocalizedClientLink href="/about">من نحن</LocalizedClientLink>
            </li>
            <li>
              <LocalizedClientLink href="/contact">تواصل معنا</LocalizedClientLink>
            </li>
          </ul>
        </div>
        <div className="lp-drawer-foot">
          <CurrencyTabs />
        </div>
      </aside>
    </>
  )
}
