import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { cards } from "@/db/schema";
import { bool, fail, ok, str, withJefe, withUser } from "@/lib/api";
import { registrar } from "@/lib/auditoria";
import { movilCubano, soloDigitos } from "@/lib/transfermovil";

export const dynamic = "force-dynamic";

export async function GET() {
  return withUser(async (_user, negocioId) => {
    const lista = await db
      .select()
      .from(cards)
      .where(eq(cards.userId, negocioId))
      .orderBy(asc(cards.id));
    return ok(lista);
  });
}

export async function POST(request: Request) {
  return withJefe(async (user, negocioId) => {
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

    const [creada] = await db
      .insert(cards)
      .values({
        userId: negocioId,
        label: str(body.label) || "Mi tarjeta",
        holder: str(body.holder) || null,
        number,
        bank: str(body.bank) || null,
        phone: phone || null,
        isDefault: porDefecto,
      })
      .returning();

    await registrar({ user, negocioId, accion: "tarjeta_creada", detalle: `${creada.label} · termina en ${number.slice(-4)}`, entidad: "tarjeta", entidadId: creada.id });
    return ok(creada, 201);
  });
}
