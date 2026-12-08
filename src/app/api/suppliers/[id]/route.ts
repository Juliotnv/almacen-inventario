import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { suppliers } from "@/db/schema";
import { fail, ok, str, withJefe } from "@/lib/api";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Ctx) {
  return withJefe(async (user, negocioId) => {
    const { id } = await params;
    const body = await request.json();
    const name = str(body.name);
    if (!name) return fail("El nombre del proveedor es obligatorio.");

    const [updated] = await db
      .update(suppliers)
      .set({
        name,
        contactName: str(body.contactName) || null,
        phone: str(body.phone) || null,
        email: str(body.email) || null,
        address: str(body.address) || null,
        notes: str(body.notes) || null,
      })
      .where(and(eq(suppliers.id, Number(id)), eq(suppliers.userId, negocioId)))
      .returning();

    if (!updated) return fail("Proveedor no encontrado.", 404);
    await registrar({ user, negocioId, accion: "proveedor_editado", detalle: name, entidad: "proveedor", entidadId: updated.id });
    return ok(updated);
  });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  return withJefe(async (user, negocioId) => {
    const { id } = await params;
    const [deleted] = await db
      .delete(suppliers)
      .where(and(eq(suppliers.id, Number(id)), eq(suppliers.userId, negocioId)))
      .returning({ id: suppliers.id });
    if (!deleted) return fail("Proveedor no encontrado.", 404);
    await registrar({ user, negocioId, accion: "proveedor_borrado", detalle: `Proveedor con id ${deleted.id}`, entidad: "proveedor", entidadId: deleted.id });
    return ok({ id: deleted.id });
  });
}
