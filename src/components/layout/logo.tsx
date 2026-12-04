import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-8", className)}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#2203fc" />
      <path
        d="M9 23 16 9l7 14"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.2 19h5.6"
        stroke="#c4bbff"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({
  href = "/",
  className,
  inverted = false,
}: {
  href?: string;
  className?: string;
  inverted?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5", className)}
      aria-label="ATLAS"
    >
      <Image
        src="/atlas-logo.png"
        alt="ATLAS"
        width={190}
        height={100}
        priority
        className={cn(
          "h-full w-auto object-contain",
          inverted && "brightness-0 invert",
        )}
      />
    </Link>
  );
}
