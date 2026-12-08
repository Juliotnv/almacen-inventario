/** Monedas disponibles en el sistema. */
export const CURRENCIES = [
  { code: "CUP", label: "Peso cubano (CUP)", locale: "es-CU" },
  { code: "MXN", label: "Peso mexicano (MXN)", locale: "es-MX" },
  { code: "USD", label: "Dólar (USD)", locale: "es-US" },
  { code: "COP", label: "Peso colombiano (COP)", locale: "es-CO" },
  { code: "ARS", label: "Peso argentino (ARS)", locale: "es-AR" },
  { code: "CLP", label: "Peso chileno (CLP)", locale: "es-CL" },
  { code: "PEN", label: "Sol peruano (PEN)", locale: "es-PE" },
  { code: "DOP", label: "Peso dominicano (DOP)", locale: "es-DO" },
  { code: "GTQ", label: "Quetzal (GTQ)", locale: "es-GT" },
  { code: "VES", label: "Bolívar (VES)", locale: "es-VE" },
  { code: "EUR", label: "Euro (EUR)", locale: "es-ES" },
] as const;

const LOCALE_BY_CURRENCY: Record<string, string> = Object.fromEntries(
  CURRENCIES.map((item) => [item.code, item.locale]),
);

function localeFor(currency: string): string {
  return LOCALE_BY_CURRENCY[currency] ?? "es-MX";
}

/**
 * Monedas que se usan SIN centavos.
 * En Cuba nadie cobra "10.50 pesos": los precios son números enteros.
 * Para estas monedas mostramos "100 CUP" en lugar de "$100.00".
 */
const SIN_CENTAVOS = new Set(["CUP", "CLP", "COP", "VES"]);

export function usaCentavos(currency: string): boolean {
  return !SIN_CENTAVOS.has(currency);
}

/** Cuánto vale "1" en la pantalla, en centavos internos. */
export function pasoMoneda(currency: string): number {
  return usaCentavos(currency) ? 0.01 : 1;
}

function formatoEntero(cents: number, currency: string): string {
  const valor = Math.round((cents ?? 0) / 100);
  const numero = new Intl.NumberFormat(localeFor(currency), {
    maximumFractionDigits: 0,
  }).format(valor);
  return `${numero} ${currency}`;
}

export function formatMoney(cents: number, currency = "MXN"): string {
  if (!usaCentavos(currency)) return formatoEntero(cents, currency);
  const value = (cents ?? 0) / 100;
  try {
    return new Intl.NumberFormat(localeFor(currency), {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `$${value.toFixed(2)}`;
  }
}

export function formatCompactMoney(cents: number, currency = "MXN"): string {
  const value = (cents ?? 0) / 100;
  if (!usaCentavos(currency)) {
    if (Math.abs(value) >= 10000) {
      return `${(value / 1000).toFixed(1).replace(".0", "")}k ${currency}`;
    }
    return formatoEntero(cents, currency);
  }
  if (Math.abs(value) >= 1000) {
    try {
      return new Intl.NumberFormat(localeFor(currency), {
        style: "currency",
        currency,
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(value);
    } catch {
      return `$${(value / 1000).toFixed(1)}k`;
    }
  }
  return formatMoney(cents, currency);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("es-MX").format(value ?? 0);
}

export function formatPercent(value: number): string {
  return `${(value ?? 0).toFixed(1)}%`;
}

/** Convierte un string tipo "12.50" a centavos (1250). */
export function toCents(input: unknown): number {
  if (typeof input === "number" && Number.isFinite(input)) {
    return Math.round(input * 100);
  }
  if (typeof input === "string") {
    const clean = input.replace(/[^0-9.,-]/g, "").replace(",", ".");
    const parsed = Number.parseFloat(clean);
    if (Number.isFinite(parsed)) return Math.round(parsed * 100);
  }
  return 0;
}

export function centsToInput(cents: number, currency = "MXN"): string {
  if (!usaCentavos(currency)) return String(Math.round((cents ?? 0) / 100));
  return ((cents ?? 0) / 100).toFixed(2);
}

export function formatDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function marginPercent(priceCents: number, costCents: number): number {
  if (!priceCents) return 0;
  return ((priceCents - costCents) / priceCents) * 100;
}
