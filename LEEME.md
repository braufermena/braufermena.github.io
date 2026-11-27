# Página de Essence & Co

Sitio estático: abre `index.html` con doble clic para verlo en tu compu, o levanta un servidor local con `py -m http.server 8000` y entra a http://localhost:8000/. Las propuestas de diseño están en `versiones/` (abre `versiones/index.html`). El respaldo de la página antes de reorganizarla es `versiones/version-13-antes-de-reorganizar.html`.

## Orden de la página principal (`index.html`)

Es también el orden del menú de arriba. En celular y tableta el menú se abre en un panel con el botón "menú"; el botón de WhatsApp siempre se ve.

| # | Sección | `id` | En el menú |
|---|---|---|---|
| 1 | Hero: "Tu perfume original, a un mensaje" | `#inicio` | inicio |
| 2 | Franja de confianza (4 puntos) | — | — |
| 3 | Los más pedidos | `#pedidos` | más pedidos |
| 4 | Dos casas: Árabes y Diseñador (al tocarlas, baja al catálogo ya filtrado) | `#casas` | casas |
| 5 | Catálogo completo | `#catalogo` | catálogo |
| 6 | Aviso de decants (solo enlaza a `decants/`) | `#decants-aviso` | decants → `decants/` |
| 7 | Mayoreo para revender, con la escala de precios por volumen | `#mayoreo` | mayoreo |
| 8 | Programa de Socios | `#socios` | socios |
| 9 | Cómo pedir, formas de pago y entregas | `#como` | cómo pedir |
| 10 | Preguntas frecuentes | `#preguntas` | preguntas |
| 11 | Cierre "Tu próximo perfume, a un mensaje" y pie | `#contacto` | — |

El espacio entre secciones es el mismo en toda la página: la variable `--ritmo` en `:root`.

**No tocar `decants/`**: esa página va impresa en el QR de las tarjetas. La principal solo la enlaza.

## Cambiar los textos

Todo está en `index.html`, cada sección marcada con un comentario (`<!-- 8 · PROGRAMA DE SOCIOS -->`, etc.).

### Mensajes de WhatsApp

Al final de `index.html`, en el bloque `EDITA AQUÍ`:

| Botón | Clave en `MENSAJES` | Mensaje |
|---|---|---|
| Hero, barra y cierre | `general` | Hola Essence & Co, quiero información de sus perfumes. |
| Pedir lista de mayoreo | `mayoreo` | Hola, quiero la lista de mayoreo de Essence & Co. |
| Quiero ser socio | `socios` | Hola, quiero ser Socio de Essence & Co. ¿Cómo empiezo? |
| "Pedir" de cada frasco | (lo arma el catálogo) | nombre, tamaño y precio del perfume |

Cada botón dice qué mensaje usa con `data-wa="..."`. En el mismo bloque está `DESTACADOS` (los 6 más pedidos).

### Programa de Socios

Busca `<!-- 8 · PROGRAMA DE SOCIOS` en `index.html`:

- **Niveles:** cada tarjeta es un `<li class="nivel">`. La etiqueta de arriba (`<span class="etiqueta">`) dice cuántas piezas pide el nivel y la lista `<ul>` sus beneficios. Las barritas de avance son los `<span class="lleno">` dentro de `.avance` (1, 2 o 3 llenas).
- **Kit de inicio** y **Garantía de rotación:** los dos `<div class="bloque">` de abajo. La letra chica de la garantía es el `<small>`.
- **"Tu nivel no se pierde."** y el botón: en `.cierre-socios`.
- **No publicar:** qué perfumes son "Oro", márgenes o costos, ni el detalle de pagos semanales. Eso va por WhatsApp.

### Escala de mayoreo

Es la tabla `<table class="escala">` dentro de `#mayoreo`. Debe coincidir con la tabla de mayoreo de cada perfume en el catálogo (1-4, 5-14, 15-24, 25-49, 50-99 y 100+ piezas).

### Preguntas frecuentes

Cada pregunta es un `<details name="faq">`: la pregunta va en `<summary>` y la respuesta en `<p>`.

## Carrito (catálogo de la página principal)

En el catálogo de `index.html` cada perfume tiene **Agregar** (y en su ficha, **Agregar al carrito**, más un enlace para pedir solo ese por WhatsApp). Arriba a la derecha aparece el botón flotante **Tu carrito** con el número de piezas.

