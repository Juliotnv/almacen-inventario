"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Field, Input } from "@/components/ui";

/**
 * ENTRADA AL SISTEMA
 * ==================
 * Siempre se piden USUARIO y CONTRASEÑA. No hay lista de personas ni
 * cuentas guardadas: así nadie descubre qué cuentas existen y cualquiera
 * puede entrar con la suya desde cualquier aparato.
 *
 * La casilla "Recordar mi usuario" solo rellena el nombre por comodidad.
 * La contraseña SIEMPRE hay que escribirla.
 */
export function LoginForm({ businessName }: { businessName: string }) {
  const router = useRouter();
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [recordar, setRecordar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  // Rellenar el usuario recordado (nunca la contraseña)
  useEffect(() => {
    try {
      const guardado = window.localStorage.getItem("almacen_usuario");
      if (guardado) {
        setUsuario(guardado);
        setRecordar(true);
      }
    } catch {
      /* si el navegador no deja guardar, se escribe a mano */
    }
  }, []);

  async function entrar(evento: FormEvent) {
    evento.preventDefault();
    setCargando(true);
    setError(null);
    try {
      const respuesta = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuario, password }),
      });
      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setError(datos.error ?? "No se pudo entrar.");
        setPassword("");
        setCargando(false);
        return;
      }

      // Guardar (o borrar) el usuario recordado en este aparato
      try {
        if (recordar) window.localStorage.setItem("almacen_usuario", usuario);
        else window.localStorage.removeItem("almacen_usuario");
      } catch {
        /* sin importancia */
      }

      if (datos.role === "admin") router.replace("/actividad");
      else if (datos.role === "trabajador") router.replace("/ventas/nueva");
      else router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor local.");
      setCargando(false);
    }
  }

  return (
    <>
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-2xl shadow-sm">
          🏬
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          {businessName}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Escribe tu usuario y contraseña
        </p>
      </div>

      <div className="card p-6">
        <form onSubmit={entrar} className="space-y-4">
          <Field label="Usuario" hint="Es tu nombre, tal como te registró el dueño.">
            <Input
              value={usuario}
              onChange={(evento) => setUsuario(evento.target.value)}
              placeholder="Tu nombre"
              autoComplete="username"
              autoCapitalize="none"
              autoFocus
              required
            />
          </Field>

          <Field label="Contraseña">
            <Input
              type="password"
              value={password}
              onChange={(evento) => setPassword(evento.target.value)}
              placeholder="Tu contraseña"
              autoComplete="current-password"
              required
            />
          </Field>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
            <input
              type="checkbox"
              checked={recordar}
              onChange={(evento) => setRecordar(evento.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
            <span className="text-xs leading-snug text-slate-700">
              <span className="font-medium text-slate-900">
                Recordar mi usuario
              </span>
              <br />
              <span className="text-slate-500">
                Solo el nombre. La contraseña siempre se escribe.
              </span>
            </span>
          </label>

          {error ? (
            <div className="animate-fade-up rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          <Button type="submit" loading={cargando} className="w-full">
            {cargando ? "Entrando…" : "Entrar"}
          </Button>
        </form>
      </div>

      <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-500">
        ¿Olvidaste tu contraseña? Pídele al dueño del negocio que te ponga una
        nueva.
      </p>
    </>
  );
}
