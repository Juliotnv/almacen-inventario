import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { carpetaDatos } from "@/db/conexion";

/**
 * FOTOS DE PRODUCTOS Y LOGO
 * =========================
 * Las imágenes se guardan como archivos junto a los datos del negocio, no
 * dentro de la base. Así la base se mantiene ligera y las sucursales solo
 * piden la foto cuando la necesitan.
 *
 * En la base solo queda el nombre del archivo, por ejemplo "a1b2c3.jpg".
 */

const TIPOS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

/** Tamaño máximo por foto: 4 MB. */
export const LIMITE_BYTES = 4 * 1024 * 1024;

export function carpetaImagenes(): string {
  const dir = path.join(carpetaDatos(), "imagenes");
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch {
    /* si no se puede crear, se avisará al guardar */
  }
  return dir;
}

/** Evita que alguien pida un archivo fuera de la carpeta de imágenes. */
export function rutaSegura(nombre: string): string | null {
  if (!nombre || nombre.includes("/") || nombre.includes("\\") || nombre.includes("..")) {
    return null;
  }
  const completa = path.join(carpetaImagenes(), nombre);
  if (!completa.startsWith(carpetaImagenes())) return null;
  return fs.existsSync(completa) ? completa : null;
}

export function tipoDeArchivo(nombre: string): string {
  const ext = path.extname(nombre).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "image/jpeg";
}

export type ResultadoGuardado =
  | { ok: true; nombre: string }
  | { ok: false; error: string };

/** Guarda una foto subida desde el navegador. */
export async function guardarImagen(archivo: File): Promise<ResultadoGuardado> {
  const extension = TIPOS[archivo.type];
  if (!extension) {
    return {
      ok: false,
      error: "Solo se aceptan fotos JPG, PNG, WEBP o GIF.",
    };
  }
  if (archivo.size > LIMITE_BYTES) {
    return {
      ok: false,
      error: `La foto pesa ${(archivo.size / 1024 / 1024).toFixed(1)} MB. El máximo son 4 MB.`,
    };
  }

  try {
    const bytes = Buffer.from(await archivo.arrayBuffer());
    const nombre = `${Date.now().toString(36)}-${randomBytes(5).toString("hex")}${extension}`;
    fs.writeFileSync(path.join(carpetaImagenes(), nombre), bytes);
    return { ok: true, nombre };
  } catch (error) {
    console.error("[imagenes]", error);
    return { ok: false, error: "No se pudo guardar la foto en esta computadora." };
  }
}

/** Borra una foto que ya no se usa. */
export function borrarImagen(nombre: string | null | undefined): void {
  if (!nombre) return;
  const ruta = rutaSegura(nombre);
  if (!ruta) return;
  try {
    fs.unlinkSync(ruta);
  } catch {
    /* si no se puede borrar, no es grave */
  }
}
