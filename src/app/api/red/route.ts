import os from "node:os";
import QRCode from "qrcode";
import { ok, withJefe } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * Devuelve las direcciones de esta computadora dentro de la red WiFi,
 * para que el dueño pueda abrir el sistema desde su celular o tablet.
 */

type Direccion = { ip: string; url: string; interfaz: string; recomendada: boolean };

/** Las redes caseras suelen usar estos rangos. */
function esRedCasera(ip: string): boolean {
  return (
    ip.startsWith("192.168.") ||
    ip.startsWith("10.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(ip)
  );
}

export async function GET(request: Request) {
  return withJefe(async () => {
    const puerto = new URL(request.url).port || process.env.PORT || "3000";

    const encontradas: Direccion[] = [];
    for (const [interfaz, datos] of Object.entries(os.networkInterfaces())) {
      for (const dato of datos ?? []) {
        if (dato.family !== "IPv4" || dato.internal) continue;
        encontradas.push({
          ip: dato.address,
          url: `http://${dato.address}:${puerto}`,
          interfaz,
          recomendada: esRedCasera(dato.address),
        });
      }
    }

    // Primero las direcciones típicas de una red WiFi de casa o negocio.
    encontradas.sort((a, b) => Number(b.recomendada) - Number(a.recomendada));

    const principal = encontradas[0] ?? null;
    let qr: string | null = null;
    if (principal) {
      try {
        qr = await QRCode.toDataURL(principal.url, {
          width: 320,
          margin: 1,
          color: { dark: "#0f172a", light: "#ffffff" },
        });
      } catch {
        qr = null;
      }
    }

    return ok({
      puerto,
      direcciones: encontradas,
      principal,
      qr,
      equipo: os.hostname(),
    });
  });
}
