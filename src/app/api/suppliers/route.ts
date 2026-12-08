import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { suppliers } from "@/db/schema";
import { fail, ok, str, withJefe } from "@/lib/api";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

export async function GET() {
  return withJefe(async (user, negocioId) => {
    const list = await db
      .select()
      .from(suppliers)
      .where(eq(suppliers.userId, negocioId))
      .orderBy(asc(suppliers.name));
    return ok(list);
  });
}

export async function POST(request: Request) {
  return withJefe(async (user, negocioId) => {
    const body = await request.json();
    const name = str(body.name);
    if (!name) return fail("El nombre del proveedor es obligatorio.");

    const [created] = await db
      .insert(suppliers)
      .values({
        userId: negocioId,
        name,
        contactName: str(body.contactName) || null,
        phone: str(body.phone) || null,
        email: str(body.email) || null,
        address: str(body.address) || null,
        notes: str(body.notes) || null,
      })
      .returning();

    await registrar({ user, negocioId, accion: "proveedor_creado", detalle: name, entidad: "proveedor", entidadId: created.id });
    return ok(created, 201);
  });
}
