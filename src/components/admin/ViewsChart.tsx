"use client";

import { useId, useMemo, useState } from "react";
import { formatNumber } from "@/lib/utils";

type Point = { day: string; count: number };

const W = 700;
const H = 200;
const PAD_TOP = 18;

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

function dayLabel(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return day;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(d);
}

export function ViewsChart({ data }: { data: Point[] }) {
  const gradientId = useId().replace(/:/g, "");
  const [active, setActive] = useState<number | null>(null);

  const { points, linePath, areaPath, maxCount } = useMemo(() => {
    const n = data.length;
    const max = Math.max(1, ...data.map((d) => d.count));
    const pts = data.map((d, i) => ({
      x: n <= 1 ? W / 2 : (i / (n - 1)) * W,
      y: PAD_TOP + (1 - d.count / max) * (H - PAD_TOP - 6),
    }));
    const line = buildSmoothPath(pts);
    const area =
      pts.length > 0
        ? `${line} L ${pts[pts.length - 1].x.toFixed(2)} ${H} L ${pts[0].x.toFixed(2)} ${H} Z`
        : "";
    return { points: pts, linePath: line, areaPath: area, maxCount: max };
  }, [data]);

  const total = useMemo(() => data.reduce((sum, d) => sum + d.count, 0), [data]);
  const activeIndex = active ?? data.length - 1;
  const activePoint = points[activeIndex];
  const activeData = data[activeIndex];
  const n = data.length;

  const middleLabel = n > 2 ? dayLabel(data[Math.floor((n - 1) / 2)].day) : "";

  return (
    <div>
      <div
        className="relative"
        onMouseLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
      >
        {/* Grid lines */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col justify-between">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-px w-full bg-white/[0.05]" />
          ))}
        </div>

        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="relative block h-[200px] w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4c8dff" stopOpacity="0.38" />
              <stop offset="60%" stopColor="#4c8dff" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#4c8dff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path
            d={linePath}
            fill="none"
            stroke="#6ba3ff"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Plot markers + hover hit areas */}
        <div className="absolute inset-0">
          {points.map((p, i) => (
            <div
              key={data[i].day}
              className="absolute inset-y-0"
              style={{
                left: `${n <= 1 ? 50 : (i / (n - 1)) * 100}%`,
                width: `${n <= 1 ? 100 : 100 / Math.max(1, n - 1)}%`,
                transform: `translateX(-50%)`,
              }}
              onMouseEnter={() => setActive(i)}
              onTouchStart={() => setActive(i)}
            />
          ))}

          {/* Guide line for active point */}
          {activePoint && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 h-[200px] w-px bg-beam/35 transition-all duration-150"
              style={{ left: `${n <= 1 ? 50 : (activeIndex / (n - 1)) * 100}%` }}
            />
          )}

          {/* Dots */}
          {points.map((p, i) => {
            const isActive = i === activeIndex;
            const isLast = i === n - 1;
            return (
              <span
                key={`dot-${data[i].day}`}
                aria-hidden="true"
                className={
                  isActive
                    ? "pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-beam shadow-[0_0_0_5px_rgba(76,141,255,0.22),0_0_18px_rgba(76,141,255,0.9)]"
                    : `pointer-events-none absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-beam/70 ${
                        isLast ? "opacity-100" : "opacity-0"
                      }`
                }
                style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}
              />
            );
          })}

          {/* Tooltip */}
          {activePoint && activeData && (
            <div
              role="status"
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full transition-all duration-150"
              style={{
                left: `${Math.min(90, Math.max(10, (activePoint.x / W) * 100))}%`,
                top: `${Math.max(4, (activePoint.y / H) * 100 - 7)}%`,
              }}
            >
              <div className="rounded-xl border border-white/12 bg-[#0d1220]/95 px-3 py-2 text-center shadow-[0_18px_40px_-12px_rgba(0,0,0,0.9)] backdrop-blur-md">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-mute">
                  {activeIndex === n - 1 ? "Today" : dayLabel(activeData.day)}
                </p>
                <p className="tabular mt-0.5 whitespace-nowrap text-[13.5px] font-semibold text-white">
                  {formatNumber(activeData.count)} <span className="font-normal text-mute">views</span>
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Visually hidden data table — wrapped in a div so `sr-only` clips the table's min-content width */}
        <div className="sr-only">
          <table>
            <caption>Page views per day over the last {n} days, {formatNumber(total)} total</caption>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">Views</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.day}>
                  <th scope="row">{d.day}</th>
                  <td>{d.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* X axis */}
      <div className="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-mute/70">
        <span>{data[0] ? dayLabel(data[0].day) : ""}</span>
        <span className="hidden sm:inline">{middleLabel}</span>
        <span className="text-beam-soft">Today</span>
      </div>
      <p className="sr-only">Peak day reached {formatNumber(maxCount)} views.</p>
    </div>
  );
}
