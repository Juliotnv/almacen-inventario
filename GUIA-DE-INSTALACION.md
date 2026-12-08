# 🏬 Almacen — Guía de instalación paso a paso

Sistema privado para controlar el almacén, los costos, los precios de venta y
las ganancias del día, del mes y del año.

> ✅ **Trae su propia base de datos incluida.**
> No necesitas instalar PostgreSQL ni ningún otro programa de bases de datos.
> Funciona sin internet, en la computadora del negocio.

---

## ✅ Único requisito

| Programa | Para qué sirve | Dónde se descarga |
|---|---|---|
| **Node.js 20 o superior** | Hace funcionar la aplicación | https://nodejs.org (botón verde **LTS**) |

Se instala una sola vez: Siguiente → Siguiente → Finalizar.

---

## ⚡ Instalación en 3 pasos

1. Descomprime la carpeta, por ejemplo en `C:\Almacen`
2. Instala **Node.js** (enlace de arriba) y **reinicia la computadora**
3. **Doble clic en `INSTALAR.bat`**

Al terminar aparecerá un icono **«Almacen»** en tu Escritorio.

**Uso diario:** doble clic en ese icono.
**Para apagar:** cierra la ventana negra.

---

## 🛟 «Instalé Node.js pero dice que no lo encuentra»

Es **el problema más común** y no es culpa tuya.

**Por qué pasa:** Windows arma la lista de programas disponibles (el PATH)
cuando enciendes la sesión. Si instalas Node.js después, las ventanas ya
abiertas —incluido el Explorador desde el que haces doble clic— siguen usando
la lista vieja, donde Node.js todavía no aparece.

### Solución (funciona casi siempre)

> **Reinicia la computadora** y vuelve a ejecutar `INSTALAR.bat`.

### Si aún así falla

Haz doble clic en **`COMPROBAR-NODE.bat`**. Ese archivo:

- busca Node.js en el PATH de la ventana,
- vuelve a leer el PATH real desde el registro de Windows,
- consulta dónde quedó instalado según el registro,
- revisa las carpetas habituales y las de `nvm`,

y te dice en pantalla exactamente qué encontró y qué hacer.

### Otras dos causas frecuentes

| Causa | Solución |
|---|---|
| Usaste **«Ejecutar como administrador»** | Ábrelo con doble clic normal. Si instalaste Node solo para tu usuario, en modo Administrador no se ve. |
| Al instalar Node.js **desmarcaste «Add to PATH»** | Reinstálalo desde nodejs.org dejando todas las opciones como vienen. |

> **Nota:** `INSTALAR.bat` ya no depende únicamente del PATH. Antes de rendirse
> busca Node.js en el registro de Windows y en todas las carpetas conocidas, así
> que en la mayoría de los casos lo encuentra aunque Windows no lo haya cargado.

---

## 🎬 Primer uso

1. **Pantalla de bienvenida.** Escribe el nombre de tu negocio, tu nombre,
   elige la moneda (**peso cubano CUP** está de primero) y crea una
   **contraseña** de al menos 4 caracteres.

2. **Guía de primeros pasos.** El panel te muestra 4 tarjetas:

   | Paso | Qué hacer |
   |---|---|
   | 1️⃣ Categorías | Agrupa tu mercancía |
   | 2️⃣ Productos | Captura cada artículo con su **costo** y su **precio de venta** |
   | 3️⃣ Ventas | Registra lo que vendes; el stock baja solo |
   | 4️⃣ Reportes | Consulta ganancias por día, mes y año |

---

## 🪟 Crear un instalador `.exe` de Windows (opcional)

Si quieres un programa instalable de verdad, que se abra en **su propia
ventana** (sin ventana negra ni navegador) y aparezca en «Agregar o quitar
programas»:

**Doble clic en `CREAR-INSTALADOR-EXE.bat`**

Tarda entre 5 y 15 minutos. Al terminar encontrarás:

```
escritorio\instalador\Almacen-Instalador-1.0.0.exe
```

Ese archivo lo puedes copiar en una USB e instalarlo en cualquier PC con
Windows de 64 bits. **Tampoco necesita PostgreSQL**: la base va dentro.

---

## 📱 Usarlo desde el celular por WiFi

Puedes abrir el sistema en tu teléfono o tablet mientras estén conectados al
**mismo WiFi** que la computadora.

1. En la computadora, abre el sistema y entra al menú lateral →
   **«Usar en celular»**
