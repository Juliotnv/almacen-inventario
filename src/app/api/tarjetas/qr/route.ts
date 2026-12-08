import { and, eq } from "drizzle-orm";
import QRCode from "qrcode";
import { db } from "@/db";
import { cards } from "@/db/schema";
import { fail, ok, withUser } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import {
  agruparTarjeta,
  construirQrTransfermovil,
  movilCubano,
} from "@/lib/transfermovil";

export const dynamic = "force-dynamic";

/**
 * Genera el código QR que el cliente escanea con Transfermóvil.
 *
 * La cadena sigue el formato oficial de transferencia entre tarjetas, así
 * la aplicación rellena sola la tarjeta del destinatario y el móvil a
 * confirmar. El importe NO cabe en este tipo de código: lo teclea el
 * cliente, por eso se devuelve aparte para mostrarlo grande en pantalla.
 */
export async function GET(request: Request) {
  return withUser(async (user, negocioId) => {
    const url = new URL(request.url);
    const idTarjeta = Number(url.searchParams.get("tarjeta") ?? 0);
    const centavos = Math.max(
      0,
      Math.round(Number(url.searchParams.get("centavos") ?? 0)),
    );

    const [tarjeta] = idTarjeta
      ? await db
          .select()
          .from(cards)
          .where(and(eq(cards.id, idTarjeta), eq(cards.userId, negocioId)))
          .limit(1)
      : await db.select().from(cards).where(eq(cards.userId, negocioId)).limit(1);

    if (!tarjeta) {
      return fail("Todavía no has agregado ninguna tarjeta.", 404);
    }

    const revision = construirQrTransfermovil(tarjeta.number, tarjeta.phone);

    if (!revision.ok || !revision.cadena) {
      return ok({
        qr: null,
        problemas: revision.problemas,
        importeTexto: formatMoney(centavos, user.currency),
        tarjeta: {
          id: tarjeta.id,
          label: tarjeta.label,
          holder: tarjeta.holder,
          number: agruparTarjeta(tarjeta.number),
          bank: tarjeta.bank,
          phone: movilCubano(tarjeta.phone),
        },
      });
    }

    let qr: string | null = null;
    try {
      qr = await QRCode.toDataURL(revision.cadena, {
        width: 420,
        margin: 1,
        // Nivel alto: se lee bien aunque la pantalla tenga brillo o reflejos.
        errorCorrectionLevel: "H",
        color: { dark: "#000000", light: "#ffffff" },
      });
    } catch {
      return fail("No se pudo generar el código QR.", 500);
    }

    return ok({
      qr,
      problemas: [],
      cadena: revision.cadena,
      importeTexto: formatMoney(centavos, user.currency),
      tarjeta: {
        id: tarjeta.id,
        label: tarjeta.label,
        holder: tarjeta.holder,
        number: agruparTarjeta(tarjeta.number),
        bank: tarjeta.bank,
        phone: movilCubano(tarjeta.phone),
      },
    });
  });
}
