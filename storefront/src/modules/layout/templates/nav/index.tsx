import Image from "next/image"
import { t } from "@lib/i18n/ar"
import { Suspense } from "react"

import { listRegions } from "@lib/data/regions"
import { listLocales } from "@lib/data/locales"
import { getLocale } from "@lib/data/locale-actions"
import { StoreRegion } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import CartButton from "@modules/layout/components/cart-button"
import CurrencySelect from "@modules/layout/components/currency-select"
import SideMenu from "@modules/layout/components/side-menu"
import SearchBox from "@modules/layout/components/search-box"

export default async function Nav() {
  const [regions, locales, currentLocale] = await Promise.all([
    listRegions().then((regions: StoreRegion[]) => regions),
    listLocales(),
    getLocale(),
  ])

  return (
    <div className="sticky top-0 inset-x-0 z-50 group">
      <header className="lp-header relative h-16 mx-auto border-b duration-200 bg-white border-ui-border-base">
        <nav className="content-container txt-xsmall-plus text-ui-fg-subtle flex items-center justify-between w-full h-full text-small-regular">
          <div className="flex-1 basis-0 h-full flex items-center">
            <div className="h-full">
              <SideMenu regions={regions} locales={locales} currentLocale={currentLocale} />
            </div>
          </div>

          <div className="flex items-center h-full">
            <LocalizedClientLink
              href="/"
              className="flex items-center hover:opacity-90"
              data-testid="nav-store-link"
            >
              <Image src="/logo.png" alt="لمسة فون - Lamsa Phone" width={1379} height={1069} priority quality={90} sizes="64px" className="h-11 w-auto" />
            </LocalizedClientLink>
          </div>

          <div className="flex items-center gap-x-3 small:gap-x-6 h-full flex-1 basis-0 justify-end whitespace-nowrap">
            <SearchBox className="hidden small:flex w-48" />
            <CurrencySelect />
            <div className="hidden small:flex items-center gap-x-6 h-full">
              <LocalizedClientLink
                className="hover:text-ui-fg-base"
                href="/account"
                data-testid="nav-account-link"
              >
                {t("Account")}
              </LocalizedClientLink>
            </div>
            <Suspense
              fallback={
                <LocalizedClientLink
                  className="hover:text-ui-fg-base flex gap-2"
                  href="/cart"
                  data-testid="nav-cart-link"
                >
                  {t("Cart (0)")}
                </LocalizedClientLink>
              }
            >
              <CartButton />
            </Suspense>
          </div>
        </nav>
      </header>
      <div className="lp-header-sub border-b border-ui-border-base bg-white px-4 py-2 small:hidden">
        <SearchBox />
      </div>
    </div>
  )
}
