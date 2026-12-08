"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Button, Card, Skeleton } from "@/components/ui";
import { useToast } from "@/components/toast";

type Direccion = { ip: string; url: string; interfaz: string; recomendada: boolean };
type Datos = {
  puerto: string;
  direcciones: Direccion[];
  principal: Direccion | null;
  qr: string | null;
};

/**
 * Pantalla sencilla: un código QR grande para escanear con el celular
 * y la dirección escrita debajo, por si el QR no funciona.
 */
export function RedClient() {
  const { push } = useToast();
  const [datos, setDatos] = useState<Datos | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const respuesta = await fetch("/api/red");
        const cuerpo = await respuesta.json();
        if (vivo && respuesta.ok) setDatos(cuerpo as Datos);
      } catch {
        /* se muestra el aviso de abajo */
      } finally {
        if (vivo) setCargando(false);
      }
    })();
    return () => {
      vivo = false;
    };
  }, []);

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      push("Dirección copiada.");
    } catch {
      push("No se pudo copiar. Escríbela a mano.", "error");
    }
  }

  if (cargando) {
    return (
      <Card className="mx-auto max-w-xl p-8">
        <Skeleton className="mx-auto h-64 w-64" />
        <Skeleton className="mx-auto mt-5 h-10 w-64" />
      </Card>
    );
  }

  if (!datos?.principal) {
    return (
      <Card className="mx-auto max-w-xl p-8 text-center">
        <p className="text-4xl">🔌</p>
        <p className="mt-3 text-base font-medium text-slate-900">
          Esta computadora no está conectada a una red
        </p>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
          Conéctala al WiFi del negocio y vuelve a entrar a esta pantalla.
        </p>
      </Card>
    );
  }

  const { principal, qr } = datos;

  return (
    <div className="mx-auto max-w-xl">
      <Card className="p-8 text-center">
        {qr ? (
          <div className="mx-auto inline-block rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <Image
              src={qr}
              alt="Código QR para abrir el sistema en el celular"
              width={280}
              height={280}
              unoptimized
              className="h-[280px] w-[280px]"
              priority
            />
          </div>
        ) : null}

        <p className="mt-6 text-base font-medium text-slate-900">
          Escanea este código con la cámara de tu celular
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <code className="rounded-lg bg-slate-100 px-4 py-2.5 font-mono text-lg font-semibold text-slate-900">
            {principal.url}
          </code>
          <Button variant="outline" onClick={() => copiar(principal.url)}>
            Copiar
          </Button>
        </div>

        <p className="mt-5 text-xs leading-relaxed text-slate-500">
          El celular debe estar en el <strong>mismo WiFi</strong> que esta
          computadora, y esta debe quedar encendida.
          <br />
          Cada persona entrará con su usuario y contraseña.
        </p>
      </Card>
    </div>
  );
}
