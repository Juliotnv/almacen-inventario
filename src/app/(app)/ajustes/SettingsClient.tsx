"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { Button, Card, Field, Input, Select } from "@/components/ui";
import { useToast } from "@/components/toast";
import { CURRENCIES, formatDate, formatDateTime, formatNumber } from "@/lib/money";
import { SubirFoto } from "@/components/SubirFoto";
import { TarjetasClient, type Tarjeta } from "./TarjetasClient";
import { TrabajadoresClient, type Trabajador } from "./TrabajadoresClient";
import { MantenimientoClient } from "./MantenimientoClient";
import { CatalogoClient, type AjustesCatalogo } from "./CatalogoClient";
import { ConexionClient } from "./ConexionClient";
import { SucursalesClient } from "./SucursalesClient";

export function SettingsClient({
  user,
  stats,
  esAdmin,
  catalogo,
  tarjetas,
  trabajadores,
  aparatos,
}: {
  user: {
    name: string;
    businessName: string;
    currency: string;
    hasPassword: boolean;
    logoImage: string | null;
    createdAt: string;
  };
  stats: { products: number; sales: number; movements: number };
  esAdmin: boolean;
  catalogo: AjustesCatalogo;
  tarjetas: Tarjeta[];
  trabajadores: Trabajador[];
  aparatos: { device: string; createdAt: string }[];
}) {
  const router = useRouter();
  const { push } = useToast();
  const [name, setName] = useState(user.name);
  const [businessName, setBusinessName] = useState(user.businessName);
  const [currency, setCurrency] = useState(user.currency);
  const [logo, setLogo] = useState<string | null>(user.logoImage);
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  async function savePassword(event: FormEvent) {
    event.preventDefault();
    setPasswordError(null);
    if (newPassword.length < 4) {
      setPasswordError("La nueva contraseña debe tener al menos 4 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Las contraseñas nuevas no coinciden.");
      return;
    }
    setSavingPassword(true);
    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await response.json();
      if (!response.ok) {
        setPasswordError(data.error ?? "No se pudo cambiar la contraseña.");
      } else {
        push("Contraseña actualizada correctamente.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        router.refresh();
      }
    } catch {
      setPasswordError("No se pudo conectar con el servidor local.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, businessName, currency, logoImage: logo }),
      });
      const data = await response.json();
      if (!response.ok) {
        push(data.error ?? "No se pudo guardar.", "error");
      } else {
        push("Datos del negocio actualizados.");
        router.refresh();
      }
    } catch {
      push("Error de conexión con el servidor local.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Ajustes del negocio"
        description="La aplicación funciona en modo local: sin cuentas, sin contraseñas y sin internet."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {esAdmin ? null : (
        <Card className="p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-900">Datos del negocio</h2>
          <p className="mb-4 text-xs text-slate-500">
            Se muestran en el panel, el menú lateral y los reportes.
          </p>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre del propietario">
                <Input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </Field>
              <Field label="Nombre del negocio">
                <Input
                  value={businessName}
                  onChange={(event) => setBusinessName(event.target.value)}
                  required
                />
              </Field>
              <Field
                label="Moneda"
                hint="Se aplica a costos, precios, ventas y ganancias."
              >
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
              <div className="sm:col-span-2">
                <SubirFoto
                  valor={logo}
                  onCambio={setLogo}
                  etiqueta="Logo del negocio"
                  ayuda="Sale en el menú y en el catálogo de tus clientes. Cuadrada queda mejor."
                  redonda
                />
              </div>
              <Field label="Modo de acceso">
                <Input value="Local · protegido con contraseña" disabled />
              </Field>
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={saving}>
                Guardar cambios
              </Button>
            </div>
          </form>
        </Card>

        )}

        {esAdmin ? null : (
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900">Resumen del sistema</h2>
          <p className="mb-4 text-xs text-slate-500">
            En uso desde {formatDate(user.createdAt)}
          </p>
          <ul className="space-y-2 text-sm">
            {[
              { label: "Productos registrados", value: formatNumber(stats.products) },
              { label: "Ventas históricas", value: formatNumber(stats.sales) },
              { label: "Movimientos de almacén", value: formatNumber(stats.movements) },
            ].map((item) => (
              <li
                key={item.label}
                className="flex items-center justify-between rounded-lg bg-slate-100 px-3 py-2.5"
              >
                <span className="text-slate-500">{item.label}</span>
                <span className="font-semibold text-slate-900">{item.value}</span>
              </li>
            ))}
          </ul>
        </Card>

        )}

        <Card className="p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-900">
            {user.hasPassword ? "Cambiar contraseña" : "Definir contraseña"}
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            {user.hasPassword
              ? "Usa una contraseña de al menos 4 caracteres."
              : "Tu contraseña fue reiniciada. Define una nueva para proteger el sistema."}
          </p>
          <form onSubmit={savePassword} className="space-y-4">
            {passwordError ? (
              <div className="rounded-lg border border-rose-500/30 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {passwordError}
              </div>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-3">
              {user.hasPassword ? (
                <Field label="Contraseña actual">
                  <Input
                    type="password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    required
                  />
                </Field>
              ) : null}
              <Field label="Nueva contraseña">
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                />
              </Field>
              <Field label="Repetir contraseña">
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                />
              </Field>
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="subtle" loading={savingPassword}>
                {user.hasPassword ? "Actualizar contraseña" : "Guardar contraseña"}
              </Button>
            </div>
          </form>
        </Card>

        <TrabajadoresClient iniciales={trabajadores} esAdmin={esAdmin} />

        {!esAdmin ? <TarjetasClient iniciales={tarjetas} /> : null}

        {esAdmin ? null : (
        <Card className="p-5 lg:col-span-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Aparatos con sesión abierta
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Cada teléfono o computadora que entró con tu contraseña. Si ves
                uno que no reconoces, cambia la contraseña.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
              {aparatos.length} {aparatos.length === 1 ? "aparato" : "aparatos"}
            </span>
          </div>
          <ul className="mt-3 space-y-2">
            {aparatos.map((aparato, indice) => (
              <li
                key={`${aparato.device}-${indice}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
              >
                <span className="text-sm text-slate-800">{aparato.device}</span>
                <span className="text-[11px] text-slate-500">
                  entró el {formatDateTime(aparato.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        )}

        {!esAdmin ? <CatalogoClient inicial={catalogo} /> : null}

        {!esAdmin ? <SucursalesClient /> : null}

        {!esAdmin ? <ConexionClient /> : null}

        {!esAdmin ? <MantenimientoClient /> : null}

        <Card className="p-5 lg:col-span-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Seguridad en modo local
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Cómo está protegida la información de tu negocio.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-50 p-4">
              <p className="text-lg">🖥️</p>
              <p className="mt-2 text-sm font-medium text-emerald-800">
                Todo vive en esta computadora
              </p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-800/70">
                Los productos, ventas y ganancias se guardan en la base de datos
                local. Nada se envía a internet ni a servidores externos.
              </p>
            </div>
            <div className="rounded-xl border border-sky-500/20 bg-sky-50 p-4">
              <p className="text-lg">🔐</p>
              <p className="mt-2 text-sm font-medium text-sky-800">
                Una sola contraseña
              </p>
              <p className="mt-1 text-xs leading-relaxed text-sky-800/70">
                Solo tú entras al panel. No se usan cookies: el sistema recuerda
                que está abierto y puedes cerrarlo desde el menú lateral.
              </p>
            </div>
            <div className="rounded-xl border border-amber-500/20 bg-amber-50 p-4">
              <p className="text-lg">🔑</p>
              <p className="mt-2 text-sm font-medium text-amber-800">
                Protege el equipo físico
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-800/70">
                Usa la contraseña de Windows o macOS del equipo y haz respaldos de la
                base de datos. Esa es toda la seguridad que necesitas.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
