// بحث ذكي خفيف للمتجر (بلا خدمة إضافية ولا ذاكرة كبيرة): تطبيع العربي وتجذيعه، قاموس تجارة الجوالات والإلكترونيات
// (search-dictionary.ts) باللهجات والإنجليزي، تحمّل الأخطاء: الإملائية، والحروف المتشابهة، ولوحة المفاتيح الخطأ، والعربيزي.
// الترتيب حسب الأقرب. إن لم يوجد تطابق يعيد أقرب النتائج مع «هل تقصد»، والبحث عن خدمة (صيانة، برمجة…) يعيد بطاقة تواصل.

import { DICTIONARY, PHRASE_MAP, STOPWORDS } from "./search-dictionary"

export type SearchDoc = { id: string; title: string; subtitle?: string; handle?: string; description?: string; categories?: string[]; options?: string[]; extra?: string[] }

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
    .replace(/ڤ/g, "ف")
    .replace(/گ/g, "ج")
    .replace(/[٠-٩]/g, (d) => AR_DIGITS[d])
    .replace(/\+/g, " plus ")
    .replace(/[^\p{L}\p{N}\s_]/gu, " ")
    // فصل الحروف عن الأرقام: s24 ← s 24، ايفون15 ← ايفون 15
    .replace(/(\p{L})(\p{N})/gu, "$1 $2")
    .replace(/(\p{N})(\p{L})/gu, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
}
const isArabic = (t: string) => /[؀-ۿ]/.test(t)

// المفتاح «المرن»: الحروف المتشابهة نطقاً حرفٌ واحد، والحروف المكررة حرفٌ واحد
// (ظ/ض، ذ/ز، ث/س/ص، ط/ت، ق/ج/غ/ك، ح/ه، ء/ا/ع) لتطابق «سامسونغ/سامسونق» و«ذهبي/زهبي» و«نضيف/نظيف».
export function looseKey(t: string): string {
  return t
    .replace(/[ظض]/g, "ض")
    .replace(/[ذز]/g, "ز")
    .replace(/[ثصس]/g, "س")
    .replace(/[طت]/g, "ت")
    .replace(/[قجغك]/g, "ق")
    .replace(/[حه]/g, "ه")
    .replace(/[ءع]/g, "ا")
    .replace(/(.)\1+/g, "$1")
}

// ---------- لوحة المفاتيح الخطأ والعربيزي ----------
// كتابة عربي واللوحة إنجليزية (والعكس): نفس المفاتيح في التخطيط العربي القياسي
const EN_AR: Record<string, string> = {
  q: "ض", w: "ص", e: "ث", r: "ق", t: "ف", y: "غ", u: "ع", i: "ه", o: "خ", p: "ح", "[": "ج", "]": "د",
  a: "ش", s: "س", d: "ي", f: "ب", g: "ل", h: "ا", j: "ت", k: "ن", l: "م", ";": "ك", "'": "ط",
  z: "ئ", x: "ء", c: "ؤ", v: "ر", b: "لا", n: "ى", m: "ة", ",": "و", ".": "ز", "/": "ظ", "`": "ذ",
}
const AR_EN: Record<string, string> = Object.fromEntries(Object.entries(EN_AR).map(([k, v]) => [v, k]))
const enToAr = (raw: string) => normalize(raw.toLowerCase().replace(/b/g, "\u0000").split("").map((c) => (c === "\u0000" ? "لا" : EN_AR[c] ?? c)).join(""))
const arToEn = (raw: string) => normalize(raw.replace(/لا/g, "b").split("").map((c) => AR_EN[c] ?? c).join(""))
// العربيزي (ayfon، samsong، 7elw…) ← حروف عربية تقريبية
const ARABIZI: [RegExp, string][] = [
  [/sh/g, "ش"], [/kh/g, "خ"], [/gh/g, "غ"], [/th/g, "ث"], [/dh/g, "ذ"], [/ph/g, "ف"], [/ch/g, "تش"], [/ou/g, "و"], [/ee/g, "ي"], [/oo/g, "و"],
  [/2/g, "ء"], [/3/g, "ع"], [/5/g, "خ"], [/7/g, "ح"], [/8/g, "ق"], [/9/g, "ص"],
  [/a/g, "ا"], [/e/g, "ي"], [/i/g, "ي"], [/o/g, "و"], [/u/g, "و"], [/y/g, "ي"], [/b/g, "ب"], [/p/g, "ب"], [/t/g, "ت"], [/d/g, "د"],
  [/f/g, "ف"], [/v/g, "ف"], [/g/g, "ج"], [/j/g, "ج"], [/k/g, "ك"], [/c/g, "ك"], [/q/g, "ق"], [/l/g, "ل"], [/m/g, "م"], [/n/g, "ن"],
  [/r/g, "ر"], [/s/g, "س"], [/z/g, "ز"], [/w/g, "و"], [/h/g, "ه"], [/x/g, "كس"],
]
const arabizi = (t: string) => ARABIZI.reduce((s, [re, to]) => s.replace(re, to), t)

