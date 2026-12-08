"use client";

import { useId } from "react";
import { formatCompactMoney, formatMoney } from "@/lib/money";

type Point = { label: string; value: number; secondary?: number };

export function AreaTrend({
  points,
  currency = "MXN",
  height = 190,
}: {
  points: Point[];
  currency?: string;
  height?: number;
}) {
  const gradientId = useId();
  const gradientId2 = useId();
  const width = 720;
  const padY = 18;

  if (points.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center text-xs text-slate-500">
        Sin datos para mostrar
      </div>
    );
  }

  const max = Math.max(...points.map((p) => Math.max(p.value, p.secondary ?? 0)), 1);
  const stepX = points.length > 1 ? width / (points.length - 1) : width;
  const y = (value: number) =>
    height - padY - (value / max) * (height - padY * 2);

  const build = (key: "value" | "secondary") => {
    const coords = points.map((p, index) => {
      const value = key === "value" ? p.value : (p.secondary ?? 0);
      return `${index * stepX},${y(value)}`;
    });
    return coords.join(" L ");
  };

  const line = `M ${build("value")}`;
  const area = `${line} L ${width},${height - padY} L 0,${height - padY} Z`;
  const hasSecondary = points.some((p) => p.secondary !== undefined);
  const line2 = hasSecondary ? `M ${build("secondary")}` : "";

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[190px] w-full"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={gradientId2} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="100%" stopColor="#0891b2" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
          <line
            key={tick}
            x1={0}
            x2={width}
            y1={padY + tick * (height - padY * 2)}
            y2={padY + tick * (height - padY * 2)}
            stroke="rgba(100,116,139,0.18)"
            strokeWidth={1}
          />
        ))}
        <path d={area} fill={`url(#${gradientId})`} />
        <path
          d={line}
          fill="none"
          stroke={`url(#${gradientId2})`}
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        {hasSecondary ? (
          <path
            d={line2}
            fill="none"
            stroke="#d97706"
            strokeWidth={1.8}
            strokeDasharray="5 4"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
        {points.map((p, index) => (
          <circle
            key={p.label}
            cx={index * stepX}
            cy={y(p.value)}
            r={2.6}
            fill="#ffffff"
            stroke="#059669"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          >
            <title>{`${p.label}: ${formatMoney(p.value, currency)}`}</title>
          </circle>
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-slate-500">
        {points.map((p, index) => (
          <span
            key={p.label}
            className={
              points.length > 8 && index % 2 === 1 ? "hidden sm:inline" : undefined
            }
          >
            {p.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function BarSeries({
  points,
  currency = "MXN",
}: {
  points: Point[];
  currency?: string;
}) {
  const max = Math.max(...points.map((p) => p.value), 1);
  return (
    <div className="flex h-52 items-end gap-1.5">
      {points.map((p) => (
        <div key={p.label} className="group flex flex-1 flex-col items-center gap-1.5">
          <div className="relative flex h-full w-full items-end justify-center">
            <div
              className="w-full max-w-9 rounded-t-md bg-gradient-to-t from-emerald-600/70 to-emerald-400 transition-all duration-300 group-hover:from-emerald-500 group-hover:to-emerald-300"
              style={{ height: `${Math.max((p.value / max) * 100, 2)}%` }}
              title={`${p.label}: ${formatMoney(p.value, currency)}`}
            />
            <span className="pointer-events-none absolute -top-1 whitespace-nowrap rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-white opacity-0 shadow-lg transition group-hover:opacity-100">
              {formatCompactMoney(p.value, currency)}
            </span>
          </div>
          <span className="text-[10px] uppercase tracking-wide text-slate-500">
            {p.label}
          </span>
        </div>
      ))}
    </div>
  );
}

export function DonutChart({
  slices,
  currency = "MXN",
}: {
  slices: { label: string; value: number; color: string }[];
  currency?: string;
}) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  if (total === 0) {
    return (
      <div className="flex h-40 items-center justify-center text-xs text-slate-500">
        Aún no hay ventas este mes
      </div>
    );
  }
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0 -rotate-90">
        {slices.map((slice) => {
          const fraction = slice.value / total;
          const dash = fraction * circumference;
          const element = (
            <circle
              key={slice.label}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={slice.color}
              strokeWidth="16"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset}
            >
              <title>{`${slice.label}: ${formatMoney(slice.value, currency)}`}</title>
            </circle>
          );
          offset += dash;
          return element;
        })}
        <circle cx="70" cy="70" r="38" fill="#ffffff" />
      </svg>
      <ul className="w-full space-y-2">
        {slices.map((slice) => (
          <li key={slice.label} className="flex items-center gap-2 text-xs">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: slice.color }}
            />
            <span className="flex-1 truncate text-slate-700">{slice.label}</span>
            <span className="font-medium text-slate-800">
              {formatCompactMoney(slice.value, currency)}
            </span>
            <span className="w-10 text-right text-slate-500">
              {((slice.value / total) * 100).toFixed(0)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
