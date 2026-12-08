import { sql } from "drizzle-orm";
import { db } from "@/db";
import { hashPassword } from "@/lib/password";

/**
 * Crea las tablas la primera vez que se abre la aplicación.
 * Es idempotente: si ya existen, no hace nada.
 *
 * Gracias a esto el usuario no tiene que ejecutar ningún comando de
 * migración: abre el programa y ya está todo listo.
 */

const DDL = [
  `CREATE TABLE IF NOT EXISTS users (
    id serial PRIMARY KEY,
    name varchar(120) NOT NULL DEFAULT 'Propietario',
    business_name varchar(160) NOT NULL DEFAULT 'Mi Almacén',
    currency varchar(8) NOT NULL DEFAULT 'CUP',
    password_hash text,
    role varchar(20) NOT NULL DEFAULT 'jefe',
    owner_id integer,
    active boolean NOT NULL DEFAULT true,
    catalog_enabled boolean NOT NULL DEFAULT false,
    catalog_show_stock boolean NOT NULL DEFAULT false,
    catalog_phone varchar(40),
    catalog_message text,
    tunnel_token text,
    tunnel_domain varchar(160),
    branch_key text,
    logo_image text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,

  // Cada aparato que entra tiene su propia llave
  `CREATE TABLE IF NOT EXISTS device_sessions (
    token varchar(96) PRIMARY KEY,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device varchar(160) NOT NULL DEFAULT 'Aparato',
    created_at timestamptz NOT NULL DEFAULT now(),
    last_seen timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS device_sessions_user_idx ON device_sessions (user_id)`,

  // Tarjetas para cobrar por transferencia
  `CREATE TABLE IF NOT EXISTS cards (
    id serial PRIMARY KEY,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    label varchar(80) NOT NULL DEFAULT 'Mi tarjeta',
    holder varchar(160),
    number varchar(40) NOT NULL,
    bank varchar(80),
    phone varchar(40),
    is_default boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS cards_user_idx ON cards (user_id)`,

  `CREATE TABLE IF NOT EXISTS categories (
    id serial PRIMARY KEY,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name varchar(120) NOT NULL,
    description text,
    color varchar(20) NOT NULL DEFAULT 'emerald',
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS categories_user_name_idx ON categories (user_id, name)`,

  `CREATE TABLE IF NOT EXISTS suppliers (
    id serial PRIMARY KEY,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name varchar(160) NOT NULL,
    contact_name varchar(160),
    phone varchar(60),
    email varchar(160),
    address text,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS suppliers_user_idx ON suppliers (user_id)`,

  `CREATE TABLE IF NOT EXISTS products (
    id serial PRIMARY KEY,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sku varchar(60) NOT NULL,
    name varchar(200) NOT NULL,
    description text,
    category_id integer REFERENCES categories(id) ON DELETE SET NULL,
    supplier_id integer REFERENCES suppliers(id) ON DELETE SET NULL,
    unit varchar(30) NOT NULL DEFAULT 'pieza',
    cost_cents integer NOT NULL DEFAULT 0,
    price_cents integer NOT NULL DEFAULT 0,
    stock integer NOT NULL DEFAULT 0,
    min_stock integer NOT NULL DEFAULT 0,
    location varchar(80),
    image text,
    active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS products_user_sku_idx ON products (user_id, sku)`,
  `CREATE INDEX IF NOT EXISTS products_user_idx ON products (user_id)`,

  `CREATE TABLE IF NOT EXISTS sales (
    id serial PRIMARY KEY,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    folio varchar(30) NOT NULL,
    customer_name varchar(160),
    payment_method varchar(30) NOT NULL DEFAULT 'efectivo',
    subtotal_cents integer NOT NULL DEFAULT 0,
    discount_cents integer NOT NULL DEFAULT 0,
    surcharge_percent integer NOT NULL DEFAULT 0,
    surcharge_cents integer NOT NULL DEFAULT 0,
    total_cents integer NOT NULL DEFAULT 0,
    cost_cents integer NOT NULL DEFAULT 0,
    profit_cents integer NOT NULL DEFAULT 0,
    note text,
    seller_id integer,
    seller_name varchar(120),
    sold_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS sales_user_sold_idx ON sales (user_id, sold_at)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS sales_user_folio_idx ON sales (user_id, folio)`,

  `CREATE TABLE IF NOT EXISTS sale_items (
    id serial PRIMARY KEY,
    sale_id integer NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id integer REFERENCES products(id) ON DELETE SET NULL,
    product_name varchar(200) NOT NULL,
    sku varchar(60) NOT NULL DEFAULT '',
    quantity integer NOT NULL DEFAULT 1,
    unit_price_cents integer NOT NULL DEFAULT 0,
    unit_cost_cents integer NOT NULL DEFAULT 0,
    line_total_cents integer NOT NULL DEFAULT 0,
    line_cost_cents integer NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS sale_items_sale_idx ON sale_items (sale_id)`,

  `CREATE TABLE IF NOT EXISTS stock_movements (
    id serial PRIMARY KEY,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id integer REFERENCES products(id) ON DELETE SET NULL,
    product_name varchar(200) NOT NULL DEFAULT '',
    type varchar(20) NOT NULL DEFAULT 'entrada',
    quantity integer NOT NULL DEFAULT 0,
    unit_cost_cents integer NOT NULL DEFAULT 0,
    reference varchar(120),
    note text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS stock_movements_user_idx ON stock_movements (user_id, created_at)`,

  // Registro de actividad: quién hizo qué y cuándo
  `CREATE TABLE IF NOT EXISTS audit_log (
    id serial PRIMARY KEY,
    business_id integer,
    user_id integer,
    user_name varchar(120) NOT NULL DEFAULT '',
    user_role varchar(20) NOT NULL DEFAULT '',
    action varchar(40) NOT NULL,
    entity varchar(40),
    entity_id varchar(60),
    description text NOT NULL DEFAULT '',
    amount_cents integer,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS audit_log_fecha_idx ON audit_log (created_at)`,

  /*
   * Solo puede existir UN jefe y UN admin. Antes esto se lograba insertando
   * con id fijo = 1, pero eso chocaba cuando ya existía otra cuenta.
   * Con estos índices, si dos peticiones simultáneas intentan crear al jefe,
   * la segunda simplemente no hace nada.
   */
  `CREATE UNIQUE INDEX IF NOT EXISTS users_un_solo_jefe ON users ((role)) WHERE role = 'jefe'`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_un_solo_admin ON users ((role)) WHERE role = 'admin'`,

  /*
   * PUESTA AL DÍA DE BASES ANTIGUAS
   * Estas líneas van AL FINAL, cuando todas las tablas ya existen.
   * Si se ejecutaran antes, en una instalación nueva fallarían porque
   * intentarían modificar tablas que todavía no se han creado.
   */
  `ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS role varchar(20) NOT NULL DEFAULT 'jefe'`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS owner_id integer`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS catalog_enabled boolean NOT NULL DEFAULT false`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS catalog_show_stock boolean NOT NULL DEFAULT false`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS catalog_phone varchar(40)`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS catalog_message text`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS tunnel_token text`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS tunnel_domain varchar(160)`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS branch_key text`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS logo_image text`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS image text`,
  `ALTER TABLE users DROP COLUMN IF EXISTS unlocked_until`,
  `ALTER TABLE sales ADD COLUMN IF NOT EXISTS seller_id integer`,
  `ALTER TABLE sales ADD COLUMN IF NOT EXISTS seller_name varchar(120)`,
  `ALTER TABLE sales ADD COLUMN IF NOT EXISTS surcharge_percent integer NOT NULL DEFAULT 0`,
  `ALTER TABLE sales ADD COLUMN IF NOT EXISTS surcharge_cents integer NOT NULL DEFAULT 0`,
  `DROP TABLE IF EXISTS sessions`,
];

let ready: Promise<void> | null = null;

/** Datos de la cuenta de supervisión que viene de fábrica. */
export const ADMIN_USUARIO = "admin";
export const ADMIN_CLAVE_INICIAL = "admin123";

/**
 * Crea la cuenta "admin" si todavía no existe.
 * Es la cuenta que revisa el registro de actividad de todo el sistema.
 */
async function crearAdmin(): Promise<void> {
  const existe = await db.execute(
    sql`select 1 from users where role = 'admin' limit 1`,
  );
  if ((existe.rows ?? []).length > 0) return;

  await db.execute(sql`
    insert into users (name, business_name, currency, password_hash, role, active)
    values (${ADMIN_USUARIO}, 'Supervisión', 'CUP',
            ${hashPassword(ADMIN_CLAVE_INICIAL)}, 'admin', true)
  `);
  console.log(
    `[almacén] cuenta de supervisión creada · usuario "${ADMIN_USUARIO}" · contraseña "${ADMIN_CLAVE_INICIAL}"`,
  );
}

async function run(): Promise<void> {
  for (const statement of DDL) {
    await db.execute(sql.raw(statement));
  }
  await crearAdmin();
  await publicarClaveSucursal();
}

/**
 * Deja la clave de sucursales a mano del filtro de internet.
 * Se guarda en el proceso porque ese filtro no puede consultar la base.
 */
export async function publicarClaveSucursal(): Promise<void> {
  try {
    const fila = await db.execute(
      sql`select branch_key from users where role = 'jefe' limit 1`,
    );
    const clave = (fila.rows?.[0] as { branch_key?: string | null })?.branch_key;
    if (clave) process.env.ALMACEN_CLAVE_SUCURSAL = clave;
    else delete process.env.ALMACEN_CLAVE_SUCURSAL;
  } catch {
    /* si falla, las sucursales simplemente no entran */
  }
}

/** Se asegura de que las tablas existan. Solo trabaja la primera vez. */
export async function ensureSchema(): Promise<void> {
  if (!ready) {
    ready = run().catch((error) => {
      ready = null;
      throw error;
    });
  }
  await ready;
}
