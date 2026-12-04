import { ImageOff } from "lucide-react";
import Image from "next/image";
import { isOptimizableImage } from "@/lib/images";
import { cn } from "@/lib/utils";

export function ProductImage({
  src,
  alt,
  sizes,
  priority,
  preload,
  className,
  noImageLabel,
}: {
  src: string | null | undefined;
  alt: string;
  sizes: string;
  /** Above the fold: load immediately instead of lazily. */
  priority?: boolean;
  /** The page's main (LCP) image: also preload it from <head>. */
  preload?: boolean;
  className?: string;
  noImageLabel?: string;
}) {
  if (!src) {
    return (
      <div className={cn("flex h-full w-full flex-col items-center justify-center gap-2 bg-surface-2 text-subtle", className)}>
        <ImageOff className="size-6" aria-hidden />
        {noImageLabel && <span className="text-xs">{noImageLabel}</span>}
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={preload}
      loading={priority || preload ? "eager" : undefined}
      quality={75}
      unoptimized={!isOptimizableImage(src)}
      className={cn("object-cover", className)}
    />
  );
}
