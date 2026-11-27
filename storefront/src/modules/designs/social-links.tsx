import type { Social, SocialKey } from "@lib/data/home-config"
import type { ReactNode } from "react"

// أيقونات الشبكات كـ SVG داخلي (بلا مكتبة أيقونات). تظهر فقط الشبكات المفعّلة في «واجهة المتجر».
const NAMES: Record<SocialKey, string> = {
  whatsapp: "واتساب",
  instagram: "إنستغرام",
  facebook: "فيسبوك",
  snapchat: "سناب شات",
  tiktok: "تيك توك",
  telegram: "تيليجرام",
}

const ICONS: Record<SocialKey, ReactNode> = {
  whatsapp: (
    <>
      <path d="M3.5 20.5l1.3-4.2A8.6 8.6 0 1 1 8 19.3l-4.5 1.2z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M9.1 8.3c.2-.5.5-.5.8-.5h.5c.2 0 .4 0 .5.4l.7 1.7c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.4.7 1 1.4 1.7 1.9.6.4 1 .6 1.3.7.2.1.4 0 .5-.1l.6-.8c.2-.2.4-.2.6-.1l1.6.8c.2.1.4.2.4.4 0 .5-.2 1.2-.7 1.6-.5.4-1.4.7-2.6.3-1.3-.4-2.7-1.3-3.9-2.6-1-1.1-1.7-2.3-1.9-3.3-.2-.9.1-1.6.5-2.1z" fill="currentColor" />
    </>
  ),
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" />
    </>
  ),
  facebook: <path d="M13.6 21v-7.6h2.6l.4-3.1h-3V8.4c0-.9.3-1.5 1.5-1.5h1.6V4.2c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.9v3.1h2.6V21h3.1z" fill="currentColor" />,
  snapchat: (
    <path
      d="M12 3c2.9 0 4.8 2.1 4.8 4.9v2l1.5-.5c.6-.2 1.1.6.5 1l-1.5 1c.5 1.5 1.7 2.7 3.2 3.2.5.2.5.9 0 1.1-.9.4-1.9.4-2.3 1-.2.4-.1.9-.6 1-1 .1-1.7-.3-2.8.4-1 .6-1.8 1.5-2.8 1.5s-1.8-.9-2.8-1.5c-1.1-.7-1.8-.3-2.8-.4-.5-.1-.4-.6-.6-1-.4-.6-1.4-.6-2.3-1-.5-.2-.5-.9 0-1.1 1.5-.5 2.7-1.7 3.2-3.2l-1.5-1c-.6-.4-.1-1.2.5-1l1.5.5v-2C7.2 5.1 9.1 3 12 3z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  ),
  tiktok: <path d="M15.8 3c.3 2.1 1.6 3.6 3.7 3.8v3c-1.4 0-2.6-.4-3.7-1.1v6.1a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.1a2.6 2.6 0 1 0 1.7 2.4V3h3z" fill="currentColor" />,
  telegram: (
    <>
      <path d="M20.6 4.3L3.4 11c-.9.4-.9 1.6 0 1.9l4.2 1.3 1.6 5c.2.8 1.2 1 1.8.4l2.4-2.3 4.3 3.2c.7.5 1.7.1 1.9-.8l2.6-13.4c.2-.9-.7-1.6-1.6-1z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M7.7 14.1l9.4-6.2-6.9 7.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </>
  ),
}

export default function SocialLinks({ socials, className = "" }: { socials: Social[]; className?: string }) {
  if (!socials.length) return null
  return (
    <ul className={`lp-social ${className}`} aria-label="تابعنا">
      {socials.map((s) => (
        <li key={s.key}>
          <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={NAMES[s.key]} title={NAMES[s.key]} className={`lp-social-${s.key}`} data-social={s.key}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              {ICONS[s.key]}
            </svg>
          </a>
        </li>
      ))}
    </ul>
  )
}
