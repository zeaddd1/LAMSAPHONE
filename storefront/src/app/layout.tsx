import { getExchangeRates } from "@lib/data/exchange-rates"
import { CurrencyProvider } from "@lib/currency/context"
import { getBaseURL } from "@lib/util/env"
import { STORE } from "@lib/store-info"
import WhatsAppButton from "@modules/common/components/whatsapp-button"
import GoogleAnalytics from "@modules/common/components/google-analytics"
import { Metadata } from "next"
import { IBM_Plex_Mono, IBM_Plex_Sans_Arabic, Tajawal } from "next/font/google"
import { getHomeConfig } from "@lib/data/home-config"
import DesignRuntime from "@modules/designs/design-runtime"
import "styles/globals.css"
import "styles/designs.css"

// خط عربي: نحمّل الأوزان المستخدمة فقط
const tajawal = Tajawal({ subsets: ["arabic", "latin"], weight: ["400", "500", "700"], display: "swap", variable: "--font-tajawal" })
// خطا التصاميم الجديدة (كما في ملفات التصميم): لا يُحمَّلان مسبقاً، ولا يُنزَّلان إلا في تلك التصاميم
const plex = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-plex", preload: false })
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], display: "swap", variable: "--font-plex-mono", preload: false })

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
  title: { default: `${STORE.name} | جوالات سامسونج وارد أمريكا في صنعاء`, template: `%s | ${STORE.shortName}` },
  description: `${STORE.name}: ${STORE.tagline}. ${STORE.address}. فحص شامل وتوصيل سريع. واتساب ${STORE.phoneDisplay}.`,
  keywords: ["لمسة فون", "جوالات صنعاء", "جوالات سامسونج وارد أمريكا", "سامسونج صنعاء", "جوالات اليمن", "S24 Ultra صنعاء", "S23 Ultra اليمن", "إكسسوارات جوال صنعاء", "Lamsa Phone"],
  openGraph: { type: "website", siteName: STORE.shortName, locale: "ar_YE", url: "/" },
  twitter: { card: "summary_large_image" },
}

// بيانات منظمة للمتجر (تظهر في نتائج البحث والخرائط)
const storeJsonLd = {
  "@context": "https://schema.org",
  "@type": "MobilePhoneStore",
  name: STORE.name,
  alternateName: STORE.nameEn,
  description: STORE.tagline,
  url: STORE.url,
  telephone: `+${STORE.whatsapp}`,
  image: `${STORE.url}/logo.png`,
  address: { "@type": "PostalAddress", streetAddress: "شارع القصر، أمام السيفي", addressLocality: STORE.city, addressCountry: STORE.country },
  areaServed: ["صنعاء", "اليمن"],
  currenciesAccepted: "USD, SAR, YER",
  paymentAccepted: "Cash",
  sameAs: [STORE.instagram, STORE.facebook],
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const [rates, home] = await Promise.all([getExchangeRates(), getHomeConfig()])
  const design = home.design
  return (
    <html lang="ar" dir="rtl" data-mode="light" data-design={design} className={`${tajawal.variable} ${plex.variable} ${plexMono.variable}`}>
      <body className={tajawal.className}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(storeJsonLd).replace(/</g, "\\u003c") }} />
        <GoogleAnalytics />
        <DesignRuntime design={design} />
        <CurrencyProvider rates={rates}>
          <main className="relative">{props.children}</main>
          <WhatsAppButton />
        </CurrencyProvider>
      </body>
    </html>
  )
}
