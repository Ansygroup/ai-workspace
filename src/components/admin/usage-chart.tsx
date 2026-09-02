"use client";

import { useEffect, useState } from "react";
import { BarChart, type BarPoint } from "@/components/ui/bar-chart";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

interface SeriesPoint {
  date: string;
  count: number;
}

export function UsageChart() {
  const [data, setData] = useState<BarPoint[] | null>(null);
  const [total, setTotal] = useState<number>(0);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/usage?days=30");
        if (!res.ok) {
          setError(`Failed to load (${res.status})`);
          return;
        }
        const json = (await res.json()) as { series: SeriesPoint[]; total: number };
        if (cancelled) return;
        setData(json.series.map((p) => ({ label: p.date.slice(5), value: p.count })));
        setTotal(json.total);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Network error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Daily prompts (last 30 days)</CardTitle>
            <CardDescription>Total: {total.toLocaleString()}</CardDescription>
          </div>
        </div>
      </CardHeader>
      {error ? (
        <p className="text-sm text-danger">{error}</p>
      ) : data ? (
        <BarChart data={data} height={160} highlightLast />
      ) : (
        <div className="h-40 flex items-center justify-center text-sm text-muted-fg">Loading…</div>
      )}
    </Card>
  );
}
