"use client";

import { useEffect } from "react";

const buttonStyle = {
  marginTop: "28px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minHeight: "44px",
  padding: "14px 24px",
  borderRadius: "999px",
  border: "none",
  cursor: "pointer",
  fontSize: "14px",
  fontWeight: 500,
  color: "#ffffff",
  background: "linear-gradient(180deg, #5d99ff, #3f7ef5)",
};

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          background: "#05060a",
          color: "#f5f7fb",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          textAlign: "center",
        }}
      >
        <title>Something went wrong — NOVA</title>
        <div style={{ maxWidth: "480px" }}>
          <p
            style={{
              margin: 0,
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              fontSize: "11px",
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "#8b93a7",
            }}
          >
            NOVA
          </p>
          <h1 style={{ margin: "16px 0 0", fontSize: "clamp(1.8rem, 5vw, 2.8rem)", lineHeight: 1.08, letterSpacing: "-0.03em" }}>
            Something went wrong.
          </h1>
          <p style={{ margin: "16px 0 0", fontSize: "15px", lineHeight: 1.7, color: "#9aa3b5" }}>
            The page could not be loaded. Try again — if the problem continues, come back in a moment.
          </p>
          <button type="button" onClick={() => retry()} style={buttonStyle}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