// ---------- بناء القاموس (مرة واحدة عند التحميل) ----------
export const CANON = new Map<string, string>() // كلمة ← مفهوم
const LOOSE = new Map<string, string>() // مفتاح مرن ← مفهوم (يُحذف إن تعارض مفهومان)
const LOOSE_CLASH = new Set<string>()
const PHRASES: [RegExp, string][] = []
export const KIND = new Map<string, string>() // مفهوم ← نوعه
export const SERVICE_LABEL = new Map<string, string>()

const addLoose = (w: string, k: string) => {
  if (w.length < 3) return
  const lk = looseKey(w)
  if (LOOSE_CLASH.has(lk)) return
  const cur = LOOSE.get(lk)
  if (cur && cur !== k) {
    LOOSE.delete(lk)
    LOOSE_CLASH.add(lk)
  } else LOOSE.set(lk, k)
}
for (const [key, c] of Object.entries(DICTIONARY)) {
  KIND.set(key, c.kind)
  if (c.label) SERVICE_LABEL.set(key, c.label)
  CANON.set(key, key)
  for (const raw of c.words) {
    const w = normalize(raw)
    if (!w) continue
    if (w.includes(" ")) {
      PHRASES.push([new RegExp(`(^| )${w}(?= |$)`, "g"), `$1${key}`])
      continue
    }
    if (!CANON.has(w)) CANON.set(w, key)
    addLoose(w, key)
    // نفس الكلمة مكتوبة بلوحة المفاتيح الأخرى (شغبخى ← samsung، ،فثشى ← ...)
    const slip = isArabic(w) ? arToEn(w) : enToAr(w)
    if (slip && slip.length >= 3 && !slip.includes(" ") && !CANON.has(slip)) CANON.set(slip, key)
  }
}
for (const [raw, to] of PHRASE_MAP) PHRASES.push([new RegExp(`(^| )${normalize(raw)}(?= |$)`, "g"), `$1${to}`])
// العبارات الأطول أولاً
PHRASES.sort((a, b) => b[0].source.length - a[0].source.length)
const STOP = new Set(STOPWORDS.map(normalize))
// عدد الأشكال المعروفة (للتقارير والاختبارات)
export const DICTIONARY_SIZE = () => ({ words: CANON.size, loose: LOOSE.size, phrases: PHRASES.length })

const applyPhrases = (n: string) => PHRASES.reduce((s, [re, to]) => s.replace(re, to), n)
const stripAl = (t: string) => (t.length > 4 && t.startsWith("ال") ? t.slice(2) : t)

// ---------- تجذيع خفيف للعربي ----------
const PREFIXES = ["وال", "بال", "كال", "فال", "لل", "ال"]
const SUFFIXES = ["ات", "ين", "ون", "ان", "ها", "ه", "ي"]
// أشكال الكلمة بعد حذف السوابق واللواحق الشائعة، لمطابقة «لايفون» و«غلافات» و«بالكفرات»
export function stems(t: string): string[] {
  if (/^\d+$/.test(t) || !isArabic(t)) return [t]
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
  if (/^\d+$/.test(t) || !isArabic(t)) return t
  let w = t
  for (const p of PREFIXES)
    if (w.startsWith(p) && w.length - p.length >= 3) {
      w = w.slice(p.length)
      break
    }
  for (const s of ["ات", "ين", "ون", "ه"]) if (w.endsWith(s) && w.length - s.length >= 3) return w.slice(0, -s.length)
  return w
}

