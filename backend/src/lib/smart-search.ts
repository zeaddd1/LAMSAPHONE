// بحث ذكي خفيف للمتجر (بلا خدمة إضافية ولا ذاكرة كبيرة): تطبيع العربي، مرادفات عربي/إنجليزي للماركات والأنواع،
// تحمّل الأخطاء الإملائية (مسافة تحرير)، وترتيب حسب الأقرب. إن لم يوجد تطابق يعيد أقرب النتائج مع «هل تقصد».

export type SearchDoc = { id: string; title: string; subtitle?: string; handle?: string; description?: string; categories?: string[]; extra?: string[] }

// ---------- التطبيع ----------
const AR_DIGITS: Record<string, string> = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" }
export function normalize(s: string): string {
  return (s || "")
    .toLowerCase()
    .replace(/[ً-ْٰـ]/g, "") // التشكيل والتطويل
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (d) => AR_DIGITS[d])
    .replace(/\+/g, " plus ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    // فصل الحروف عن الأرقام: s24 ← s 24، ايفون15 ← ايفون 15
    .replace(/(\p{L})(\p{N})/gu, "$1 $2")
    .replace(/(\p{N})(\p{L})/gu, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
}

// ---------- المرادفات: كل مجموعة تتحول لكلمة واحدة ----------
const GROUPS: Record<string, string[]> = {
  iphone: ["ايفون", "iphone", "ifone", "افون", "ايفن", "ايفون", "آيفون"],
  apple: ["ابل", "apple", "ابلل"],
  samsung: ["سامسونج", "سامسونغ", "سامسنج", "سمسونج", "samsung", "samsong", "galaxy", "جالكسي", "جالاكسي", "جلكسي", "جالكسى", "galaxi"],
  ultra: ["الترا", "ultra", "اولترا", "التر", "ultr"],
  pro: ["برو", "pro"],
  max: ["ماكس", "max"],
  plus: ["بلس", "plus"],
  mini: ["ميني", "mini"],
  edge: ["ايدج", "edge"],
  fold: ["فولد", "fold"],
  watch: ["ساعه", "ساعات", "watch"],
  earbuds: ["سماعه", "سماعات", "سماعة", "airpods", "ايربودز", "ايربود", "buds", "earbuds", "headphones", "headphone", "هيدفون", "سماعا"],
  case: ["كفر", "كفرات", "غلاف", "اغلفه", "جراب", "case", "cover", "covers"],
  charger: ["شاحن", "شواحن", "charger", "كيبل", "كابل", "cable", "شحن"],
  powerbank: ["باور", "بانك", "powerbank", "power", "bank"],
  phone: ["جوال", "جوالات", "هاتف", "هواتف", "موبايل", "phone", "mobile", "تلفون"],
  airtag: ["ايرتاغ", "ايرتاج", "airtag"],
}
const CANON = new Map<string, string>()
for (const [k, words] of Object.entries(GROUPS)) for (const w of words) CANON.set(normalize(w), k)
const stripAl = (t: string) => (t.length > 4 && t.startsWith("ال") ? t.slice(2) : t)

// كلمة ← شكلها الموحّد (المرادف، أو الكلمة نفسها بلا «ال»)
export function canon(t: string): string {
  if (CANON.has(t)) return CANON.get(t)!
  const s = stripAl(t)
  if (CANON.has(s)) return CANON.get(s)!
  // خطأ إملائي في كلمة مرادفة معروفة (سامسنج، ايفن…)
  if (!/^\d+$/.test(s) && s.length >= 3) {
    let best = "",
      bestSim = 0
    for (const [w, k] of CANON) {
      const sim = similarity(s, w)
      if (sim > bestSim) (bestSim = sim), (best = k)
    }
    if (bestSim >= 0.75) return best
  }
  return s
}

export const tokens = (s: string) => normalize(s).split(" ").filter(Boolean).map(canon)

// ---------- التشابه ----------
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  const m = a.length,
    n = b.length
  if (!m) return n
  if (!n) return m
  let prev = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[n]
}
export const similarity = (a: string, b: string) => 1 - levenshtein(a, b) / Math.max(a.length, b.length, 1)

