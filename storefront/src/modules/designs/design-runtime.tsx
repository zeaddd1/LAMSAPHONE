"use client"

import { useEffect } from "react"

const DESIGNS = ["classic", "gallery", "boutique", "magic"]
const KEY = "lp-preview-design"

// تشغيل التصميم في المتصفح (لا يظهر أي شيء للزائر):
// 1) معاينة المدير فقط: رابط «معاينة» في «واجهة المتجر» يضيف ?preview_design=… فيُطبَّق التصميم في هذه الجلسة.
// 2) مؤثرات «لمسة سحرية» تُحمَّل فقط عندما يكون هو التصميم الفعّال (لا تصل لزوار التصاميم الأخرى).
export default function DesignRuntime({ design }: { design: string }) {
  useEffect(() => {
    let active = design
    try {
      const q = new URLSearchParams(window.location.search).get("preview_design")
      if (q && DESIGNS.includes(q)) sessionStorage.setItem(KEY, q)
      const p = sessionStorage.getItem(KEY)
      if (p && DESIGNS.includes(p)) active = p
    } catch {}
    const html = document.documentElement
    if (active !== html.dataset.design) {
      html.dataset.design = active
      html.classList.toggle("dark", active === "magic")
    }
    if (active === "magic") {
      let stop: (() => void) | undefined
      import("./magic-fx").then((m) => (stop = m.startMagic()))
      return () => stop?.()
    }
  }, [design])
  return null
}
