/**
 * CÓDIGOS QR PARA TRANSFERMÓVIL (Cuba)
 * ====================================
 * Transfermóvil no lee texto suelto: espera una cadena con un formato
 * exacto. Para una transferencia entre tarjetas es:
 *
 *     TRANSFERMOVIL_ETECSA,TRANSFERENCIA,<tarjeta 16 dígitos>,<móvil 8 dígitos>
 *
 * Al escanearlo, la aplicación rellena sola:
 *   - "Tarjeta o Cuenta del destinatario"  → el número de la tarjeta
 *   - "Móvil a confirmar"                  → el teléfono asociado
 *
 * IMPORTANTE: este tipo de código NO lleva el importe dentro. El cliente
 * siempre teclea la cantidad en su teléfono. Por eso en pantalla se le
 * muestra el importe bien grande, para que no se equivoque.
 */

/** Deja solo los números de un texto. */
export function soloDigitos(texto: string): string {
  return (texto ?? "").replace(/\D/g, "");
}

/**
 * Normaliza un móvil cubano a los 8 dígitos que espera Transfermóvil.
 * Acepta que venga escrito como "+53 5312 3456", "5353123456" o "53123456".
 */
export function movilCubano(texto: string | null | undefined): string {
  let d = soloDigitos(texto ?? "");
  if (d.length === 10 && d.startsWith("53")) d = d.slice(2); // quita el +53
  if (d.length === 11 && d.startsWith("053")) d = d.slice(3);
  return d;
}

export function tarjetaValida(numero: string): boolean {
  return soloDigitos(numero).length === 16;
}

export function movilValido(telefono: string | null | undefined): boolean {
  const m = movilCubano(telefono);
  return m.length === 8 && m.startsWith("5");
}

export type RevisionQr = {
  ok: boolean;
  cadena: string | null;
  problemas: string[];
};

/**
 * Construye la cadena del QR y avisa de lo que impide que funcione.
 */
export function construirQrTransfermovil(
  numeroTarjeta: string,
  telefono: string | null | undefined,
): RevisionQr {
  const tarjeta = soloDigitos(numeroTarjeta);
  const movil = movilCubano(telefono);
  const problemas: string[] = [];

  if (tarjeta.length !== 16) {
    problemas.push(
      `El número de la tarjeta debe tener 16 dígitos (tiene ${tarjeta.length}).`,
    );
  }
  if (!movil) {
    problemas.push(
      "Falta el teléfono móvil asociado a la tarjeta. Transfermóvil lo necesita para el «Móvil a confirmar».",
    );
  } else if (movil.length !== 8) {
    problemas.push(
      `El móvil debe tener 8 dígitos, sin el +53 (tiene ${movil.length}).`,
    );
  } else if (!movil.startsWith("5")) {
    problemas.push("Los móviles cubanos empiezan por 5.");
  }

  if (problemas.length > 0) return { ok: false, cadena: null, problemas };

  return {
    ok: true,
    cadena: `TRANSFERMOVIL_ETECSA,TRANSFERENCIA,${tarjeta},${movil}`,
    problemas: [],
  };
}

/** Agrupa el número de 4 en 4 para leerlo mejor: 9204 1298 1234 5678 */
export function agruparTarjeta(numero: string): string {
  return soloDigitos(numero).replace(/(.{4})/g, "$1 ").trim();
}