// مدى تطابق كلمة البحث مع كلمة من المنتج (0..1). الأرقام تُطابق كما هي فقط (15 ليست 16)
function tokenScore(q: string, p: string): number {
  if (q === p) return 1
  const qn = /^\d+$/.test(q),
    pn = /^\d+$/.test(p)
  if (qn || pn) return 0
  if (q.length >= 2 && p.startsWith(q)) return 0.85
  if (p.length >= 3 && q.startsWith(p)) return 0.7
  const sim = similarity(q, p)
  return sim >= 0.6 ? sim * 0.9 : 0
}

// ---------- الفهرس والبحث ----------
const ACCESSORY = new Set(["case", "charger", "powerbank", "earbuds", "watch", "airtag"])
type Field = { toks: string[]; weight: number }
export type Indexed = { doc: SearchDoc; fields: Field[]; vocab: string[] }

export function indexDocs(docs: SearchDoc[]): Indexed[] {
  return docs.map((doc) => {
    const fields: Field[] = [
      { toks: tokens(`${doc.title} ${doc.subtitle || ""}`), weight: 1 },
      { toks: tokens((doc.categories || []).join(" ") + " " + (doc.handle || "").replace(/-/g, " ")), weight: 0.8 },
      { toks: tokens(`${(doc.extra || []).join(" ")} ${(doc.description || "").slice(0, 400)}`), weight: 0.45 },
    ]
    return { doc, fields, vocab: Array.from(new Set(normalize(`${doc.title} ${doc.subtitle || ""} ${(doc.categories || []).join(" ")}`).split(" ").filter((w) => w.length >= 2))) }
  })
}

export type SearchResult = { ids: string[]; approximate: boolean; suggestion?: string }

export function search(index: Indexed[], query: string, limit = 24): SearchResult {
  const q = tokens(query).slice(0, 8)
  if (!q.length) return { ids: [], approximate: false }
  // بحث عن جهاز (بلا كلمة كفر/شاحن/سماعة…): الجوالات أولاً قبل إكسسواراتها
  const wantsAccessory = q.some((t) => ACCESSORY.has(t))
  const scored = index.map((it) => {
    let total = 0
    let matched = 0
    for (const qt of q) {
      let best = 0
      for (const f of it.fields) for (const pt of f.toks) best = Math.max(best, tokenScore(qt, pt) * f.weight)
      total += best
      if (best >= 0.5) matched++
    }
    // كل كلمات البحث موجودة = أفضل، والاسم الأقصر أقرب قليلاً
    const phone = it.fields[1].toks.includes("phone")
    const score = total / q.length + (matched === q.length ? 0.15 : 0) - Math.min(it.fields[0].toks.length, 12) * 0.004 + (!wantsAccessory && phone ? 0.05 : 0)
    return { id: it.doc.id, score, matched }
  })
  scored.sort((a, b) => b.score - a.score)
  const good = scored.filter((s) => s.score >= 0.55 && s.matched >= Math.ceil(q.length * 0.6))
  const suggestion = suggest(index, query)
  if (good.length) return { ids: good.slice(0, limit).map((s) => s.id), approximate: false, suggestion }
  // لا تطابق واضح: أقرب النتائج
  return { ids: scored.filter((s) => s.score > 0.15).slice(0, 8).map((s) => s.id), approximate: true, suggestion }
}

// «هل تقصد»: يصحح كل كلمة غير موجودة إلى أقرب كلمة في أسماء المنتجات
export function suggest(index: Indexed[], query: string): string | undefined {
  const vocab = new Set<string>()
  for (const it of index) for (const w of it.vocab) vocab.add(w)
  const words = normalize(query).split(" ").filter(Boolean)
  let changed = false
  const out = words.map((w) => {
    // كلمة معروفة (مرادف مثل سماعه/سامسونج) لا تُصحَّح
    if (vocab.has(w) || /^\d+$/.test(w) || w.length < 3 || CANON.has(w) || CANON.has(stripAl(w))) return w
    let best = w,
      bestSim = 0
    for (const v of vocab) {
      if (/^\d+$/.test(v)) continue
      const sim = similarity(w, v)
      if (sim > bestSim) (bestSim = sim), (best = v)
    }
    if (bestSim >= 0.6 && best !== w) {
      changed = true
      return best
    }
    return w
  })
  return changed ? out.join(" ") : undefined
}
