import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Plus } from "@medusajs/icons"
import { Badge, Button, Checkbox, Container, Heading, Input, Label, Select, Switch, Text, Textarea, toast } from "@medusajs/ui"
import { useEffect, useMemo, useRef, useState } from "react"
import { sdk } from "../../lib/sdk"
import { ProcessedImage, kb, processImage } from "../../lib/quick-add-image"
import { ProcessedVideo, VIDEO_MAX_SECONDS, processVideo } from "../../lib/quick-add-video"
import PostPreview from "../../components/quick-add-post-preview"
import type { FitMode } from "../../lib/quick-add-geometry"
import type { MetaPublic } from "../../components/quick-add-meta-connect"
import { StudioDesign, StudioPublish } from "../../components/creative-studio"
import type { StudioInput } from "../../lib/image-studio"
import QuickAddProducts, { NOW, StyleInfo, StylePicker, When, WhenPicker, whenBody, whenLabel } from "../../components/quick-add-products"
import { BRANDS, CATALOG, CatalogModel, STORE_ORIGIN, describe as describeModel, imageUrls } from "../../lib/samsung-catalog"
import { SPEC_FIELDS, Specs, cleanSpecs } from "../../lib/product-specs"
import { buildOptions, optionMode, titleWith } from "../../lib/product-options"

// صفحة "إضافة سريعة": منتج كامل في المتجر + نشره على ميتا من مكان واحد.
// تستخدم واجهات Medusa الرسمية فقط (upload / products / inventory) ولا تعدّل كود Medusa.

type Ctx = {
  categories: { id: string; name: string; parent_id: string | null }[]
  default_sales_channel_id: string | null
  shipping_profile_id: string | null
  stock_locations: { id: string; name: string }[]
  currency_code: string
  meta: MetaPublic
}
// صورة مجهزة من الجهاز، أو صورة جاهزة من كتالوج الموديلات (رابط ثابت في المتجر)
type Img = Omit<ProcessedImage, "webp" | "jpeg"> & { webp?: File; jpeg?: File; url?: string }
type PublishResult = { ok: boolean; url?: string; error?: string; skipped?: boolean; comment_error?: string }
type Done = { id: string; handle: string; title: string; link?: string; results?: Record<string, PublishResult> }

const STORE = "https://lamsaphone.yemenbay.com/ye/products/"
// عدد الصور المسموح للمنتج (منشور إنستغرام يأخذ أول 10 فقط)
const MAX_IMAGES = 20

// قوائم ثابتة حقيقية بدل الكتابة الحرة
const CONDITIONS: [string, string][] = [
  ["new", "جديد"],
  ["used", "مستخدم شبه جديد"],
]
const STORAGES = ["64GB", "128GB", "256GB", "512GB", "1TB"]
const COLORS = ["أسود", "أبيض", "رمادي", "فضي", "أزرق", "أخضر", "بنفسجي", "ذهبي", "وردي", "كريمي", "تيتانيوم"]
// سامسونج الأمريكي غالباً مستخدم شبه جديد، والصيني والماركات الأخرى جديدة: نقترح الحالة من القسم ويمكن تغييرها
const suggestCondition = (categoryLabel: string) => (/سامسونج|samsung/i.test(categoryLabel) ? "used" : "new")
// رابط المتجر لصور الكتالوج (يمكن تغييره للتجربة المحلية من localStorage)
const storeOrigin = () => {
  try {
    return window.localStorage.getItem("lp-store-origin") || STORE_ORIGIN
  } catch {
    return STORE_ORIGIN
  }
}
// مطابقة أسماء الأقسام الموجودة بمرونة (همزات، "ال"، العربي والإنجليزي) حتى لا نكرر قسماً موجوداً
const norm = (x: string) => x.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/\s+/g, "").toLowerCase()
const ALIASES: Record<string, string[]> = {
  جوالات: ["جوال", "هواتف", "phone"],
  سماعات: ["سماع", "headphone", "earbud", "audio"],
  إكسسوارات: ["اكسسوار", "accessor"],
  سامسونج: ["سامسونج", "samsung"],
  آبل: ["ابل", "apple", "ايفون", "iphone"],
  "ساعات ذكية": ["ساعات", "ساعه", "watch"],
}
// تطابق الاسم كاملاً أو بدايته (جوالات ← جوال)، وليس أي جزء منه:
// كانت «آبل» تطابق «شواحن وكابلات» لأن «كابلات» فيها «ابل»، فدخلت ساعات آبل قسم الشواحن خطأً.
const nameMatches = (name: string, want: string) => {
  const n = norm(name).replace(/^ال/, "")
  return [want, ...(ALIASES[want] || [])].some((a) => {
    const w = norm(a).replace(/^ال/, "")
    return n === w || (w.length >= 4 && n.startsWith(w))
  })
}

// إضافة سريعة: مكان واحد لكل شيء. منتج جديد للمتجر، أو منشور فقط بلا منتج، أو تصميم الصور بالذكاء الاصطناعي،
// أو إدارة المنتجات ونشرها. بيانات «تصميم الصور» وصورته الناتجة تنتقل تلقائياً لتبويبَي «منتج جديد» و«منشور فقط».
type Tab = "add" | "post" | "design" | "list"
const TABS: [Tab, string, string][] = [
  ["add", "➕ منتج جديد", "يُضاف للمتجر ويُنشر"],
  ["post", "📣 منشور فقط", "عرض أو إعلان بلا إضافة للمتجر"],
  ["design", "🎨 تصميم الصور", "صور احترافية بالذكاء الاصطناعي"],
  ["list", "📦 المنتجات", "تعديل وترتيب ونشر"],
]
const tabFromUrl = (): Tab => {
  if (typeof window === "undefined") return "add"
  if (window.location.hash === "#list") return "list"
  const t = new URLSearchParams(window.location.search).get("tab") as Tab
  return TABS.some(([k]) => k === t) ? t : "add"
}

