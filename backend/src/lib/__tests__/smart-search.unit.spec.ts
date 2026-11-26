import { DICTIONARY_SIZE, canon, fixKeyboard, indexDocs, looseKey, normalize, search, stems } from "../smart-search"
import { categoryPathsFor } from "../category-rules"

// منتجات حقيقية من المتجر (عيّنة) بأقسامها وخياراتها، ومعها منتجات «مستقبلية» من أنواع غير موجودة الآن
const docs = [
  { id: "ip11", title: "آبل آيفون 11", subtitle: "Apple iPhone 11", categories: ["جوالات", "آيفون"], options: ["64GB", "128GB", "أسود", "أبيض", "أحمر"] },
  { id: "ip13", title: "آبل آيفون 13", subtitle: "Apple iPhone 13", categories: ["جوالات", "آيفون"], options: ["128GB", "256GB", "used", "أزرق", "وردي"] },
  { id: "ip15", title: "آبل آيفون 15", subtitle: "Apple iPhone 15", categories: ["جوالات", "آيفون"], options: ["128GB", "256GB", "512GB", "أسود", "أزرق", "أخضر"] },
  { id: "ip15pm", title: "آبل آيفون 15 برو ماكس", subtitle: "Apple iPhone 15 Pro Max", categories: ["جوالات", "آيفون"], options: ["256GB", "1TB", "تيتانيوم"] },
  { id: "ip16p", title: "آبل آيفون 16 برو", subtitle: "Apple iPhone 16 Pro", categories: ["جوالات", "آيفون"], options: ["128GB", "ذهبي"] },
  { id: "s24u", title: "سامسونج جالاكسي S24 ألترا", subtitle: "Samsung Galaxy S24 Ultra", categories: ["جوالات", "سامسونج"], options: ["256GB", "used", "رمادي"] },
  { id: "s23u", title: "S23 ultra 256GB", categories: ["جوالات", "سامسونج"], options: ["used"] },
  { id: "s10", title: "سامسونج جالاكسي S10", categories: ["جوالات", "سامسونج"], options: ["128GB", "أبيض"] },
  { id: "cs25", title: "كفرات Samsung S25", categories: ["إكسسوارات", "كفرات"] },
  { id: "c11red", title: "كفرات iphone 11 احمر", categories: ["إكسسوارات", "كفرات"] },
  { id: "c17pm", title: "اغلفه ايفون 17 pro max", categories: ["إكسسوارات", "كفرات"] },
  { id: "chg", title: "شاحن سامسونج 45w أسود", categories: ["إكسسوارات", "شواحن وكابلات"] },
  { id: "pb", title: "باور بانك 10000mA VIDVIE", categories: ["إكسسوارات", "باور بانك"] },
  { id: "app3", title: "آبل إيربودز برو 3", categories: ["سماعات", "آبل"] },
  { id: "amax", title: "آبل إيربودز ماكس (USB-C)", categories: ["سماعات", "آبل"] },
  { id: "wu", title: "ساعة آبل ألترا 2 / 3", categories: ["ساعات ذكية", "آبل"] },
  { id: "tag", title: "آبل إيرتاغ لتتبع الأغراض", categories: ["إكسسوارات"] },
  // أنواع لا توجد اليوم: يجب أن يجدها البحث عندما تُضاف
  { id: "rt", title: "راوتر هواوي 4G", categories: ["راوترات"] },
  { id: "spk", title: "سبيكر JBL Flip 6", categories: ["سماعات خارجية"] },
  { id: "glass", title: "حماية شاشة ايفون 15 زجاج", categories: ["إكسسوارات", "حماية الشاشة"] },
  { id: "rn13", title: "شاومي ريدمي نوت 13", categories: ["جوالات", "شاومي"] },
]
const idx = indexDocs(docs)
const top = (q: string) => search(idx, q, 5).ids[0]
const kindOf = (id: string) => docs.find((d) => d.id === id)?.categories.join("›") || ""
const isCase = (id: string) => kindOf(id) === "إكسسوارات›كفرات"
const isEarbuds = (id: string) => kindOf(id) === "سماعات›آبل"
const isSamsungPhone = (id: string) => kindOf(id) === "جوالات›سامسونج"
const isIphone = (id: string) => kindOf(id) === "جوالات›آيفون"
const is = (...ids: string[]) => (id: string) => ids.includes(id)