- En el carrito se cambian cantidades, se quita un perfume o se vacía todo.
- El total usa la escala de mayoreo real de cada perfume según el **total de piezas** del pedido (se pueden combinar perfumes), y avisa cuántas piezas faltan para el siguiente precio.
- **Enviar pedido por WhatsApp** abre tu WhatsApp con la lista escrita: cantidad, perfume, tamaño, precio por pieza, total de piezas y total estimado. Los de preventa salen marcados.
- No hay pago en línea: existencias, envío y pago se confirman por WhatsApp.
- El carrito se guarda en el navegador del cliente: si cierra la página y vuelve, sigue ahí.
- Se activa con el atributo `data-carrito` en `<div data-catalogo ...>`. Las páginas de `versiones/` no lo tienen y siguen pidiendo cada perfume directo por WhatsApp.
- "Los más pedidos" sigue con su botón directo a WhatsApp.

## Imágenes

| Archivo | Dónde va |
|---|---|
| `img/casa-arabe.webp` | Tarjeta Árabes |
| `img/casa-disenador.webp` | Tarjeta Diseñador |
| `img/nicho-ambar.webp` | Mayoreo |
| `img/socios.webp` | Programa de Socios |
| `img/og-essence.jpg` | Imagen al compartir el link (1200 × 630) |

Las cinco son de ambiente, generadas con Higgsfield (GPT Image 2.6): frascos genéricos, sin marcas ni texto. Las fotos de los perfumes del catálogo **no** son IA: son las reales de `catalogo/img/`.

Las `.jpg` viejas de `img/` (casa-arabe, casa-disenador, nicho-ambar) son de Unsplash y solo las usan las páginas de `versiones/`.

## El catálogo (compartido por todas las páginas)

Todo vive en la carpeta `catalogo/`:

| Archivo | Qué es |
|---|---|
| `productos.js` | Los perfumes en stock (23 al 27 nov 2026) con precios, mayoreo, notas y estado. Lo leen todas las páginas. |
| `productos.json` | El archivo original de tu catálogo (de aquí se generó `productos.js`). |
| `img/` | Una foto por perfume en WebP, nombrada con su `id`. |
| `catalogo.js` | El buscador, filtros, fichas, el carrito y los botones de WhatsApp. |
| `catalogo.css` | La estructura del catálogo. Cada página le pone sus propios colores. |
| `stock.js` | Lee el stock en vivo de **Mi stock** (tabla `stock_publico`). Con eso el catálogo marca "Entrega inmediata" o "Sobre pedido" y la página de decants muestra los frascos abiertos con sus precios. Si no hay conexión usa la última copia; si nunca cargó, todo se ve como antes. |

Cómo se comporta:

- **Disponible:** se puede pedir.
- **Preventa:** se puede pedir, con etiqueta "Preventa" (el mensaje de WhatsApp pregunta cuándo llega).
- **Agotado:** oculto; aparece solo si el cliente marca "Mostrar agotados", sin botón de compra.
- **Nuevo:** etiqueta "Nuevo" y sale primero.
- La ficha de cada perfume muestra notas, familias, ocasiones y la tabla de mayoreo (1-4, 5-14, 15-24, 25-49, 50-99 y 100+ piezas).
- Sin foto: se ve "Foto próximamente".

**Para actualizar el catálogo:** cuando tengas un zip nuevo, pásamelo y regenero `productos.js` y las fotos.

## "Los más pedidos" en cada versión

En `index.html` y en cada `versiones/version-N.html`, busca `DESTACADOS` y cambia los `id` (están en `catalogo/productos.json`). La foto, el precio y el botón salen solos del catálogo.

## Otras cosas que se editan

| Quiero cambiar… | Dónde |
|---|---|
| Número de WhatsApp (página principal) | `index.html`: `WHATSAPP` al final y `data-wa="524761102899"` del catálogo |
| Número de WhatsApp (versiones) | `WHATSAPP` y `data-wa` en cada `versiones/version-N.html` |
| Colores y letras de la página principal | `index.html`, arriba, en `:root` (no cambiarlos sin decidirlo antes) |

## Subirla gratis a internet

**Netlify Drop:** entra a https://app.netlify.com/drop y arrastra una carpeta con **solo** esto: `index.html`, `img/`, `catalogo/`, `decants/` (y `versiones/` si quieres que se vean). No subas `.agents/`, `.claude/`, `.impeccable/`, `referencias/` ni `skills-lock.json`: son herramientas de trabajo.

## Por revisar antes de publicar

- **Facebook:** la página se enlazó como `facebook.com/essence_y_co` (en el hero y en el pie, marcado con `PENDIENTE`). Confirma que sea la dirección real.
- **Imagen al compartir:** cuando tengas dominio, cambia `og:image` en `index.html` por la dirección completa (`https://tudominio.com/img/og-essence.jpg`). WhatsApp y Facebook no leen rutas relativas.
- Las fotos de los perfumes vienen de tu catálogo y son pequeñas (200 px); si consigues versiones más grandes se verán más nítidas.
- 8 perfumes no tienen foto (ej. Armaf Odyssey Dubai Chocolat Gourmand: su liga de respaldo no funcionó).
