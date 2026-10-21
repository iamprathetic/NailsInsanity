import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { OFFER_MIN_SUBTOTAL, OFFER_PERCENT } from "@/lib/offer";

// Default link-preview image (WhatsApp, Instagram, Facebook, X, Google) for
// every page that doesn't have its own product/collection photo. Generated
// once at build time from the logo.
export const alt = "Nails Insanity — Hand Painted Press On Nails";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const logo = await readFile(join(process.cwd(), "public", "logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  const min = OFFER_MIN_SUBTOTAL.toLocaleString("en-IN");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#ffffff",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={720} height={330} alt="" />
          <div
            style={{
              marginTop: 28,
              fontSize: 34,
              color: "#131832",
              opacity: 0.75,
            }}
          >
            Reusable · 24 nails in every set · Made for modern women
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 48,
            background: "#16256b",
            color: "#ffffff",
            fontSize: 32,
            padding: "26px 0",
          }}
        >
          <span>Free pan-India shipping</span>
          <span style={{ opacity: 0.5 }}>|</span>
          <span>
            {OFFER_PERCENT}% off on orders above Rs. {min}
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
