import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, getInstalledOwner, verifyPassword } from "@/lib/auth";
import { fail, ok, str } from "@/lib/api";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

/**
 * ENTRADA AL SISTEMA
 * ==================
 * Siempre hay que escribir USUARIO y CONTRASEÑA. No se muestra ninguna
 * lista de personas, así nadie puede enterarse de qué cuentas existen
 * (incluida la de supervisión).
 *
 * El "usuario" es el nombre de la persona. Se comparan sin distinguir
 * mayúsculas ni acentos, porque nadie debería quedarse fuera por escribir
 * "maria" en vez de "María".
 */

/** Quita acentos y pasa a minúsculas, para comparar nombres con holgura. */
function normalizar(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export async function POST(request: Request) {
  try {
    const jefe = await getInstalledOwner();
    if (!jefe) return fail("Todavía no configuras el sistema.", 404);

    const body = await request.json();
    const usuario = normalizar(str(body.usuario));
    const password = str(body.password);

    if (!usuario) return fail("Escribe tu usuario.");
    if (!password) return fail("Escribe tu contraseña.");

    // La misma normalización, pero hecha por la base de datos.
    const [persona] = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.active, true),
          sql`lower(translate(${users.name},
                'áéíóúüñÁÉÍÓÚÜÑàèìòùÀÈÌÒÙâêîôûÂÊÎÔÛ',
                'aeiuunAEIOUUNaeiouAEIOUaeiouAEIOU')) = ${usuario}`,
        ),
      )
      .limit(1);

    /*
     * Mismo mensaje si el usuario no existe o si la contraseña está mal.
     * Así nadie puede averiguar qué cuentas hay probando nombres.
     */
    const errorGenerico = "Usuario o contraseña incorrectos.";

    if (!persona) return fail(errorGenerico, 401);

    // Recuperación local: si al dueño le borraron la contraseña por fuera.
    if (persona.role === "jefe" && !persona.passwordHash) {
      await createSession(persona.id);
      return ok({ ok: true, name: persona.name, role: persona.role, needsPassword: true });
    }

    if (!verifyPassword(password, persona.passwordHash)) {
      return fail(errorGenerico, 401);
    }

    // La supervisión entra con sesión temporal, que no queda guardada.
    await createSession(persona.id, { temporal: persona.role === "admin" });

    await registrar({
      user: persona,
      negocioId: persona.role === "jefe" ? persona.id : (persona.ownerId ?? null),
      accion: "entrar",
      detalle: `Entró como ${
        persona.role === "jefe"
          ? "dueño"
          : persona.role === "admin"
            ? "supervisión"
            : "vendedor"
      }`,
    });

    return ok({ ok: true, name: persona.name, role: persona.role });
  } catch (error) {
    console.error("[login]", error);
    return fail("No se pudo entrar. Intenta de nuevo.", 500);
  }
}
