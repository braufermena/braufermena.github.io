# Página de decants · Essence & Co

Esta carpeta es la página a la que lleva el QR de la tarjeta de decants. Es un sitio estático: no necesita servidor ni base de datos.

```
decants/
├── index.html          la página (diseño, textos y funciones)
├── perfumes.json       la lista de perfumes: lo único que editas seguido
├── img/                fotos de perfumes, imagen para compartir y favicon
├── herramientas/
│   ├── config.json     ← AQUÍ va el dominio (un solo lugar)
│   ├── preparar.py     pone el dominio en la página y genera el QR
│   ├── og.html         fuente de la imagen para compartir
│   └── icono.html      fuente del favicon "E&C"
└── qr/                 (se crea al generar el QR)
```

---

## 1. Actualizar perfumes y precios

> **Ahora los aromas salen solos de Mi stock.** Cuando abres un frasco para decants en Mi stock, aparece aquí con sus precios de 5 y 10 ml, y cuando se acaba sale como agotado. `perfumes.json` sirve para dos cosas: dar foto y notas propias a un aroma (si no, se toman del catálogo de frascos) y como respaldo si Mi stock no responde.


Todo está en `perfumes.json`. Ábrelo con el Bloc de notas o VS Code. Cada perfume es un bloque así:

```json
{
  "id": "armaf-odyssey-mandarin-sky",
  "nombre": "Odyssey Mandarin Sky",
  "marca": "Armaf",
  "genero": "Hombre",
  "notas": ["Mandarina", "Jengibre", "Ámbar"],
  "precio5": 89,
  "precio10": 149,
  "foto": "img/armaf-odyssey-mandarin-sky.webp",
  "disponible": true
}
```

| Campo | Qué poner |
|---|---|
| `id` | Un nombre único, en minúsculas y con guiones, sin acentos ni espacios. |
| `nombre` | Como quieres que se vea, y como aparecerá en el mensaje de WhatsApp. |
| `marca` | Armaf, Lattafa, etc. |
| `genero` | Exactamente `Hombre`, `Mujer` o `Unisex` (con mayúscula). Así funcionan los filtros. |
| `notas` | 2 o 3 notas entre comillas, separadas por comas. |
| `precio5` / `precio10` | Solo el número, sin `$` ni comillas. |
| `foto` | Ruta de la foto dentro de `img/`. |
| `disponible` | `true` si lo tienes, `false` si se agotó. |

### Agregar un perfume
1. Guarda la foto en `img/`: cuadrada, con fondo limpio, de 800 px como máximo, en WebP o JPG. Ponle el nombre del `id`, por ejemplo `img/lattafa-asad.webp`.
2. En `perfumes.json`, copia un bloque completo `{ ... }` y pégalo después del último.
3. **Pon una coma** entre bloques: `},` y luego `{`. El último bloque va **sin coma** después de su `}`.
4. Cambia los datos y guarda.

### Marcarlo agotado
Cambia `"disponible": true` por `"disponible": false`. Se verá en gris con la etiqueta AGOTADO y sin botón de pedir.
Si prefieres que los agotados no se vean, abre `index.html`, busca `mostrarAgotados: true` (está al final, en la sección AJUSTES) y cámbialo por `false`.

### Cambiar un precio
Cambia el número de `precio5` o `precio10`. Ejemplo: `"precio5": 95`.

### Orden
No importa en qué orden los escribas: la página muestra primero los disponibles y luego los acomoda por nombre.

### Si algo deja de verse
Si la lista dice “No pudimos cargar la lista de aromas”, casi siempre es una coma de más o de menos en `perfumes.json`. Pega el contenido en https://jsonlint.com para ver en qué renglón está el error.

> Los 4 perfumes que trae el archivo son **de ejemplo** (fotos del catálogo y precios inventados). Cámbialos por tu inventario real antes de publicar.

---

## 2. Otros textos que vas a cambiar

