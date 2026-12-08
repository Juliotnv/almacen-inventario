import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cards } from "@/db/schema";
import { bool, fail, ok, str, withJefe } from "@/lib/api";
import { registrar } from "@/lib/auditoria";
import { movilCubano, soloDigitos } from "@/lib/transfermovil";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Ctx) {
  return withJefe(async (user, negocioId) => {
    const { id } = await params;
    const body = await request.json();
    const number = soloDigitos(str(body.number));
    const phone = movilCubano(str(body.phone));

    if (!number) return fail("Escribe el número de la tarjeta.");
    if (number.length !== 16) {
      return fail(
        `El número de la tarjeta debe tener 16 dígitos (escribiste ${number.length}). Transfermóvil no acepta otro largo.`,
      );
    }
    if (phone && phone.length !== 8) {
      return fail(
        "El móvil debe tener 8 dígitos, sin el +53. Ejemplo: 53123456.",
      );
    }

    const porDefecto = bool(body.isDefault, false);
    if (porDefecto) {
      await db
        .update(cards)
        .set({ isDefault: false })
        .where(eq(cards.userId, negocioId));
    }

    const [actualizada] = await db
      .update(cards)
      .set({
        label: str(body.label) || "Mi tarjeta",
        holder: str(body.holder) || null,
        number,
        bank: str(body.bank) || null,
        phone: phone || null,
        isDefault: porDefecto,
      })
      .where(and(eq(cards.id, Number(id)), eq(cards.userId, negocioId)))
      .returning();

    if (!actualizada) return fail("Tarjeta no encontrada.", 404);
    await registrar({ user, negocioId, accion: "tarjeta_editada", detalle: `${actualizada.label} · termina en ${number.slice(-4)}`, entidad: "tarjeta", entidadId: actualizada.id });
    return ok(actualizada);
  });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  return withJefe(async (user, negocioId) => {
    const { id } = await params;
    const [borrada] = await db
      .delete(cards)
      .where(and(eq(cards.id, Number(id)), eq(cards.userId, negocioId)))
      .returning({ id: cards.id });
    if (!borrada) return fail("Tarjeta no encontrada.", 404);
    await registrar({ user, negocioId, accion: "tarjeta_borrada", detalle: `Tarjeta con id ${borrada.id}`, entidad: "tarjeta", entidadId: borrada.id });
    return ok({ id: borrada.id });
  });
}
