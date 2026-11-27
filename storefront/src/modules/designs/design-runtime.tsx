"use client"

import { useEffect } from "react"

// التصميم يُختار ويُحفظ في لوحة التحكم فقط (واجهة المتجر ← تصميم المتجر)، ولا يملك الزائر أي طريقة لتغييره.
// هذا المكوّن يحمّل مؤثرات «لمسة سحرية» فقط عندما تكون هي التصميم المحفوظ (لا تصل لزوار التصاميم الأخرى).
export default function DesignRuntime({ design }: { design: string }) {
  useEffect(() => {
    if (design !== "magic") return
    let stop: (() => void) | undefined
    import("./magic-fx").then((m) => (stop = m.startMagic()))
    return () => stop?.()
  }, [design])
  return null
}
