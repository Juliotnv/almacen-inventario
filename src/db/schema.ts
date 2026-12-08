import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * Todos los importes monetarios se guardan en centavos (enteros) para evitar
 * errores de redondeo con punto flotante.
 */

/**
 * Perfil único del propietario del negocio.
 * La app se instala en la computadora del negocio y se protege con una
 * contraseña sencilla que el dueño elige la primera vez que abre el sistema.
 */
/**
 * PERSONAS QUE USAN EL SISTEMA
 * ----------------------------
 *  - "jefe": el dueño. Ve y controla todo el negocio.
 *  - "trabajador": solo registra ventas. No ve costos, ganancias ni reportes.
 *
 * Los trabajadores se cuelgan del jefe con `ownerId`, así todos comparten
 * el mismo almacén, los mismos productos y las mismas ventas.
 */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull().default("Propietario"),
  businessName: varchar("business_name", { length: 160 })
    .notNull()
    .default("Mi Almacén"),
  currency: varchar("currency", { length: 8 }).notNull().default("CUP"),
  passwordHash: text("password_hash"),
  role: varchar("role", { length: 20 }).notNull().default("jefe"),
  ownerId: integer("owner_id"),
  active: boolean("active").notNull().default(true),

  /**
   * CATÁLOGO PÚBLICO
   * Una página de solo lectura que puede ver cualquiera por internet, con
   * los productos y sus precios de venta. Viene APAGADO: el dueño decide
   * si quiere publicarlo y qué muestra.
   */
  catalogEnabled: boolean("catalog_enabled").notNull().default(false),
  catalogShowStock: boolean("catalog_show_stock").notNull().default(false),
  catalogPhone: varchar("catalog_phone", { length: 40 }),
  catalogMessage: text("catalog_message"),

  /**
   * DIRECCIÓN FIJA EN INTERNET (opcional)
   * Con una cuenta gratis de Cloudflare se obtiene un código que hace que
   * la dirección sea siempre la misma, en vez de cambiar cada vez.
   */
  tunnelToken: text("tunnel_token"),
  tunnelDomain: varchar("tunnel_domain", { length: 160 }),

  /**
   * ACCESO DE SUCURSALES
   * Clave secreta que permite a otras tiendas entrar al sistema completo
   * por internet. Sin ella, desde fuera solo se ve el catálogo.
   */
  branchKey: text("branch_key"),

  /** Logo del negocio (se muestra en el catálogo y en el menú). */
  logoImage: text("logo_image"),

  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * SESIÓN POR APARATO
 * ------------------
 * Cada teléfono, tablet o computadora que entra al sistema recibe su propia
 * llave. Así, cuando alguien abre la dirección desde el WiFi, el sistema le
 * pide la contraseña aunque en la computadora del negocio ya esté abierta.
 */
