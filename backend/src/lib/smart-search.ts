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
  watch: ["ساعه", "ساعات", "watch", "watches", "ووتش"],
  earbuds: ["سماعه", "سماعات", "سماعة", "سماعا", "airpods", "ايربودز", "ايربود", "buds", "earbuds", "headphones", "headphone", "هيدفون", "هيدسيت", "headset"],
  // الجموع المكسّرة والكلمات اليمنية/الخليجية مع مفرداتها
  case: ["كفر", "كفرات", "كفارات", "كفره", "غلاف", "غلافات", "اغلفه", "اغلفة", "جراب", "جرابات", "غطا", "غطاء", "اغطيه", "اغطية", "case", "cases", "cover", "covers"],
  charger: ["شاحن", "شواحن", "charger", "chargers", "كيبل", "كيابل", "كابل", "كابلات", "cable", "cables", "شحن", "وصله", "وصلات"],
  powerbank: ["باور", "بور", "بانك", "powerbank", "power", "bank", "متنقل"],
  protector: ["حمايه", "لزقه", "لزقات", "لاصقه", "لاصقات", "اسكرينه", "سكرينه", "زجاج", "glass", "protector"],
  phone: ["جوال", "جوالات", "جوالين", "هاتف", "هواتف", "موبايل", "موبايلات", "phone", "phones", "mobile", "تلفون", "تلفونات", "تليفون", "smartphone"],
  tablet: ["تابلت", "ايباد", "ipad", "tablet"],
  airtag: ["ايرتاغ", "ايرتاج", "airtag"],
  used: ["مستعمل", "مستخدم", "used"],
  new: ["جديد", "جديده", "new"],
  gb: ["جيجا", "جيجابايت", "قيقا", "gb", "giga"],
  tb: ["تيرا", "تيرابايت", "tb"],
  black: ["اسود", "black"],
  white: ["ابيض", "white"],
  blue: ["ازرق", "blue"],
  red: ["احمر", "red"],
  green: ["اخضر", "green"],
  gold: ["ذهبي", "gold"],
  silver: ["فضي", "silver"],
  purple: ["بنفسجي", "purple"],
  pink: ["وردي", "pink"],
  gray: ["رمادي", "gray", "grey"],
  titanium: ["تيتانيوم", "titanium"],
  burgundy: ["برغندي", "عنابي", "burgundy"],
}

// كلمات لا معنى لها في البحث (طلبات وصيغ كلام): تُحذف إن بقي غيرها
const STOP = new Set(
  ["ابغى", "ابغي", "ابا", "ابي", "اريد", "ودي", "بدي", "عندكم", "عندك", "فيه", "في", "من", "حق", "عن", "على", "الى", "مع", "او", "و", "يا", "هل", "كم", "بكم", "سعر", "اسعار", "ممكن", "لو", "سمحت", "ابحث", "بحث", "اللي", "الي", "رخيص", "ارخص", "افضل", "احسن", "حلو", "حلوه", "شي", "شيء", "the", "for", "a", "an", "of", "to", "i", "want"].map((w) => w)
)
// عبارات من كلمتين تعني شيئاً واحداً
const PHRASES: [RegExp, string][] = [
  [/شاحن متنقل|بنك طاقه|بنك الطاقه/g, "باور بانك"],
  [/شاشات حمايه|حمايه شاشه|حمايه الشاشه|لزقه شاشه|لزقات شاشه/g, "حمايه"],
  [/ساعه ذكيه|ساعات ذكيه|smart watch/g, "ساعه"],
  [/سماعه بلوتوث|سماعات بلوتوث|سماعه لاسلكيه|سماعات لاسلكيه/g, "سماعه"],
]
const CANON = new Map<string, string>()
for (const [k, words] of Object.entries(GROUPS)) for (const w of words) CANON.set(normalize(w), k)
const stripAl = (t: string) => (t.length > 4 && t.startsWith("ال") ? t.slice(2) : t)

// ---------- تجذيع خفيف للعربي ----------
const PREFIXES = ["وال", "بال", "كال", "فال", "لل", "ال"]
const SUFFIXES = ["ات", "ين", "ون", "ان", "ها", "ه", "ي"]
// أشكال الكلمة بعد حذف السوابق واللواحق الشائعة (الأطول أولاً)، لمطابقة «لايفون» و«غلافات» و«بالكفرات»
export function stems(t: string): string[] {
  if (/^\d+$/.test(t) || !/[\u0600-\u06FF]/.test(t)) return [t]
  const out = new Set<string>([t])
  const pre: string[] = [t]
  for (const p of PREFIXES) if (t.startsWith(p) && t.length - p.length >= 3) pre.push(t.slice(p.length))
  for (const p of ["و", "ب", "ل", "ف"]) if (t.startsWith(p) && t.length >= 5) pre.push(t.slice(1))
  for (const w of pre) {
    out.add(w)
    for (const s of SUFFIXES) if (w.endsWith(s) && w.length - s.length >= 3) out.add(w.slice(0, -s.length))
  }
  return Array.from(out)
}

