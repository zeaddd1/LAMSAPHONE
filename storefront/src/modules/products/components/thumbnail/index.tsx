import { Container, clx } from "@medusajs/ui"
import Image from "next/image"
import React from "react"

import PlaceholderImage from "@modules/common/icons/placeholder-image"

type ThumbnailProps = {
  thumbnail?: string | null
  // TODO: Fix image typings
  images?: any[] | null
  size?: "small" | "medium" | "large" | "full" | "square"
  isFeatured?: boolean
  className?: string
  alt?: string
  "data-testid"?: string
}

const Thumbnail: React.FC<ThumbnailProps> = ({
  thumbnail,
  images,
  size = "small",
  isFeatured,
  className,
  alt,
  "data-testid": dataTestid,
}) => {
  const initialImage = thumbnail || images?.[0]?.url

  return (
    <Container
      className={clx(
        "relative w-full overflow-hidden bg-white shadow-elevation-card-rest rounded-large group-hover:shadow-elevation-card-hover transition-shadow ease-in-out duration-150",
        className,
        {
          // صور المنتجات مربعة 1600×1600 (معيار المتاجر العالمية)، فالإطار مربع لكل المقاسات.
          // الصور القديمة الطولية تُعرض كاملة بلا قص على خلفية بيضاء
          "aspect-square": true,
          "w-[180px]": size === "small",
          "w-[290px]": size === "medium",
          "w-[440px]": size === "large",
          "w-full": size === "full",
        }
      )}
      data-testid={dataTestid}
    >
      <ImageOrPlaceholder image={initialImage} size={size} alt={alt} />
    </Container>
  )
}

const SIZES: Record<NonNullable<ThumbnailProps["size"]>, string> = {
  small: "180px",
  medium: "290px",
  large: "440px",
  square: "128px",
  // بطاقات الشبكة: عمودان على الجوال، 3–4 على الكمبيوتر
  full: "(max-width: 576px) 50vw, (max-width: 1024px) 34vw, 320px",
}

const ImageOrPlaceholder = ({
  image,
  size,
  alt,
}: Pick<ThumbnailProps, "size" | "alt"> & { image?: string }) => {
  return image ? (
    <Image
      src={image}
      alt={alt || "صورة المنتج"}
      className="absolute inset-0 object-contain object-center"
      draggable={false}
      quality={50}
      // عرض الصورة الحقيقي في الصفحة، حتى لا يحمّل الجوال صورة أكبر من البطاقة
      sizes={SIZES[size || "full"]}
      fill
    />
  ) : (
    <div className="w-full h-full absolute inset-0 flex items-center justify-center">
      <PlaceholderImage size={size === "small" ? 16 : 24} />
    </div>
  )
}

export default Thumbnail
