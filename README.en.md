<div align="center">

[Español](README.md) · **English**

# 🏬 Almacén · Inventory, sales and profit tracking for small businesses

**A complete system to manage stock, costs, prices and profits. Works offline, ships with its own database and installs with a double-click.**

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-PGlite%20%7C%20external-4169E1?logo=postgresql&logoColor=white)
![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-C5F74F?logo=drizzle&logoColor=black)
![Electron](https://img.shields.io/badge/Electron-desktop-47848F?logo=electron&logoColor=white)

</div>

---

## What is it?

A **full-stack** web application built for small businesses and shops. It records products, stock in and out, sales, suppliers and categories, and calculates **profit for the day, month and year**. It runs on the shop's computer or on a phone over WiFi, and it can publish a **public catalog** for customers.

> The interface and the installation guide are in Spanish, because the app is built for small businesses in Spanish-speaking countries.

## Main features

| Module | What it does |
|---|---|
| 📊 **Dashboard** | Sales, costs and profits with charts by day, month and year. |
| 📦 **Products and inventory** | Products with photo, code, cost and price; stock-in and stock-out movements with history. |
| 🧾 **Sales** | Multi-item sales, automatic stock deduction and payment by **Transfermóvil** QR code. |
| 🏷️ **Categories and suppliers** | Catalog organization and contact details for each supplier. |
| 📈 **Reports** | Sales and profit summaries ready to review. |
| 👥 **Users and roles** | *Admin*, *manager* and staff accounts, with per-device access (each phone or PC has its own key). |
| 🕵️ **Activity log** | An audit trail of everything that happens: who, what and when. |
| 🌐 **Public catalog** | A customer-facing page that can be published online through a Cloudflare tunnel. |
| 🏪 **Branches** | Several shops working on the same data. |
| 💾 **Maintenance** | Database size, cleanup of old data, and backups. |

## Tech stack

- **Next.js 16 (App Router)** + **React 19** + **TypeScript**: UI and API in one project.
- **Tailwind CSS 4** for styling.
- **Drizzle ORM** on **PostgreSQL**: by default it uses **PGlite** (PostgreSQL compiled to WebAssembly, bundled with the app); if `DATABASE_URL` is set, it uses an external PostgreSQL server.
- **Electron + electron-builder** to produce the Windows `.exe` installer.
- **Cloudflare Tunnel** to publish the catalog without opening ports.
- Passwords hashed with **scrypt** and per-device sessions stored in the database.

## Architecture at a glance

```mermaid
flowchart LR
    subgraph Clients
        PC[Shop PC]
        Cel[Phone over WiFi]
        Web[Customer on the internet]
    end
    PC & Cel --> PX{proxy.ts<br/>inside or outside?}
    Web -->|Cloudflare Tunnel| PX
    PX -->|inside / branch with key| APP[Next.js pages<br/>dashboard, sales, inventory…]
    PX -->|outside| CAT[Only /catalogo]
    APP --> API[Routes /api/*<br/>validation + roles]
    CAT --> API
    API --> ORM[Drizzle ORM]
    ORM --> DB[(Bundled PGlite<br/>or external PostgreSQL)]
```

Full explanation, data model and flows: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## How to run it

### Option 1 · Windows, no technical knowledge needed

1. Install **Node.js 20 or later** from [nodejs.org](https://nodejs.org) (LTS button) and restart the PC.
2. Download this repository with **Code → Download ZIP** and unzip it (for example to `C:\Almacen`).
3. Double-click **`INSTALAR.bat`** (install). When it finishes, an **Almacen** icon appears on the Desktop.
4. Open the icon; the first time it asks you to create the owner's password.

The step-by-step guide, with troubleshooting, is in **[GUIA-DE-INSTALACION.md](GUIA-DE-INSTALACION.md)** (in Spanish).

### Option 2 · Developers

```bash
git clone https://github.com/Juliotnv/almacen-inventario.git
cd almacen-inventario
npm install
npm run dev
```

Open <http://localhost:3000>. Data is stored in `datos-almacen/` (PGlite). To use your own PostgreSQL, create a `.env` file with `DATABASE_URL=postgresql://user:password@host:5432/database`.

| Command | Purpose |
|---|---|
| `npm run dev` | Development server with hot reload. |
| `npm run build` then `npm start` | Optimized production build. |
| `npm run typecheck` | TypeScript type checking. |
| `npm run lint` | Linting with ESLint. |
| `CREAR-INSTALADOR-EXE.bat` | Windows installer with Electron. |

## Project structure

```
src/
├── app/
│   ├── (app)/           # Private pages: dashboard, inventory, products, sales, reports…
│   ├── api/             # REST API: products, sales, movements, suppliers, auth, sucursales…
│   ├── catalogo/        # Public catalog for customers
│   ├── entrar/          # Sign-in
│   └── bienvenida/      # First-run setup
├── components/          # Reusable UI: AppShell, charts, payment QR, photo upload
├── db/                  # Drizzle schema, connection (PGlite or PostgreSQL) and table creation
├── lib/                 # Auth, queries, money, audit log, tunnel, Transfermóvil
└── proxy.ts             # Decides what a visitor can see depending on whether they are inside or on the internet
escritorio/              # Electron desktop packaging
*.bat                    # Double-click install, start and publish on Windows
```

## Security

scrypt passwords, expiring per-device sessions, roles, an activity log, and automatic blocking of everything except the catalog when the visitor comes from the internet. Details and recommendations in **[SECURITY.md](SECURITY.md)**.

## Author

Built by **[@Juliotnv](https://github.com/Juliotnv)**. Personal project; all rights reserved.
