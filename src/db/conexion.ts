import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * DÓNDE SE GUARDAN LOS DATOS
 * ==========================
 * El Almacén puede trabajar de dos formas:
 *
 *  1) SOLO ESTA COMPUTADORA (por defecto)
 *     Base incluida. No hay que instalar nada. Cada computadora tiene
 *     sus propios datos, separados.
 *
 *  2) COMPARTIDA ENTRE SUCURSALES
 *     Todas las computadoras se conectan a la MISMA base de datos, que
 *     vive en internet o en un servidor. Así la sucursal 1, la 2 y la 3
 *     ven los mismos productos, ventas y existencias.
 *
 * La dirección de la base compartida se guarda en un archivo, para que el
 * dueño pueda configurarla desde la pantalla sin tocar variables del
 * sistema.
 */

export type ModoDatos = "local" | "compartida";

type Config = { databaseUrl?: string };

/** Carpeta de datos de esta instalación. */
export function carpetaDatos(): string {
  const dir =
    process.env.ALMACEN_DATA_DIR?.trim() ||
    path.join(os.homedir(), ".almacen", "datos");
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch {
    /* si no se puede crear, se usa igual */
  }
  return dir;
}

function rutaConfig(): string {
  return path.join(carpetaDatos(), "conexion.json");
}

/** Lee la dirección de la base compartida, si está configurada. */
export function leerConexionGuardada(): string | null {
  try {
    const ruta = rutaConfig();
    if (!fs.existsSync(ruta)) return null;
    const datos = JSON.parse(fs.readFileSync(ruta, "utf8")) as Config;
    const url = datos.databaseUrl?.trim();
    return url ? url : null;
  } catch {
    return null;
  }
}

/** Guarda (o borra) la dirección de la base compartida. */
export function guardarConexion(url: string | null): void {
  const ruta = rutaConfig();
  if (!url) {
    try {
      if (fs.existsSync(ruta)) fs.unlinkSync(ruta);
    } catch {
      /* nada */
    }
    return;
  }
  fs.writeFileSync(ruta, JSON.stringify({ databaseUrl: url }, null, 2), "utf8");
}

/**
 * Dirección que se debe usar ahora mismo.
 * Orden: variable del sistema → archivo guardado → ninguna (base local).
 */
export function direccionActual(): string | null {
  const forzarLocal =
    process.env.ALMACEN_DB?.trim().toLowerCase() === "incluida" &&
    !leerConexionGuardada();
  if (forzarLocal) return null;

  const delSistema = process.env.DATABASE_URL?.trim();
  if (delSistema) return delSistema;

  return leerConexionGuardada();
}

/** Comprueba que la dirección tenga la forma correcta. */
export function revisarDireccion(url: string): { ok: boolean; error?: string } {
  const limpia = url.trim();
  if (!limpia) return { ok: false, error: "Escribe la dirección de la base de datos." };

  if (!/^postgres(ql)?:\/\//i.test(limpia)) {
    return {
      ok: false,
      error:
        "La dirección debe empezar por postgresql:// — cópiala tal cual te la dio tu proveedor.",
    };
  }
  try {
    const u = new URL(limpia);
    if (!u.hostname) return { ok: false, error: "Falta el servidor en la dirección." };
    if (!u.pathname || u.pathname === "/") {
      return { ok: false, error: "Falta el nombre de la base de datos al final." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Esa dirección no se entiende. Revísala." };
  }
}

/** Oculta la contraseña para poder mostrar la dirección en pantalla. */
export function ocultarClave(url: string): string {
  try {
    const u = new URL(url);
    if (u.password) u.password = "••••••";
    return u.toString();
  } catch {
    return url;
  }
}