// ---------- الكلمة ← مفهومها ----------
// للبحث: كل المحاولات (تصحيح الأخطاء ولوحة المفاتيح والعربيزي). لنصوص المنتجات: المطابقة السريعة فقط
const MEMO = new Map<string, string>()
const MEMO_DOC = new Map<string, string>()
export function canon(t: string): string {
  const hit = MEMO.get(t)
  if (hit !== undefined) return hit
  const v = canonRaw(t, true)
  if (MEMO.size > 20000) MEMO.clear()
  MEMO.set(t, v)
  return v
}
function canonDoc(t: string): string {
  const hit = MEMO_DOC.get(t)
  if (hit !== undefined) return hit
  const v = canonRaw(t, false)
  if (MEMO_DOC.size > 50000) MEMO_DOC.clear()
  MEMO_DOC.set(t, v)
  return v
}
function lookup(forms: string[]): string | undefined {
  for (const f of forms) if (CANON.has(f)) return CANON.get(f)
  for (const f of forms) {
    const l = LOOSE.get(looseKey(f))
    if (l) return l
  }
  return undefined
}
function canonRaw(t: string, fuzzy: boolean): string {
  if (CANON.has(t)) return CANON.get(t)!
  if (/^\d+$/.test(t)) return t
  const forms = stems(t)
  const direct = lookup(forms)
  if (direct) return direct
  if (!fuzzy) return baseStem(t)
  // بداية كلمة معروفة مع لاحقة غير مألوفة (كفراتنا، شواحنكم)
  for (const f of forms)
    for (const [w, k] of CANON) if (w.length >= 3 && isArabic(w) && f.startsWith(w) && f.length - w.length <= 2) return k
  // لوحة المفاتيح الخطأ والعربيزي (كلمة إنجليزية غير معروفة)
  if (!isArabic(t) && t.length >= 3) {
    const viaKb = lookup(stems(enToAr(t)))
    if (viaKb) return viaKb
    const viaZ = lookup(stems(arabizi(t)))
    if (viaZ) return viaZ
  }
  if (isArabic(t) && t.length >= 3) {
    const en = arToEn(t)
    if (CANON.has(en)) return CANON.get(en)!
  }
  // خطأ إملائي (حرف ناقص أو زائد أو مختلف) في كلمة معروفة
  if (t.length >= 3) {
    let best = "",
      bestSim = 0
    for (const f of forms)
      for (const [w, k] of CANON) {
        if (Math.abs(w.length - f.length) > 2 || isArabic(w) !== isArabic(f)) continue
        const sim = similarity(f, w)
        if (sim > bestSim) (bestSim = sim), (best = k)
      }
    if (bestSim >= 0.75) return best
  }
  return baseStem(t)
}

// كلمة مكتوبة بلوحة المفاتيح الخطأ (شغبخى ← ayfon، sl,sk[ ← سامسونج): تُقلب قبل التطبيع لأن التطبيع يدمج ى/ي ويحذف الرموز
const enToArRaw = (w: string) => w.toLowerCase().split("").map((c) => (c === "b" ? "لا" : EN_AR[c] ?? c)).join("")
const arToEnRaw = (w: string) => w.replace(/لا/g, "b").split("").map((c) => AR_EN[c] ?? c).join("")
const known = (n: string) => n.split(" ").filter(Boolean).every((x) => /^\d+$/.test(x) || KIND.has(canon(x)) || STOP.has(x))
export function fixKeyboard(raw: string): string {
  return (raw || "")
    .split(/\s+/)
    .map((w) => {
      const n = normalize(w)
      if (!n || known(n)) return w
      const alt = isArabic(w) ? arToEnRaw(w) : enToArRaw(w)
      const na = normalize(alt)
      return na && known(na) ? alt : w
    })
    .join(" ")
}

// نص البحث ← مفاهيم (بعد إصلاح لوحة المفاتيح والعبارات وحذف كلمات الطلب مثل «ابغى» و«عندكم» و«اشتي»)
export function queryTokens(s: string): string[] {
  const words = applyPhrases(normalize(fixKeyboard(s))).split(" ").filter(Boolean)
  const kept = words.filter((w) => !STOP.has(w))
  return (kept.length ? kept : words).map(canon)
}
export const tokens = (s: string) => applyPhrases(normalize(s)).split(" ").filter(Boolean).map(canonDoc)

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

// مدى تطابق كلمة البحث مع كلمة من المنتج (0..1). الأرقام والمفاهيم تُطابق كما هي فقط (15 ليست 16، والكفر ليس شاحناً)
function tokenScore(q: string, p: string): number {
  if (q === p) return 1
  if (/^\d+$/.test(q) || /^\d+$/.test(p) || KIND.has(q) || KIND.has(p)) return 0
  if (q.length >= 2 && p.startsWith(q)) return 0.85
  if (p.length >= 3 && q.startsWith(p)) return 0.7
  const sim = similarity(q, p)
  return sim >= 0.6 ? sim * 0.9 : 0
}

// ---------- الفهرس والبحث ----------
type Field = { toks: string[]; weight: number }
export type Indexed = { doc: SearchDoc; fields: Field[]; vocab: string[] }

