[Español](ARQUITECTURA.md) · **English**

# Almacén architecture

How the system is built, where everything lives, and why each decision was made.

## 1. Overview

Almacén is a **full-stack Next.js** application: the same project serves the pages (React) and the API (`/api/*`). The API talks to the database through **Drizzle ORM**, which can target two engines without changing the code:

| Mode | When it is used | Where the data lives |
|---|---|---|
| **PGlite** (default) | Normal installation on the shop's PC. | The `datos-almacen/` folder (or the one set in `ALMACEN_DATA_DIR`). |
| **External PostgreSQL** | When `DATABASE_URL` exists, or when the owner sets up a shared database from Settings. | The given PostgreSQL server. |

```mermaid
flowchart TB
    subgraph Browser
        UI[React pages<br/>src/app/(app)/*]
        CAT[Public catalog<br/>src/app/catalogo]
    end
    subgraph Server["Next.js server (Node 20+)"]
        PX[proxy.ts<br/>inside / outside filter]
        API[Routes /api/*<br/>src/app/api]
        LIB[Shared logic<br/>src/lib: auth, queries, money, audit]
        DBI[src/db/index.ts<br/>picks PGlite or PostgreSQL]
    end
    DB1[(PGlite<br/>datos-almacen/)]
    DB2[(External PostgreSQL)]
    CF[Cloudflare Tunnel]

    UI --> PX
    CAT --> PX
    CF --> PX
    PX --> API
    API --> LIB
    LIB --> DBI
    DBI --> DB1
    DBI -.if DATABASE_URL.-> DB2
```

## 2. Folders and responsibilities

| Folder / file | Responsibility |
|---|---|
| `src/app/(app)/` | Private pages: `dashboard`, `inventario`, `productos`, `categorias`, `proveedores`, `ventas`, `reportes`, `actividad`, `red`, `ajustes`. |
| `src/app/api/` | REST API. Each resource has its own folder (`products`, `sales`, `movements`, `suppliers`, `categories`, `auth`, `trabajadores`, `tarjetas`, `sucursales`, `tunel`, `mantenimiento`…). |
| `src/app/catalogo/` | Public catalog, the only thing visible from the internet. |
| `src/app/bienvenida/`, `src/app/entrar/` | First-run setup (business name, currency and password) and sign-in. |
| `src/db/schema.ts` | Data model in Drizzle. |
| `src/db/bootstrap.ts` | Creates or updates the tables on startup (no manual migrations needed). |
| `src/db/conexion.ts` | Reads and saves a shared database's address; never shows it with the password. |
| `src/lib/auth.ts`, `session.ts`, `password.ts` | scrypt passwords, per-device sessions and roles. |
| `src/lib/queries.ts`, `money.ts` | Business queries and money calculations (integer cents, no rounding errors). |
| `src/lib/auditoria.ts` | Activity log for every action. |
| `src/lib/tunel.ts` | Starts and controls the Cloudflare tunnel. |
| `src/lib/transfermovil.ts` | Builds the text for the Transfermóvil payment QR code. |
| `src/proxy.ts` | Middleware that decides which routes a visitor can see based on where they come from. |
| `escritorio/` | Electron wrapper: starts the *standalone* Next.js server and opens the window. |

## 3. Data model

```mermaid
erDiagram
    users ||--o{ device_sessions : "signs in on"
    users ||--o{ cards : "gets paid with"
    users ||--o{ audit_log : "generates"
    categories ||--o{ products : groups
    suppliers ||--o{ products : supplies
    products ||--o{ stock_movements : "comes in / goes out"
    sales ||--|{ sale_items : contains
    products ||--o{ sale_items : "is sold in"
```

| Table | Contents |
|---|---|
| `users` | Accounts (admin, manager, staff) with hashed passwords. |
| `device_sessions` | The key of each signed-in device; expires after 30 days. |
| `cards` | Cards for receiving bank transfers (shown as a QR code). |
| `audit_log` | Who did what and when. |
| `categories`, `suppliers` | Classification and suppliers. |
| `products` | Product, cost, price, stock and photo. |
| `sales`, `sale_items` | Each sale and its lines. |
| `stock_movements` | Stock in, stock out and inventory adjustments. |

## 4. Sale flow

```mermaid
sequenceDiagram
    actor V as Seller
    participant P as Sales page
    participant A as POST /api/sales
    participant L as lib (auth + queries)
    participant D as Database

    V->>P: Adds products and confirms
    P->>A: List of products and quantities
    A->>L: Checks session and role
    L->>D: Transaction: creates sale + sale_items
    L->>D: Deducts stock and records stock_movements
    L->>D: Writes to audit_log
    A-->>P: Sale recorded
    P-->>V: Total, profit and payment QR
```

## 5. Layered security

1. **Visitor origin (`proxy.ts`):** from the shop's PC or WiFi everything is visible; from the internet only `/catalogo` and its images. Branches get in with a key (`ALMACEN_CLAVE_SUCURSAL`).
2. **Per-device session:** each phone or PC receives its own key when the password is entered.
3. **Roles:** sensitive routes (for example maintenance) require the *manager* role, and cleanup actions ask for the password again.
4. **Audit:** every action is logged.

## 6. Desktop (Electron)

`CREAR-INSTALADOR-EXE.bat` builds Next.js in *standalone* mode (`BUILD_DESKTOP=1`), copies the output to `escritorio/app` and produces an NSIS installer with `electron-builder`. `escritorio/main.js` starts that server on port 4123 (or `ALMACEN_PORT`), waits until it responds and opens the app window.

## 7. Design decisions

- **PGlite by default:** the owner doesn't have to install or manage PostgreSQL; the code is still real PostgreSQL and can move to a server without rewriting queries.
- **A single database instance:** the connection is kept on `process` so two copies of the data folder are never opened at once (which could lose sales).
- **Money as integers:** amounts are stored in cents so totals always add up.
- **Publishing without opening ports:** Cloudflare Tunnel exposes only the catalog to the internet; everything else is blocked by `proxy.ts`.
