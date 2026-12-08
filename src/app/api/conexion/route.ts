import { Pool } from "pg";
import { usingEmbeddedDatabase, embeddedDataDir } from "@/db";
import {
  direccionActual,
  guardarConexion,
  leerConexionGuardada,
  ocultarClave,
  revisarDireccion,
} from "@/db/conexion";
import { fail, ok, str, withJefe } from "@/lib/api";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Cómo está guardando los datos esta computadora ahora mismo. */
export async function GET() {
  return withJefe(async () => {
    const url = direccionActual();
    return ok({
      modo: usingEmbeddedDatabase ? "local" : "compartida",
      direccion: url ? ocultarClave(url) : null,
      vieneDelSistema: Boolean(
        process.env.DATABASE_URL?.trim() && !leerConexionGuardada(),
      ),
      carpetaLocal: usingEmbeddedDatabase ? embeddedDataDir() : null,
    });
  });
}

/** Prueba una dirección sin guardarla, para avisar antes de romper nada. */
export async function PUT(request: Request) {
  return withJefe(async () => {
    const body = await request.json();
    const url = str(body.direccion);

    const revision = revisarDireccion(url);
    if (!revision.ok) return fail(revision.error ?? "Dirección no válida.");

    const pool = new Pool({
      connectionString: url,
      connectionTimeoutMillis: 12000,
      max: 1,
    });

    try {
      const resultado = await pool.query(
        `select
           (select count(*)::int from information_schema.tables
             where table_schema = 'public' and table_name = 'users') as tiene_tablas`,
      );
      const tieneTablas = Number(resultado.rows[0]?.tiene_tablas ?? 0) > 0;

      let negocios = 0;
      let productos = 0;
      if (tieneTablas) {
        const datos = await pool.query(
          `select
             (select count(*)::int from users where role = 'jefe') as negocios,
             (select count(*)::int from products) as productos`,
        );
        negocios = Number(datos.rows[0]?.negocios ?? 0);
        productos = Number(datos.rows[0]?.productos ?? 0);
      }

      return ok({
        ok: true,
        yaConfigurada: tieneTablas && negocios > 0,
        productos,
        mensaje:
          tieneTablas && negocios > 0
            ? `Conectado. Esa base ya tiene un negocio con ${productos} producto(s): esta computadora los compartirá.`
            : "Conectado. La base está vacía: al entrar se configurará el negocio.",
      });
    } catch (error) {
      const detalle = error instanceof Error ? error.message : "error desconocido";
      let consejo = detalle;
      if (/ENOTFOUND|EAI_AGAIN/i.test(detalle)) {
        consejo = "No se encontró el servidor. Revisa la dirección y tu internet.";
      } else if (/password|authentication/i.test(detalle)) {
        consejo = "Usuario o contraseña incorrectos en la dirección.";
      } else if (/ETIMEDOUT|timeout/i.test(detalle)) {
        consejo =
          "El servidor no respondió. Puede estar apagado o bloqueado por un cortafuegos.";
      } else if (/does not exist/i.test(detalle)) {
        consejo = "Esa base de datos no existe en el servidor.";
      }
      return fail(`No se pudo conectar: ${consejo}`, 400);
    } finally {
      await pool.end().catch(() => {});
    }
  });
}

/** Guarda la dirección compartida (o vuelve a la base local). */
export async function PATCH(request: Request) {
  return withJefe(async (user, negocioId) => {
    const body = await request.json();
    const url = str(body.direccion);

    if (!url) {
      guardarConexion(null);
      await registrar({
        user,
        negocioId,
        accion: "ajustes_cambiados",
        detalle: "Volvió a usar la base de datos de esta computadora",
      });
      return ok({ modo: "local", reiniciar: true });
    }

    const revision = revisarDireccion(url);
    if (!revision.ok) return fail(revision.error ?? "Dirección no válida.");

    guardarConexion(url);
    await registrar({
      user,
      negocioId,
      accion: "ajustes_cambiados",
      detalle: "Conectó esta computadora a la base de datos compartida",
    });

    return ok({ modo: "compartida", reiniciar: true });
  });
}
