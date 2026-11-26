import { canon, indexDocs, normalize, search, stems } from "../smart-search"
import { categoryPathsFor } from "../category-rules"

// منتجات حقيقية من المتجر (عيّنة) بأقسامها بعد الإصلاح
const docs = [
  { id: "ip11", title: "آبل آيفون 11", subtitle: "Apple iPhone 11", categories: ["جوالات", "آيفون"] },
  { id: "ip15", title: "آبل آيفون 15", subtitle: "Apple iPhone 15", categories: ["جوالات", "آيفون"] },
  { id: "ip15pm", title: "آبل آيفون 15 برو ماكس", subtitle: "Apple iPhone 15 Pro Max", categories: ["جوالات", "آيفون"] },
  { id: "ip16p", title: "آبل آيفون 16 برو", subtitle: "Apple iPhone 16 Pro", categories: ["جوالات", "آيفون"] },
  { id: "s24u", title: "سامسونج جالاكسي S24 ألترا", subtitle: "Samsung Galaxy S24 Ultra", categories: ["جوالات", "سامسونج"] },
  { id: "s23u", title: "S23 ultra 256GB", categories: ["جوالات", "سامسونج"] },
  { id: "s10", title: "سامسونج جالاكسي S10", categories: ["جوالات", "سامسونج"] },
  { id: "cs25", title: "كفرات Samsung S25", categories: ["إكسسوارات", "كفرات"] },
  { id: "c11red", title: "كفرات iphone 11 احمر", categories: ["إكسسوارات", "كفرات"] },
  { id: "c17pm", title: "اغلفه ايفون 17 pro max", categories: ["إكسسوارات", "كفرات"] },
  { id: "chg", title: "شاحن سامسونج 45w أسود", categories: ["إكسسوارات", "شواحن وكابلات"] },
  { id: "pb", title: "باور بانك 10000mA VIDVIE", categories: ["إكسسوارات", "باور بانك"] },
  { id: "app3", title: "آبل إيربودز برو 3", categories: ["سماعات", "آبل"] },
  { id: "amax", title: "آبل إيربودز ماكس (USB-C)", categories: ["سماعات", "آبل"] },
  { id: "wu", title: "ساعة آبل ألترا 2 / 3", categories: ["ساعات ذكية", "آبل"] },
  { id: "tag", title: "آبل إيرتاغ لتتبع الأغراض", categories: ["إكسسوارات"] },
]
const idx = indexDocs(docs)
const top = (q: string) => search(idx, q, 5).ids[0]
const kindOf = (id: string) => docs.find((d) => d.id === id)?.categories.join("›")

describe("Arabic normalization and stemming", () => {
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
  it("maps plurals and dialect words to one meaning", () => {
    for (const w of ["غلافات", "اغلفه", "كفرات", "كفارات", "جرابات", "غطا", "اغطيه"]) expect(canon(normalize(w))).toBe("case")
    for (const w of ["شواحن", "كابلات", "كيابل"]) expect(canon(normalize(w))).toBe("charger")
    for (const w of ["جوالات", "جوالين", "هواتف", "موبايل", "تلفون"]) expect(canon(normalize(w))).toBe("phone")
    expect(canon(normalize("سماعات"))).toBe("earbuds")
    expect(canon(normalize("ساعات"))).toBe("watch")
  })
})