2. Aparecerá un **código QR** y una dirección tipo `http://192.168.1.50:3000`
3. Con el celular, abre la **cámara**, apunta al código y toca el aviso
4. (Opcional) En el navegador del celular usa **«Agregar a pantalla de inicio»**
   para tenerlo como si fuera una app

> La ventana negra de `INICIAR.bat` también te muestra esa dirección al arrancar.

### Requisitos

| Requisito | Detalle |
|---|---|
| Misma red | Ojo con las redes de «invitados»: deben estar en la misma. |
| PC encendida | La computadora debe estar prendida y con el sistema abierto. |
| Firewall | La primera vez Windows puede preguntar: elige **Permitir en redes privadas**. |
| Escribe `http://` | No `https://`. |

### ⚠️ Seguridad al usarlo por WiFi

Cualquier persona conectada a tu WiFi puede abrir esa dirección. El sistema pide
contraseña, pero **si lo dejas con la sesión abierta, podrá entrar**.

- Usa una contraseña fuerte en tu WiFi.
- **Cierra sesión al terminar el día** (menú lateral → Cerrar sesión).
- No lo uses en un WiFi público o compartido con desconocidos.

---

## ❓ El botón de ayuda

En **todas** las pantallas verás abajo a la derecha un botón verde:

> **? ¿Cómo funciona esto?**

Al tocarlo se abre una guía que explica **esa pantalla en concreto**: para qué
sirve, cómo usarla paso a paso y un consejo práctico. El contenido cambia según
dónde estés (Panel, Productos, Ventas, Reportes…).

Es la forma más rápida de aprender el sistema sin leer manuales.

---

## 🌐 Publicar tu catálogo en internet

Puedes dejar que **cualquier persona vea tus productos y precios** desde
internet, sin darle acceso a nada más de tu negocio.

### Paso 1 — Encender el catálogo

Entra a **Ajustes → Catálogo para clientes** y activa el interruptor.
Ahí mismo puedes poner tu teléfono y un mensaje (horario, dirección…).

**Lo que ve la gente:** nombre del producto, precio, categoría y si hay o no.
**Lo que NUNCA ve:** costos, ganancias, ventas, proveedores ni el resto del
sistema.

### Paso 2 — Sacarlo a internet (un botón)

En la misma pantalla, pulsa el botón morado:

> **🌐 Activar para internet**

Eso es todo. La primera vez descarga un componente (unos 40 MB) y en unos
segundos te da una dirección web como:

```
https://algo-algo.trycloudflare.com/catalogo
```

Tienes botones para **copiarla** o **enviarla por WhatsApp**.

| Detalle | Qué significa |
|---|---|
| Funciona mientras el Almacen esté abierto | Si cierras el programa, deja de verse |
| La dirección cambia | Cada vez que la activas es distinta |
| Para apagarla | Botón **Desactivar** |

### 📌 Dirección fija con tu propio dominio

#### ❓ ¿Necesito dos dominios, uno para el catálogo y otro para las sucursales?

**No. Con UNO solo te alcanza para todo.** Ejemplo con `lapatrona.com`:

| Para | Dirección |
|---|---|
| Clientes (catálogo) | `https://lapatrona.com/catalogo` |
| Sucursales | `https://lapatrona.com/api/sucursal?clave=XXXX` |
| Tú, desde el local | `http://localhost:3000` |

Es el mismo dominio con distintas páginas. **No pagues dos veces.**

> ⚠️ **Ojo con el nombre.** Algo como `lapatrona.moron.com` NO se puede
> comprar: eso sería un subdominio de `moron.com`, que es de otra persona.
> Compra un dominio completo: `lapatrona.com`, `lapatronamoron.com`…

#### 🛒 Paso 1 — Comprar el dominio en Hostinger

1. Entra a hostinger.com → **Dominios** → busca tu nombre
2. Compra **solo el dominio**. Si te ofrecen hosting, correo o constructor
   de webs, **recházalo**: la aplicación corre en tu computadora
3. Mira el **precio de renovación**, no solo el del primer año

#### 🔧 Paso 2 — Pasar el dominio a Cloudflare (gratis, obligatorio)

Sin este paso el túnel no funciona.

1. Crea cuenta gratis en https://dash.cloudflare.com/sign-up
2. **Add a domain** → escribe tu dominio → plan **Free**
3. Cloudflare te dará **2 nameservers** (tipo `lia.ns.cloudflare.com`)
4. En Hostinger: *Dominios → DNS/Nameservers → Cambiar nameservers* →
   «Usar nameservers personalizados» → pega los dos
