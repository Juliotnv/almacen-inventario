import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { deviceSessions, users } from "@/db/schema";
import { bool, fail, ok, str, withJefe } from "@/lib/api";
import { hashPassword } from "@/lib/auth";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Ctx) {
  return withJefe(async (user, negocioId) => {
    const { id } = await params;
    const personaId = Number(id);
    const body = await request.json();
    const esSupervision = user.role === "admin";

    const [persona] = await db
      .select()
      .from(users)
      .where(eq(users.id, personaId))
      .limit(1);
    if (!persona) return fail("Persona no encontrada.", 404);

    // Nadie puede tocar la cuenta de supervisión desde aquí.
    if (persona.role === "admin") {
      return fail("Esta cuenta no se puede modificar desde aquí.", 403);
    }

    /*
     * Quién puede tocar a quién:
     *  - Supervisión: al dueño y a los vendedores de este negocio.
     *  - Dueño: solo a sus vendedores (no a sí mismo desde aquí).
     */
    const esDeEsteNegocio =
      persona.id === negocioId || persona.ownerId === negocioId;
    const permitido = esSupervision
      ? esDeEsteNegocio
      : persona.role === "trabajador" && persona.ownerId === negocioId;

    if (!permitido) {
      return fail("No puedes modificar esta cuenta.", 403);
    }

    const cambios: Record<string, unknown> = {};

    const name = str(body.name);
    if (name && name !== persona.name) {
      const repetido = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.name, name))
        .limit(1);
      if (repetido.length > 0 && repetido[0].id !== personaId) {
        return fail("Ya existe alguien con ese nombre. Usa otro.", 409);
      }
      cambios.name = name;
    }

    if (body.active !== undefined) {
      // Al dueño nunca se le quita el acceso: se quedaría sin sistema.
      if (persona.role === "jefe") {
        return fail("No se puede quitar el acceso al dueño del negocio.", 400);
      }
      cambios.active = bool(body.active, true);
      if (cambios.active === false) {
        await db
          .delete(deviceSessions)
          .where(eq(deviceSessions.userId, personaId));
      }
    }

    const password = str(body.password);
    if (password) {
      if (password.length < 4) {
        return fail("La contraseña debe tener al menos 4 caracteres.");
      }
      cambios.passwordHash = hashPassword(password);
      // Al cambiar la contraseña se cierran sus sesiones abiertas.
      await db.delete(deviceSessions).where(eq(deviceSessions.userId, personaId));
    }

    if (Object.keys(cambios).length === 0) {
      return fail("No hay cambios que guardar.");
    }

    const [actualizado] = await db
      .update(users)
      .set(cambios)
      .where(eq(users.id, personaId))
      .returning({
        id: users.id,
        name: users.name,
        role: users.role,
        active: users.active,
        createdAt: users.createdAt,
      });

    const queCambio: string[] = [];
    if (cambios.name) queCambio.push(`nombre: ${persona.name} → ${cambios.name}`);
    if (cambios.active !== undefined) {
      queCambio.push(cambios.active ? "le dio acceso" : "le quitó el acceso");
    }
    if (cambios.passwordHash) queCambio.push("le cambió la contraseña");

    const quienEs = persona.role === "jefe" ? "el dueño" : "el vendedor";

    await registrar({
      user,
      negocioId,
      accion: cambios.passwordHash ? "contrasena_cambiada" : "trabajador_editado",
      detalle: `${persona.name} (${quienEs}): ${queCambio.join(" · ")}`,
      entidad: persona.role === "jefe" ? "dueño" : "vendedor",
      entidadId: personaId,
    });

    return ok({ ...actualizado, createdAt: actualizado.createdAt.toISOString() });
  });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  return withJefe(async (user, negocioId) => {
    const { id } = await params;
    const personaId = Number(id);

    const [persona] = await db
      .select()
      .from(users)
      .where(eq(users.id, personaId))
      .limit(1);
    if (!persona) return fail("Persona no encontrada.", 404);

    // El dueño y la supervisión no se borran: el negocio quedaría sin acceso.
    if (persona.role !== "trabajador") {
      return fail("Esta cuenta no se puede eliminar.", 403);
    }

    const [borrado] = await db
      .delete(users)
      .where(and(eq(users.id, personaId), eq(users.ownerId, negocioId)))
      .returning({ id: users.id });

    if (!borrado) return fail("Trabajador no encontrado.", 404);

    await registrar({
      user,
      negocioId,
      accion: "trabajador_borrado",
      detalle: `Borró la cuenta de ${persona.name}`,
      entidad: "vendedor",
      entidadId: borrado.id,
    });

    return ok({ id: borrado.id });
  });
}
