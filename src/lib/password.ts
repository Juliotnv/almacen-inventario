import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/**
 * Cifrado de contraseñas.
 * Está en su propio archivo para que lo puedan usar tanto el arranque de la
 * base de datos como el control de acceso, sin que se llamen entre sí.
 */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string | null): boolean {
  if (!stored) return false;
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(key, "hex");
  if (keyBuffer.length !== derived.length) return false;
  return timingSafeEqual(derived, keyBuffer);
}
