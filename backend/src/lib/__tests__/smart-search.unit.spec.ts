import { indexDocs, normalize, search } from "../smart-search"
import { categoryPathsFor } from "../category-rules"

const docs = [
  { id: "p1", title: "آبل آيفون 15 برو ماكس", categories: ["جوالات", "آيفون"] },
  { id: "p2", title: "آبل آيفون 15", categories: ["جوالات", "آيفون"] },
  { id: "p3", title: "سامسونج جالاكسي S24 ألترا", categories: ["جوالات", "سامسونج"] },
  { id: "p4", title: "كفرات Samsung S25", categories: ["إكسسوارات", "كفرات"] },
  { id: "p5", title: "آبل إيربودز برو 3", categories: ["سماعات", "آبل"] },
  { id: "p6", title: "شاحن سامسونج 45w أسود", categories: ["إكسسوارات", "شواحن وكابلات"] },
]
const idx = indexDocs(docs)

describe("smart search", () => {
  it("normalizes Arabic letters, tashkeel and digits", () => {
    expect(normalize("آيفـــونٌ ١٥")).toBe("ايفون 15")
    expect(normalize("سمّاعة")).toBe("سماعه")
    expect(normalize("S24")).toBe("s 24")
  })
  it("tolerates typos and Arabic/English brand names", () => {
    expect(search(idx, "ايفن 15").ids.slice(0, 2).sort()).toEqual(["p1", "p2"])
    expect(search(idx, "iphon 15 pro max").ids[0]).toBe("p1")
    expect(search(idx, "سامسنج").ids[0]).toBe("p3")
    expect(search(idx, "galaxy s24 ultra").ids[0]).toBe("p3")
    expect(search(idx, "اس 24 الترا").ids[0]).toBe("p3")
    expect(search(idx, "سماعه").ids[0]).toBe("p5")
    expect(search(idx, "airpods").ids[0]).toBe("p5")
  })
  it("puts accessories first when asked for them, and 15 never matches 16", () => {
    expect(search(idx, "كفر سامسونج").ids[0]).toBe("p4")
    expect(search(idx, "شاحن").ids[0]).toBe("p6")
    // لا يوجد آيفون 16 هنا: النتيجة «تقريبية» وليست تطابقاً (15 لا تطابق 16)
    expect(search(idx, "ايفون 16").approximate).toBe(true)
    expect(search(idx, "ايفون 15").approximate).toBe(false)
  })
  it("returns approximate results and a suggestion instead of nothing", () => {
    expect(search(idx, "iphon").ids[0]).toBeDefined()
    const r = search(idx, "ايفوون 15")
    expect(r.ids[0]).toBeDefined()
    expect(r.suggestion).toBe("ايفون 15")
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
