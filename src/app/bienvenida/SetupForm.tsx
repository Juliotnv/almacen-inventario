"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Field, Input, Select } from "@/components/ui";
import { CURRENCIES } from "@/lib/money";

export function SetupForm() {
  const router = useRouter();
  const [businessName, setBusinessName] = useState("");
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("CUP");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [starterCategories, setStarterCategories] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (password.length < 4) {
      setError("La contraseña debe tener al menos 4 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          name,
          currency,
          password,
          starterCategories,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "No se pudo completar la instalación.");
        setLoading(false);
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor local.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-xl lg:hidden">
        🏬
      </div>

      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
        Configura tu negocio
      </h1>
      <p className="mt-1.5 text-sm text-slate-500">
        Solo se hace una vez. Después entrarás con tu contraseña.
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        <Field label="Nombre de tu negocio">
          <Input
            value={businessName}
            onChange={(event) => setBusinessName(event.target.value)}
            placeholder="Abarrotes Doña Mary"
            required
            autoFocus
          />
        </Field>

        <Field label="Tu nombre">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="María López"
          />
        </Field>

        <Field label="Moneda" hint="Se usa en costos, precios y ganancias.">
          <Select
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
          >
            {CURRENCIES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contraseña" hint="Mínimo 4 caracteres.">
            <Input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••"
              required
            />
          </Field>
          <Field label="Repite la contraseña">
            <Input
              type="password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              placeholder="••••"
              required
            />
          </Field>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <input
            type="checkbox"
            checked={starterCategories}
            onChange={(event) => setStarterCategories(event.target.checked)}
            className="mt-0.5 h-4 w-4 accent-emerald-500"
          />
          <span className="text-xs leading-relaxed text-slate-500">
            <span className="font-medium text-slate-800">
              Crear categorías básicas
            </span>
            <br />
            Abarrotes, Bebidas, Limpieza, Botanas y Otros. Puedes editarlas o
            borrarlas cuando quieras.
          </span>
        </label>

        {error ? (
          <div className="animate-fade-up rounded-lg border border-rose-500/30 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        ) : null}

        <Button type="submit" loading={loading} className="w-full">
          {loading ? "Instalando…" : "Crear mi almacén"}
        </Button>

        <p className="text-center text-[11px] leading-relaxed text-slate-500">
          Se guardará todo en la base de datos de esta computadora. No se envía
          nada por internet.
        </p>
      </form>
    </div>
  );
}
