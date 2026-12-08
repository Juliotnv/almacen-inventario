import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { fail, ok, str, withJefe } from "@/lib/api";
import { registrar } from "@/lib/auditoria";
import {
  conectorInstalado,
  detenerTunel,
  estadoTunel,
  iniciarTunel,
} from "@/lib/tunel";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function puertoActual(request: Request): number {
  const puerto = new URL(request.url).port || process.env.PORT || "3000";
  return Number(puerto) || 3000;
}

/** Estado actual de la publicación. */
export async function GET() {
  return withJefe(async (_user, negocioId) => {
    const [negocio] = await db
      .select({
        tunnelToken: users.tunnelToken,
        tunnelDomain: users.tunnelDomain,
      })
      .from(users)
      .where(eq(users.id, negocioId))
      .limit(1);

    return ok({
      ...estadoTunel(),
      conectorListo: conectorInstalado(),
      tieneDireccionFija: Boolean(negocio?.tunnelToken),
      dominioFijo: negocio?.tunnelDomain ?? null,
    });
  });
}

/** Enciende la publicación. */
export async function POST(request: Request) {
  return withJefe(async (user, negocioId) => {
    const [negocio] = await db
      .select({
        tunnelToken: users.tunnelToken,
        tunnelDomain: users.tunnelDomain,
        catalogEnabled: users.catalogEnabled,
      })
      .from(users)
      .where(eq(users.id, negocioId))
      .limit(1);

    if (!negocio?.catalogEnabled) {
      return fail(
        "Primero enciende el catálogo, arriba en esta misma pantalla.",
        400,
      );
    }

    const estado = await iniciarTunel({
      puerto: puertoActual(request),
      token: negocio.tunnelToken,
      dominioFijo: negocio.tunnelDomain,
    });

    if (!estado.url) {
      return fail(estado.error ?? "No se pudo publicar. Intenta de nuevo.", 500);
    }

    await registrar({
      user,
      negocioId,
      accion: "ajustes_cambiados",
      detalle: `Publicó el catálogo en internet (${estado.url})`,
    });

    return ok(estado);
  });
}

/** Guarda o borra los datos de la dirección fija. */
export async function PATCH(request: Request) {
  return withJefe(async (user, negocioId) => {
    const body = await request.json();
    const token = str(body.token);
    const dominio = str(body.dominio)
      .replace(/^https?:\/\//, "")
      .replace(/\/+$/, "");

    if (token && !dominio) {
      return fail("Escribe también la dirección, por ejemplo catalogo.tunegocio.com");
    }
    if (dominio && !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(dominio)) {
      return fail("Esa dirección no parece válida. Ejemplo: catalogo.tunegocio.com");
    }

    await db
      .update(users)
      .set({
        tunnelToken: token || null,
        tunnelDomain: dominio || null,
      })
      .where(eq(users.id, negocioId));

    await registrar({
      user,
      negocioId,
      accion: "ajustes_cambiados",
      detalle: token
        ? `Configuró la dirección fija ${dominio}`
        : "Quitó la dirección fija",
    });

    return ok({ tieneDireccionFija: Boolean(token), dominioFijo: dominio || null });
  });
}

/** Apaga la publicación. */
export async function DELETE() {
  return withJefe(async (user, negocioId) => {
    detenerTunel();
    await registrar({
      user,
      negocioId,
      accion: "ajustes_cambiados",
      detalle: "Quitó el catálogo de internet",
    });
    return ok(estadoTunel());
  });
}
