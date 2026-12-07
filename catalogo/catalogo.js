/*
  Catálogo Essence & Co · motor compartido por todas las páginas.
  Uso: <div data-catalogo data-ruta="catalogo/" data-wa="524761102899"></div>
  Con carrito: agrega el atributo data-carrito
       <div data-catalogo data-carrito data-ruta="catalogo/" data-wa="524761102899"></div>
  Sin data-carrito, cada perfume se pide directo por WhatsApp (como antes).
  Necesita cargar antes catalogo/productos.js
*/
(function () {
  "use strict";
  var D = window.CATALOGO_ESSENCE;
  if (!D) return;
  var P = D.productos;
  var POR_PAGINA = 24;
  var ORDEN_ESTADO = { disponible: 0, preventa: 1, agotado: 2 };
  var TIPOS = ["Diseñador", "Árabe", "Cuba", "Body mist"];
  var ORDEN_TIPO = { "Árabe": 0, "Diseñador": 1, "Cuba": 2, "Body mist": 3 };

  var fmt = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
  function precio(n) { return fmt.format(n); }
  function sinAcentos(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function waLink(num, texto) { return "https://wa.me/" + num + "?text=" + encodeURIComponent(texto); }
  // Google Analytics: si no cargó (bloqueador, sin internet), no pasa nada
  function medir(evento, datos) { try { if (window.gtag) window.gtag("event", evento, datos || {}); } catch (e) {} }

  /* ---------- stock en vivo (catalogo/stock.js). Sin datos, todo funciona como antes ---------- */
  var STOCK = null; // { id: fila } cuando hay datos de Mi stock
  var NIVELES6 = ["1-4", "5-14", "15-24", "25-49", "50-99", "100+"];
  function ponerStock(filas) {
    if (!filas || !filas.length) return;
    STOCK = {};
    filas.forEach(function (f) { if (f && f.id) STOCK[f.id] = f; });
    // Con 0 frascos, Mi stock manda su escala sobre pedido (precios_sp): se muestra esa en lugar de la de productos.js.
    // Si vuelve a haber frascos, regresa su precio de siempre.
    P.forEach(function (p) {
      if (p._orig) { p.precio = p._orig.precio; p.mayoreo = p._orig.mayoreo; delete p._orig; }
      var f = STOCK[p.id], sp = f && f.precios_sp;
      if (f && !(f.frascos > 0) && Array.isArray(sp) && sp.length === 6 && +sp[0] > 0) {
        p._orig = { precio: p.precio, mayoreo: p.mayoreo };
        p.precio = +sp[0];
        p.mayoreo = NIVELES6.map(function (n, i) { return [n, +sp[i] || +sp[0]]; });
      }
    });
  }
  // Perfumes que no tenemos en stock y se piden al proveedor (catalogo/sobre-pedido.json)
  function sobrePedido(p) { return p.entrega === "sobre_pedido"; }
  function inmediata(p) { return !sobrePedido(p) && !!(STOCK && STOCK[p.id] && STOCK[p.id].frascos > 0); }
  function agotado(p) { return !STOCK && !sobrePedido(p) && p.estado === "agotado"; }
  function preventa(p) { return !STOCK && !sobrePedido(p) && p.estado === "preventa"; }
  // Orden por entrega: 0 entrega inmediata, 1 resto del stock, 2 sobre pedido
  function grupoEntrega(p) { return inmediata(p) ? 0 : sobrePedido(p) ? 2 : 1; }
  if (window.EssenceStock) ponerStock(window.EssenceStock.guardado());

  function mensaje(p) {
    if (sobrePedido(p)) return "Hola Essence & Co, quiero el " + p.nombre_completo + " (sobre pedido). ¿Me confirmas disponibilidad y tiempo de entrega?";
    var base = "Hola Essence & Co, quiero pedir " + p.nombre_completo + " (" + p.tamano + ") de " + precio(p.precio);
    if (STOCK) return inmediata(p) ? base + " (entrega inmediata)" : base + ". ¿Me confirman el tiempo de entrega?";
    return preventa(p) ? base + ". Lo vi en preventa, ¿cuándo llega?" : base + ". ¿Está disponible?";
  }
  function foto(p, ruta, clase) {
    return p.img
      ? '<img class="' + (clase || "") + '" src="' + ruta + "img/" + p.img + '" alt="' + esc(p.nombre_completo) + '" loading="lazy" decoding="async">'
      : '<span class="cc-sinfoto">Foto próximamente</span>';
  }
  function etiquetas(p) {
    var h = "";
    if (sobrePedido(p)) h += '<span class="cc-etq cc-etq--pedido">Sobre pedido · 3 a 7 días</span>';
    else if (STOCK) h += inmediata(p) ? '<span class="cc-etq cc-etq--inmediata">Entrega inmediata</span>' : '<span class="cc-etq cc-etq--pedido">Sobre pedido</span>';
    else if (p.estado === "agotado") h += '<span class="cc-etq cc-etq--agotado">Agotado</span>';
    else if (p.estado === "preventa") h += '<span class="cc-etq cc-etq--preventa">Preventa</span>';
    if (p.nuevo) h += '<span class="cc-etq cc-etq--nuevo">Nuevo</span>';
    return h ? '<span class="cc-etqs">' + h + "</span>" : "";
  }
  function avisoPedido(p) {
    return STOCK && !inmediata(p) && !sobrePedido(p) ? '<p class="cc-similar cc-entrega">Sobre pedido: te confirmamos el tiempo de entrega por WhatsApp.</p>' : "";
  }

  var familias = [];
  P.forEach(function (p) { p.familias.forEach(function (f) { if (familias.indexOf(f) < 0) familias.push(f); }); });
  familias.sort(function (a, b) { return a.localeCompare(b, "es"); });

  // Kits para revendedores (catalogo/kits.js): entran al carrito como una sola línea, a precio fijo
  var KITS = (window.KITS_ESSENCE || []).map(function (k) {
    var conFoto = k.items.filter(function (i) { return i.img; })[0];
    return {
      id: k.id, nombre: k.nombre, marca: "Kit para revender", nombre_completo: k.nombre,
      tamano: k.piezas + " perfumes", precio: k.precio, mayoreo: [], estado: "disponible",
      img: conFoto ? conFoto.img : null, kit: k
    };
  });
  function esKit(p) { return !!(p && p.kit); }
  function porId(id) { return P.filter(function (p) { return p.id === id; })[0] || KITS.filter(function (k) { return k.id === id; })[0]; }

  /* ---------- carrito: se arma el pedido y se manda completo por WhatsApp ---------- */
  var ICONO_BOLSA = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 7h11l-.8 9.2a1.5 1.5 0 0 1-1.5 1.3H6.8a1.5 1.5 0 0 1-1.5-1.3L4.5 7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M7.5 7V5.5a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  function minimo(fila) { return parseInt(String(fila[0]).match(/\d+/), 10) || 1; }
  function rangoTexto(fila) {
    var t = String(fila[0]);
    if (/\+/.test(t)) return minimo(fila) + " o más piezas";
    var n = t.match(/\d+/g) || [];
    return n.length > 1 ? n[0] + " a " + n[1] + " piezas" : t + " piezas";
  }
  function filaMayoreo(p, total) {
    var fila = null;
    (p.mayoreo || []).forEach(function (m) { if (total >= minimo(m)) fila = m; });
    return fila;
  }
  function unitario(p, total) { var f = filaMayoreo(p, total); return f ? f[1] : p.precio; }

  function crearCarrito(raiz, ruta, num) {
    var CLAVE = "essence-carrito-v1";
    var items = leer();

    function leer() {
      try {
        var o = JSON.parse(localStorage.getItem(CLAVE) || "{}"), r = {};
        Object.keys(o).forEach(function (id) {
          var p = porId(id), n = parseInt(o[id], 10);
          if (p && !agotado(p) && n > 0) r[id] = Math.min(n, 999);
        });
        return r;
      } catch (e) { return {}; }
    }
    function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(items)); } catch (e) {} }
    function ids() { return Object.keys(items).filter(function (id) { return porId(id); }); }
    // Piezas: los kits cuentan sus perfumes. La escala de mayoreo de los perfumes sueltos se calcula
    // solo con los sueltos, porque el kit ya trae su propio precio.
    function piezas() { return ids().reduce(function (s, id) { var p = porId(id); return s + items[id] * (esKit(p) ? p.kit.piezas : 1); }, 0); }
    function sueltas() { return ids().reduce(function (s, id) { return s + (esKit(porId(id)) ? 0 : items[id]); }, 0); }
    function total() { var n = sueltas(); return ids().reduce(function (s, id) { return s + unitario(porId(id), n) * items[id]; }, 0); }
    // La escala la da el primer perfume que tenga tabla de mayoreo (todas usan los mismos rangos)
    function escala() { var p = ids().map(porId).filter(function (x) { return !esKit(x) && x.mayoreo && x.mayoreo.length; })[0]; return p ? p.mayoreo : []; }

    function textoPedido() {
      var n = sueltas(), lineas = ["Hola Essence & Co, quiero hacer este pedido:", ""];
      ids().forEach(function (id) {
        var p = porId(id);
        lineas.push("• " + items[id] + " × " + p.nombre_completo + " (" + p.tamano + ") · " + precio(unitario(p, n)) + " c/u" + (inmediata(p) ? " (entrega inmediata)" : sobrePedido(p) ? " (sobre pedido)" : preventa(p) ? " [preventa]" : ""));
        if (esKit(p)) p.kit.items.forEach(function (i) {
          lineas.push("    – " + i.nombre + " · " + i.marca + (i.cantidad > 1 ? " × " + i.cantidad : ""));
        });
      });
      var fila = escala().filter(function (m) { return n >= minimo(m); }).pop();
      lineas.push("", "Piezas: " + piezas(), "Total estimado: " + precio(total()) + (fila && minimo(fila) > 1 ? " (precio de mayoreo, " + rangoTexto(fila) + ")" : ""), "", "¿Me confirman existencias y la entrega?");
      return lineas.join("\n");
    }

    // Botón flotante y panel (viven dentro del catálogo para heredar sus colores)
    var boton = document.createElement("button");
    boton.type = "button";
    boton.className = "cc-c-boton";
    boton.setAttribute("aria-haspopup", "dialog");
    raiz.appendChild(boton);
    var panel = document.createElement("dialog");
    panel.className = "cc-dialogo cc-c-panel";
    panel.setAttribute("aria-labelledby", "cc-c-titulo");
    raiz.appendChild(panel);
    var aviso = document.createElement("p");
    aviso.className = "cc-oculto";
    aviso.setAttribute("aria-live", "polite");
    raiz.appendChild(aviso);

    function pintarBoton() {
      var n = piezas();
      boton.hidden = n === 0;
      boton.innerHTML = ICONO_BOLSA + "<span>Tu carrito</span><b>" + n + "</b>";
      boton.setAttribute("aria-label", "Ver tu carrito: " + (n === 1 ? "1 pieza" : n + " piezas"));
    }

    function pintarPanel() {
      var n = sueltas(), lista = ids();
      var esc_ = escala();
      var fila = esc_.filter(function (m) { return n >= minimo(m); }).pop();
      var siguiente = esc_.filter(function (m) { return minimo(m) > n; })[0];
      var nivel = "";
      var conKit = lista.some(function (id) { return esKit(porId(id)); });
      var sueltasTxt = conKit ? " sueltas" : ""; // con kit, la escala cuenta solo los perfumes sueltos
      if (n && fila && minimo(fila) > 1) nivel = "Precio de mayoreo aplicado: " + rangoTexto(fila) + (conKit ? " sueltas" : "") + ".";
      if (n && siguiente) {
        var faltan = minimo(siguiente) - n;
        nivel += (nivel ? " " : "") + (faltan === 1 ? "Con 1 pieza" + (conKit ? " suelta" : "") + " más" : "Con " + faltan + " piezas" + sueltasTxt + " más") + " baja el precio por pieza (puedes combinar perfumes)." + (conKit ? " Los kits ya tienen su propio precio." : "");
      }
      panel.innerHTML =
        '<div class="cc-c">' +
          '<div class="cc-c-cabeza"><h3 class="cc-d-nombre" id="cc-c-titulo">Tu pedido</h3>' +
            '<button type="button" class="cc-cerrar" aria-label="Cerrar"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></div>' +
          (lista.length
            ? '<ul class="cc-c-lista">' + lista.map(function (id) {
                var p = porId(id), u = unitario(p, n);
                return '<li class="cc-c-item">' +
                  '<div class="cc-c-foto">' + foto(p, ruta) + "</div>" +
                  '<div class="cc-c-info">' +
                    '<p class="cc-marca">' + esc(p.marca) + "</p>" +
                    '<p class="cc-c-nombre">' + esc(p.nombre) + "</p>" +
                    '<p class="cc-meta">' + esc(p.tamano) + " · " + precio(u) + " c/u" + (esKit(p) ? "" : sobrePedido(p) ? " · Sobre pedido · 3 a 7 días" : STOCK ? (inmediata(p) ? " · Entrega inmediata" : " · Sobre pedido") : preventa(p) ? " · Preventa" : "") + "</p>" +
                    '<div class="cc-c-cant">' +
                      '<button type="button" data-menos="' + id + '" aria-label="Quitar una pieza de ' + esc(p.nombre) + '">−</button>' +
                      '<span>' + items[id] + "</span>" +
                      '<button type="button" data-mas="' + id + '" aria-label="Agregar una pieza de ' + esc(p.nombre) + '">+</button>' +
                      '<button type="button" class="cc-detalles" data-quitar="' + id + '">Quitar</button>' +
                    "</div>" +
                  "</div>" +
                  '<p class="cc-c-linea">' + precio(u * items[id]) + "</p>" +
                "</li>";
              }).join("") + "</ul>" +
              (nivel ? '<p class="cc-c-nivel">' + nivel + "</p>" : "") +
              '<p class="cc-c-letra">Te confirmamos existencias y el costo de envío por WhatsApp antes de pagar.</p>' +
              '<button type="button" class="cc-detalles cc-c-vaciar" data-vaciar>Vaciar carrito</button>' +
              // Total y botón de enviar: siempre visibles abajo del panel
              '<div class="cc-c-resumen">' +
                '<p class="cc-c-fila cc-c-total"><span>Total · ' + (piezas() === 1 ? "1 pieza" : piezas() + " piezas") + "</span><b>" + precio(total()) + "</b></p>" +
                '<a class="cc-pedir cc-pedir--grande cc-c-enviar" target="_blank" rel="noopener" href="' + waLink(num, textoPedido()) + '">Enviar pedido por WhatsApp</a>' +
              "</div>"
            : '<p class="cc-c-vacio">Tu carrito está vacío. Agrega perfumes desde el catálogo y aquí armas tu pedido.</p>') +
        "</div>";
    }

    function cambio(foco) {
      guardar(); pintarBoton();
      if (panel.open) {
        pintarPanel();
        var f = foco && panel.querySelector(foco);
        (f || panel.querySelector(".cc-cerrar")).focus();
      }
    }

    function agregar(id) {
      var p = porId(id);
      if (!p || agotado(p)) return;
      items[id] = (items[id] || 0) + 1;
      cambio();
      if (esKit(p)) medir("add_to_cart", { item_id: p.id, item_name: p.nombre, price: p.precio, pagina: "principal", tipo: "kit" });
      else medir("add_to_cart", { item_id: p.id, item_name: p.nombre_completo, price: p.precio, pagina: "principal" });
      aviso.textContent = p.nombre + " agregado al carrito. Llevas " + piezas() + (piezas() === 1 ? " pieza." : " piezas.");
      boton.classList.remove("cc-c-salta"); void boton.offsetWidth; boton.classList.add("cc-c-salta");
    }

    function abrirPanel() {
      pintarPanel();
      if (panel.showModal) panel.showModal(); else panel.setAttribute("open", "");
    }

    boton.addEventListener("click", abrirPanel);
    panel.addEventListener("click", function (e) {
      if (e.target.closest(".cc-c-enviar")) { medir("pedido_whatsapp", { pagina: "principal", total: total(), piezas: piezas(), con_codigo: false }); return; }
      if (e.target === panel || e.target.closest(".cc-cerrar")) { panel.close(); return; }
      var b = e.target.closest("button");
      if (!b) return;
      var id;
      if ((id = b.getAttribute("data-mas"))) { items[id] = Math.min((items[id] || 0) + 1, 999); cambio('[data-mas="' + id + '"]'); }
      else if ((id = b.getAttribute("data-menos"))) {
        items[id] = (items[id] || 0) - 1;
        if (items[id] <= 0) { delete items[id]; cambio(); } else cambio('[data-menos="' + id + '"]');
      }
      else if ((id = b.getAttribute("data-quitar"))) { delete items[id]; cambio(); }
      else if (b.hasAttribute("data-vaciar")) { items = {}; cambio(); }
    });
    // Si cambia en otra pestaña, se actualiza aquí también
    addEventListener("storage", function (e) { if (e.key === CLAVE) { items = leer(); pintarBoton(); if (panel.open) pintarPanel(); } });

    pintarBoton();
    return { refrescar: function () { items = leer(); pintarBoton(); if (panel.open) pintarPanel(); }, agregar: agregar, abrir: abrirPanel, piezas: piezas, cantidad: function (id) { return items[id] || 0; } };
  }

  // Botón "Agregar" -> confirma un momento con "Agregado"
  function confirmar(b, texto) {
    var original = b.getAttribute("data-texto") || b.textContent;
    b.setAttribute("data-texto", original);
    b.textContent = texto;
    b.classList.add("cc-agregado");
    clearTimeout(b._t);
    b._t = setTimeout(function () { b.textContent = original; b.classList.remove("cc-agregado"); }, 1400);
  }

  function iniciar(raiz) {
    var ruta = raiz.getAttribute("data-ruta") || "catalogo/";
    var num = raiz.getAttribute("data-wa") || "524761102899";
    var estado = { q: "", tipo: "", genero: "", familia: "", orden: "recomendados", agotados: false, inmediata: false, mostrar: POR_PAGINA };
    var carrito = null;

    raiz.classList.add("cc");
    raiz.innerHTML =
      '<div class="cc-barra">' +
        '<label class="cc-buscar"><span class="cc-oculto">Buscar perfume</span>' +
          '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M13 13l4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' +
          '<input type="search" placeholder="Busca por nombre, marca o nota" autocomplete="off"></label>' +
        '<div class="cc-chips" role="group" aria-label="Tipo de perfume">' +
          '<button type="button" class="cc-chip" data-tipo="" aria-pressed="true">Todos</button>' +
          TIPOS.filter(function (t) { return P.some(function (x) { return x.tipo === t; }); }).map(function (t) { return '<button type="button" class="cc-chip" data-tipo="' + t + '" aria-pressed="false">' + (t === "Árabe" ? "Árabes" : t) + "</button>"; }).join("") +
          '<button type="button" class="cc-chip cc-chip--inmediata" data-inmediata aria-pressed="false" hidden>Entrega inmediata</button>' +
        "</div>" +
        '<div class="cc-selects">' +
          '<label><span>Para</span><select data-f="genero"><option value="">Todos</option><option>Hombre</option><option>Mujer</option><option>Unisex</option></select></label>' +
          '<label><span>Familia</span><select data-f="familia"><option value="">Todas</option>' + familias.map(function (f) { return "<option>" + esc(f) + "</option>"; }).join("") + "</select></label>" +
          '<label><span>Ordenar</span><select data-f="orden"><option value="recomendados">Recomendados</option><option value="menor">Precio: menor a mayor</option><option value="mayor">Precio: mayor a menor</option><option value="nuevos">Nuevos primero</option></select></label>' +
          '<label class="cc-check cc-check-agotados"><input type="checkbox" data-f="agotados"> <span>Mostrar agotados</span></label>' +
        "</div>" +
      "</div>" +
      '<p class="cc-cuenta" aria-live="polite"></p>' +
      '<ul class="cc-grid"></ul>' +
      '<p class="cc-vacio" hidden>No encontramos perfumes con esa búsqueda. <a target="_blank" rel="noopener" href="' + waLink(num, "Hola Essence & Co, busco un perfume que no encontré en el catálogo: ") + '">Pregúntanos por WhatsApp</a> y te lo conseguimos.</p>' +
      '<div class="cc-masbox"><button type="button" class="cc-mas">Ver más perfumes</button></div>' +
      '<p class="cc-actualizado">Catálogo actualizado el ' + new Date(D.actualizado + "T12:00:00").toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" }) + ". Precios en pesos mexicanos.</p>" +
      '<dialog class="cc-dialogo" aria-labelledby="cc-d-titulo"></dialog>';

    if (raiz.hasAttribute("data-carrito")) carrito = crearCarrito(raiz, ruta, num);
    function botonPedir(p) {
      return carrito
        ? '<button type="button" class="cc-pedir cc-agregar" data-agregar="' + p.id + '" aria-label="Agregar ' + esc(p.nombre_completo) + ' al carrito">Agregar</button>'
        : '<a class="cc-pedir" target="_blank" rel="noopener" href="' + waLink(num, mensaje(p)) + '" aria-label="Pedir ' + esc(p.nombre_completo) + ' por WhatsApp">Pedir</a>';
    }

    var grid = raiz.querySelector(".cc-grid");
    var cuenta = raiz.querySelector(".cc-cuenta");
    var vacio = raiz.querySelector(".cc-vacio");
    var mas = raiz.querySelector(".cc-mas");
    var dialogo = raiz.querySelector(".cc-dialogo");

    function filtrar() {
      var q = sinAcentos(estado.q).trim();
      var lista = P.filter(function (p) {
        if (!estado.agotados && agotado(p)) return false;
        if (STOCK && estado.inmediata && !inmediata(p)) return false;
        if (estado.tipo && p.tipo !== estado.tipo) return false;
        if (estado.genero && p.genero !== estado.genero) return false;
        if (estado.familia && p.familias.indexOf(estado.familia) < 0) return false;
        if (q) {
          var texto = sinAcentos([p.nombre_completo, p.marca, p.salida, p.corazon, p.fondo, p.similar, p.familias.join(" ")].join(" "));
          return q.split(/\s+/).every(function (w) { return texto.indexOf(w) >= 0; });
        }
        return true;
      });
      lista.sort(function (a, b) {
        var g = grupoEntrega(a) - grupoEntrega(b);
        if (g) return g;
        if (estado.orden === "menor") return a.precio - b.precio;
        if (estado.orden === "mayor") return b.precio - a.precio;
        var e = ORDEN_ESTADO[a.estado] - ORDEN_ESTADO[b.estado];
        if (estado.orden === "nuevos" && a.nuevo !== b.nuevo) return a.nuevo ? -1 : 1;
        if (e) return e;
        if (a.nuevo !== b.nuevo) return a.nuevo ? -1 : 1;
        var t = (ORDEN_TIPO[a.tipo] || 0) - (ORDEN_TIPO[b.tipo] || 0);
        if (t) return t;
        return a.nombre_completo.localeCompare(b.nombre_completo, "es");
      });
      return lista;
    }

    function tarjeta(p) {
      var sinStock = agotado(p);
      return '<li class="cc-card' + (sinStock ? " cc-card--agotado" : "") + '">' +
        '<button type="button" class="cc-foto" data-id="' + p.id + '" aria-label="Ver detalles de ' + esc(p.nombre_completo) + '">' + foto(p, ruta) + etiquetas(p) + "</button>" +
        '<div class="cc-info">' +
          '<p class="cc-marca">' + esc(p.marca) + "</p>" +
          '<h3 class="cc-nombre">' + esc(p.nombre) + "</h3>" +
          '<p class="cc-meta">' + esc(p.tamano) + " · " + esc(p.genero) + " · " + esc(p.tipo) + "</p>" +
          (p.similar ? '<p class="cc-similar">Similar a ' + esc(p.similar) + "</p>" : "") +
          avisoPedido(p) +
          '<div class="cc-pie">' +
            '<p class="cc-precio">' + precio(p.precio) + "</p>" +
            '<div class="cc-acciones">' +
              '<button type="button" class="cc-detalles" data-id="' + p.id + '">Detalles</button>' +
              (sinStock ? "" : botonPedir(p)) +
            "</div>" +
          "</div>" +
        "</div>" +
      "</li>";
    }

    function pintar() {
      var lista = filtrar();
      grid.innerHTML = lista.slice(0, estado.mostrar).map(tarjeta).join("");
      cuenta.textContent = lista.length === 1 ? "1 perfume" : lista.length + " perfumes";
      vacio.hidden = lista.length > 0;
      mas.parentNode.hidden = lista.length <= estado.mostrar;
      mas.textContent = "Ver más perfumes (" + (lista.length - estado.mostrar) + ")";
    }

    function abrir(id) {
      var p = P.filter(function (x) { return x.id === id; })[0];
      if (!p) return;
      var sinStock = agotado(p);
      dialogo.setAttribute("data-abierto", id);
      var notas = [["Salida", p.salida], ["Corazón", p.corazon], ["Fondo", p.fondo]].filter(function (n) { return n[1]; });
      dialogo.innerHTML =
        '<div class="cc-d">' +
          '<button type="button" class="cc-cerrar" aria-label="Cerrar">' +
            '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>' +
          '<div class="cc-d-foto">' + foto(p, ruta) + etiquetas(p) + "</div>" +
          '<div class="cc-d-info">' +
            '<p class="cc-marca">' + esc(p.marca) + "</p>" +
            '<h3 class="cc-d-nombre" id="cc-d-titulo">' + esc(p.nombre) + "</h3>" +
            '<p class="cc-meta">' + esc(p.tamano) + " · " + esc(p.genero) + " · " + esc(p.tipo) + (p.intensidad ? " · Intensidad " + esc(p.intensidad.toLowerCase()) : "") + "</p>" +
            (p.similar ? '<p class="cc-similar">Similar a ' + esc(p.similar) + "</p>" : "") +
            '<p class="cc-d-precio">' + precio(p.precio) + " <span>precio al público (1 a 4 piezas)</span></p>" +
            avisoPedido(p) +
            (notas.length ? '<dl class="cc-notas">' + notas.map(function (n) { return "<div><dt>" + n[0] + "</dt><dd>" + esc(n[1]) + "</dd></div>"; }).join("") + "</dl>" : "") +
            (p.familias.length ? '<p class="cc-grupo"><span>Familias</span>' + p.familias.map(function (f) { return '<em class="cc-tag">' + esc(f) + "</em>"; }).join("") + "</p>" : "") +
            (p.ocasiones.length ? '<p class="cc-grupo"><span>Ocasiones</span>' + p.ocasiones.map(function (f) { return '<em class="cc-tag">' + esc(f) + "</em>"; }).join("") + "</p>" : "") +
            '<details class="cc-mayoreo"' + (sinStock ? "" : " open") + "><summary>Precios de mayoreo</summary>" +
              '<table><thead><tr><th scope="col">Piezas en tu pedido</th><th scope="col">Precio por pieza</th></tr></thead><tbody>' +
              p.mayoreo.map(function (m) { return "<tr><td>" + esc(m[0]) + "</td><td>" + precio(m[1]) + "</td></tr>"; }).join("") +
              "</tbody></table><p>Se toma el total de piezas de tu pedido.</p></details>" +
            (sinStock
              ? '<p class="cc-d-agotado">Agotado por ahora. <a target="_blank" rel="noopener" href="' + waLink(num, "Hola Essence & Co, ¿me avisan cuando vuelva " + p.nombre_completo + "?") + '">Avísame cuando vuelva</a></p>'
              : carrito
                ? '<button type="button" class="cc-pedir cc-pedir--grande cc-agregar" data-agregar="' + p.id + '">Agregar al carrito</button>' +
                  '<p class="cc-d-solo">¿Solo quieres este? <a target="_blank" rel="noopener" href="' + waLink(num, mensaje(p)) + '">Pídelo directo por WhatsApp</a></p>'
                : '<a class="cc-pedir cc-pedir--grande" target="_blank" rel="noopener" href="' + waLink(num, mensaje(p)) + '">Pedir por WhatsApp</a>') +
          "</div>" +
        "</div>";
      dialogo.querySelector(".cc-cerrar").addEventListener("click", function () { dialogo.close(); });
      if (dialogo.open) return;
      if (dialogo.showModal) dialogo.showModal(); else dialogo.setAttribute("open", "");
    }

    dialogo.addEventListener("click", function (e) {
      if (e.target === dialogo) { dialogo.close(); return; }
      var a = carrito && e.target.closest("[data-agregar]");
      if (a) { carrito.agregar(a.getAttribute("data-agregar")); confirmar(a, "Agregado al carrito ✓"); }
    });
    grid.addEventListener("click", function (e) {
      var a = carrito && e.target.closest("[data-agregar]");
      if (a) { carrito.agregar(a.getAttribute("data-agregar")); confirmar(a, "Agregado ✓"); return; }
      var b = e.target.closest("[data-id]");
      if (b) {
        var id = b.getAttribute("data-id");
        abrir(id);
        medir("ver_detalles", { item_id: id, entrega: inmediata(porId(id) || {}) ? "inmediata" : "sobre_pedido" });
      }
    });
    raiz.querySelector(".cc-chips").addEventListener("click", function (e) {
      var b = e.target.closest(".cc-chip"); if (!b) return;
      estado.mostrar = POR_PAGINA;
      if (b.hasAttribute("data-inmediata")) {
        estado.inmediata = !estado.inmediata;
        b.setAttribute("aria-pressed", String(estado.inmediata));
      } else {
        estado.tipo = b.getAttribute("data-tipo");
        raiz.querySelectorAll(".cc-chip[data-tipo]").forEach(function (c) { c.setAttribute("aria-pressed", String(c === b)); });
      }
      pintar();
    });
    var temporizador;
    raiz.querySelector('input[type="search"]').addEventListener("input", function (e) {
      clearTimeout(temporizador);
      temporizador = setTimeout(function () { estado.q = e.target.value; estado.mostrar = POR_PAGINA; pintar(); }, 150);
    });
    raiz.querySelectorAll("[data-f]").forEach(function (s) {
      s.addEventListener("change", function () {
        var k = s.getAttribute("data-f");
        estado[k] = s.type === "checkbox" ? s.checked : s.value;
        estado.mostrar = POR_PAGINA; pintar();
      });
    });
    mas.addEventListener("click", function () { estado.mostrar += POR_PAGINA; pintar(); });

    // Permite que otros botones de la página filtren el catálogo: data-catalogo-tipo="Árabe"
    raiz.filtrarTipo = function (t) {
      var b = raiz.querySelector('.cc-chip[data-tipo="' + t + '"]'); if (b) b.click();
    };
    raiz.abrir = abrir;
    raiz.carrito = carrito;
    if (carrito) window.EssenceCatalogo.carrito = carrito;

    // Con stock en vivo: aparece el chip "Entrega inmediata" y sobra "Mostrar agotados"
    function ajustarControles() {
      raiz.querySelector(".cc-chip--inmediata").hidden = !STOCK;
      raiz.querySelector(".cc-check-agotados").hidden = !!STOCK;
    }
    raiz.refrescarStock = function () {
      ajustarControles();
      if (carrito) carrito.refrescar();
      pintar();
      if (dialogo.open) { var id = dialogo.getAttribute("data-abierto"); if (id) abrir(id); }
    };
    ajustarControles();
    pintar();
  }

  window.EssenceCatalogo = {
    productos: P,
    kits: KITS,
    porId: porId,
    precio: precio,
    mensaje: mensaje,
    inmediata: inmediata,
    hayStock: function () { return !!STOCK; },
    waLink: waLink,
    foto: foto
  };

  function arrancar() {
    document.querySelectorAll("[data-catalogo]").forEach(iniciar);
    // Pide el stock actual a Mi stock; cuando llega, repinta sin recargar
    if (window.EssenceStock) window.EssenceStock.leer().then(function (filas) {
      if (!filas || !filas.length) return;
      ponerStock(filas);
      document.querySelectorAll("[data-catalogo]").forEach(function (r) { if (r.refrescarStock) r.refrescarStock(); });
      document.dispatchEvent(new CustomEvent("essence:stock"));
    });
    document.querySelectorAll("[data-catalogo-tipo]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        var raiz = document.querySelector("[data-catalogo]");
        if (!raiz || !raiz.filtrarTipo) return;
        e.preventDefault();
        raiz.filtrarTipo(b.getAttribute("data-catalogo-tipo"));
        raiz.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar); else arrancar();
})();
