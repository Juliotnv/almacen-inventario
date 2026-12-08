# Seguridad · Security

[Español](#español) · [English](#english)

## Español

### Medidas incluidas

- **Contraseñas cifradas** con scrypt y sal aleatoria; la comparación es de tiempo constante.
- **Sesión por aparato:** cada PC o teléfono recibe su propia llave al escribir la contraseña; caduca a los 30 días y se guarda en la base de datos, no en el navegador.
- **Roles** (admin, jefe, trabajadores) y **registro de actividad** de todas las acciones.
- **Filtro de origen (`src/proxy.ts`):** desde internet solo se ve el catálogo; el resto de la API responde 404 y las páginas redirigen al catálogo.
- **Sucursales con clave:** solo entran al sistema completo si traen la clave `ALMACEN_CLAVE_SUCURSAL`.
- La dirección de una base de datos compartida **nunca se muestra con su contraseña**.
- Los datos del negocio (`datos-almacen/`), los archivos `.env` y los instaladores **no se suben al repositorio** (`.gitignore`).

### Recomendaciones de uso

- Usa una contraseña de **al menos 8 caracteres** (la app acepta desde 4).
- Publica en internet **solo con Cloudflare Tunnel** (como explica la guía), no abriendo puertos del router: el filtro de `proxy.ts` decide por el nombre de dominio de la visita, y un puerto abierto directamente permitiría a alguien hacerse pasar por una visita local.
- No actives `ALMACEN_TUNEL_COMPLETO=1` salvo que lo necesites y por poco tiempo.
- Haz **respaldo semanal** de la carpeta `datos-almacen/`.

### Configuración sensible

| Variable | Uso | Dónde va |
|---|---|---|
| `DATABASE_URL` | PostgreSQL externo | Archivo `.env` (no se sube) |
| `ALMACEN_CLAVE_SUCURSAL` | Clave de las sucursales | Archivo `.env` o variables del sistema |
| `ALMACEN_DATA_DIR` | Carpeta de datos de PGlite | Opcional |

`drizzle.config.json` trae una dirección de ejemplo para desarrollo local (`postgres:postgres@127.0.0.1`); no es una credencial real.

### Reportar un problema de seguridad

Si encuentras una vulnerabilidad, **no abras un issue público**. Usa **Security → Report a vulnerability** en este repositorio.

## English

### Built-in measures

- **Hashed passwords** with scrypt and a random salt; comparison is constant-time.
- **Per-device sessions:** each PC or phone receives its own key when the password is entered; it expires after 30 days and is stored in the database, not in the browser.
- **Roles** (admin, manager, staff) and an **activity log** of every action.
- **Origin filter (`src/proxy.ts`):** from the internet only the catalog is visible; the rest of the API returns 404 and pages redirect to the catalog.
- **Branches with a key:** they only reach the full system if they carry the `ALMACEN_CLAVE_SUCURSAL` key.
- A shared database's address is **never shown with its password**.
- Business data (`datos-almacen/`), `.env` files and installers are **never committed** (`.gitignore`).

### Usage recommendations

- Use a password of **at least 8 characters** (the app accepts 4 or more).
- Publish online **only through Cloudflare Tunnel** (as the guide explains), not by opening router ports: the `proxy.ts` filter decides based on the request's host name, and a directly opened port would let someone pose as a local visitor.
- Don't enable `ALMACEN_TUNEL_COMPLETO=1` unless you need it, and only briefly.
- Make a **weekly backup** of the `datos-almacen/` folder.

### Sensitive configuration

| Variable | Purpose | Where it goes |
|---|---|---|
| `DATABASE_URL` | External PostgreSQL | `.env` file (never committed) |
| `ALMACEN_CLAVE_SUCURSAL` | Branch key | `.env` file or system environment variables |
| `ALMACEN_DATA_DIR` | PGlite data folder | Optional |

`drizzle.config.json` contains a sample address for local development (`postgres:postgres@127.0.0.1`); it is not a real credential.

### Reporting a security issue

If you find a vulnerability, **do not open a public issue**. Use **Security → Report a vulnerability** in this repository.
