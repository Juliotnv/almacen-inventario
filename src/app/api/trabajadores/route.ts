import { and, asc, eq, ne, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { fail, ok, str, withJefe } from "@/lib/api";
import { hashPassword } from "@/lib/auth";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

/**
 * PERSONAS DEL NEGOCIO
 * --------------------
 *  - El dueño ve y administra a sus vendedores.
 *  - La supervisión (admin) ve además al propio dueño y puede cambiarle
 *    la contraseña, porque controla todo el sistema.
 */

export async function GET() {
  return withJefe(async (user, negocioId) => {
    const esSupervision = user.role === "admin";

    const lista = await db
      .select({
        id: users.id,
        name: users.name,
        role: users.role,
        active: users.active,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(
        esSupervision
          ? // La supervisión ve al dueño y a los vendedores (a sí misma no).
            and(ne(users.role, "admin"), or(eq(users.id, negocioId), eq(users.ownerId, negocioId)))
          : // El dueño solo ve a sus vendedores.
            and(eq(users.ownerId, negocioId), eq(users.role, "trabajador")),
      )
      .orderBy(asc(users.role), asc(users.name));

    return ok(
      lista.map((t) => ({ ...t, createdAt: t.createdAt.toISOString() })),
    );
  });
}

export async function POST(request: Request) {
  return withJefe(async (user, negocioId) => {
    const body = await request.json();
    const name = str(body.name);
    const password = str(body.password);

    if (!name) return fail("Escribe el nombre del trabajador.");
    if (password.length < 4) {
      return fail("La contraseña debe tener al menos 4 caracteres.");
    }

    const repetido = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.name, name))
      .limit(1);
    if (repetido.length > 0) {
      return fail("Ya existe alguien con ese nombre. Usa otro.", 409);
    }

    const [jefe] = await db
      .select()
      .from(users)
      .where(eq(users.id, negocioId))
      .limit(1);

    const [creado] = await db
      .insert(users)
      .values({
        name,
        businessName: jefe?.businessName ?? user.businessName,
        currency: jefe?.currency ?? user.currency,
        passwordHash: hashPassword(password),
        role: "trabajador",
        ownerId: negocioId,
        active: true,
      })
      .returning({
        id: users.id,
        name: users.name,
        role: users.role,
        active: users.active,
        createdAt: users.createdAt,
      });

    await registrar({
      user,
      negocioId,
      accion: "trabajador_creado",
      detalle: `Creó la cuenta de ${name}`,
      entidad: "vendedor",
      entidadId: creado.id,
    });

    return ok({ ...creado, createdAt: creado.createdAt.toISOString() }, 201);
  });
}
