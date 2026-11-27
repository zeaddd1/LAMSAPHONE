import { defineRouteConfig } from "@medusajs/admin-sdk"
import { BuildingStorefront } from "@medusajs/icons"
import { Badge, Button, Container, Heading, Input, Label, Select, Switch, Text, Textarea, toast } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { sdk } from "../../lib/sdk"
import { cleanSocials, safeSocialUrl, type SocialKey, type SocialLink } from "../../lib/socials"

// صفحة "واجهة المتجر": الإعلانات أعلى الصفحة الرئيسية والمنتجات المميزة، تُحفظ في بيانات المتجر (metadata) بلا أي تعديل على قاعدة البيانات.

type Banner = { id: string; active: boolean; badge: string; title: string; subtitle: string; cta: string; link: string; image: string; theme: string }
type Design = "classic" | "gallery" | "boutique" | "magic"
type Cfg = { banners: Banner[]; featured: string[]; featured_title: string; design: Design; socials: SocialLink[] }

// تصاميم واجهة المتجر: يختار المدير واحداً، ويظهر لكل الزبائن. لا شيء عن التصاميم يظهر في المتجر نفسه.
const DESIGNS: { key: Design; name: string; hint: string; bg: string; surface: string; ink: string; accent: string; radius: number; dark?: boolean }[] = [
  { key: "classic", name: "الحالي", hint: "التصميم الحالي للمتجر كما هو.", bg: "#ffffff", surface: "#f3f4f6", ink: "#0F2A47", accent: "#FF6000", radius: 8 },
  { key: "gallery", name: "جاليري سويسري", hint: "خطوط رفيعة وشبكة منتجات أنيقة وعنوان تحريري كبير.", bg: "#F5F5F2", surface: "#ffffff", ink: "#0C0C0C", accent: "#FF6000", radius: 0 },
  { key: "boutique", name: "بوتيك", hint: "واجهة فاخرة ببطاقات مستديرة وعرض مضيء للمنتج المميز.", bg: "#F4F6F9", surface: "#ffffff", ink: "#0F2A47", accent: "#FF6000", radius: 18 },
  { key: "magic", name: "لمسة سحرية", hint: "نهاري فاتح وتفاعلي: توهج برتقالي ناعم، وبطاقات تظهر تدريجياً وتميل مع الماوس واللمس.", bg: "#FFF8F2", surface: "#ffffff", ink: "#1A1410", accent: "#FF6000", radius: 16 },
]

const SOCIAL_NAMES: Record<SocialKey, string> = { whatsapp: "واتساب", instagram: "إنستغرام", facebook: "فيسبوك", snapchat: "سناب شات", tiktok: "تيك توك", telegram: "تيليجرام" }
const SOCIAL_HINTS: Record<SocialKey, string> = {
  whatsapp: "https://wa.me/967777128281",
  instagram: "https://www.instagram.com/lamsaphone7/",
  facebook: "https://www.facebook.com/اسم-الصفحة",
  snapchat: "https://www.snapchat.com/add/اسم-الحساب",
  tiktok: "https://www.tiktok.com/@اسم-الحساب",
  telegram: "https://t.me/اسم-القناة",
}
const DesignPreview = ({ d }: { d: (typeof DESIGNS)[number] }) => (
  <div className="flex h-28 flex-col gap-1.5 overflow-hidden p-2" style={{ background: d.bg, borderRadius: Math.min(d.radius, 12) }}>
    <div className="flex items-center justify-between">
      <div className="h-2 w-10" style={{ background: d.ink, borderRadius: 2 }} />
      <div className="h-2 w-6" style={{ background: d.accent, borderRadius: 2 }} />
    </div>
    <div className="flex flex-1 items-center gap-2 p-1.5" style={{ background: d.dark ? `radial-gradient(circle at 30% 40%, ${d.accent}55, transparent 60%), ${d.surface}` : d.surface, borderRadius: Math.min(d.radius, 10) }}>
      <div className="flex flex-1 flex-col gap-1">
        <div className="h-1.5 w-4/5" style={{ background: d.ink, opacity: 0.85, borderRadius: 2 }} />
        <div className="h-1.5 w-3/5" style={{ background: d.ink, opacity: 0.4, borderRadius: 2 }} />
        <div className="mt-1 h-2 w-8" style={{ background: d.accent, borderRadius: Math.min(d.radius, 6) }} />
      </div>
      <div className="h-10 w-6" style={{ border: `1.5px solid ${d.ink}`, borderRadius: 4, opacity: 0.8 }} />
    </div>
    <div className="grid grid-cols-4 gap-1">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-4" style={{ background: d.surface, border: `1px solid ${d.dark ? "#26304A" : "#E2E2DD"}`, borderRadius: Math.min(d.radius, 6) }} />
      ))}
    </div>
  </div>
)
type P = { id: string; title: string; handle: string; thumbnail?: string | null }

