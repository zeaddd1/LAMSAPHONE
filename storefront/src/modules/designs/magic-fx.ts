// مؤثرات «لمسة سحرية»: ظهور تدريجي عند التمرير، وميلان وتوهج البطاقات مع الماوس واللمس.
// خفيفة: CSS transforms فقط، ومراقب واحد، وتتوقف كلياً لمن يفضّل تقليل الحركة.
export function startMagic(): () => void {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const offs: (() => void)[] = []

  // 1) الظهور التدريجي
  const targets = () => Array.from(document.querySelectorAll<HTMLElement>(".lp-card, .lp-reveal")).filter((el) => !el.dataset.lpSeen)
  if (reduce || !("IntersectionObserver" in window)) {
    targets().forEach((el) => el.classList.add("lp-in"))
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            const el = e.target as HTMLElement
            el.classList.add("lp-in")
            io.unobserve(el)
          }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    )
    const watch = () =>
      targets().forEach((el, i) => {
        el.dataset.lpSeen = "1"
        el.style.setProperty("--lp-delay", `${Math.min(i % 8, 7) * 55}ms`)
        el.classList.add("lp-pre")
        io.observe(el)
      })
    watch()
    // صفحات تُحمَّل لاحقاً (الصفحة التالية، الانتقال بين الصفحات)
    let t: ReturnType<typeof setTimeout> | undefined
    const mo = new MutationObserver(() => {
      clearTimeout(t)
      t = setTimeout(watch, 150)
    })
    mo.observe(document.body, { childList: true, subtree: true })
    offs.push(() => (clearTimeout(t), io.disconnect(), mo.disconnect()))
  }

  // 2) ميلان وتوهج البطاقة تحت المؤشر
  if (!reduce) {
    let raf = 0
    const onMove = (ev: PointerEvent) => {
      const card = (ev.target as HTMLElement)?.closest?.(".lp-card") as HTMLElement | null
      if (!card) return
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const r = card.getBoundingClientRect()
        const x = (ev.clientX - r.left) / r.width
        const y = (ev.clientY - r.top) / r.height
        card.style.setProperty("--lp-rx", `${(0.5 - y) * 8}deg`)
        card.style.setProperty("--lp-ry", `${(x - 0.5) * 10}deg`)
        card.style.setProperty("--lp-gx", `${x * 100}%`)
        card.style.setProperty("--lp-gy", `${y * 100}%`)
      })
    }
    const onLeave = (ev: PointerEvent) => {
      const card = (ev.target as HTMLElement)?.closest?.(".lp-card") as HTMLElement | null
      if (card && !card.contains(ev.relatedTarget as Node)) {
        card.style.setProperty("--lp-rx", "0deg")
        card.style.setProperty("--lp-ry", "0deg")
      }
    }
    document.addEventListener("pointermove", onMove, { passive: true })
    document.addEventListener("pointerout", onLeave, { passive: true })
    offs.push(() => {
      document.removeEventListener("pointermove", onMove)
      document.removeEventListener("pointerout", onLeave)
    })
  }
  return () => offs.forEach((f) => f())
}