5. Espera. Tarda de 10 minutos a unas horas. Cuando en Cloudflare aparezca
   **Active**, sigue

#### 🚇 Paso 3 — Crear el túnel

1. Entra a https://one.dash.cloudflare.com
2. **Networks → Tunnels → Create a tunnel** → *Cloudflared* → ponle nombre
3. Copia el **token** (empieza por `ey…`)
4. En **Public hostname** añade:
   - *Subdomain:* déjalo vacío (o pon `tienda`)
   - *Domain:* `lapatrona.com`
   - *Type:* `HTTP`
   - *URL:* `localhost:3000` (o `localhost:4123` en la versión instalada)

#### 💻 Paso 4 — En la aplicación (tienda principal)

1. *Ajustes → Catálogo para clientes* → enciéndelo
2. *«¿Quieres una dirección que no cambie nunca?»* → pega el **token** y
   `lapatrona.com` → **Guardar**
3. Pulsa **🌐 Activar para internet**
4. *Ajustes → Acceso para tus otras tiendas* → enciéndelo → **Copiar enlace**

#### 🏪 Paso 5 — En cada sucursal

Ejecuta **`INSTALAR-SUCURSAL.bat`** y pega el enlace copiado. Como el
dominio es fijo, **solo se hace una vez**: el enlace ya no cambiará.

#### 📣 Paso 6 — Compartir con los clientes

Dales `https://lapatrona.com/catalogo`. Puedes imprimirlo en carteles o
tarjetas sin miedo: esa dirección es para siempre.

> 🔒 **No confundas los enlaces.** El del catálogo es público; el de
> sucursales lleva una clave y da acceso al sistema completo. Nunca le des
> el de sucursales a un cliente.

> ⚠️ **La IP local (192.168.x.x) NUNCA funciona desde fuera del WiFi**, por
> mucho que la anotes. Esa dirección solo existe dentro de tu red. Para que
> te vean desde fuera hace falta el botón de arriba.

### 🔒 Seguridad: qué pasa al publicar

El sistema se protege solo. Cuando alguien entra por una dirección de túnel:

| Ruta | Desde internet | Desde tu WiFi |
|---|---|---|
| `/catalogo` | ✅ Se ve | ✅ Se ve |
| Pantalla de acceso | 🚫 Bloqueada | ✅ Normal |
| Panel, ventas, ajustes | 🚫 Bloqueadas | ✅ Normal |
| Todas las APIs de datos | 🚫 Bloqueadas | ✅ Normal |

Nadie de internet puede siquiera **intentar** adivinar contraseñas: la
pantalla de acceso ni se le muestra.

Aun así, buenas costumbres:

- Cambia la contraseña de fábrica `admin123`.
- Cierra la ventana del túnel cuando no la necesites.
- Si solo atiendes gente en el local, es más simple **imprimir el QR del
  catálogo** y pegarlo en el mostrador (funciona en tu WiFi, sin internet).

> **Para el dueño:** si alguna vez necesitas entrar al sistema completo desde
> fuera (por ejemplo, revisar las ventas de viaje), arranca el Almacen con la
> variable `ALMACEN_TUNEL_COMPLETO=1`. Hazlo solo si tus contraseñas son
> largas y seguras.

---

## 🏪 Varias sucursales con los mismos datos

Hay dos formas. **La primera es gratis** y es la recomendada.

### 🅰️ La tienda principal hace de servidor (gratis)

La computadora de la tienda 1 guarda los datos; las demás se conectan a ella
por internet. No hay que pagar ningún servicio.

**En la tienda principal:**

1. *Ajustes → Catálogo* → pulsa **🌐 Activar para internet**
2. *Ajustes → Acceso para tus otras tiendas* → enciende el interruptor
3. Pulsa **Copiar enlace**. Se ve así:
   `https://algo.trycloudflare.com/api/sucursal?clave=XXXX`

**En cada sucursal:**

1. Copia la carpeta del Almacen y ejecuta **`INSTALAR-SUCURSAL.bat`**
2. Pega el enlace cuando lo pida
3. Queda un icono **«Almacen Sucursal»** en el Escritorio

Listo. Cada persona entra con su usuario y contraseña, y todas trabajan
sobre los mismos productos, precios y existencias.

