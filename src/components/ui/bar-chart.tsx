"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";

export interface BarPoint {
  label: string; // x-axis label
  value: number; // bar height
}

interface Props {
  data: BarPoint[];
  height?: number;
  className?: string;
  highlightLast?: boolean;
}

/**
 * Lightweight inline SVG bar chart. No external chart library needed.
 * Responsive width (uses viewBox).
 */
export function BarChart({ data, height = 120, className, highlightLast = false }: Props) {
  const padding = { top: 10, right: 8, bottom: 24, left: 32 };
  const width = 600;
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const { max, bars } = useMemo(() => {
    const m = Math.max(1, ...data.map((d) => d.value));
    const barW = data.length > 0 ? innerW / data.length : 0;
    return {
      max: m,
      bars: data.map((d, i) => ({
        x: padding.left + i * barW + barW * 0.1,
        y: padding.top + innerH - (d.value / m) * innerH,
        w: barW * 0.8,
        h: (d.value / m) * innerH,
        label: d.label,
        value: d.value,
        isLast: i === data.length - 1,
      })),
    };
  }, [data, innerW, innerH, padding.left, padding.top]);

  // Y-axis ticks (4 levels)
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((p) => ({
    y: padding.top + innerH - p * innerH,
    label: Math.round(p * max).toString(),
  }));

  // X-axis labels — show every Nth to avoid overlap
  const labelEvery = Math.max(1, Math.ceil(data.length / 8));

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn("w-full", className)}
      preserveAspectRatio="none"
      role="img"
      aria-label="Bar chart"
    >
      {yTicks.map((t, i) => (
        <g key={i}>
          <line
            x1={padding.left}
            x2={width - padding.right}
            y1={t.y}
            y2={t.y}
            className="stroke-border"
            strokeWidth={0.5}
            strokeDasharray={i === 0 ? "0" : "2 2"}
          />
          <text
            x={padding.left - 4}
            y={t.y + 3}
            className="fill-muted-fg"
            fontSize={10}
            textAnchor="end"
          >
            {t.label}
          </text>
        </g>
      ))}
      {bars.map((b, i) => (
        <g key={i}>
          <rect
            x={b.x}
            y={b.y}
            width={b.w}
            height={b.h}
            rx={2}
            className={cn(highlightLast && b.isLast ? "fill-accent" : "fill-muted-fg/50")}
            opacity={0.85}
          />
          {i % labelEvery === 0 && (
            <text
              x={b.x + b.w / 2}
              y={height - 8}
              className="fill-muted-fg"
              fontSize={9}
              textAnchor="middle"
            >
              {b.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
