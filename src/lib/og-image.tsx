import type { ReactElement } from "react";
import { OG_IMAGE_ALT, SITE_NAME } from "@/lib/seo";

export const OG_IMAGE_SIZE = { width: 1200, height: 630 };
export const OG_IMAGE_CONTENT_TYPE = "image/png";
export { OG_IMAGE_ALT };

export function renderOgImage(): ReactElement {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        background: "linear-gradient(135deg, #05060a 0%, #0a1020 55%, #122347 100%)",
        color: "#f5f7fb",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: "0.22em" }}>{SITE_NAME}</div>
        <div style={{ width: 64, height: 8, borderRadius: 999, background: "#4c8dff" }} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.04, letterSpacing: "-0.03em" }}>
          Interfaces crafted to be used, not just looked at.
        </div>
        <div style={{ fontSize: 30, color: "#9aa3b5" }}>
          Design Engineer · Product design, web development &amp; design systems
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 26, color: "#8b93a7" }}>
        <div style={{ width: 12, height: 12, borderRadius: 999, background: "#4c8dff" }} />
        Portfolio &amp; selected work
      </div>
    </div>
  );
}