describe("dictionary, normalization and stemming", () => {
  it("is large and generated", () => {
    const s = DICTIONARY_SIZE()
    expect(s.words).toBeGreaterThan(900)
    expect(s.phrases).toBeGreaterThan(150)
  })
  it("normalizes letters, tashkeel, tatweel and digits", () => {
    expect(normalize("آيفـــونٌ ١٥")).toBe("ايفون 15")
    expect(normalize("سمّاعة")).toBe("سماعه")
    expect(normalize("S24")).toBe("s 24")
  })
  it("strips prefixes and suffixes", () => {
    expect(stems("لايفون")).toContain("ايفون")
    expect(stems("بالكفرات")).toContain("كفر")
    expect(stems("غلافات")).toContain("غلاف")
  })
  it("folds look-alike letters", () => {
    expect(looseKey("سامسونغ")).toBe(looseKey("سامسونق"))
    expect(looseKey("نضيف")).toBe(looseKey("نظيف"))
    expect(looseKey("زهبي")).toBe(looseKey("ذهبي"))
  })
  it("maps plurals, dialect words and typos to one meaning", () => {
    for (const w of ["غلافات", "اغلفه", "كفرات", "كفارات", "جرابات", "غطا", "اغطيه", "كفراتنا"]) expect(canon(normalize(w))).toBe("case")
    for (const w of ["شواحن", "شحان"]) expect(canon(normalize(w))).toBe("charger")
    for (const w of ["كابلات", "كيابل", "وايرات"]) expect(canon(normalize(w))).toBe("cable")
    for (const w of ["جوالات", "جوالين", "هواتف", "موبايل", "تلفون", "موبيل"]) expect(canon(normalize(w))).toBe("phone")
    for (const w of ["سامسونغ", "سمسونج", "سامسونك", "samsong", "sumsung"]) expect(canon(normalize(w))).toBe("samsung")
    for (const w of ["ايفن", "أيفون", "iphon", "ayfon"]) expect(canon(normalize(w))).toBe("iphone")
  })
  it("fixes text typed with the wrong keyboard layout", () => {
    expect(canon(normalize(fixKeyboard("شغبخى")))).toBe("iphone")
    expect(canon(normalize(fixKeyboard("sl,sk[")))).toBe("samsung")
  })
})

describe("80+ real queries (dialects, typos, keyboard, Arabizi)", () => {
  const cases: [string, (id: string) => boolean][] = [
    // الكفرات بكل صيغها ولهجاتها
    ["غلافات", isCase], ["اغلفة", isCase], ["اغلفه", isCase], ["غلاف", isCase], ["كفرات", isCase], ["كفارات", isCase], ["كفر", isCase],
    ["جرابات", isCase], ["جراب", isCase], ["غطا", isCase], ["اغطية", isCase], ["بالكفرات", isCase], ["كفراتنا", isCase], ["case", isCase], ["covers", isCase],
    ["كفرات سامسونج", is("cs25")], ["عندكم كفرات ايفون 11", is("c11red")], ["كفر احمر", is("c11red")], ["كفر لايفون 17 برو ماكس", is("c17pm")],
    ["عايز كفر سامسونج", is("cs25")], ["ابغى جراب ايفون", isCase], ["وش عندكم اغطيه", isCase],
    // الشواحن والكيابل والباور بانك
    ["شواحن", is("chg")], ["شاحن", is("chg")], ["شحان", is("chg")], ["راس شاحن", is("chg")], ["كابلات", is("chg")], ["كيبل", is("chg")], ["وايرات", is("chg")],
    ["شاحن سريع سامسونج", is("chg")], ["بدي شاحن", is("chg")], ["charger", is("chg")],
    ["باور بانك", is("pb")], ["بور بانك", is("pb")], ["شاحن متنقل", is("pb")], ["بنك طاقة", is("pb")], ["powerbank", is("pb")],
    // السماعات والساعات
    ["سماعات", isEarbuds], ["سماعة", isEarbuds], ["سماعه", isEarbuds], ["سماعه بلوتوث", isEarbuds], ["ابغى سماعات ابل", isEarbuds], ["اشتي سماعة", isEarbuds],
    ["airpods pro", is("app3")], ["ايربودز ماكس", is("amax")], ["بودز", isEarbuds], ["هاندز فري", isEarbuds],
    ["ساعات", is("wu")], ["ساعة ابل", is("wu")], ["ساعه ذكيه", is("wu")], ["apple watch", is("wu")], ["سمارت واتش", is("wu")], ["ايرتاغ", is("tag")],
    // الجوالات بكل اللهجات والأخطاء
    ["جوالات", (id) => kindOf(id).startsWith("جوالات")], ["موبايل", (id) => kindOf(id).startsWith("جوالات")], ["تلفون", (id) => kindOf(id).startsWith("جوالات")],
    ["وش عندكم جوالات", (id) => kindOf(id).startsWith("جوالات")], ["اجهزة", (id) => kindOf(id).startsWith("جوالات")],
    ["جوال سامسونج رخيص", isSamsungPhone], ["سامسنج", isSamsungPhone], ["سامسونق", isSamsungPhone], ["سمسونج", isSamsungPhone], ["samsong", isSamsungPhone],
    ["sl,sk[", isSamsungPhone], ["جالكسي s24 الترا", is("s24u")], ["galaxy s24 ultra", is("s24u")], ["اس 24 الترا", is("s24u")], ["s23 ultra", is("s23u")],
    ["قالكسي اس 24", is("s24u")], ["سامسونج مستعمل", isSamsungPhone],
    ["تلفون ايفون", isIphone], ["ايفن 15", is("ip15", "ip15pm")], ["ayfon 15", is("ip15", "ip15pm")], ["شغبخى 15", is("ip15", "ip15pm")], ["لايفون 15", is("ip15", "ip15pm")],
    ["آيفون ١٥ برو ماكس", is("ip15pm")], ["كم سعر ايفون 15 برو ماكس", is("ip15pm")], ["iphon 16 pro", is("ip16p")], ["ايفون 15 ٢٥٦ جيجا", is("ip15", "ip15pm")],
    ["iphone 15 256gb", is("ip15", "ip15pm")], ["ايفون 15 تيرا", is("ip15pm")], ["ابي ايفون احمر", is("ip11")], ["ايفون ذهبي", is("ip16p")], ["ايفون زهبي", is("ip16p")],
    ["ايفون 13 مستعمل", is("ip13")], ["ايفون 13 نضيف", is("ip13")], ["ايفون وردي", is("ip13")],
    // أنواع وماركات مستقبلية
    ["راوتر", is("rt")], ["مودم هواوي", is("rt")], ["سبيكر", is("spk")], ["مكبر صوت jbl", is("spk")], ["لزقة شاشة ايفون 15", is("glass")], ["حماية شاشة", is("glass")],
    ["شاومي", is("rn13")], ["ريدمي نوت 13", is("rn13")], ["شياومي", is("rn13")],
  ]
  it.each(cases)("%s", (q, ok) => {
    const id = top(q)
    expect(id).toBeDefined()
    expect(ok(id)).toBe(true)
  })
  it("has at least 80 queries", () => expect(cases.length).toBeGreaterThanOrEqual(80))
})

