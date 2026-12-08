/**
 * Textos de ayuda que se muestran al tocar el botón "?" en cada pantalla.
 * Están escritos para alguien que nunca ha usado un sistema de almacén.
 */

export type PasoAyuda = { titulo: string; texto: string };

export type AyudaPagina = {
  titulo: string;
  resumen: string;
  icono: string;
  pasos: PasoAyuda[];
  consejo?: string;
};

export const AYUDA: Record<string, AyudaPagina> = {
  "/dashboard": {
    icono: "📊",
    titulo: "El Panel",
    resumen:
      "Es la pantalla principal. De un vistazo te dice cómo va tu negocio hoy, este mes y este año.",
    pasos: [
      {
        titulo: "Las 4 tarjetas de arriba",
        texto:
          "Muestran el dinero que entró (ventas) y lo que realmente ganaste (ganancia) hoy, en el mes y en el año. La flechita verde o roja compara con el período anterior: verde es que vas mejor.",
      },
      {
        titulo: "Ventas vs. Ganancia",
        texto:
          "«Ventas» es todo el dinero que recibiste. «Ganancia» es lo que te queda después de restar lo que te costó la mercancía. La ganancia es la cifra que de verdad importa.",
      },
      {
        titulo: "Las gráficas",
        texto:
          "La línea muestra los últimos 14 días. Las barras, cada mes del año. La dona indica qué tipo de productos te dejan más dinero.",
      },
      {
        titulo: "Valor del almacén",
        texto:
          "Cuánto dinero tienes «guardado» en mercancía: lo que te costó, lo que vale al venderlo y cuánto ganarías si vendieras todo.",
      },
      {
        titulo: "Alertas de existencias",
        texto:
          "Lista de productos que se están acabando. Úsala para saber qué comprar al proveedor.",
      },
    ],
    consejo:
      "Revisa esta pantalla al abrir y al cerrar el negocio: en 10 segundos sabes cómo te fue.",
  },

  "/productos": {
    icono: "📦",
    titulo: "Productos",
    resumen:
      "Aquí registras todo lo que vendes, con su precio de costo y su precio de venta.",
    pasos: [
      {
        titulo: "Agregar un producto",
        texto:
          "Toca «+ Nuevo producto». Lo esencial: nombre, precio costo (lo que TÚ pagas) y precio de venta (lo que COBRAS al cliente).",
      },
      {
        titulo: "Foto del producto",
        texto:
          "Puedes ponerle una foto a cada artículo. Sale en esta lista y, sobre todo, en el catálogo que ven tus clientes: con foto se vende mejor. Máximo 4 MB por foto.",
      },
      {
        titulo: "¿Qué es el SKU?",
        texto:
          "Es un código corto para identificar el producto, por ejemplo ARR-1 para arroz. Si no sabes qué poner, usa las primeras letras y un número.",
      },
      {
        titulo: "Existencia mínima",
        texto:
          "Cuando te queden menos unidades de ese número, el sistema te avisa con una etiqueta amarilla para que compres más.",
      },
      {
        titulo: "El margen",
        texto:
          "Es el porcentaje que ganas en cada venta. Se calcula solo al escribir el costo y el precio. Si sale muy bajo, quizá debas subir el precio.",
      },
      {
        titulo: "Buscar y filtrar",
        texto:
          "Usa el buscador para encontrar algo rápido, o los filtros para ver solo lo agotado o lo que está por acabarse. Al filtrar, los números de arriba cambian: muestran solo lo que estás viendo.",
      },
      {
        titulo: "Valor por categoría",
        texto:
          "Abajo hay una tabla con el dinero invertido en cada tipo de mercancía por separado (abarrotes, bebidas, etc.). Toca una fila para ver solo esos productos.",
      },
    ],
    consejo:
      "Empieza cargando tus 10 o 20 productos más vendidos. No hace falta poner todo el primer día.",
  },

  "/ventas": {
    icono: "🧾",
    titulo: "Historial de ventas",
    resumen: "La lista de todo lo que has vendido, con la ganancia de cada venta.",
    pasos: [
      {
        titulo: "Ver una venta",
        texto:
          "Toca «Ver» para conocer qué productos llevó el cliente, a qué precio y cuánto ganaste.",
      },
      {
        titulo: "Filtrar por fechas",
        texto:
          "Cambia «Desde» y «Hasta» y toca «Aplicar» para ver, por ejemplo, solo las ventas de la semana pasada.",
      },
      {
        titulo: "Cancelar una venta",
        texto:
          "Si te equivocaste, toca «Cancelar». Te pedirá tu contraseña por seguridad, para que nadie borre ventas sin permiso. La mercancía regresa sola al almacén.",
      },
      {
        titulo: "Quién hizo cada venta",
        texto:
          "La columna «Vendió» muestra el nombre del trabajador que registró la venta. Con el filtro «Vendedor» puedes ver solo las de una persona.",
      },
      {
        titulo: "Los totales de arriba",
        texto:
          "Suman lo que ves en pantalla: cuánto vendiste, cuánto te costó y cuánto ganaste en ese período.",
      },
    ],
    consejo:
      "Cancelar una venta no se puede deshacer. Si solo cambió una cantidad, cancélala y regístrala de nuevo.",
  },

  "/ventas/nueva": {
    icono: "🛒",
    titulo: "Registrar una venta",
    resumen: "Esta es la pantalla que más vas a usar: aquí cobras a tus clientes.",
    pasos: [
      {
        titulo: "1. Busca el producto",
        texto:
          "Escribe el nombre en el buscador de la izquierda. Aparecerá la lista con su precio y cuántas unidades te quedan.",
      },
      {
        titulo: "2. Escribe cuántos y toca Agregar",
        texto:
          "En la casilla junto al producto escribe la cantidad (por ejemplo 5 para arroz o 24 para refrescos) y toca «Agregar». Si la dejas vacía, agrega 1. También puedes pulsar Enter.",
      },
      {
        titulo: "Varios productos en la misma venta",
        texto:
          "Repite el paso anterior con cada producto: 5 arroz, 24 refrescos, 2 aceites… Todos se van sumando al ticket de la derecha, con el total actualizado.",
      },
      {
        titulo: "3. Descuento y precios",
        texto:
          "Puedes poner un descuento al total. El precio de cada producto solo lo puede cambiar el dueño: los vendedores cobran siempre el precio del catálogo.",
      },
      {
        titulo: "Recargo por transferencia",
        texto:
          "Si eliges «Transferencia» aparece un recuadro para cobrar un por ciento extra (+10%, +20%, +30% o el que escribas). Ejemplo: 3000 con 30% se cobra 3900. Con efectivo no se aplica.",
      },
      {
        titulo: "4. Cobra",
        texto:
          "Revisa el total, elige la forma de pago y toca el botón verde «Cobrar». La existencia baja sola del almacén.",
      },
      {
        titulo: "Cobrar por transferencia",
        texto:
          "Al elegir «Transferencia» aparece un botón que muestra el código QR de Transfermóvil. El cliente lo escanea desde Transferencias y se le rellenan la tarjeta y el móvil a confirmar. El importe lo teclea él: sale en grande en la pantalla.",
      },
      {
        titulo: "Ganancia estimada",
        texto:
          "Antes de cobrar ya te dice cuánto vas a ganar con esa venta. Útil para saber si te conviene hacer un descuento.",
      },
    ],
    consejo:
      "Si un producto aparece en gris es porque está agotado. Regístralo primero como entrada en Movimientos.",
  },

  "/inventario": {
    icono: "🔄",
    titulo: "Movimientos de almacén",
    resumen:
      "Aquí anotas la mercancía que ENTRA (compras) y la que SALE sin venderse (se dañó, se venció).",
    pasos: [
      {
        titulo: "Entrada",
        texto:
          "Cuando te llega mercancía del proveedor. Suma unidades al almacén. Si pones el costo nuevo, el sistema actualiza el precio de costo del producto.",
      },
      {
        titulo: "Salida",
        texto:
          "Cuando pierdes mercancía sin venderla: se rompió, se venció o se la llevaste a alguien. Resta unidades.",
      },
      {
        titulo: "Ajuste",
        texto:
          "Cuando cuentas físicamente y el número no cuadra con el sistema. Escribes la cantidad real que hay y queda corregido.",
      },
      {
        titulo: "Revertir",
        texto:
          "Si te equivocaste al registrar, toca «Revertir» y la existencia vuelve como estaba.",
      },
    ],
    consejo:
      "Las salidas por venta aparecen solas aquí; no necesitas anotarlas a mano.",
  },

  "/categorias": {
    icono: "🏷️",
    titulo: "Categorías",
    resumen:
      "Sirven para agrupar productos parecidos y ver qué tipo de mercancía te deja más dinero.",
    pasos: [
      {
        titulo: "Para qué sirven",
        texto:
          "Si agrupas en «Bebidas», «Abarrotes», «Limpieza», etc., los reportes te dirán cuál de esas líneas es la más rentable.",
      },
      {
        titulo: "Crear una",
        texto:
          "Toca «+ Nueva categoría», ponle nombre y elige un color para distinguirla en las listas.",
      },
      {
        titulo: "Si borras una",
        texto:
          "Los productos NO se borran: solo se quedan sin categoría y puedes asignarles otra después.",
      },
    ],
    consejo: "Con 5 a 8 categorías es suficiente. Demasiadas complican más de lo que ayudan.",
  },

  "/proveedores": {
    icono: "🚚",
    titulo: "Proveedores",
    resumen: "La agenda de las personas o empresas que te venden la mercancía.",
    pasos: [
      {
        titulo: "Guardar un proveedor",
        texto:
          "Toca «+ Nuevo proveedor» y anota su nombre y teléfono. Así no lo buscas en papelitos cuando necesites pedir.",
      },
      {
        titulo: "Asociarlo a productos",
        texto:
          "Al crear o editar un producto puedes elegir quién te lo surte. Luego verás cuánto dinero tienes invertido con cada proveedor.",
      },
    ],
    consejo: "Anota en «Notas» los días que entrega o si te da crédito.",
  },

  "/reportes": {
    icono: "📈",
    titulo: "Reportes",
    resumen:
      "Para analizar tu negocio con calma: elige un período y mira qué se vendió y cuánto ganaste.",
    pasos: [
      {
        titulo: "Elegir el período",
        texto:
          "Usa los botones rápidos (Hoy, 7 días, Este mes, Este año) o pon tus propias fechas y toca «Aplicar».",
      },
      {
        titulo: "Ticket promedio",
        texto:
          "Cuánto gasta en promedio cada cliente. Si sube, es que estás vendiendo más por visita.",
      },
      {
        titulo: "Por categoría y por producto",
        texto:
          "Te dice qué te deja más dinero. Ojo: a veces lo que más se vende NO es lo que más gana.",
      },
      {
        titulo: "Por forma de pago",
        texto: "Cuánto entró en efectivo, tarjeta o transferencia.",
      },
    ],
    consejo:
      "Mira el mes completo cada fin de mes y compáralo con el anterior: así ves si vas creciendo.",
  },

  "/red": {
    icono: "📶",
    titulo: "Usar desde el celular",
    resumen:
      "Abre la cámara del celular, apunta al código QR y listo: se abre el sistema en el teléfono.",
    pasos: [
      {
        titulo: "Mismo WiFi",
        texto:
          "El celular y esta computadora deben estar conectados a la misma red WiFi. Ojo con las redes de «invitados»: son distintas.",
      },
      {
        titulo: "La computadora encendida",
        texto:
          "Esta PC debe quedar prendida y con el sistema abierto, porque es la que guarda los datos.",
      },
      {
        titulo: "Si el QR no funciona",
        texto:
          "Escribe a mano en el navegador del celular la dirección que aparece debajo del código.",
      },
      {
        titulo: "Cada quien con su cuenta",
        texto:
          "En el celular se pide usuario y contraseña, igual que en la computadora. Nadie entra sin su cuenta.",
      },
    ],
    consejo:
      "En el celular usa «Agregar a pantalla de inicio» para abrirlo como si fuera una aplicación.",
  },

  "/ajustes": {
    icono: "⚙️",
    titulo: "Ajustes",
    resumen: "Los datos de tu negocio y tu contraseña.",
    pasos: [
      {
        titulo: "Datos del negocio",
        texto:
          "Cambia el nombre que aparece en el sistema, tu nombre, la moneda y el logo. El logo sale en el menú y en el catálogo de tus clientes.",
      },
      {
        titulo: "Contraseña",
        texto:
          "Cámbiala cuando quieras. Necesitas escribir la actual para poner una nueva.",
      },
      {
        titulo: "Tarjetas para cobrar",
        texto:
          "Agrega la tarjeta donde recibes transferencias. Necesita los 16 dígitos y el móvil de 8 dígitos asociado: con esos dos datos se arma el código QR que lee Transfermóvil.",
      },
      {
        titulo: "Vendedores",
        texto:
          "Crea una cuenta para cada empleado que atiende el mostrador. Ellos solo pueden registrar y ver ventas: no ven costos, ganancias ni reportes, y no pueden tocar los productos.",
      },
      {
        titulo: "Aparatos con sesión abierta",
        texto:
          "Muestra cada teléfono o computadora que entró con tu contraseña. Si ves uno que no reconoces, cambia la contraseña de inmediato.",
      },
      {
        titulo: "Catálogo para clientes",
        texto:
          "Puedes publicar una página con tus productos y precios que vea cualquiera, sin contraseña. Solo muestra nombre, precio y si hay o no: nunca tus costos ni tus ganancias. Viene apagada; tú decides si la enciendes.",
      },
      {
        titulo: "Verlo desde fuera del WiFi",
        texto:
          "Pulsa el botón morado «Activar para internet». Te da una dirección web que puedes mandar por WhatsApp. Ojo: la dirección 192.168.x.x solo sirve dentro de tu WiFi, nunca desde fuera.",
      },
      {
        titulo: "Dirección que no cambie",
        texto:
          "La dirección gratuita cambia cada vez que la activas. Si quieres una fija (catalogo.tunegocio.com), necesitas una cuenta gratis de Cloudflare y un dominio. Está explicado en la misma pantalla.",
      },
      {
        titulo: "Varias sucursales (gratis)",
        texto:
          "Esta computadora puede hacer de servidor para tus otras tiendas. Activa «Activar para internet» y luego «Acceso para tus otras tiendas». Copia el enlace y úsalo con INSTALAR-SUCURSAL.bat en cada tienda. Todas verán los mismos datos, sin pagar nada.",
      },
      {
        titulo: "Dos enlaces distintos",
        texto:
          "El del catálogo es público (clientes, solo precios). El de sucursales lleva una clave secreta y da acceso al sistema completo. No compartas por error el de sucursales con un cliente.",
      },
      {
        titulo: "Dónde están tus datos",
        texto:
          "Abajo se muestra la carpeta exacta donde se guarda todo, con un botón para copiar la ruta. Cierra el sistema y copia esa carpeta a una USB: ese es tu respaldo.",
      },
      {
        titulo: "Borrar historial viejo",
        texto:
          "Si tienes muchos años de ventas y quieres liberar espacio, puedes borrar el historial antiguo. Te pedirá la contraseña. Los productos y existencias no se tocan.",
      },
    ],
    consejo:
      "Si cambias la moneda, los números guardados no se convierten: solo cambia el símbolo.",
  },
};

/** Busca la ayuda que corresponde a la dirección actual. */
export function ayudaPara(ruta: string): AyudaPagina | null {
  if (AYUDA[ruta]) return AYUDA[ruta];
  const claves = Object.keys(AYUDA).sort((a, b) => b.length - a.length);
  const encontrada = claves.find((clave) => ruta.startsWith(`${clave}/`));
  return encontrada ? AYUDA[encontrada] : null;
}
