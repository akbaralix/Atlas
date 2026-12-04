"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { ProductImage } from "./product-image";

export function ProductGallery({ images, title, noImageLabel }: { images: { id: string; url: string }[]; title: string; noImageLabel: string }) {
  const [active, setActive] = useState(0);
  const current = images[active];
  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-surface">
        <ProductImage src={current?.url} alt={title} preload sizes="(min-width: 1024px) 640px, 100vw" noImageLabel={noImageLabel} />
      </div>
      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-6">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`${title} — ${i + 1}`}
              aria-current={i === active}
              className={cn(
                "relative aspect-square overflow-hidden rounded-lg border bg-surface transition",
                i === active ? "border-primary ring-2 ring-primary/20" : "border-border opacity-80 hover:opacity-100",
              )}
            >
              <ProductImage src={img.url} alt="" sizes="96px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
