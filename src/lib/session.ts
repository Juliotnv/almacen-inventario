import { redirect } from "next/navigation";
import { getInstalledOwner, getSessionUser } from "@/lib/auth";
import type { User } from "@/db/schema";

/**
 * QUIÉN PUEDE VER QUÉ
 * ===================
 *  - jefe        → todo el negocio.
 *  - trabajador  → solo registrar y consultar ventas.
 */

/** El admin supervisa: puede ver todo lo que ve el jefe, y además la Actividad. */
export function esAdmin(user: User): boolean {
  return user.role === "admin";
}

export function esJefe(user: User): boolean {
  return user.role === "jefe" || user.role === "admin";
}

/** El almacén siempre pertenece al jefe: los trabajadores comparten el suyo. */
export function negocioDe(user: User): number {
  return user.role === "jefe" ? user.id : (user.ownerId ?? user.id);
}

/** Solo la cuenta de supervisión. */
export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (!esAdmin(user)) redirect("/dashboard");
  return user;
}

/** Cualquier persona con sesión abierta (jefe o trabajador). */
export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (user) return user;

  const installed = await getInstalledOwner();
  redirect(installed ? "/entrar" : "/bienvenida");
}

/** Solo el jefe. Un trabajador que intente entrar va a su pantalla de ventas. */
export async function requireJefe(): Promise<User> {
  const user = await requireUser();
  if (!esJefe(user)) redirect("/ventas/nueva");
  return user;
}

/**
 * Devuelve al usuario y el número de negocio al que pertenece.
 * Útil en las páginas que sirven para ambos roles.
 */
export async function requireUserYNegocio(): Promise<{
  user: User;
  negocioId: number;
}> {
  const user = await requireUser();
  return { user, negocioId: negocioDe(user) };
}

/** Compatibilidad con el código anterior: páginas exclusivas del jefe. */
export const requireOwner = requireJefe;