| Ventajas | Inconvenientes |
|---|---|
| Totalmente gratis | La tienda principal debe estar **siempre encendida** |
| Los datos son tuyos, en tu local | Si el enlace se reinicia, **cambia** y hay que reinstalar |
| Se configura en minutos | Todas necesitan internet |

> **Consejo:** si vas a usar sucursales a diario, configura una
> **dirección fija** (ver más arriba). Así el enlace no cambia nunca y no
> tendrás que reinstalar las sucursales cada vez.

#### Cómo quitarle el acceso a una tienda

*Ajustes → Acceso para tus otras tiendas → apaga el interruptor*, o pulsa
**Generar una clave nueva**. Las sucursales dejarán de entrar al instante;
tendrás que darles el enlace nuevo a las que sigan trabajando contigo.

### 🅱️ Una base de datos en internet (de pago)

Si prefieres que no dependa de tener una computadora encendida, puedes
contratar una base de datos (Neon, Supabase, Railway…) y conectar todas las
tiendas a ella desde *Ajustes → Dónde se guardan los datos → Usar base
externa*.

Es más estable, pero los planes gratuitos suelen quedarse cortos y hay que
pagar mensualidad.

---

## 💾 ¿Dónde están mis datos? (¡importante!)

| Cómo lo instalaste | Carpeta de datos |
|---|---|
| Con `INSTALAR.bat` | `datos-almacen` (junto a la aplicación) |
| Con el `.exe` | `C:\Users\TuNombre\AppData\Roaming\Almacen\datos` |

> En la versión `.exe` puedes abrirla desde el menú
> **Ayuda → Abrir carpeta de mis datos**.

### Respaldo (hazlo cada semana)

**Copia la carpeta de datos completa a una memoria USB.**
Eso es todo tu negocio: productos, ventas y ganancias.

**Para restaurar:** pega esa carpeta de vuelta en su lugar (con la aplicación
cerrada).

---

## 🔑 Si olvidas tu contraseña

Por seguridad, la contraseña **no se puede recuperar desde la pantalla de
acceso**: hay que hacerlo desde fuera del programa, en esta computadora.

**Si eres un trabajador:** pídele al dueño que te ponga una nueva desde
*Ajustes → Vendedores del negocio → Editar*.

**Si eres el dueño**, con la aplicación cerrada ejecuta en la terminal:

```bash
psql "$DATABASE_URL" -c "UPDATE users SET password_hash = NULL WHERE role = 'jefe';"
```

Después podrás entrar sin contraseña y definir una nueva en **Ajustes**.
Tus productos y ventas **no se borran**.

> Si usas la base incluida (sin PostgreSQL), pide ayuda a alguien con
> conocimientos técnicos, o borra la carpeta de datos para empezar de cero
> (se pierde todo).

---

## 🗂️ Dónde se guardan los datos y cómo limpiarlos

Entra a **Ajustes → Dónde se guardan tus datos**. Ahí verás:

- La **ruta exacta** de la carpeta (con botón para copiarla)
- Cuánto **espacio ocupa**
- Cuántas ventas y movimientos hay guardados

**Respaldo:** cierra el sistema y copia esa carpeta completa a una USB.

**Liberar espacio:** el botón *«Limpiar datos viejos»* borra ventas y
movimientos anteriores a 6 meses, 1 año o 2 años (tú eliges). Pide la
contraseña del dueño. **Los productos y existencias no se tocan.**

---

## 🧯 Problemas comunes

| Problema | Solución |
|---|---|
| «No se encontró Node.js» | Reinicia la computadora y ejecuta `COMPROBAR-NODE.bat` (ver sección 🛟 arriba) |
| El puerto 3000 está ocupado | Cierra otras ventanas del Almacén, o usa `npm start -- -p 3001` |
| La ventana negra se cierra sola | Ejecuta `INSTALAR.bat` otra vez |
| Quiero empezar de cero | Cierra la app y borra la carpeta `datos-almacen` |
| Quiero usar mi propio PostgreSQL | Pon `DATABASE_URL=...` en el archivo `.env` |

---

## 🔒 Sobre la seguridad

- Todo se guarda **en esta computadora**. Nada viaja por internet.
- El acceso se protege con **una sola contraseña**, la del dueño.
- **No se usan cookies.** El sistema guarda en su propia base de datos si está
  abierto o cerrado, así que el acceso funciona siempre, sin depender de la
  configuración del navegador. Ciérralo desde el menú lateral cuando quieras.
- La mejor protección extra: la contraseña de Windows del equipo y hacer
  respaldos periódicos de la carpeta de datos.
