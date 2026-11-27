import { Metadata } from "next"

import { listCartOptions, retrieveCart } from "@lib/data/cart"
import { getHomeConfig } from "@lib/data/home-config"
import { retrieveCustomer } from "@lib/data/customer"
import { getBaseURL } from "@lib/util/env"
import { StoreCartShippingOption } from "@medusajs/types"
import CartMismatchBanner from "@modules/layout/components/cart-mismatch-banner"
import Footer from "@modules/layout/templates/footer"
import Nav from "@modules/layout/templates/nav"
import FreeShippingPriceNudge from "@modules/shipping/components/free-shipping-price-nudge"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
}

export default async function PageLayout(props: { children: React.ReactNode }) {
  // بالتوازي (كانا متتاليين)
  const [customer, cart, home] = await Promise.all([retrieveCustomer(), retrieveCart(), getHomeConfig()])
  // هيدر وفوتر التصميم المحفوظ في لوحة التحكم؛ كود التصاميم الجديدة يُحمَّل فقط عند اختيارها
  const designed = home.design !== "classic"
  const [Header, SiteFooter] = designed
    ? await Promise.all([import("@modules/designs/shell/design-header").then((m) => m.default), import("@modules/designs/shell/design-footer").then((m) => m.default)])
    : [Nav, Footer]
  let shippingOptions: StoreCartShippingOption[] = []

  if (cart) {
    const { shipping_options } = await listCartOptions()

    shippingOptions = shipping_options
  }

  return (
    <>
      <Header />
      {customer && cart && (
        <CartMismatchBanner customer={customer} cart={cart} />
      )}

      {cart && (
        <FreeShippingPriceNudge
          variant="popup"
          cart={cart}
          shippingOptions={shippingOptions}
        />
      )}
      {props.children}
      <SiteFooter />
    </>
  )
}
