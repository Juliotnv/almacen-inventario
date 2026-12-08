"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Button, Modal, Select, Skeleton } from "@/components/ui";

export type TarjetaSimple = {
  id: number;
  label: string;
  number: string;
  isDefault: boolean;
};

type Respuesta = {
  qr: string | null;
  problemas: string[];
  importeTexto: string;
  tarjeta: {
    id: number;
    label: string;
    holder: string | null;
    number: string;
    bank: string | null;
    phone: string | null;
  };
};

function agrupar(numero: string): string {
  return numero.replace(/\D/g, "").replace(/(.{4})/g, "$1 ").trim();
}

/**
 * Ventana con el código QR de Transfermóvil.
 *
 * Ojo: el QR de transferencia entre tarjetas NO lleva el importe dentro.
 * El cliente teclea la cantidad, así que se muestra bien grande.
 */
export function QrCobro({
  abierto,
  onCerrar,
  cards,
  centavos,
}: {
  abierto: boolean;
  onCerrar: () => void;
  cards: TarjetaSimple[];
  centavos: number;
  concepto?: string;
}) {
  const predeterminada =
    cards.find((tarjeta) => tarjeta.isDefault)?.id ?? cards[0]?.id ?? 0;
  const [tarjetaId, setTarjetaId] = useState<number>(predeterminada);
  const [datos, setDatos] = useState<Respuesta | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (abierto) setTarjetaId(predeterminada);
  }, [abierto, predeterminada]);

  useEffect(() => {
    if (!abierto || !tarjetaId) return;
    let vivo = true;
    setCargando(true);
    setError(null);
    (async () => {
      try {
        const parametros = new URLSearchParams({
          tarjeta: String(tarjetaId),
          centavos: String(centavos),
        });
        const respuesta = await fetch(`/api/tarjetas/qr?${parametros}`);
        const cuerpo = await respuesta.json();
        if (!vivo) return;
        if (!respuesta.ok) setError(cuerpo.error ?? "No se pudo generar el QR.");
        else setDatos(cuerpo as Respuesta);
      } catch {
        if (vivo) setError("No se pudo conectar con el servidor.");
      } finally {
        if (vivo) setCargando(false);
      }
    })();
    return () => {
      vivo = false;
    };
  }, [abierto, tarjetaId, centavos]);

  async function copiarNumero() {
    if (!datos) return;
    try {
      await navigator.clipboard.writeText(datos.tarjeta.number.replace(/\s/g, ""));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      /* el número está visible en pantalla */
    }
  }

  return (
    <Modal
      open={abierto}
      onClose={onCerrar}
      title="Cobrar por transferencia"
      description="El cliente lo escanea con Transfermóvil."
      width="max-w-md"
    >
      {cards.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
          <p className="text-3xl">💳</p>
          <p className="mt-2 text-sm font-medium text-slate-800">
            Todavía no tienes tarjetas guardadas
          </p>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-600">
            Ve a <strong>Ajustes → Tarjetas para cobrar</strong> y agrega la tuya.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {cards.length > 1 ? (
            <Select
              value={tarjetaId}
              onChange={(evento) => setTarjetaId(Number(evento.target.value))}
            >
              {cards.map((tarjeta) => (
                <option key={tarjeta.id} value={tarjeta.id}>
                  {tarjeta.label} · {agrupar(tarjeta.number)}
                </option>
              ))}
            </Select>
          ) : null}

          {cargando ? (
            <div className="space-y-3">
              <Skeleton className="mx-auto h-56 w-56" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : error ? (
            <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : datos && !datos.qr ? (
            /* La tarjeta guardada no sirve para Transfermóvil */
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-900">
                Esta tarjeta no puede generar el código
              </p>
              <ul className="mt-2 space-y-1.5">
                {datos.problemas.map((problema) => (
                  <li
                    key={problema}
                    className="flex gap-2 text-xs leading-relaxed text-amber-800"
                  >
                    <span>•</span>
                    <span>{problema}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs leading-relaxed text-amber-800">
                Corrígelo en <strong>Ajustes → Tarjetas para cobrar</strong>.
                Mientras tanto, dile al cliente el número a mano:
              </p>
              <code className="mt-2 block rounded-lg bg-white px-3 py-2 font-mono text-base font-semibold text-slate-900">
                {datos.tarjeta.number}
              </code>
            </div>
          ) : datos?.qr ? (
            <>
              {/* El importe se teclea, por eso va bien grande */}
              <div className="rounded-xl bg-emerald-50 p-3 text-center ring-1 ring-inset ring-emerald-200">
                <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-700">
                  El cliente debe escribir este importe
                </p>
                <p className="text-3xl font-bold text-emerald-700">
                  {datos.importeTexto}
                </p>
              </div>

              <div className="flex justify-center">
                <div className="rounded-2xl bg-white p-3 shadow-lg ring-1 ring-slate-200">
                  <Image
                    src={datos.qr}
                    alt="Código QR de Transfermóvil"
                    width={230}
                    height={230}
                    unoptimized
                    className="h-[230px] w-[230px]"
                  />
                </div>
              </div>

              <ol className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 ring-1 ring-inset ring-slate-200">
                <li>
                  <strong>1.</strong> Abre Transfermóvil →{" "}
                  <strong>Transferencias</strong> → escanear QR.
                </li>
                <li>
                  <strong>2.</strong> Se rellenan solos la tarjeta y el móvil a
                  confirmar.
                </li>
                <li>
                  <strong>3.</strong> El cliente escribe el importe de arriba y
                  confirma.
                </li>
              </ol>

              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  Por si el QR no lee
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <code className="font-mono text-sm font-semibold tracking-wide text-slate-900">
                    {datos.tarjeta.number}
                  </code>
                  <Button size="sm" variant="outline" onClick={copiarNumero}>
                    {copiado ? "¡Copiado!" : "Copiar"}
                  </Button>
                </div>
                {datos.tarjeta.phone ? (
                  <p className="mt-1 text-xs text-slate-600">
                    Móvil a confirmar:{" "}
                    <strong className="text-slate-800">
                      {datos.tarjeta.phone}
                    </strong>
                  </p>
                ) : null}
                {datos.tarjeta.holder ? (
                  <p className="text-xs text-slate-600">
                    A nombre de{" "}
                    <strong className="text-slate-800">
                      {datos.tarjeta.holder}
                    </strong>
                    {datos.tarjeta.bank ? ` · ${datos.tarjeta.bank}` : ""}
                  </p>
                ) : null}
              </div>

              <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800 ring-1 ring-inset ring-amber-200">
                ⚠️ Espera el mensaje de confirmación <strong>antes</strong> de
                entregar la mercancía. El sistema no comprueba el pago por ti.
              </p>
            </>
          ) : null}

          <Button onClick={onCerrar} className="w-full">
            Listo
          </Button>
        </div>
      )}
    </Modal>
  );
}
