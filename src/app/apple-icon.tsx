import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "AI Workspace";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#6366f1",
          borderRadius: 36,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "white",
          fontSize: 100,
          fontWeight: 700,
        }}
      >
        AI
      </div>
    ),
    { ...size }
  );
}