describe("40+ real queries", () => {
  const cases: [string, (id: string) => boolean][] = [
    // الكفرات بكل صيغها
    ["غلافات", (id) => kindOf(id) === "إكسسوارات›كفرات"],
    ["اغلفة", (id) => kindOf(id) === "إكسسوارات›كفرات"],
    ["اغلفه", (id) => kindOf(id) === "إكسسوارات›كفرات"],
    ["غلاف", (id) => kindOf(id) === "إكسسوارات›كفرات"],
    ["كفرات", (id) => kindOf(id) === "إكسسوارات›كفرات"],
    ["كفارات", (id) => kindOf(id) === "إكسسوارات›كفرات"],
    ["كفر", (id) => kindOf(id) === "إكسسوارات›كفرات"],
    ["جرابات", (id) => kindOf(id) === "إكسسوارات›كفرات"],
    ["جراب", (id) => kindOf(id) === "إكسسوارات›كفرات"],
    ["غطا", (id) => kindOf(id) === "إكسسوارات›كفرات"],
    ["اغطية", (id) => kindOf(id) === "إكسسوارات›كفرات"],
    ["كفرات سامسونج", (id) => id === "cs25"],
    ["عندكم كفرات ايفون 11", (id) => id === "c11red"],
    ["كفر احمر", (id) => id === "c11red"],
    ["كفر لايفون 17 برو ماكس", (id) => id === "c17pm"],
    // الشواحن والباور بانك
    ["شواحن", (id) => id === "chg"],
    ["شاحن", (id) => id === "chg"],
    ["كابلات", (id) => id === "chg"],
    ["كيبل", (id) => id === "chg"],
    ["شاحن سريع سامسونج", (id) => id === "chg"],
    ["باور بانك", (id) => id === "pb"],
    ["بور بانك", (id) => id === "pb"],
    ["شاحن متنقل", (id) => id === "pb"],
    // السماعات والساعات
    ["سماعات", (id) => kindOf(id) === "سماعات›آبل"],
    ["سماعة", (id) => kindOf(id) === "سماعات›آبل"],
    ["سماعه", (id) => kindOf(id) === "سماعات›آبل"],
    ["ابغى سماعات ابل", (id) => kindOf(id) === "سماعات›آبل"],
    ["airpods pro", (id) => id === "app3"],
    ["ايربودز ماكس", (id) => id === "amax"],
    ["ساعات", (id) => id === "wu"],
    ["ساعة ابل", (id) => id === "wu"],
    ["apple watch", (id) => id === "wu"],
    ["ايرتاغ", (id) => id === "tag"],
    // الجوالات: عربي/إنجليزي وأخطاء إملائية
    ["جوالات", (id) => kindOf(id)!.startsWith("جوالات")],
    ["موبايل", (id) => kindOf(id)!.startsWith("جوالات")],
    ["جوال سامسونج رخيص", (id) => kindOf(id) === "جوالات›سامسونج"],
    ["سامسنج", (id) => kindOf(id) === "جوالات›سامسونج"],
    ["سامسونق", (id) => kindOf(id) === "جوالات›سامسونج"],
    ["تلفون ايفون", (id) => kindOf(id) === "جوالات›آيفون"],
    ["ايفن 15", (id) => id === "ip15" || id === "ip15pm"],
    ["لايفون 15", (id) => id === "ip15" || id === "ip15pm"],
    ["آيفون ١٥ برو ماكس", (id) => id === "ip15pm"],
    ["iphon 16 pro", (id) => id === "ip16p"],
    ["جالكسي s24 الترا", (id) => id === "s24u"],
    ["galaxy s24 ultra", (id) => id === "s24u"],
    ["اس 24 الترا", (id) => id === "s24u"],
    ["s23 ultra", (id) => id === "s23u"],
  ]
  it.each(cases)("%s", (q, ok) => {
    const id = top(q)
    expect(id).toBeDefined()
    expect(ok(id)).toBe(true)
  })
  it("model numbers must match: 15 is not 16", () => {
    expect(search(idx, "ايفون 13").approximate).toBe(true)
    expect(search(idx, "ايفون 15").approximate).toBe(false)
  })
  it("returns the closest products and a suggestion instead of nothing", () => {
    const r = search(idx, "ايفوون 15")
    expect(r.ids[0]).toBeDefined()
    expect(r.suggestion).toBe("ايفون 15")
    expect(search(idx, "زززز").ids).toEqual([])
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
