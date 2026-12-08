"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, Field, Input } from "@/components/ui";

function iso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function RangePicker({ from, to }: { from: string; to: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [start, setStart] = useState(from);
  const [end, setEnd] = useState(to);

  function apply(nextFrom: string, nextTo: string) {
    setStart(nextFrom);
    setEnd(nextTo);
    startTransition(() => {
      router.push(`/reportes?from=${nextFrom}&to=${nextTo}`);
    });
  }

  const now = new Date();
  const presets: { label: string; from: string; to: string }[] = [
    { label: "Hoy", from: iso(now), to: iso(now) },
    {
      label: "7 días",
      from: iso(new Date(now.getTime() - 6 * 86400000)),
      to: iso(now),
    },
    {
      label: "Este mes",
      from: iso(new Date(now.getFullYear(), now.getMonth(), 1)),
      to: iso(now),
    },
    {
      label: "Mes pasado",
      from: iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
      to: iso(new Date(now.getFullYear(), now.getMonth(), 0)),
    },
    {
      label: "Este año",
      from: iso(new Date(now.getFullYear(), 0, 1)),
      to: iso(now),
    },
    {
      label: "Año pasado",
      from: iso(new Date(now.getFullYear() - 1, 0, 1)),
      to: iso(new Date(now.getFullYear() - 1, 11, 31)),
    },
  ];

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="flex flex-wrap gap-1.5">
        {presets.map((preset) => {
          const active = preset.from === start && preset.to === end;
          return (
            <button
              key={preset.label}
              onClick={() => apply(preset.from, preset.to)}
              className={`rounded-lg px-3 py-1.5 text-xs transition ${
                active
                  ? "bg-emerald-100 text-emerald-700 ring-1 ring-inset ring-emerald-300"
                  : "border border-slate-300 text-slate-500 hover:border-slate-400 hover:text-slate-800"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
      <div className="flex items-end gap-2">
        <Field label="Desde" className="w-36">
          <Input
            type="date"
            value={start}
            onChange={(event) => setStart(event.target.value)}
          />
        </Field>
        <Field label="Hasta" className="w-36">
          <Input
            type="date"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
          />
        </Field>
        <Button variant="subtle" onClick={() => apply(start, end)} loading={pending}>
          Aplicar
        </Button>
      </div>
    </div>
  );
}