describe("rules", () => {
  it("model numbers must match: 15 is not 14", () => {
    expect(search(idx, "ايفون 14").approximate).toBe(true)
    expect(search(idx, "ايفون 15").approximate).toBe(false)
  })
  it("returns the closest products and a suggestion instead of nothing", () => {
    expect(search(idx, "ايفوون 15").ids[0]).toBeDefined()
    expect(search(idx, "زززز").ids).toEqual([])
  })
  it("recognizes services and returns a contact card", () => {
    expect(search(idx, "صيانة جوال").service?.key).toBe("svc_repair")
    expect(search(idx, "تغيير شاشة ايفون 11").service?.key).toBe("svc_screen")
    expect(search(idx, "برمجة سامسونج").service?.key).toBe("svc_software")
    expect(search(idx, "فك شفرة").service?.key).toBe("svc_unlock")
    expect(search(idx, "تقسيط").service?.key).toBe("svc_installments")
    expect(search(idx, "شحن رصيد").service?.key).toBe("svc_topup")
    expect(search(idx, "ايفون 15").service).toBeUndefined()
  })
})

describe("category rules", () => {
  it("puts every product in its real category", () => {
    expect(categoryPathsFor("كفرات samsung S23ultra")).toEqual([["إكسسوارات", "كفرات"]])
    expect(categoryPathsFor("ساعة آبل ألترا 2 / 3", "Apple")).toEqual([["ساعات ذكية", "آبل"]])
    expect(categoryPathsFor("آبل إيرتاغ لتتبع الأغراض", "Apple")).toEqual([["إكسسوارات"]])
    expect(categoryPathsFor("شاحن سامسونج 45w أسود")).toEqual([["إكسسوارات", "شواحن وكابلات"]])
    expect(categoryPathsFor("باور بانك 10000mA VIDVIE")).toEqual([["إكسسوارات", "باور بانك"]])
    expect(categoryPathsFor("آبل إيربودز برو 3", "Apple")).toEqual([["سماعات", "آبل"]])
    expect(categoryPathsFor("S24 ultra 512GB")).toEqual([["جوالات", "سامسونج"]])
    expect(categoryPathsFor("آبل آيفون 15", "Apple")).toEqual([["جوالات", "آيفون"]])
    expect(categoryPathsFor("منتج غير معروف")).toBeNull()
  })
})
