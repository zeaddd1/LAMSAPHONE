import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { cleanHomeConfig } from "../../../lib/home-config"

// إعدادات الصفحة الرئيسية للمتجر: الإعلانات المفعّلة والمنتجات المميزة فقط
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const stores = await req.scope.resolve(Modules.STORE).listStores({}, { take: 1, select: ["id", "metadata"] })
  const meta = (stores[0]?.metadata as any) || {}
  // قناة تيليجرام المربوطة (اسمها العام فقط) لتعبئة رابطها في الفوتر إن لم يُحفظ رابط
  const cfg = cleanHomeConfig(meta.lamsa_home, process.env.TELEGRAM_CHAT_ID || meta.telegram?.chat_id)
  res.setHeader("Cache-Control", "public, max-age=60")
  res.json({ banners: cfg.banners.filter((b) => b.active), featured: cfg.featured, featured_title: cfg.featured_title, design: cfg.design, socials: cfg.socials.filter((s) => s.on && s.url).map(({ key, url }) => ({ key, url })) })
}
