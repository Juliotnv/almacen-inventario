**Español** · [English](ARCHITECTURE.md)

# Arquitectura de Almacén

Cómo está construido el sistema, dónde vive cada cosa y por qué se tomó cada decisión.

## 1. Vista general

Almacén es una aplicación **Next.js full-stack**: el mismo proyecto sirve las páginas (React) y la API (`/api/*`). La API habla con la base de datos mediante **Drizzle ORM**, que puede apuntar a dos motores sin cambiar el código:

| Modo | Cuándo se usa | Dónde quedan los datos |
|---|---|---|
| **PGlite** (por defecto) | Instalación normal en la PC del negocio. | Carpeta `datos-almacen/` (o la que indique `ALMACEN_DATA_DIR`). |
| **PostgreSQL externo** | Si existe `DATABASE_URL`, o si el dueño configura una base compartida desde Ajustes. | El servidor PostgreSQL indicado. |

```mermaid
flowchart TB
    subgraph Navegador
        UI[Páginas React<br/>src/app/(app)/*]
        CAT[Catálogo público<br/>src/app/catalogo]
    end
    subgraph Servidor["Servidor Next.js (Node 20+)"]
        PX[proxy.ts<br/>filtro dentro / fuera]
        API[Rutas /api/*<br/>src/app/api]
        LIB[Lógica compartida<br/>src/lib: auth, queries, money, auditoría]
        DBI[src/db/index.ts<br/>elige PGlite o PostgreSQL]
    end
    DB1[(PGlite<br/>datos-almacen/)]
    DB2[(PostgreSQL externo)]
    CF[Cloudflare Tunnel]

    UI --> PX
    CAT --> PX
    CF --> PX
    PX --> API
    API --> LIB
    LIB --> DBI
    DBI --> DB1
    DBI -.si DATABASE_URL.-> DB2
```

## 2. Carpetas y responsabilidades

| Carpeta / archivo | Responsabilidad |
|---|---|
| `src/app/(app)/` | Páginas privadas: `dashboard`, `inventario`, `productos`, `categorias`, `proveedores`, `ventas`, `reportes`, `actividad`, `red`, `ajustes`. |
| `src/app/api/` | API REST. Cada recurso tiene su carpeta (`products`, `sales`, `movements`, `suppliers`, `categories`, `auth`, `trabajadores`, `tarjetas`, `sucursales`, `tunel`, `mantenimiento`…). |
| `src/app/catalogo/` | Catálogo público, lo único visible desde internet. |
| `src/app/bienvenida/`, `src/app/entrar/` | Primer arranque (nombre del negocio, moneda y contraseña) e inicio de sesión. |
| `src/db/schema.ts` | Modelo de datos en Drizzle. |
| `src/db/bootstrap.ts` | Crea o actualiza las tablas al arrancar (no hace falta correr migraciones a mano). |
| `src/db/conexion.ts` | Lee y guarda la dirección de una base compartida; nunca la muestra con la contraseña. |
| `src/lib/auth.ts`, `session.ts`, `password.ts` | Contraseñas con scrypt, sesiones por aparato y roles. |
| `src/lib/queries.ts`, `money.ts` | Consultas de negocio y cálculos de dinero (enteros en centavos, sin errores de redondeo). |
| `src/lib/auditoria.ts` | Registro de actividad de cada acción. |
| `src/lib/tunel.ts` | Arranque y control del túnel de Cloudflare. |
| `src/lib/transfermovil.ts` | Genera el texto del QR de cobro de Transfermóvil. |
| `src/proxy.ts` | Middleware que decide qué rutas puede ver una visita según su origen. |
| `escritorio/` | Envoltorio Electron: arranca el servidor Next.js *standalone* y abre la ventana. |

## 3. Modelo de datos

```mermaid
erDiagram
    users ||--o{ device_sessions : "abre sesión en"
    users ||--o{ cards : "cobra con"
    users ||--o{ audit_log : "genera"
    categories ||--o{ products : agrupa
    suppliers ||--o{ products : provee
    products ||--o{ stock_movements : "entra / sale"
    sales ||--|{ sale_items : contiene
    products ||--o{ sale_items : "se vende en"
```

| Tabla | Contenido |
|---|---|
| `users` | Cuentas (admin, jefe, trabajadores) con contraseña cifrada. |
| `device_sessions` | Llave de cada aparato con sesión abierta; caduca a los 30 días. |
| `cards` | Tarjetas para cobrar por transferencia (se muestran como QR). |
| `audit_log` | Quién hizo qué y cuándo. |
| `categories`, `suppliers` | Clasificación y proveedores. |
| `products` | Producto, costo, precio, stock y foto. |
| `sales`, `sale_items` | Cada venta y sus líneas. |
| `stock_movements` | Entradas, salidas y ajustes de inventario. |

## 4. Flujo de una venta

```mermaid
sequenceDiagram
    actor V as Vendedor
    participant P as Página Ventas
    participant A as POST /api/sales
    participant L as lib (auth + queries)
    participant D as Base de datos

    V->>P: Agrega productos y confirma
    P->>A: Lista de productos y cantidades
    A->>L: Comprueba sesión y rol
    L->>D: Transacción: crea sale + sale_items
    L->>D: Descuenta stock y registra stock_movements
    L->>D: Escribe en audit_log
    A-->>P: Venta registrada
    P-->>V: Total, ganancia y QR de cobro
```

## 5. Seguridad por capas

1. **Origen de la visita (`proxy.ts`):** desde la PC o el WiFi del negocio se ve todo; desde internet solo `/catalogo` y sus imágenes. Las sucursales entran con una clave (`ALMACEN_CLAVE_SUCURSAL`).
2. **Sesión por aparato:** cada teléfono o PC recibe su propia llave al escribir la contraseña.
3. **Roles:** las rutas sensibles (por ejemplo mantenimiento) exigen rol *jefe*, y las acciones de limpieza piden otra vez la contraseña.
4. **Auditoría:** todas las acciones quedan registradas.

## 6. Escritorio (Electron)

`CREAR-INSTALADOR-EXE.bat` compila Next.js en modo *standalone* (`BUILD_DESKTOP=1`), copia el resultado a `escritorio/app` y genera un instalador NSIS con `electron-builder`. `escritorio/main.js` arranca ese servidor en el puerto 4123 (o el de `ALMACEN_PORT`), espera a que responda y abre la ventana de la aplicación.

## 7. Decisiones de diseño

- **PGlite por defecto:** el dueño no tiene que instalar ni administrar PostgreSQL; aun así el código es PostgreSQL real y se puede migrar a un servidor sin reescribir consultas.
- **Una sola instancia de base:** la conexión se guarda en `process` para que nunca se abran dos copias de la carpeta de datos (evita perder ventas).
- **Dinero en enteros:** los importes se guardan en centavos para que los totales siempre cuadren.
- **Publicar sin abrir puertos:** Cloudflare Tunnel saca solo el catálogo a internet; el resto queda bloqueado por `proxy.ts`.
