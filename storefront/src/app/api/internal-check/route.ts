import { NextResponse } from "next/server"

// فحص الاتصال الداخلي بالباك إند (شبكة Coolify) قبل استخدامه، حتى لا يتوقف المتجر إن لم يعمل.
// MEDUSA_INTERNAL_URL: عنوان أو أكثر مفصولة بفاصلة للتجربة. يعيد لكل منها: هل وصل وكم استغرق وسبب الفشل فقط.
export const dynamic = "force-dynamic"

async function probe(url: string) {
  const t0 = Date.now()
  try {
    const r = await fetch(`${url.replace(/\/$/, "")}/health`, { cache: "no-store", signal: AbortSignal.timeout(3000) })
    return { ok: r.ok, ms: Date.now() - t0, reason: r.ok ? "ok" : `http-${r.status}` }
  } catch (e: any) {
    return { ok: false, ms: Date.now() - t0, reason: String(e?.cause?.code || e?.name || "error") }
  }
}

export async function GET() {
  const candidates = (process.env.MEDUSA_INTERNAL_URL || "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^http:\/\/[a-z0-9.-]+(:\d+)?$/i.test(s))
    .slice(0, 5)
  const results = await Promise.all(candidates.map(async (u, i) => ({ candidate: i + 1, host: new URL(u).hostname, ...(await probe(u)) })))
  const current = await probe(process.env.MEDUSA_BACKEND_URL || "http://localhost:9000")
  return NextResponse.json({ internal: results, current }, { headers: { "Cache-Control": "no-store" } })
}