- **Descuento por frasco completo:** en `index.html` busca `[POR DEFINIR]` (hay un comentario `DESCUENTO` justo arriba) y escribe tu regla, por ejemplo `$50 de descuento en el frasco`.
- **Número de WhatsApp:** está en varios links de `index.html` como `524761102899`. Si algún día cambia, usa “Buscar y reemplazar” en todo el archivo.

---

## 3. Ver la página en tu computadora

Si abres `index.html` con doble clic, la página se ve pero **la lista de perfumes no carga** (el navegador no deja leer `perfumes.json` desde el disco). Para verla completa:

```
cd decants
python -m http.server 8000
```

y abre http://localhost:8000 en el navegador. (En VS Code también sirve la extensión Live Server.)

---

## 4. Publicarla en tu dominio

**El link no debe cambiar nunca**, porque va impreso en las tarjetas. Decide la ruta final antes de imprimir; mientras más corta, más simple queda el QR (`/decants` o `/d`).

1. **Pon el dominio** en `herramientas/config.json`:
   ```json
   { "url": "https://essenceyco.com/decants/", "qr_con_src": false }
   ```
   `qr_con_src: true` agrega `?src=qr` al link del QR, para distinguir en tus estadísticas a quien llegó escaneando. Hace el QR un poco más denso; es opcional.

2. **Corre el script una vez** (necesitas Python):
   ```
   cd decants
   python -m pip install segno pillow
   python herramientas/preparar.py
   ```
   Esto pone el dominio en la página (para que el link se vea con la tarjeta al mandarlo por WhatsApp) y crea:
   - `qr/qr-decants.svg` (para la imprenta)
   - `qr/qr-decants.png` (1000 × 1000 px)

   Los dos son QR negro sobre cuadro crema, con corrección de errores Q. Si el QR sale muy denso para 2 cm, usa `python herramientas/preparar.py --nivel M`.

3. **Sube la carpeta**:
   - Si la página principal ya está publicada, sube `decants/` **dentro** de ella, para que quede en `tudominio.com/decants/`.
   - Netlify (app.netlify.com/drop), Cloudflare Pages o GitHub Pages: arrastra la carpeta del sitio y conecta tu dominio desde su panel.
   - No hace falta subir `herramientas/` ni `LEEME.md`, pero no pasa nada si los subes.

4. **Prueba antes de imprimir**:
   - Abre la URL en el celular y revisa que carguen los perfumes y que el botón PEDIR abra WhatsApp con el mensaje.
   - Manda el link por WhatsApp a alguien: debe verse la imagen de la tarjeta.
   - Imprime el QR a tamaño real (unos 2 × 2 cm) y escanéalo con 2 o 3 celulares (iPhone y Android).
   - Deja siempre el cuadro crema alrededor del QR en la tarjeta: el QR blanco sobre fondo oscuro algunos celulares no lo leen.

---

## 5. Imagen para compartir y favicon

Ya vienen hechas en `img/og-tarjeta.jpg` (1200 × 630) e `img/favicon-*.png`. Si cambias el diseño y quieres regenerarlas, abre `herramientas/og.html` o `herramientas/icono.html` en Chrome o Edge y toma la captura del tamaño indicado, o usa Edge sin ventana:

```
"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --hide-scrollbars --virtual-time-budget=6000 --window-size=1200,630 --screenshot=C:\ruta\og.png herramientas\og.html
```

---

## 6. Ajustes técnicos

- Visitas con Google Analytics (ID `G-898VVY3YKH`): la etiqueta está en el `<head>` y los eventos y el aviso de cookies en `../js/analitica.js`. Si el visitante bloquea Google, la página funciona igual. Al escanear la tarjeta, `?tarjeta=1` se quita de la dirección justo después de que Google registra la visita (o a los 3 segundos si Google no carga).
- Las fuentes (Anton, Sacramento, Montserrat) se cargan de Google Fonts con `display=swap`.
- La animación respeta la opción “reducir movimiento” del celular.
