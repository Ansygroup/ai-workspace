import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "AI Workspace — chat with AI, save your projects, ship faster.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        color: "white",
        padding: 80,
      }}
    >
      <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1, textAlign: "center" }}>
        Chat with AI.
      </div>
      <div
        style={{
          fontSize: 64,
          fontWeight: 700,
          lineHeight: 1.1,
          textAlign: "center",
          marginTop: 16,
        }}
      >
        Ship faster.
      </div>
      <div style={{ fontSize: 24, marginTop: 40, opacity: 0.9 }}>
        AI Workspace — code-aware chat for builders
      </div>
    </div>,
    { ...size }
  );
}
