import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { fail, ok, str, withJefe } from "@/lib/api";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

export async function GET() {
  return withJefe(async (user, negocioId) => {
    const list = await db
      .select()
      .from(categories)
      .where(eq(categories.userId, negocioId))
      .orderBy(asc(categories.name));
    return ok(list);
  });
}

export async function POST(request: Request) {
  return withJefe(async (user, negocioId) => {
    const body = await request.json();
    const name = str(body.name);
    if (!name) return fail("El nombre de la categoría es obligatorio.");

    const [created] = await db
      .insert(categories)
      .values({
        userId: negocioId,
        name,
        description: str(body.description) || null,
        color: str(body.color) || "emerald",
      })
      .onConflictDoNothing()
      .returning();

    if (!created) return fail("Ya existe una categoría con ese nombre.", 409);
    await registrar({ user, negocioId, accion: "categoria_creada", detalle: name, entidad: "categoría", entidadId: created.id });
    return ok(created, 201);
  });
}
