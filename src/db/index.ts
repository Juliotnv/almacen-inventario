import path from "node:path";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { direccionActual } from "@/db/conexion";

/**
 * CONEXIÓN A LA BASE DE DATOS
 * ===========================
 * La aplicación puede guardar la información de dos maneras:
 *
 * 1) BASE INCLUIDA (PGlite) — modo por defecto.
 *    No hay que instalar nada. Los datos se guardan en una carpeta
 *    dentro de la propia aplicación. Es lo que usa la versión de
 *    escritorio para Windows: "llegar e instalar".
 *
 * 2) POSTGRESQL EXTERNO — solo si defines DATABASE_URL.
 *    Útil para negocios con varias computadoras o servidores.
 */

/**
 * Dirección de la base compartida (si el dueño la configuró).
 * Si no hay ninguna, se usa la base incluida en esta computadora.
 */
const databaseUrl = direccionActual();
export const usingEmbeddedDatabase = !databaseUrl;

/** Carpeta donde PGlite guarda los datos del negocio. */
export function embeddedDataDir(): string {
  return (
    process.env.ALMACEN_DATA_DIR?.trim() ||
    path.join(process.cwd(), "datos-almacen")
  );
}

/**
 * El objeto `process` de Node es único en todo el programa, incluso cuando
 * el compilador genera varios paquetes de código. `globalThis` NO sirve aquí:
 * cada paquete recibe el suyo y se abrirían dos bases distintas.
 */
type ProcessCache = NodeJS.Process & {
  __almacenDb?: NodePgDatabase;
  __almacenPglite?: { close: () => Promise<void> };
};

const cache = process as ProcessCache;

function createDatabase(): NodePgDatabase {
  if (databaseUrl) {
    // ---- PostgreSQL externo ----
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pool } = require("pg") as typeof import("pg");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { drizzle } = require("drizzle-orm/node-postgres");
    const pool = new Pool({ connectionString: databaseUrl });
    return drizzle(pool) as NodePgDatabase;
  }

  // ---- Base incluida (PGlite) ----
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PGlite } = require("@electric-sql/pglite") as typeof import("@electric-sql/pglite");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { drizzle } = require("drizzle-orm/pglite");

  const dir = embeddedDataDir();
  const client = new PGlite(dir);
  cache.__almacenPglite = client;
  console.log(`[almacén] base de datos incluida en: ${dir} (pid ${process.pid})`);

  return drizzle(client) as unknown as NodePgDatabase;
}

/**
 * IMPORTANTE: la instancia se guarda SIEMPRE en el ámbito global, también en
 * producción. La base incluida (PGlite) abre la carpeta de datos en exclusiva;
 * si se crearan dos instancias, cada una vería información distinta y el
 * sistema perdería ventas. Con esta caché siempre hay una sola.
 */
export const db: NodePgDatabase = cache.__almacenDb ?? createDatabase();

cache.__almacenDb = db;