export const deviceSessions = pgTable(
  "device_sessions",
  {
    token: varchar("token", { length: 96 }).primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    device: varchar("device", { length: 160 }).notNull().default("Aparato"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastSeen: timestamp("last_seen", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("device_sessions_user_idx").on(table.userId)],
);

/** Tarjetas para cobrar por transferencia (se muestran como código QR). */
export const cards = pgTable(
  "cards",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: varchar("label", { length: 80 }).notNull().default("Mi tarjeta"),
    holder: varchar("holder", { length: 160 }),
    number: varchar("number", { length: 40 }).notNull(),
    bank: varchar("bank", { length: 80 }),
    phone: varchar("phone", { length: 40 }),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("cards_user_idx").on(table.userId)],
);

export type Card = typeof cards.$inferSelect;

/**
 * REGISTRO DE ACTIVIDAD (auditoría)
 * ---------------------------------
 * Guarda TODO lo que pasa en el sistema: quién lo hizo, qué hizo y cuándo.
 * Lo consulta la cuenta "admin", que supervisa al jefe y a los trabajadores.
 */
export const auditLog = pgTable(
  "audit_log",
  {
    id: serial("id").primaryKey(),
    businessId: integer("business_id"),
    userId: integer("user_id"),
    userName: varchar("user_name", { length: 120 }).notNull().default(""),
    userRole: varchar("user_role", { length: 20 }).notNull().default(""),
    action: varchar("action", { length: 40 }).notNull(),
    entity: varchar("entity", { length: 40 }),
    entityId: varchar("entity_id", { length: 60 }),
    description: text("description").notNull().default(""),
    amountCents: integer("amount_cents"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("audit_log_fecha_idx").on(table.createdAt)],
);

export type AuditRow = typeof auditLog.$inferSelect;

export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    color: varchar("color", { length: 20 }).notNull().default("emerald"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("categories_user_name_idx").on(table.userId, table.name)],
);

export const suppliers = pgTable(
  "suppliers",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 160 }).notNull(),
    contactName: varchar("contact_name", { length: 160 }),
    phone: varchar("phone", { length: 60 }),
    email: varchar("email", { length: 160 }),
    address: text("address"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("suppliers_user_idx").on(table.userId)],
);

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sku: varchar("sku", { length: 60 }).notNull(),
    name: varchar("name", { length: 200 }).notNull(),
    description: text("description"),
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    supplierId: integer("supplier_id").references(() => suppliers.id, {
      onDelete: "set null",
    }),
    unit: varchar("unit", { length: 30 }).notNull().default("pieza"),
    costCents: integer("cost_cents").notNull().default(0),
    priceCents: integer("price_cents").notNull().default(0),
    stock: integer("stock").notNull().default(0),
    minStock: integer("min_stock").notNull().default(0),
    location: varchar("location", { length: 80 }),
    /** Foto del producto, para que el cliente lo reconozca en el catálogo. */
    image: text("image"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("products_user_sku_idx").on(table.userId, table.sku),
    index("products_user_idx").on(table.userId),
  ],
);

export const sales = pgTable(
  "sales",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    folio: varchar("folio", { length: 30 }).notNull(),
    customerName: varchar("customer_name", { length: 160 }),
    paymentMethod: varchar("payment_method", { length: 30 })
      .notNull()
      .default("efectivo"),
    subtotalCents: integer("subtotal_cents").notNull().default(0),
    discountCents: integer("discount_cents").notNull().default(0),
    // Recargo por pagar con transferencia (por ejemplo 20% o 30% extra)
    surchargePercent: integer("surcharge_percent").notNull().default(0),
    surchargeCents: integer("surcharge_cents").notNull().default(0),
    totalCents: integer("total_cents").notNull().default(0),
    costCents: integer("cost_cents").notNull().default(0),
    profitCents: integer("profit_cents").notNull().default(0),
    note: text("note"),
    sellerId: integer("seller_id"),
    sellerName: varchar("seller_name", { length: 120 }),
    soldAt: timestamp("sold_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("sales_user_sold_idx").on(table.userId, table.soldAt),
    uniqueIndex("sales_user_folio_idx").on(table.userId, table.folio),
  ],
);

export const saleItems = pgTable(
  "sale_items",
  {
    id: serial("id").primaryKey(),
    saleId: integer("sale_id")
      .notNull()
      .references(() => sales.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    productName: varchar("product_name", { length: 200 }).notNull(),
    sku: varchar("sku", { length: 60 }).notNull().default(""),
    quantity: integer("quantity").notNull().default(1),
    unitPriceCents: integer("unit_price_cents").notNull().default(0),
    unitCostCents: integer("unit_cost_cents").notNull().default(0),
    lineTotalCents: integer("line_total_cents").notNull().default(0),
    lineCostCents: integer("line_cost_cents").notNull().default(0),
  },
  (table) => [index("sale_items_sale_idx").on(table.saleId)],
);

export const stockMovements = pgTable(
  "stock_movements",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    productName: varchar("product_name", { length: 200 }).notNull().default(""),
    type: varchar("type", { length: 20 }).notNull().default("entrada"),
    quantity: integer("quantity").notNull().default(0),
    unitCostCents: integer("unit_cost_cents").notNull().default(0),
    reference: varchar("reference", { length: 120 }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("stock_movements_user_idx").on(table.userId, table.createdAt)],
);

export type User = typeof users.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Supplier = typeof suppliers.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Sale = typeof sales.$inferSelect;
export type SaleItem = typeof saleItems.$inferSelect;
export type StockMovement = typeof stockMovements.$inferSelect;