const THEMES = [
  { v: "light", l: "أبيض (افتراضي)" },
  { v: "orange", l: "برتقالي" },
  { v: "dark", l: "داكن" },
]
const newBanner = (): Banner => ({ id: `b${Date.now().toString(36)}`, active: true, badge: "عروض الأسبوع", title: "", subtitle: "", cta: "اطلب الآن", link: "/store", image: "", theme: "light" })

const ProductPicker = ({ onPick, placeholder }: { onPick: (p: P) => void; placeholder: string }) => {
  const [q, setQ] = useState("")
  const [res, setRes] = useState<P[]>([])
  useEffect(() => {
    const t = setTimeout(() => {
      if (!q.trim()) return setRes([])
      sdk.admin.product
        .list({ q, limit: 8, fields: "id,title,handle,thumbnail" } as any)
        .then((r: any) => setRes(r.products))
        .catch(() => setRes([]))
    }, 300)
    return () => clearTimeout(t)
  }, [q])
  return (
    <div className="relative">
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} />
      {res.length > 0 && (
        <div className="absolute z-10 mt-1 w-full rounded-md border bg-ui-bg-base shadow-lg">
          {res.map((p) => (
            <button key={p.id} type="button" className="flex w-full items-center gap-2 px-2 py-1.5 text-start hover:bg-ui-bg-subtle" onClick={() => (onPick(p), setQ(""), setRes([]))}>
              {p.thumbnail ? <img src={p.thumbnail} alt="" className="h-8 w-8 rounded object-contain bg-white" /> : <span className="h-8 w-8 rounded bg-ui-bg-subtle" />}
              <span className="text-sm">{p.title}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const BannerPreview = ({ b }: { b: Banner }) => {
  const light = !["orange", "dark"].includes(b.theme)
  const bg = { orange: "#ff6000", dark: "#111111" }[b.theme] || "#ffffff"
  const fg = light ? "#14213d" : "#ffffff"
  return (
    <div className="flex items-center gap-3 overflow-hidden rounded-lg border p-4" style={{ background: bg, color: fg }} dir="rtl">
      <div className="flex-1">
        {b.badge && <span className={`rounded-full px-2 py-0.5 text-[11px] ${light ? "bg-[#fff0e6] text-[#c24e00]" : "bg-white/20"}`}>{b.badge}</span>}
        <div className="mt-1 text-lg font-bold">{b.title || "عنوان العرض"}</div>
        <div className="text-xs opacity-80">{b.subtitle}</div>
        {b.cta && <span className="mt-2 inline-block rounded bg-[#ff6000] px-3 py-1 text-xs font-bold text-white">{b.cta}</span>}
      </div>
      {b.image && <img src={b.image} alt="" className="h-24 w-24 rounded bg-white object-contain" />}
    </div>
  )
}

const StorefrontHomePage = () => {
  const [storeId, setStoreId] = useState("")
  const [meta, setMeta] = useState<Record<string, any>>({})
  const [cfg, setCfg] = useState<Cfg>({ banners: [], featured: [], featured_title: "", design: "classic", socials: cleanSocials(undefined) })
  const [featuredInfo, setFeaturedInfo] = useState<Record<string, P>>({})
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    sdk.admin.store
      .list({ fields: "id,metadata" } as any)
      .then(async (r: any) => {
        const s = r.stores?.[0]
        if (!s) return
        setStoreId(s.id)
        setMeta(s.metadata || {})
        const h = s.metadata?.lamsa_home || {}
        // الكحلي القديم يصير أبيض
        const c: Cfg = { banners: (h.banners || []).map((b: Banner) => (b.theme === "navy" ? { ...b, theme: "light" } : b)), featured: h.featured || [], featured_title: h.featured_title || "", design: DESIGNS.some((d) => d.key === h.design) ? h.design : "classic", socials: cleanSocials(h.socials, s.metadata?.telegram?.chat_id) }
        setCfg(c)
        if (c.featured.length) {
          const pr: any = await sdk.admin.product.list({ id: c.featured, limit: 50, fields: "id,title,handle,thumbnail" } as any)
          setFeaturedInfo(Object.fromEntries(pr.products.map((p: P) => [p.id, p])))
        }
      })
      .catch((e) => toast.error(String(e?.message || e)))
  }, [])

  const update = (f: (c: Cfg) => Cfg) => (setCfg(f), setDirty(true))
  const setBanner = (i: number, patch: Partial<Banner>) => update((c) => ({ ...c, banners: c.banners.map((b, k) => (k === i ? { ...b, ...patch } : b)) }))
  const move = <T,>(xs: T[], i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= xs.length) return xs
    const c = [...xs]
    ;[c[i], c[j]] = [c[j], c[i]]
    return c
  }

  const save = async () => {
    setSaving(true)
    try {
      const bad = cfg.socials.find((x) => x.url.trim() && !safeSocialUrl(x.key, x.url.trim()))
      if (bad) throw new Error(`رابط ${SOCIAL_NAMES[bad.key]} غير صحيح: يجب أن يبدأ بـ https ومن موقع ${SOCIAL_NAMES[bad.key]} نفسه`)
      const socials = cfg.socials.map((x) => ({ key: x.key, url: safeSocialUrl(x.key, x.url.trim()), on: x.on }))
      const lamsa_home = { ...cfg, socials, banners: cfg.banners.filter((b) => b.title.trim()) }
      await sdk.admin.store.update(storeId, { metadata: { ...meta, lamsa_home } } as any)
      setMeta((m) => ({ ...m, lamsa_home }))
      setDirty(false)
      toast.success("حُفظت واجهة المتجر، وتظهر للزبائن خلال دقيقة")
    } catch (e: any) {
      toast.error(String(e?.message || e))
    } finally {
      setSaving(false)
    }
  }

  const featured = useMemo(() => cfg.featured.map((id) => featuredInfo[id] || { id, title: id, handle: "" }), [cfg.featured, featuredInfo])

  return (
    <div className="flex flex-col gap-4" dir="rtl">
      <Container className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div>
          <Heading>واجهة المتجر</Heading>
          <Text size="small" className="text-ui-fg-subtle">عروض الأسبوع أعلى الصفحة الرئيسية والمنتجات المميزة. أي تعديل يظهر للزبائن بعد الحفظ خلال دقيقة.</Text>
        </div>
        <Button onClick={save} isLoading={saving} disabled={!dirty || !storeId}>حفظ التغييرات</Button>
      </Container>

      <Container className="flex flex-col gap-3 px-6 py-4">
        <div>
          <Heading level="h2">تصميم المتجر</Heading>
          <Text size="small" className="text-ui-fg-subtle">اختر شكل واجهة المتجر لكل الزبائن، ثم «حفظ التغييرات». كل التصاميم فيها نفس المحتوى والمزايا (البحث، الأقسام، السلة، واتساب، النصوص، العروض). الصورة المصغّرة توضح شكل كل تصميم، والاختيار يتم من هنا فقط (لا يظهر أي اختيار للتصميم في المتجر). بعد الحفظ يظهر التصميم للزبائن خلال دقيقة.</Text>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DESIGNS.map((d) => {
            const on = cfg.design === d.key
            return (
              <div key={d.key} className={`flex flex-col gap-2 rounded-xl border-2 p-2 transition ${on ? "border-ui-fg-interactive" : "border-transparent hover:border-ui-border-strong"}`}>
                <button type="button" className="flex flex-col gap-2 text-start" onClick={() => update((c) => ({ ...c, design: d.key }))}>
                  <DesignPreview d={d} />
                  <div className="flex items-center justify-between gap-2">
                    <Text size="small" weight="plus">{d.name}</Text>
                    {on && <Badge size="2xsmall" color="green">المختار</Badge>}
                  </div>
                  <Text size="xsmall" className="text-ui-fg-subtle">{d.hint}</Text>
                </button>
              </div>
            )
          })}
        </div>
      </Container>

      <Container className="flex flex-col gap-3 px-6 py-4">
        <div>
          <Heading level="h2">روابط التواصل في أسفل المتجر</Heading>
          <Text size="small" className="text-ui-fg-subtle">تظهر أيقونة كل شبكة في أسفل المتجر بكل التصاميم إذا كان رابطها مكتوباً ومفعّلاً. الرابط يبدأ بـ https ومن موقع الشبكة نفسها.</Text>
        </div>
        <div className="flex flex-col gap-2">
          {cfg.socials.map((s, i) => {
            const bad = Boolean(s.url.trim()) && !safeSocialUrl(s.key, s.url.trim())
            return (
              <div key={s.key} className="grid items-center gap-2 sm:grid-cols-[110px_1fr_auto]">
                <Label>{SOCIAL_NAMES[s.key]}</Label>
                <div>
                  <Input dir="ltr" value={s.url} placeholder={SOCIAL_HINTS[s.key]} onChange={(e) => update((c) => ({ ...c, socials: c.socials.map((x, k) => (k === i ? { ...x, url: e.target.value } : x)) }))} />
                  {bad && <Text size="xsmall" className="text-ui-fg-error">الرابط غير صحيح لهذه الشبكة (مثال: {SOCIAL_HINTS[s.key]})</Text>}
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={s.on} onCheckedChange={(on) => update((c) => ({ ...c, socials: c.socials.map((x, k) => (k === i ? { ...x, on } : x)) }))} />
                  <Text size="xsmall" className="text-ui-fg-subtle">{s.on ? "ظاهر" : "مخفي"}</Text>
                </div>
              </div>
            )
          })}
        </div>
      </Container>

      <Container className="flex flex-col gap-4 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <Heading level="h2">عروض الأسبوع</Heading>
            <Text size="small" className="text-ui-fg-subtle">أول ما يراه الزبون في الصفحة الرئيسية (شريط متحرك بخلفية بيضاء). حتى 8 عروض: اختر منتجاً فتؤخذ صورته ورابطه، ثم اكتب العنوان والوصف واحفظ.</Text>
          </div>
          <Button size="small" disabled={cfg.banners.length >= 8} onClick={() => update((c) => ({ ...c, banners: [...c.banners, newBanner()] }))}>
            + إضافة عرض
          </Button>
        </div>
        {cfg.banners.map((b, i) => (
          <div key={b.id} className="grid gap-3 rounded-lg border p-3 lg:grid-cols-2">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <Badge size="2xsmall">{i + 1}</Badge>
                <div className="flex items-center gap-2">
                  <Switch checked={b.active} onCheckedChange={(v) => setBanner(i, { active: v })} />
                  <Label size="small">{b.active ? "ظاهر" : "مخفي"}</Label>
                </div>
                <div className="ms-auto flex gap-1">
                  <Button variant="transparent" size="small" onClick={() => update((c) => ({ ...c, banners: move(c.banners, i, -1) }))}>↑</Button>
                  <Button variant="transparent" size="small" onClick={() => update((c) => ({ ...c, banners: move(c.banners, i, 1) }))}>↓</Button>
                  <Button variant="transparent" size="small" className="text-ui-fg-error" onClick={() => update((c) => ({ ...c, banners: c.banners.filter((_, k) => k !== i) }))}>حذف</Button>
                </div>
              </div>
              <ProductPicker placeholder="اختر منتج العرض (ابحث بالاسم)…" onPick={(p) => setBanner(i, { image: p.thumbnail || b.image, link: `/products/${p.handle}`, title: b.title || p.title })} />
              <div className="grid grid-cols-2 gap-2">
                <Input value={b.badge} onChange={(e) => setBanner(i, { badge: e.target.value })} placeholder="الشارة (مثل: عروض الأسبوع)" />
                <Select value={b.theme} onValueChange={(v) => setBanner(i, { theme: v })}>
                  <Select.Trigger><Select.Value /></Select.Trigger>
                  <Select.Content>{THEMES.map((t) => <Select.Item key={t.v} value={t.v}>{t.l}</Select.Item>)}</Select.Content>
                </Select>
              </div>
              <Input value={b.title} onChange={(e) => setBanner(i, { title: e.target.value })} placeholder="العنوان *" />
              <Textarea rows={2} value={b.subtitle} onChange={(e) => setBanner(i, { subtitle: e.target.value })} placeholder="الوصف المختصر" />
              <div className="grid grid-cols-2 gap-2">
                <Input value={b.cta} onChange={(e) => setBanner(i, { cta: e.target.value })} placeholder="نص الزر" />
                <Input value={b.link} onChange={(e) => setBanner(i, { link: e.target.value })} placeholder="/products/... أو /store" dir="ltr" />
              </div>
              <Input value={b.image} onChange={(e) => setBanner(i, { image: e.target.value })} placeholder="رابط الصورة (يُملأ من المنتج)" dir="ltr" />
            </div>
            <BannerPreview b={b} />
          </div>
        ))}
      </Container>

      <Container className="flex flex-col gap-3 px-6 py-4">
        <Heading level="h2">العروض والمنتجات المميزة</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          تظهر بعد عروض الأسبوع: أول 8 منتجات في «ترتيب العرض» (1، 2، 3…) من «إضافة سريعة ← المنتجات». نفس الترتيب يجعلها أول ما يظهر في المتجر وفي أقسامها.
        </Text>
        <Input value={cfg.featured_title} onChange={(e) => update((c) => ({ ...c, featured_title: e.target.value }))} placeholder="عنوان القسم (افتراضي: عروض ومنتجات مميزة)" />
        <a href="/app/quick-add#list" className="self-start text-sm text-ui-fg-interactive underline">إدارة ترتيب العرض ←</a>
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({ label: "واجهة المتجر", icon: BuildingStorefront })
export default StorefrontHomePage