// أصل الكلمة الثابت (لكلمات غير معروفة): «ال» واللاحقة الأولى، حتى تتطابق «حافظات» و«حافظه»
const baseStem = (t: string): string => {
  if (/^\d+$/.test(t) || !/[\u0600-\u06FF]/.test(t)) return t
  let w = t
  for (const p of PREFIXES) if (w.startsWith(p) && w.length - p.length >= 3) {
    w = w.slice(p.length)
    break
  }
  for (const s of ["ات", "ين", "ون", "ه"]) if (w.endsWith(s) && w.length - s.length >= 3) return w.slice(0, -s.length)
  return w
}

// كلمة ← شكلها الموحّد: المرادف بعد التجذيع، أو تصحيح الخطأ الإملائي، وإلا أصلها (مع ذاكرة للسرعة)
const MEMO = new Map<string, string>()
export function canon(t: string): string {
  const hit = MEMO.get(t)
  if (hit !== undefined) return hit
  const v = canonRaw(t)
  if (MEMO.size > 20000) MEMO.clear()
  MEMO.set(t, v)
  return v
}
function canonRaw(t: string): string {
  if (CANON.has(t)) return CANON.get(t)!
  const forms = stems(t)
  for (const f of forms) if (CANON.has(f)) return CANON.get(f)!
  // بداية كلمة معروفة مع لاحقة غير مألوفة (كفراتنا، شواحنكم)
  for (const f of forms)
    for (const [w, k] of CANON) if (w.length >= 3 && f.startsWith(w) && f.length - w.length <= 2 && /[\u0600-\u06FF]/.test(w)) return k
  // خطأ إملائي في كلمة مرادفة معروفة (سامسنج، ايفن…)
  if (!/^\d+$/.test(t) && t.length >= 3) {
    let best = "",
      bestSim = 0
    for (const f of forms)
      for (const [w, k] of CANON) {
        if (Math.abs(w.length - f.length) > 2) continue
        const sim = similarity(f, w)
        if (sim > bestSim) (bestSim = sim), (best = k)
      }
    if (bestSim >= 0.75) return best
  }
  return baseStem(t)
}

// نص البحث ← كلمات موحّدة (بعد العبارات وحذف كلمات الطلب مثل «ابغى» و«عندكم»)
export function queryTokens(s: string): string[] {
  let n = normalize(s)
  for (const [re, to] of PHRASES) n = n.replace(re, to)
  const words = n.split(" ").filter(Boolean)
  const kept = words.filter((w) => !STOP.has(w))
  return (kept.length ? kept : words).map(canon)
}

export const tokens = (s: string) => {
  let n = normalize(s)
  for (const [re, to] of PHRASES) n = n.replace(re, to)
  return n.split(" ").filter(Boolean).map(canon)
}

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
const ACCESSORY = new Set(["case", "charger", "powerbank", "earbuds", "watch", "airtag", "protector", "tablet"])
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
  const q = queryTokens(query).slice(0, 10)
  if (!q.length) return { ids: [], approximate: false }
  // بحث عن جهاز (بلا كلمة كفر/شاحن/سماعة…): الجوالات أولاً قبل إكسسواراتها
  const wantsAccessory = q.some((t) => ACCESSORY.has(t))
  // نوع المنتج المطلوب (كفر، شاحن، سماعة…) يجب أن يكون في اسم المنتج أو قسمه: «كفر ايفون 15» لا تعرض الجوال نفسه أولاً
  const kinds = q.filter((t) => ACCESSORY.has(t))
  const scored = index.map((it) => {
    let total = 0
    let matched = 0
    let weightSum = 0
    let numbersOk = true
    for (const qt of q) {
      let best = 0
      for (const f of it.fields) for (const pt of f.toks) best = Math.max(best, tokenScore(qt, pt) * f.weight)
      // رقم الموديل (15، 24…) وزنه مضاعف، ويجب أن يوجد في المنتج حتى يُعد تطابقاً
      const w = /^\d+$/.test(qt) ? 2 : 1
      total += best * w
      weightSum += w
      if (best >= 0.5) matched++
      else if (w === 2) numbersOk = false
    }
    // كل كلمات البحث موجودة = أفضل، والاسم الأقصر أقرب قليلاً
    const phone = it.fields[1].toks.includes("phone")
    const kindOk = kinds.every((k) => it.fields[0].toks.includes(k) || it.fields[1].toks.includes(k))
    const score = (kindOk ? 1 : 0.4) * (total / weightSum) + (matched === q.length ? 0.15 : 0) - Math.min(it.fields[0].toks.length, 12) * 0.004 + (!wantsAccessory && phone ? 0.05 : 0)
    return { id: it.doc.id, score, matched, numbersOk: numbersOk && kindOk }
  })
  scored.sort((a, b) => b.score - a.score)
  const good = scored.filter((s) => s.score >= 0.55 && s.numbersOk && s.matched >= Math.ceil(q.length * 0.6))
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
    // كلمة معروفة (مرادف مثل سماعه/سامسونج، أو بعد التجذيع مثل غلافات/لايفون) أو كلمة طلب (ابغى) لا تُصحَّح
    if (vocab.has(w) || /^\d+$/.test(w) || w.length < 3 || STOP.has(w) || stems(w).some((f) => CANON.has(f) || vocab.has(f))) return w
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
