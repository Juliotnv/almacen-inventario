/**
 * Nombres y colores de cada acción del registro de actividad.
 *
 * Está separado de `auditoria.ts` a propósito: este archivo lo usa la
 * pantalla (el navegador) y no debe arrastrar el código de la base de datos.
 */

export type Accion =
  | "entrar"
  | "salir"
  | "venta_registrada"
  | "venta_cancelada"
  | "producto_creado"
  | "producto_editado"
  | "producto_borrado"
  | "movimiento_registrado"
  | "movimiento_revertido"
  | "categoria_creada"
  | "categoria_editada"
  | "categoria_borrada"
  | "proveedor_creado"
  | "proveedor_editado"
  | "proveedor_borrado"
  | "trabajador_creado"
  | "trabajador_editado"
  | "trabajador_borrado"
  | "tarjeta_creada"
  | "tarjeta_editada"
  | "tarjeta_borrada"
  | "ajustes_cambiados"
  | "contrasena_cambiada"
  | "negocio_creado"
  | "datos_borrados";

/** Cómo se muestra cada acción en pantalla. */
export const ACCIONES: Record<
  string,
  { texto: string; icono: string; tono: "verde" | "rojo" | "ambar" | "azul" | "gris" }
> = {
  entrar: { texto: "Entró al sistema", icono: "→", tono: "gris" },
  salir: { texto: "Cerró sesión", icono: "←", tono: "gris" },
  venta_registrada: { texto: "Registró una venta", icono: "🧾", tono: "verde" },
  venta_cancelada: { texto: "Canceló una venta", icono: "⚠️", tono: "rojo" },
  producto_creado: { texto: "Creó un producto", icono: "📦", tono: "azul" },
  producto_editado: { texto: "Editó un producto", icono: "✏️", tono: "ambar" },
  producto_borrado: { texto: "Borró un producto", icono: "🗑️", tono: "rojo" },
  movimiento_registrado: { texto: "Movió inventario", icono: "🔄", tono: "azul" },
  movimiento_revertido: { texto: "Revirtió un movimiento", icono: "↩️", tono: "rojo" },
  categoria_creada: { texto: "Creó una categoría", icono: "🏷️", tono: "azul" },
  categoria_editada: { texto: "Editó una categoría", icono: "✏️", tono: "ambar" },
  categoria_borrada: { texto: "Borró una categoría", icono: "🗑️", tono: "rojo" },
  proveedor_creado: { texto: "Creó un proveedor", icono: "🚚", tono: "azul" },
  proveedor_editado: { texto: "Editó un proveedor", icono: "✏️", tono: "ambar" },
  proveedor_borrado: { texto: "Borró un proveedor", icono: "🗑️", tono: "rojo" },
  trabajador_creado: { texto: "Creó un vendedor", icono: "👤", tono: "azul" },
  trabajador_editado: { texto: "Editó un vendedor", icono: "✏️", tono: "ambar" },
  trabajador_borrado: { texto: "Borró un vendedor", icono: "🗑️", tono: "rojo" },
  tarjeta_creada: { texto: "Agregó una tarjeta", icono: "💳", tono: "azul" },
  tarjeta_editada: { texto: "Editó una tarjeta", icono: "✏️", tono: "ambar" },
  tarjeta_borrada: { texto: "Borró una tarjeta", icono: "🗑️", tono: "rojo" },
  ajustes_cambiados: { texto: "Cambió los ajustes", icono: "⚙️", tono: "ambar" },
  contrasena_cambiada: { texto: "Cambió una contraseña", icono: "🔑", tono: "ambar" },
  negocio_creado: { texto: "Configuró el negocio", icono: "🏬", tono: "verde" },
  datos_borrados: { texto: "Borró historial viejo", icono: "🧹", tono: "rojo" },
};

export function textoAccion(accion: string): string {
  return ACCIONES[accion]?.texto ?? accion;
}