const QuickAddPage = () => {
  const [ctx, setCtx] = useState<Ctx | null>(null)
  const [view, setViewState] = useState<Tab>(tabFromUrl)
  // ما صمّمته في «تصميم الصور»: يظهر في التبويبات الأخرى بزر واحد
  const [studio, setStudio] = useState<{ input?: StudioInput; main?: File }>({})
  const [seed, setSeed] = useState<{ name: string; n: number } | undefined>(undefined)
  const openDesign = (name: string) => (setSeed({ name, n: Date.now() }), setView("design"))
  const loadCtx = () => sdk.client.fetch<Ctx>("/admin/quick-add/context").then(setCtx).catch((e) => toast.error(String(e?.message || e)))
  useEffect(() => {
    loadCtx()
  }, [])
  const setView = (t: Tab) => {
    setViewState(t)
    // نحفظ التبويب في الرابط (ونُبقي المنتج المفتوح في «منشور فقط»)
    const q = new URLSearchParams(window.location.search)
    q.set("tab", t)
    if (t !== "post") q.delete("product")
    window.history.replaceState(null, "", `${window.location.pathname}?${q.toString()}`)
  }

  return (
    <Container className="p-0" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-4 sm:px-6">
        <div>
          <Heading level="h1">إضافة سريعة</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            صمّم الصور، أضف المنتج للمتجر، أو اكتب منشوراً، ثم انشره على فيسبوك وإنستغرام وThreads وتيليجرام وكتالوج واتساب: الآن أو مجدولاً.
          </Text>
        </div>
        {/* ربط ميتا صار صفحة مستقلة حتى لا يتغير الربط بالخطأ أثناء إضافة المنتجات */}
        {ctx && (
          <a href="/app/meta-connect" className="text-sm text-ui-fg-interactive underline">
            ربط ميتا والجدولة {ctx.meta.has_token ? <Badge size="2xsmall" color="green" className="ms-1">مربوط</Badge> : <Badge size="2xsmall" color="orange" className="ms-1">غير مربوط</Badge>}
          </a>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2 border-b px-4 py-3 sm:grid-cols-4 sm:px-6">
        {TABS.map(([k, label, hint]) => (
          <button
            key={k}
            type="button"
            onClick={() => setView(k)}
            className={`flex flex-col items-start rounded-lg border px-3 py-2 text-start transition ${view === k ? "border-ui-fg-interactive bg-ui-bg-interactive text-ui-fg-on-color" : "hover:bg-ui-bg-subtle-hover"}`}
          >
            <span className="text-sm font-semibold">{label}</span>
            <span className={`text-[11px] ${view === k ? "opacity-90" : "text-ui-fg-subtle"}`}>{hint}</span>
          </button>
        ))}
      </div>
      {studio.main && view !== "design" && (
        <div className="mx-4 mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-ui-bg-subtle px-3 py-2 text-sm sm:mx-6">
          🎨 لديك صورة من «تصميم الصور»{studio.input?.name ? ` (${studio.input.name})` : ""}: تجدها جاهزة بزر «استخدم صورة الاستوديو» أدناه.
        </div>
      )}
      {/* تصميم الصور يبقى محمّلاً (مخفياً) حتى لا تضيع خطواته عند التنقل بين التبويبات */}
      <div className={view === "design" ? "" : "hidden"}>
        <StudioDesign onShare={(input, main) => setStudio({ input, main })} onGoAdd={() => setView("add")} seed={seed} />
      </div>
      {!ctx ? (
        view !== "design" && <Text className="p-6">جارٍ التحميل…</Text>
      ) : view === "add" ? (
        <AddForm ctx={ctx} reloadCtx={loadCtx} goMeta={() => (window.location.href = "/app/meta-connect")} studioImage={studio.main} studioName={studio.input?.name} onOpenDesign={openDesign} />
      ) : view === "post" ? (
        <div className="pt-4">
          <StudioPublish input={studio.input} mainImage={studio.main} />
        </div>
      ) : view === "list" ? (
        <QuickAddProducts meta={ctx.meta} currency={ctx.currency_code} />
      ) : null}
    </Container>
  )
}

function useCategoryOptions(ctx: Ctx) {
  return useMemo(() => {
    const byParent = new Map<string | null, Ctx["categories"]>()
    for (const c of ctx.categories) byParent.set(c.parent_id, [...(byParent.get(c.parent_id) || []), c])
    const out: { id: string; label: string; names: string[] }[] = []
    const walk = (parent: string | null, path: string[]) => {
      for (const c of byParent.get(parent) || []) {
        const names = [...path, c.name]
        out.push({ id: c.id, label: names.join(" › "), names })
        walk(c.id, names)
      }
    }
    walk(null, [])
    return out
  }, [ctx.categories])
}

function AddForm({
  ctx,
  goMeta,
  reloadCtx,
  studioImage,
  studioName,
  onOpenDesign,
}: {
  ctx: Ctx
  goMeta: () => void
  reloadCtx: () => Promise<unknown>
  studioImage?: File
  studioName?: string
  onOpenDesign?: (name: string) => void
}) {
  const cats = useCategoryOptions(ctx)
  const metaReady = ctx.meta.has_token
  // الحقول الأساسية أولاً
  const [title, setTitle] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [price, setPrice] = useState("")
  const [images, setImages] = useState<Img[]>([])
  const [processing, setProcessing] = useState(0)
  const [mode, setMode] = useState<FitMode>("contain")
  const [autoTrim, setAutoTrim] = useState(true)
  // هوية المتجر على الصور والفيديو (الشعار)
  // لا ختم على الصور ولا الفيديو (طلب المتجر)
  const brand = false
  const storeBrand = false
  const [video, setVideo] = useState<ProcessedVideo | null>(null)
  const [videoProgress, setVideoProgress] = useState<number | null>(null)
  const [useVideo, setUseVideo] = useState(true)
  // حقول إضافية
  const [description, setDescription] = useState("")
  const [qty, setQty] = useState("")
  const [condition, setCondition] = useState("new")
  const [conditionTouched, setConditionTouched] = useState(false)
  // السعة واللون: لا شيء = بدون، قيمة واحدة = ثابتة، أكثر = يختار العميل
  const [storages, setStorages] = useState<string[]>([])
  const [colors, setColors] = useState<string[]>([])
  // موديل من الكتالوج (اختياري) والمواصفات (نفس خانة "المواصفات" في صفحة المنتج)
  const [model, setModel] = useState<CatalogModel | null>(null)
  const [modelQ, setModelQ] = useState("")
  const [brandTab, setBrandTab] = useState(BRANDS[0].key)
  const brandModels = CATALOG.filter((m) => m.brand === brandTab)
  const [specs, setSpecs] = useState<Specs>({})
  const [detailsOpen, setDetailsOpen] = useState(false)
  // ميتا (للمنشور فقط)
  const [toFb, setToFb] = useState(metaReady && Boolean(ctx.meta.page_id))
  const [toIg, setToIg] = useState(metaReady && Boolean(ctx.meta.page_id))
  const [toCatalog, setToCatalog] = useState(metaReady && Boolean(ctx.meta.catalog_id))
  const threadsReady = Boolean(ctx.meta.threads_has_token)
  const [toThreads, setToThreads] = useState(threadsReady)
  const tgReady = Boolean(ctx.meta.telegram_ready)
  const [toTg, setToTg] = useState(false)
  const [when, setWhen] = useState<When>(NOW)
  const anyDest = (metaReady && (toFb || toIg || toCatalog)) || (threadsReady && toThreads) || (tgReady && toTg)
  const [postText, setPostText] = useState("")
  // نص المنشور يُكتب تلقائياً من المواصفات والقسم حتى يكتب المدير نصه بنفسه
  const [autoText, setAutoText] = useState(true)
  const [hashtags, setHashtags] = useState("")
  const [preview, setPreview] = useState<({ caption: string; ig_caption?: string; comment: string; suggested: string[] } & StyleInfo) | null>(null)
  // أسلوب المنشور وبدايته («» = تلقائي حسب المنتج)
  const [postStyle, setPostStyle] = useState("")
  const [hook, setHook] = useState<string | undefined>(undefined)
  const [closing, setClosing] = useState<string | undefined>(undefined)

  const [busy, setBusy] = useState<string>("")
  const [done, setDone] = useState<Done | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const cat = cats.find((c) => c.id === categoryId)
  const priceNum = Number(price)
  // اقتراح الحالة من القسم ما لم يخترها المدير بنفسه
  useEffect(() => {
    if (cat && !conditionTouched) setCondition(suggestCondition(cat.label))
  }, [categoryId])
  // الاسم النهائي: الاسم + السعة/اللون الثابتين (إن لم تكن مكتوبة فيه)
  const fixedValues = [storages.length === 1 ? storages[0] : "", colors.length === 1 ? colors[0] : ""]
  const fullTitle = titleWith(title, fixedValues)
  const variantCount = Math.max(1, (storages.length > 1 ? storages.length : 1) * (colors.length > 1 ? colors.length : 1))
  // السعر اختياري: بدون سعر يظهر في المتجر "السعر عبر واتساب"
  const missing = [!title.trim() && "الاسم", !categoryId && "القسم", !images.length && !video && "صورة أو فيديو"].filter(Boolean) as string[]
  const storageList = model ? model.storages : STORAGES
  const colorList = model && model.colors.length ? model.colors : COLORS
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  // اختيار موديل من الكتالوج: يعبّئ الاسم والوصف والمواصفات والصور، ويختار القسم جوالات › سامسونج (ويُنشئه إن لم يوجد)
  const pickModel = async (m: CatalogModel | null) => {
    setModel(m)
    setStorages([])
    setColors([])
    if (!m) return
    setTitle(m.title)
    setDescription(describeModel(m))
    setSpecs({ ...m.specs })
    setDetailsOpen(true)
    const origin = storeOrigin()
    setImages((xs) => [
      ...imageUrls(m, origin).map((url, k) => ({ name: `${m.handle}-${k + 1}`, url, preview: url, postPreview: url, originalBytes: (m.images[k]?.size || 0) * 1024 })),
      ...xs.filter((x) => !x.url),
    ].slice(0, MAX_IMAGES))
    // موديلات الكتالوج للمتجر فقط افتراضياً (يمكن تفعيل ميتا يدوياً)
    setToFb(false)
    setToIg(false)
    setToCatalog(false)
    try {
      setCategoryId(await ensureCategory(m.category))
    } catch (e: any) {
      toast.warning(`اختر القسم يدوياً: ${e?.message || "تعذّر إنشاء القسم"}`)
    }
  }
  // يجد القسم (مثل جوالات › آبل) أو يُنشئ الناقص منه، ويعيد معرّفات المسار كاملاً (الرئيسي ثم الفرعي)
  const madeCats = useRef<{ id: string; name: string; parent_id: string | null }[]>([])
  const ensurePath = async (path: string[]) => {
    const list = [...ctx.categories.map((c) => ({ id: c.id, name: c.name, parent_id: c.parent_id || null })), ...madeCats.current]
    const ids: string[] = []
    let parent: string | null = null
    for (const name of path) {
      const found = list.find((c) => (c.parent_id || null) === parent && nameMatches(c.name, name))
      if (found) {
        parent = found.id
      } else {
        // الرابط (handle) فريد في كل المتجر: "آبل" تحت الجوالات وتحت السماعات يحتاجان رابطين مختلفين
        const { product_category } = await sdk.admin.productCategory.create({
          name,
          handle: path.slice(0, ids.length + 1).join("-").replace(/\s+/g, "-"),
          is_active: true,
          is_internal: false,
          ...(parent ? { parent_category_id: parent } : {}),
        } as any)
        const c = { id: product_category.id, name, parent_id: parent }
        list.push(c)
        madeCats.current.push(c)
        parent = c.id
      }
      ids.push(parent as string)
    }
    return ids
  }
  const ensureCategory = async (path: string[]) => {
    const n = madeCats.current.length
    const ids = await ensurePath(path)
    if (madeCats.current.length > n) await reloadCtx()
    return ids[ids.length - 1]
  }

  // الموديلات المضافة سابقاً (لتمييزها في البطاقات) والإضافة الجماعية لعدة موديلات دفعة واحدة
  const [added, setAdded] = useState<Record<string, number>>({})
  const [bulkSel, setBulkSel] = useState<Set<string>>(new Set())
  const [bulkLog, setBulkLog] = useState<string[]>([])
  const loadAdded = () =>
    sdk.admin.product
      .list({ limit: 500, fields: "id,metadata" } as any)
      .then((r: any) => {
        const m: Record<string, number> = {}
        for (const x of r.products) if (x.metadata?.model) m[x.metadata.model] = (m[x.metadata.model] || 0) + 1
        setAdded(m)
      })
      .catch(() => {})
  useEffect(() => {
    loadAdded()
  }, [])
  const addBulk = async () => {
    const list = CATALOG.filter((m) => bulkSel.has(m.handle))
    if (!list.length) return
    setBulkLog([])
    try {
      setBusy("تجهيز الأقسام…")
      // كل نوع في قسمه: جوالات › سامسونج، جوالات › آبل، سماعات › آبل، إكسسوارات › آبل
      const paths: Record<string, string[]> = {}
      for (const m of list) {
        const key = m.category.join("›")
        if (!paths[key]) paths[key] = await ensurePath(m.category)
      }
      reloadCtx()
      const origin = storeOrigin()
      let ok = 0
      for (const m of list) {
        setBusy(`إضافة ${m.title}…`)
        const catIds = paths[m.category.join("›")]
        try {
          const urls = imageUrls(m, origin)
          // كل السعات والألوان يختار منها العميل، وبلا سعر (السعر عبر واتساب) حتى تضيفه
          const built = buildOptions(m.storages, m.colors, null, ctx.currency_code || "usd")
          const body: any = {
            title: m.title,
            subtitle: m.subtitle,
            description: describeModel(m),
            status: "published",
            ...(urls.length ? { thumbnail: urls[0], images: urls.map((url) => ({ url })) } : {}),
            categories: catIds.map((id) => ({ id })),
            sales_channels: ctx.default_sales_channel_id ? [{ id: ctx.default_sales_channel_id }] : undefined,
            shipping_profile_id: ctx.shipping_profile_id || undefined,
            metadata: { condition: m.brand === "Samsung" ? condition : "new", specs: cleanSpecs(m.specs), model: m.model, brand: m.brand, added_by: "quick-add" },
            options: built.options,
            variants: built.variants.map((v) => ({ ...v, manage_inventory: false, allow_backorder: false })),
          }
          try {
            await sdk.admin.product.create({ ...body, handle: m.handle })
          } catch (e: any) {
            if (!/exist|handle/i.test(String(e?.message))) throw e
            await sdk.admin.product.create({ ...body, handle: `${m.handle}-${Date.now().toString(36).slice(-4)}` })
          }
          ok++
          setBulkLog((l) => [...l, `✓ ${m.title}`])
        } catch (e: any) {
          setBulkLog((l) => [...l, `✗ ${m.title}: ${e?.message || e}`])
        }
      }
      toast.success(`أُضيف ${ok} موديل للمتجر`)
      setBulkSel(new Set())
      loadAdded()
    } catch (e: any) {
      toast.error(e?.message || "تعذّرت الإضافة")
    } finally {
      setBusy("")
    }
  }

  // معاينة نص المنشور واقتراح الهاشتاقات (بعد توقف الكتابة قليلاً)
  useEffect(() => {
    const t = setTimeout(() => {
      sdk.client
        .fetch<{ caption: string; ig_caption?: string; comment: string; suggested: string[]; auto_text?: string } & StyleInfo>("/admin/quick-add/preview", {
          method: "POST",
          body: { title: fullTitle, price: priceNum > 0 ? priceNum : undefined, text: autoText ? undefined : postText, hashtags, category_names: cat?.names || [], handle: done?.handle, specs: cleanSpecs(specs), style: postStyle || undefined, hook, closing, brand: model?.brand },
        })
        .then((r) => (setPreview(r), autoText && setPostText(r.auto_text || "")))
        .catch(() => {})
    }, 400)
    return () => clearTimeout(t)
  }, [fullTitle, priceNum, postText, hashtags, categoryId, done?.handle, specs, autoText, postStyle, hook, closing, model?.brand])

  const addVideo = async (f: File) => {
    setVideoProgress(0)
    try {
      const v = await processVideo(f, { brand }, (x) => setVideoProgress(x))
      if (video) URL.revokeObjectURL(video.preview)
      setVideo(v)
      if (v.type !== "mp4") toast.warning("المتصفح حفظ الفيديو بصيغة WebM: يظهر في المتجر، لكن إنستغرام وفيسبوك سيأخذان الصور بدلاً منه")
    } catch (e: any) {
      toast.error(e?.message || "تعذّر تجهيز الفيديو")
    } finally {
      setVideoProgress(null)
    }
  }

  const addFiles = async (list: FileList | null) => {
    if (!list?.length) return
    const vids = Array.from(list).filter((f) => f.type.startsWith("video/") || /\.(mp4|mov|webm|m4v|3gp|mkv)$/i.test(f.name))
    if (vids.length) addVideo(vids[0])
    const files = Array.from(list).filter((f) => f.type.startsWith("image/") || /\.(heic|heif|avif|webp|jpe?g|png|gif|bmp)$/i.test(f.name))
    const room = MAX_IMAGES - images.length
    if (files.length > room) toast.warning(`الحد ${MAX_IMAGES} صورة، أُخذت أول ${room}`)
    setProcessing((n) => n + Math.min(files.length, room))
    for (const f of files.slice(0, room)) {
      try {
        const img = await processImage(f, { mode, autoTrim, background: "auto", brand, storeBrand })
        setImages((xs) => [...xs, img].slice(0, MAX_IMAGES))
      } catch {
        toast.error(`تعذّر قراءة الصورة ${f.name} (جرّب JPG أو PNG)`)
      } finally {
        setProcessing((n) => n - 1)
      }
    }
  }
  // صورة المتجر الناتجة من تبويب «تصميم الصور» (تُقصّ مثل أي صورة، بلا ختم)
  const addStudio = async () => {
    if (!studioImage) return
    setProcessing((n) => n + 1)
    try {
      const img = await processImage(studioImage, { mode, autoTrim, background: "auto", brand, storeBrand })
      setImages((xs) => [img, ...xs].slice(0, MAX_IMAGES))
      toast.success("أُضيفت صورة الاستوديو كصورة رئيسية")
    } catch {
      toast.error("تعذّر قراءة صورة الاستوديو")
    } finally {
      setProcessing((n) => n - 1)
    }
  }
  const [imageUrl, setImageUrl] = useState("")
  const addFromUrl = async () => {
    const u = imageUrl.trim()
    if (!u) return
    setProcessing((n) => n + 1)
    try {
      const r = await fetch(`/admin/quick-add/image-proxy?url=${encodeURIComponent(u)}`, { credentials: "include" })
      if (!r.ok) throw new Error((await r.json().catch(() => ({})))?.message || "تعذّر تحميل الصورة")
      const blob = await r.blob()
      const name = (u.split("/").pop() || "image").split("?")[0].slice(0, 40) || "image"
      const img = await processImage(new File([blob], name, { type: blob.type }), { mode, autoTrim, background: "auto", brand, storeBrand })
      setImages((xs) => [...xs, img].slice(0, MAX_IMAGES))
      setImageUrl("")
    } catch (e: any) {
      toast.error(e?.message || "تعذّر تحميل الصورة")
    } finally {
      setProcessing((n) => n - 1)
    }
  }
  // الصورة الرئيسية = الأولى (تظهر في المتجر والمنشور). نجمة على أي صورة تجعلها الأولى
  const makeMain = (i: number) => setImages((xs) => [xs[i], ...xs.filter((_, k) => k !== i)])
  const move = (i: number, d: number) =>
    setImages((xs) => {
      const j = i + d
      if (j < 0 || j >= xs.length) return xs
      const c = [...xs]
      ;[c[i], c[j]] = [c[j], c[i]]
      return c
    })

  const reset = () => {
    images.forEach((i) => (URL.revokeObjectURL(i.preview), URL.revokeObjectURL(i.postPreview)))
    setTitle("")
    setPrice("")
    setImages([])
    if (video) URL.revokeObjectURL(video.preview)
    setVideo(null)
    setDescription("")
    setQty("")
    setPostText("")
    setAutoText(true)
    setHook(undefined)
    setClosing(undefined)
    setHashtags("")
    setStorages([])
    setColors([])
    setModel(null)
    setSpecs({})
    setConditionTouched(false)
    setDone(null)
  }

  // نرفع كل ملف في طلب مستقل: الخادم يرفض أي طلب أكبر من 1MB،
  // وعدة صور معاً في طلب واحد كانت تتجاوز الحد رغم أن كل صورة صغيرة
  const upload = async (files: File[]) => {
    const urls: string[] = []
    for (const file of files) {
      const r = await sdk.admin.upload.create({ files: [file] })
      urls.push((r.files[0] as any).url as string)
    }
    return urls
  }

  const save = async (publish: boolean) => {
    if (missing.length) {
      toast.error(`أكمل: ${missing.join("، ")}`)
      return
    }
    try {
      setBusy("رفع الصور…")
      // الفيديو: الملف + غلافه. الغلاف يصبح صورة المنتج إن لم توجد صور
      let videoMeta: { url: string; poster: string; type: string; seconds: number }[] = []
      let posterUrl = ""
      if (video) {
        setBusy("رفع الفيديو…")
        const [vu, pu] = await upload([video.file, video.poster])
        videoMeta = [{ url: vu, poster: pu, type: video.type, seconds: video.seconds }]
        posterUrl = pu
        setBusy("رفع الصور…")
      }
      // صور الكتالوج روابط ثابتة لا تُرفع، وصور الجهاز تُرفع واحدة واحدة
      const urls: string[] = []
      for (const i of images) urls.push(i.url || (await upload([i.webp!]))[0])
      if (!urls.length) urls.push(posterUrl)
      // نسخ JPEG لميتا (إنستغرام لا يقبل webp)، لا تظهر في المتجر. صور الكتالوج تُحوَّل فقط عند النشر على ميتا
      const metaUrls: string[] = []
      if (!images.length) metaUrls.push(posterUrl)
      for (const i of images) {
        try {
          if (i.jpeg) metaUrls.push((await upload([i.jpeg]))[0])
          else if (publish && i.url) {
            const r = await fetch(`/admin/quick-add/image-proxy?url=${encodeURIComponent(i.url)}`, { credentials: "include" })
            const blob = await r.blob()
            const p = await processImage(new File([blob], `${i.name}.webp`, { type: blob.type }), { mode: "contain", autoTrim: false, background: "auto", brand, storeBrand })
            metaUrls.push((await upload([p.jpeg]))[0])
          }
        } catch {}
      }

      setBusy("إنشاء المنتج…")
      const built = buildOptions(storages, colors, priceNum > 0 ? priceNum : null, ctx.currency_code || "usd")
      // الكمية تُتابع فقط لمنتج بخيار واحد
      const track = built.variants.length === 1 && qty.trim() !== "" && Number(qty) >= 0
      // القسم وأقسامه الأعلى (مثلاً جوالات + سامسونج) حتى يظهر في الاثنين
      const catIds: string[] = []
      for (let c = ctx.categories.find((x) => x.id === categoryId); c; c = ctx.categories.find((x) => x.id === c!.parent_id)) catIds.unshift(c.id)
      const cleanS = cleanSpecs(specs)
      const body: any = {
        title: fullTitle,
        ...(model ? { subtitle: model.subtitle } : {}),
        description: description.trim() || undefined,
        status: "published",
        thumbnail: urls[0],
        images: urls.map((url) => ({ url })),
        categories: (catIds.length ? catIds : [categoryId]).map((id) => ({ id })),
        sales_channels: ctx.default_sales_channel_id ? [{ id: ctx.default_sales_channel_id }] : undefined,
        shipping_profile_id: ctx.shipping_profile_id || undefined,
        // الحالة للكتالوج فقط (ميتا تشترطها صحيحة)، ولا تظهر في المنشور ولا في اسم المنتج
        metadata: {
          condition,
          ...(storages.length === 1 ? { storage: storages[0] } : {}),
          ...(colors.length === 1 ? { color: colors[0] } : {}),
          ...(Object.keys(cleanS).length ? { specs: cleanS } : {}),
          ...(model ? { model: model.model, brand: model.brand } : {}),
          meta_images: metaUrls,
          ...(videoMeta.length ? { videos: videoMeta } : {}),
          added_by: "quick-add",
        },
        options: built.options,
        variants: built.variants.map((v) => ({ ...v, manage_inventory: track, allow_backorder: false })),
      }
      // رابط إنجليزي واضح لموديلات الكتالوج، وإن كان مستخدماً نضيف لاحقة قصيرة
      const slug = model ? [model.handle, ...fixedValues.filter((v) => /^[\w]+$/.test(v)).map((v) => v.toLowerCase())].join("-") : ""
      let product: any
      try {
        product = (await sdk.admin.product.create({ ...body, ...(slug ? { handle: slug } : {}) })).product
      } catch (e: any) {
        if (!slug || !/exist|handle/i.test(String(e?.message))) throw e
        product = (await sdk.admin.product.create({ ...body, handle: `${slug}-${Date.now().toString(36).slice(-4)}` })).product
      }

      if (track && ctx.stock_locations[0]) {
        setBusy("ضبط الكمية…")
        try {
          const { product: full } = await sdk.admin.product.retrieve(product.id, { fields: "variants.inventory_items.inventory_item_id" } as any)
          const itemId = (full as any).variants?.[0]?.inventory_items?.[0]?.inventory_item_id
          if (itemId)
            await sdk.client.fetch(`/admin/inventory-items/${itemId}/location-levels`, {
              method: "POST",
              body: { location_id: ctx.stock_locations[0].id, stocked_quantity: Number(qty) },
            })
        } catch {
          toast.warning("أُضيف المنتج، لكن تعذّر ضبط الكمية. اضبطها من صفحة المنتج.")
        }
      }

      const d: Done = { id: product.id, handle: product.handle, title: product.title, link: STORE + encodeURIComponent(product.handle) }
      setDone(d)
      toast.success("أُضيف المنتج إلى المتجر")
      if (publish) await publishMeta(d)
    } catch (e: any) {
      toast.error(e?.message || "حدث خطأ")
    } finally {
      setBusy("")
    }
  }

  const publishMeta = async (d: Done) => {
    setBusy("النشر على ميتا…")
    // عند إعادة المحاولة: الوجهات التي فشلت فقط، حتى لا يتكرر منشور نجح
    const prev = d.results
    const again = (k: string, on: boolean) => on && (!prev || (prev[k] && !prev[k].ok && !prev[k].skipped) || Boolean(prev.all))
    try {
      const r = await sdk.client.fetch<{ link: string; results: Record<string, PublishResult>; scheduled?: { at: string }; autopost?: boolean }>("/admin/quick-add/publish", {
        method: "POST",
        body: { product_id: d.id, facebook: again("facebook", toFb), instagram: again("instagram", toIg), threads: again("threads", toThreads), telegram: again("telegram", toTg), catalog: again("catalog", toCatalog), text: postText, hashtags, use_video: useVideo, style: preview?.style, hook: hook ?? preview?.hook, closing: closing ?? preview?.closing, ...whenBody(when) },
      })
      if (r.scheduled || r.autopost) {
        toast.success(r.scheduled ? `جُدول النشر: ${new Date(r.scheduled.at).toLocaleString("ar")}` : "أُضيف لأول قائمة النشر التلقائي")
        return
      }
      const merged = { ...(prev && !prev.all ? prev : {}) }
      for (const [k, v] of Object.entries(r.results)) if (!v.skipped) merged[k] = v
      setDone({ ...d, link: r.link, results: merged })
      const failed = Object.values(r.results).filter((x) => !x.ok && !x.skipped).length
      failed ? toast.warning("نُشر جزئياً، راجع النتائج أدناه") : toast.success("تم النشر على ميتا")
    } catch (e: any) {
      toast.error(e?.message || "فشل النشر")
    } finally {
      setBusy("")
    }
  }

  const addTag = (t: string) => setHashtags((h) => (h.includes(t) ? h : `${h} ${t}`.trim()))

  return (
    <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[1fr_360px]">
      <div className="flex flex-col gap-5">
        {/* 0. موديل جاهز من الكتالوج (اختياري) */}
        <section className="flex flex-col gap-2 rounded-lg border bg-ui-bg-subtle p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label>موديل جاهز من الكتالوج (اختياري)</Label>
            {model && (
              <button type="button" className="text-xs text-ui-fg-error underline" onClick={() => (setModel(null), setImages((xs) => xs.filter((x) => !x.url)))}>
                إلغاء الموديل
              </button>
            )}
          </div>
          {model ? (
            <Text size="small">
              ✓ {model.title}: عُبّئ الاسم والوصف والمواصفات و{model.images.length} صور. اختر السعة واللون والسعر ثم أضف.
            </Text>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5" role="tablist">
                {BRANDS.map((b) => {
                  const n = CATALOG.filter((m) => m.brand === b.key).length
                  const on = brandTab === b.key
                  return (
                    <button
                      key={b.key}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      onClick={() => (setBrandTab(b.key), setBulkSel(new Set()), setModelQ(""))}
                      className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${on ? "border-ui-fg-interactive bg-ui-bg-interactive text-ui-fg-on-color" : "bg-ui-bg-base hover:bg-ui-bg-subtle-hover"}`}
                    >
                      {b.label} <span className="opacity-70">({n})</span>
                    </button>
                  )
                })}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  className="min-w-0 flex-1"
                  dir="auto"
                  value={modelQ}
                  onChange={(e) => setModelQ(e.target.value)}
                  placeholder={brandTab === "Apple" ? "ابحث: 15 برو ماكس، إيربودز، ساعة…" : "ابحث: S24 ألترا، S23، S10…"}
                />
                {bulkSel.size > 0 ? (
                  <>
                    <Button size="small" isLoading={Boolean(busy)} onClick={addBulk}>إضافة المحدد للمتجر ({bulkSel.size})</Button>
                    <Button size="small" variant="secondary" onClick={() => setBulkSel(new Set())}>إلغاء التحديد</Button>
                  </>
                ) : (
                  <Button size="small" variant="secondary" onClick={() => setBulkSel(new Set(brandModels.filter((m) => m.images.length && !added[m.model]).map((m) => m.handle)))}>
                    تحديد كل غير المضاف
                  </Button>
                )}
              </div>
              <Text size="xsmall" className="text-ui-fg-subtle">
                اضغط البطاقة لتعبئة النموذج وتختار السعة واللون والسعر بنفسك، أو حدّد عدة موديلات بالمربع وأضفها دفعة واحدة (كل السعات والألوان يختار منها العميل، والسعر عبر واتساب، وللمتجر فقط).
              </Text>
              {busy && bulkSel.size > 0 && <Text size="small">{busy}</Text>}
              {bulkLog.length > 0 && <pre className="max-h-32 overflow-auto rounded bg-ui-bg-base p-2 text-xs">{bulkLog.join("\n")}</pre>}
              <div className="grid max-h-[560px] grid-cols-2 gap-3 overflow-y-auto p-0.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {brandModels.filter((m) => {
                  const q = modelQ.trim().toLowerCase()
                  return !q || m.title.toLowerCase().includes(q) || m.model.toLowerCase().includes(q)
                }).map((m) => {
                  const img = m.images[0] ? `${storeOrigin().replace(/\/$/, "")}/${m.images[0].path}` : ""
                  const on = bulkSel.has(m.handle)
                  return (
                    <div key={m.handle} className={`group flex flex-col gap-1.5 rounded-xl border bg-ui-bg-base p-2 shadow-sm transition hover:shadow-md ${on ? "ring-2 ring-ui-fg-interactive" : ""}`}>
                      <div className="flex items-center justify-between">
                        <Checkbox
                          checked={on}
                          disabled={!m.images.length}
                          onCheckedChange={() => setBulkSel((s) => (s.has(m.handle) ? (s.delete(m.handle), new Set(s)) : new Set(s.add(m.handle))))}
                        />
                        {added[m.model] ? <Badge size="2xsmall" color="green">مضاف {added[m.model] > 1 ? `×${added[m.model]}` : ""}</Badge> : <Badge size="2xsmall">جديد</Badge>}
                      </div>
                      <button type="button" className="flex flex-col gap-1 text-start" onClick={() => pickModel(m)} title="تعبئة النموذج بهذا الموديل">
                        {img ? (
                          <span className="block overflow-hidden rounded-lg bg-white">
                            <img src={img} alt="" loading="lazy" className="aspect-square w-full object-contain transition group-hover:scale-105" />
                          </span>
                        ) : (
                          <div className="flex aspect-square w-full items-center justify-center rounded bg-ui-bg-subtle text-xs text-ui-fg-muted">بلا صور بعد</div>
                        )}
                        <Text size="xsmall" weight="plus" className="line-clamp-2">{m.title}</Text>
                        <span className="flex flex-wrap gap-1">
                          {m.storages.map((x) => (
                            <span key={x} className="rounded-full bg-ui-bg-subtle px-1.5 py-0.5 text-[10px]">{x}</span>
                          ))}
                        </span>
                        <Text size="xsmall" className="text-ui-fg-subtle">
                          {m.colors.length ? `${m.colors.length} ألوان` : "الألوان لاحقاً"} · {m.images.length} صور
                        </Text>
                        <span className="mt-0.5 rounded-md bg-ui-bg-subtle py-1 text-center text-[11px] font-medium text-ui-fg-interactive opacity-0 transition group-hover:opacity-100">تعبئة النموذج ←</span>
                      </button>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </section>

        {/* 1. الأساسيات */}
        <section className="grid gap-4 md:grid-cols-2">
          {/* الحالة: تبويبان واضحان. تُحفظ للكتالوج (شرط ميتا)، ولا تُكتب في المنشور ولا في اسم المنتج */}
          <div className="flex flex-col gap-1 md:col-span-2">
            <Label>حالة الجهاز *</Label>
            <div className="grid grid-cols-2 gap-2">
              {CONDITIONS.map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    setCondition(v)
                    setConditionTouched(true)
                  }}
                  className={`rounded-lg border-2 px-3 py-2 text-sm font-medium transition ${
                    condition === v ? "border-ui-fg-interactive bg-ui-bg-interactive text-ui-fg-on-color" : "border-ui-border-base hover:bg-ui-bg-subtle-hover"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <Label htmlFor="qa-title">اسم المنتج *</Label>
            <Input id="qa-title" dir="auto" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: Samsung Galaxy S25 Ultra 256GB" />
          </div>
          <div className="flex flex-col gap-1">
            <Label>القسم *</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <Select.Trigger>
                <Select.Value placeholder="اختر القسم" />
              </Select.Trigger>
              <Select.Content>
                {cats.map((c) => (
                  <Select.Item key={c.id} value={c.id}>
                    {c.label}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="qa-price">السعر بالدولار (اختياري)</Label>
            <Input id="qa-price" type="number" min="0" step="0.01" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="فارغ = السعر عبر واتساب" />
            {variantCount > 1 && <Text size="xsmall" className="text-ui-fg-subtle">نفس السعر لكل الخيارات ({variantCount})، ويمكن تعديل سعر كل خيار من صفحة المنتج.</Text>}
          </div>
          {/* السعة واللون: اضغط قيمة واحدة لتثبيتها، أو عدة قيم ليختار العميل، أو اتركها فارغة */}
          {([
            ["السعة", storageList, storages, setStorages],
            ["اللون", colorList, colors, setColors],
          ] as const).map(([label, list, val, set]) => {
            const m = optionMode(val as string[])
            return (
              <div key={label} className="flex flex-col gap-1 md:col-span-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Label>{label}</Label>
                  <Badge size="2xsmall" color={m === "none" ? "grey" : m === "fixed" ? "blue" : "green"}>
                    {m === "none" ? "بدون" : m === "fixed" ? `ثابت: ${val[0]} (يُضاف للاسم ولا يظهر كاختيار)` : `يختار العميل من ${val.length}`}
                  </Badge>
                  {val.length > 0 && (
                    <button type="button" className="text-xs underline" onClick={() => (set as any)([])}>مسح</button>
                  )}
                  {val.length < list.length && (
                    <button type="button" className="text-xs underline" onClick={() => (set as any)([...list])}>الكل</button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {list.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => (set as any)(toggle(val as string[], v))}
                      className={`rounded-full border px-3 py-1 text-xs ${(val as string[]).includes(v) ? "border-ui-fg-interactive bg-ui-bg-interactive text-ui-fg-on-color" : "hover:bg-ui-bg-subtle-hover"}`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
          <Text size="xsmall" className="text-ui-fg-subtle md:col-span-2">
            لا شيء = بدون. قيمة واحدة = ثابتة في المنتج. أكثر من قيمة = يختار العميل في المتجر{variantCount > 1 ? ` (${variantCount} خيار)` : ""}.
          </Text>
        </section>

        {/* 2. الصور */}
        <section className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label>الصور والفيديو * (حتى {MAX_IMAGES} صورة + فيديو واحد، أي مقاس)</Label>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Switch id="qa-trim" checked={autoTrim} onCheckedChange={setAutoTrim} />
                <Label htmlFor="qa-trim" size="small">توسيط المنتج تلقائياً</Label>
              </div>
              <Select size="small" value={mode} onValueChange={(v) => setMode(v as FitMode)}>
                <Select.Trigger className="w-40">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="contain">الصورة كاملة</Select.Item>
                  <Select.Item value="cover">ملء الإطار (قص)</Select.Item>
                </Select.Content>
              </Select>
            </div>
          </div>
          <div
            className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-ui-border-strong p-4 text-center hover:bg-ui-bg-subtle-hover"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              addFiles(e.dataTransfer.files)
            }}
          >
            <Text>اسحب الصور أو الفيديو هنا، أو اضغط للاختيار</Text>
            <Text size="small" className="text-ui-fg-subtle">
              صورة المتجر مربعة 1600×1600 على خلفية نظيفة والمنتج يملأ 85% منها (معيار أمازون ونون)، وصورة المنشور 1080×1350، بلا أي ختم. اضغط ★ على أي صورة لتصبح الرئيسية، والفيديو يُضغط إلى أقل من 1MB (حتى {VIDEO_MAX_SECONDS} ثانية) مع الحفاظ على وضوحه
            </Text>
            <input ref={fileRef} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => (addFiles(e.target.files), (e.target.value = ""))} />
          </div>
          {/* أو من رابط صورة على الإنترنت (يُجلب عبر السيرفر ثم يُحوَّل مثل أي صورة) */}
          <div className="flex gap-2">
            <Input dir="ltr" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="أو الصق رابط صورة https://…" />
            <Button variant="secondary" disabled={!imageUrl.trim() || processing > 0} onClick={addFromUrl}>
              إضافة من الرابط
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {studioImage && (
              <Button variant="secondary" disabled={processing > 0} onClick={addStudio}>
                🎨 استخدم صورة الاستوديو{studioName ? ` (${studioName})` : ""}
              </Button>
            )}
            {onOpenDesign && (
              <Button variant="transparent" onClick={() => onOpenDesign(fullTitle)}>
                ✨ صمّم صور هذا المنتج بالذكاء الاصطناعي
              </Button>
            )}
          </div>
          {processing > 0 && <Text size="small">جارٍ تجهيز {processing} صورة…</Text>}
          {videoProgress !== null && (
            <div className="flex flex-col gap-1">
              <Text size="small">جارٍ ضغط الفيديو… {Math.round(videoProgress * 100)}% (يأخذ نفس مدة الفيديو تقريباً)</Text>
              <div className="h-1.5 w-full overflow-hidden rounded bg-ui-bg-subtle">
                <div className="h-full bg-ui-fg-interactive transition-all" style={{ width: `${Math.round(videoProgress * 100)}%` }} />
              </div>
            </div>
          )}
          {video && (
            <div className="flex items-center gap-3 rounded-md border p-2">
              <video src={video.preview} className="aspect-[4/5] w-24 rounded object-cover" muted playsInline loop autoPlay />
              <div className="flex min-w-0 flex-1 flex-col gap-1 text-xs">
                <Text size="small" weight="plus">فيديو المنتج · {video.seconds} ثانية · {video.type.toUpperCase()}</Text>
                <span>{kb(video.originalBytes)} ← {kb(video.file.size)}</span>
                <button type="button" className="self-start text-ui-fg-error underline" onClick={() => { URL.revokeObjectURL(video.preview); setVideo(null) }}>حذف الفيديو</button>
              </div>
            </div>
          )}
          {images.length > 0 && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {images.map((img, i) => (
                <div key={img.preview} className="relative overflow-hidden rounded-md border">
                  <img src={img.preview} alt="" className="aspect-square w-full bg-white object-contain" />
                  {i === 0 && <Badge size="2xsmall" color="blue" className="absolute top-1 right-1">الرئيسية</Badge>}
                  <div className="flex items-center justify-between bg-ui-bg-subtle px-1 py-0.5 text-[11px]">
                    <span title="الحجم">{img.url ? `كتالوج · ${kb(img.originalBytes)}` : `${kb(img.originalBytes)} ← ${kb(img.webp!.size)}`}</span>
                    <span className="flex gap-1">
                      {i > 0 && (
                        <button type="button" title="اجعلها الصورة الرئيسية" onClick={() => makeMain(i)} aria-label="اجعلها الرئيسية">★</button>
                      )}
                      <button type="button" onClick={() => move(i, -1)} aria-label="تقديم">→</button>
                      <button type="button" onClick={() => move(i, 1)} aria-label="تأخير">←</button>
                      <button type="button" className="text-ui-fg-error" onClick={() => setImages((xs) => xs.filter((_, k) => k !== i))} aria-label="حذف">✕</button>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. اختياري */}
        <details className="rounded-lg border p-4" open={detailsOpen} onToggle={(e) => setDetailsOpen((e.target as HTMLDetailsElement).open)}>
          <summary className="cursor-pointer font-medium">تفاصيل إضافية (اختياري)</summary>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-1 md:col-span-2">
              <Label>الوصف في المتجر</Label>
              <Textarea dir="auto" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="المواصفات، الضمان، محتويات العلبة…" />
            </div>
            <div className="flex flex-col gap-1">
              <Label>الكمية المتوفرة</Label>
              <Input type="number" min="0" value={qty} disabled={variantCount > 1} onChange={(e) => setQty(e.target.value)} placeholder={variantCount > 1 ? "تُضبط لكل خيار من صفحة المنتج" : "فارغ = متوفر دائماً"} />
            </div>
            {/* المواصفات: نفس خانة "المواصفات" في صفحة المنتج، وتظهر جدولاً في المتجر */}
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label>المواصفات ({Object.keys(cleanSpecs(specs)).length})</Label>
              <div className="grid gap-2 md:grid-cols-2">
                {SPEC_FIELDS.map((f) => (
                  <div key={f.key} className="flex flex-col gap-0.5">
                    <Label size="xsmall" className="text-ui-fg-subtle">{f.label}</Label>
                    <Textarea dir="auto" rows={2} value={specs[f.key] || ""} onChange={(e) => setSpecs({ ...specs, [f.key]: e.target.value })} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </details>
      </div>

      {/* عمود ميتا */}
      <aside className="flex flex-col gap-4 rounded-lg border p-4">
        <Heading level="h2">النشر على ميتا</Heading>
        {!metaReady && (
          <Text size="small" className="text-ui-fg-subtle">
            ميتا غير مربوطة بعد.{" "}
            <button type="button" className="text-ui-fg-interactive underline" onClick={goMeta}>
              اربطها من هنا
            </button>
          </Text>
        )}
        {[
          ["فيسبوك (منشور على الصفحة)", toFb, setToFb, Boolean(ctx.meta.page_id)],
          ["إنستغرام (منشور)", toIg, setToIg, Boolean(ctx.meta.page_id)],
          ["كتالوج ميتا + واتساب", toCatalog, setToCatalog, Boolean(ctx.meta.catalog_id)],
          ["Threads", toThreads, setToThreads, threadsReady, true],
          ["تيليجرام", toTg, setToTg, tgReady, true],
        ].map(([label, val, set, ok, own]: any) => (
          <div key={label} className="flex items-center justify-between">
            <Label size="small">{label}</Label>
            <Switch disabled={(!metaReady && !own) || !ok} checked={val && (metaReady || own) && ok} onCheckedChange={set} />
          </div>
        ))}
        {anyDest && <WhenPicker value={when} onChange={setWhen} allowAuto />}
        {anyDest && <StylePicker info={preview} hook={hook} onStyle={(s) => (setPostStyle(s), setHook(undefined))} onHook={setHook} closing={closing} onClosing={setClosing} />}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <Label size="small">نص المنشور (جاهز من المواصفات، عدّله إن شئت)</Label>
            {!autoText && <button type="button" className="text-xs text-ui-fg-interactive hover:underline" onClick={() => setAutoText(true)}>إرجاع النص الجاهز</button>}
          </div>
          <Textarea dir="auto" rows={6} value={postText} onChange={(e) => (setAutoText(false), setPostText(e.target.value))} placeholder="عرض خاص لفترة محدودة…" />
        </div>
        <div className="flex flex-col gap-1">
          <Label size="small">هاشتاقات وكلمات للترويج</Label>
          <Textarea dir="auto" rows={2} value={hashtags} onChange={(e) => setHashtags(e.target.value)} placeholder="#سامسونج #عروض" />
          <Text size="xsmall" className="text-ui-fg-subtle">لا تظهر في نص المنشور ولا في المنتج: تُنشر تلقائياً كأول تعليق على منشور فيسبوك وإنستغرام لزيادة الوصول.</Text>
          {preview?.suggested?.length ? (
            <div className="flex flex-wrap gap-1">
              {preview.suggested.map((t) => (
                <button key={t} type="button" onClick={() => addTag(t)} className="rounded-full border px-2 py-0.5 text-[11px] hover:bg-ui-bg-subtle-hover">
                  {t}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        {video?.type === "mp4" && (
          <div className="flex items-center justify-between">
            <Label size="small">انشر الفيديو بدل الصور (ريلز)</Label>
            <Switch checked={useVideo} onCheckedChange={setUseVideo} />
          </div>
        )}
        {preview?.caption && (
          <PostPreview
            caption={preview.caption}
            igCaption={preview.ig_caption || preview.caption}
            comment={preview.comment}
            image={images[0]?.postPreview || images[0]?.preview || undefined}
            video={video && useVideo && video.type === "mp4" ? video.preview : undefined}
            count={images.length}
          />
        )}
      </aside>

      {/* الأزرار والنتيجة */}
      <div className="flex flex-col gap-3 lg:col-span-2">
        {!done ? (
          <div className="flex flex-wrap gap-2">
            <Button size="large" isLoading={Boolean(busy)} disabled={processing > 0} onClick={() => save(anyDest)}>
              {anyDest ? (when.mode === "now" ? "إضافة للمتجر ونشر على ميتا" : `إضافة للمتجر و${whenLabel(when)}`) : "إضافة للمتجر"}
            </Button>
            {anyDest && (
              <Button size="large" variant="secondary" isLoading={Boolean(busy)} disabled={processing > 0} onClick={() => save(false)}>
                إضافة للمتجر فقط
              </Button>
            )}
            {busy && <Text className="self-center">{busy}</Text>}
            {missing.length > 0 && <Text size="small" className="self-center text-ui-fg-subtle">ناقص: {missing.join("، ")}</Text>}
          </div>
        ) : (
          <div className="flex flex-col gap-2 rounded-lg border border-ui-tag-green-border bg-ui-tag-green-bg p-4">
            <Text weight="plus">✓ أُضيف «{done.title}» إلى المتجر</Text>
            <div className="flex flex-wrap gap-3 text-sm">
              <a className="text-ui-fg-interactive underline" href={done.link} target="_blank" rel="noreferrer">عرضه في المتجر</a>
              <a className="text-ui-fg-interactive underline" href={`/app/products/${done.id}`}>تعديله في اللوحة</a>
            </div>
            {done.results &&
              Object.entries(done.results).map(([k, r]) =>
                r.skipped ? null : (
                  <Text key={k} size="small">
                    {({ facebook: "فيسبوك", instagram: "إنستغرام", catalog: "الكتالوج", all: "ميتا" } as any)[k] || k}:{" "}
                    {r.ok ? (r.url ? <a className="underline" href={r.url} target="_blank" rel="noreferrer">تم ✓</a> : "تم ✓") : <span className="text-ui-fg-error">{r.error}</span>}
                    {r.comment_error && <span className="block text-ui-fg-subtle">{r.comment_error}</span>}
                  </Text>
                )
              )}
            <div className="flex flex-wrap gap-2">
              <Button onClick={reset}>إضافة منتج آخر</Button>
              {anyDest && (!done.results || Object.values(done.results).some((r) => !r.ok && !r.skipped)) && (
                <Button variant="secondary" isLoading={Boolean(busy)} onClick={() => publishMeta(done)}>
                  {done.results ? "إعادة محاولة النشر" : "نشر على ميتا الآن"}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export const config = defineRouteConfig({ label: "إضافة سريعة", icon: Plus })

export default QuickAddPage
