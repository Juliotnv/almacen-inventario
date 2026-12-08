import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { fail, ok, str, withJefe } from "@/lib/api";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Ctx) {
  return withJefe(async (user, negocioId) => {
    const { id } = await params;
    const body = await request.json();
    const name = str(body.name);
    if (!name) return fail("El nombre de la categoría es obligatorio.");

    const [updated] = await db
      .update(categories)
      .set({
        name,
        description: str(body.description) || null,
        color: str(body.color) || "emerald",
      })
      .where(and(eq(categories.id, Number(id)), eq(categories.userId, negocioId)))
      .returning();

    if (!updated) return fail("Categoría no encontrada.", 404);
    await registrar({ user, negocioId, accion: "categoria_editada", detalle: name, entidad: "categoría", entidadId: updated.id });
    return ok(updated);
  });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  return withJefe(async (user, negocioId) => {
    const { id } = await params;
    const [deleted] = await db
      .delete(categories)
      .where(and(eq(categories.id, Number(id)), eq(categories.userId, negocioId)))
      .returning({ id: categories.id });
    if (!deleted) return fail("Categoría no encontrada.", 404);
    await registrar({ user, negocioId, accion: "categoria_borrada", detalle: `Categoría con id ${deleted.id}`, entidad: "categoría", entidadId: deleted.id });
    return ok({ id: deleted.id });
  });
}