export function indexDocs(docs: SearchDoc[]): Indexed[] {
  return docs.map((doc) => {
    const fields: Field[] = [
      { toks: tokens(`${doc.title} ${doc.subtitle || ""}`), weight: 1 },
      { toks: tokens((doc.categories || []).join(" ") + " " + (doc.handle || "").replace(/-/g, " ")), weight: 0.8 },
      // اللون والسعة المتوفرة (من خيارات المنتج)
      { toks: tokens((doc.options || []).join(" ")), weight: 0.75 },
      { toks: tokens(`${(doc.extra || []).join(" ")} ${(doc.description || "").slice(0, 400)}`), weight: 0.45 },
    ]
    return { doc, fields, vocab: Array.from(new Set(normalize(`${doc.title} ${doc.subtitle || ""} ${(doc.categories || []).join(" ")}`).split(" ").filter((w) => w.length >= 2))) }
  })
}

export type SearchResult = { ids: string[]; approximate: boolean; suggestion?: string; service?: { key: string; label: string } }

export function search(index: Indexed[], query: string, limit = 24): SearchResult {
  const all = queryTokens(query).slice(0, 10)
  // الخدمات (صيانة، برمجة، تقسيط…) لا تُطابق منتجات: تظهر بطاقة «تواصل معنا عبر واتساب»
  const svc = all.find((t) => KIND.get(t) === "service")
  const service = svc ? { key: svc, label: SERVICE_LABEL.get(svc) || "الخدمة" } : undefined
  const q = all.filter((t) => KIND.get(t) !== "service")
  if (!q.length) return { ids: [], approximate: false, service }
  // نوع المنتج المطلوب (كفر، شاحن، سماعة، راوتر…) يجب أن يكون في اسم المنتج أو قسمه
  const kinds = q.filter((t) => KIND.get(t) === "type" && t !== "phone")
  const wantsAccessory = kinds.length > 0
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
    // كل كلمات البحث موجودة = أفضل، والاسم الأقصر أقرب قليلاً، والجوال قبل إكسسواراته إن لم يُطلب إكسسوار
    const phone = it.fields[1].toks.includes("phone")
    // إكسسوار لم يُطلب (كفر عند البحث عن «ايفون احمر»): يأتي بعد الأجهزة
    const otherType = !wantsAccessory && it.fields[0].toks.some((t) => KIND.get(t) === "type" && t !== "phone")
    const kindOk = kinds.every((k) => it.fields[0].toks.includes(k) || it.fields[1].toks.includes(k))
    const score = (kindOk ? 1 : 0.4) * (total / weightSum) + (matched === q.length ? 0.15 : 0) - Math.min(it.fields[0].toks.length, 12) * 0.004 + (!wantsAccessory && phone ? 0.05 : 0) - (otherType ? 0.1 : 0)
    return { id: it.doc.id, score, matched, numbersOk: numbersOk && kindOk, kindOk }
  })
  scored.sort((a, b) => b.score - a.score)
  // نوع غير موجود في المتجر (راوتر، سبيكر…): لا نعرض منتجات بعيدة، بل بطاقة «تواصل معنا»
  if (kinds.length && !scored.some((s) => s.kindOk)) return { ids: [], approximate: true, service }
  const good = scored.filter((s) => s.score >= 0.55 && s.numbersOk && s.matched >= Math.ceil(q.length * 0.6))
  const suggestion = suggest(index, query)
  if (good.length) return { ids: good.slice(0, limit).map((s) => s.id), approximate: false, suggestion, service }
  // لا تطابق واضح: أقرب النتائج
  return { ids: scored.filter((s) => s.score > 0.15).slice(0, 8).map((s) => s.id), approximate: true, suggestion, service }
}

// «هل تقصد»: يصحح كل كلمة غير موجودة إلى أقرب كلمة في أسماء المنتجات
export function suggest(index: Indexed[], query: string): string | undefined {
  // كل الكلمات مفهومة (عبارات مثل «بنك طاقه»، أرقام، كلمات طلب): لا حاجة لتصحيح
  if (queryTokens(query).every((t) => KIND.has(t) || /^\d+$/.test(t))) return undefined
  const vocab = new Set<string>()
  for (const it of index) for (const w of it.vocab) vocab.add(w)
  const words = normalize(query).split(" ").filter(Boolean)
  let changed = false
  const out = words.map((w) => {
    // كلمة معروفة في القاموس (بعد التجذيع أو المفتاح المرن) أو كلمة طلب لا تُصحَّح
    if (vocab.has(w) || /^\d+$/.test(w) || w.length < 3 || STOP.has(w) || stems(w).some((f) => CANON.has(f) || vocab.has(f) || LOOSE.has(looseKey(f)))) return w
    let best = w,
      bestSim = 0
    for (const v of vocab) {
      if (/^\d+$/.test(v) || isArabic(v) !== isArabic(w)) continue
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

export { stripAl }
