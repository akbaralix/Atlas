import { ImageResponse } from "next/og";

// Site-wide share image. Product and supplier pages use their own photos instead.
export const alt = "ATLAS — B2B textile marketplace";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          color: "#ffffff",
          backgroundColor: "#0d0b26",
          backgroundImage: "radial-gradient(circle at 85% 0%, #2203fc 0%, rgba(34,3,252,0) 55%), radial-gradient(circle at 0% 100%, #7b5cff 0%, rgba(123,92,255,0) 45%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="72" height="72" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="8" fill="#2203fc" />
            <path d="M9 23 16 9l7 14" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M13.2 19h5.6" stroke="#c4bbff" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: 6 }}>ATLAS</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2, maxWidth: 900 }}>B2B Textile Marketplace</div>
          <div style={{ marginTop: 28, fontSize: 32, color: "rgba(255,255,255,0.75)", maxWidth: 940 }}>
            Textile manufacturers and suppliers · Wholesale fabrics · RFQs, quotations and orders
          </div>
        </div>
        <div style={{ fontSize: 24, letterSpacing: 4, color: "#c4bbff" }}>LOCAL MANUFACTURERS. GLOBAL OPPORTUNITIES.</div>
      </div>
    ),
    size,
  );
}
