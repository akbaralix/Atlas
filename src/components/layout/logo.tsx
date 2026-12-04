import Link from "next/link";
import { cn } from "@/lib/utils";

/** ATLAS wordmark. The "A" glyphs echo the brand logo (open chevrons). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#2203fc" />
      <path d="M9 23 16 9l7 14" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13.2 19h5.6" stroke="#c4bbff" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ href = "/", className, inverted = false }: { href?: string; className?: string; inverted?: boolean }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5", className)} aria-label="ATLAS">
      <LogoMark className="size-7" />
      <svg viewBox="0 0 104 20" className="h-[15px] w-auto" aria-hidden>
        <g fill="none" stroke={inverted ? "#fff" : "#0d0b26"} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 18 9 2l7 16" />
          <path d="M21 2h14M28 2v16" />
          <path d="M41 2v16h11" />
          <path d="M57 18 64 2l7 16" />
          <path d="M88 3.5c-1.6-1-3.6-1.5-5.6-1.5-3.6 0-6 1.8-6 4.4 0 6.1 12.4 3.4 12.4 9.6 0 2.4-2.6 4-6.2 4-2.4 0-4.6-.7-6.4-1.9" />
        </g>
      </svg>
    </Link>
  );
}
