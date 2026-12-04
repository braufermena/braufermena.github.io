/*
  Sorteo de Navidad Essence & Co · datos y funciones que comparten la página pública y el panel.
  Lo que cambia seguido (fechas, metas, seguidores, abierto, bases, ganadores) vive en Supabase,
  tabla sorteo_config, y se edita desde el panel: essenceyco.com/sorteo/admin/
*/
window.SORTEO = (function () {
  "use strict";

  /* ====== EDITA AQUÍ ====== */
  const SB_URL = "https://edhbznlotzeoyujkwlkg.supabase.co";
  const SB_KEY = "sb_publishable_mW0WOCJs7Rb0DbAoLDbRCQ_YcFtcWV5"; // llave pública (publishable)
  const WHATSAPP = "524761102899";
  const INSTAGRAM = "https://instagram.com/essence_y_co";
  const TIKTOK = "https://www.tiktok.com/@essence_y_co";
  const VIDEO_SORTEO = ""; // pega aquí el enlace del video del sorteo; vacío = no se muestra el botón
  // Premios: ronda 1 (garantizados) y ronda 2 (extra, se desbloquean con las dos metas)
  const PREMIOS = {
    1: [
      { id: "armaf-odyssey-mega", nombre: "Armaf Odyssey Mega", para: "Hombre", valor: 750 },
      { id: "lattafa-yara-edp", nombre: "Lattafa Yara", para: "Mujer", valor: 750 }
    ],
    2: [
      { id: "rasasi-hawas-ice-edp", nombre: "Rasasi Hawas Ice", para: "Hombre", valor: 1100 },
      { id: "armaf-yum-yum", nombre: "Armaf Yum Yum", para: "Mujer", valor: 900 }
    ]
  };
  /* ======================== */

  // Si Supabase no responde, la página se ve con estos datos (los mismos que carga supabase/sorteo.sql)
  const CONFIG_INICIAL = {
    nombre: "Sorteo de Navidad Essence & Co",
    fecha_inicio: "2026-12-06",
    fecha_sorteo: "2026-12-20T20:00:00-06:00",
    meta_ig: 300, seguidores_ig_inicio: 18, seguidores_ig_hoy: 18,
    meta_tt: 500, seguidores_tt_inicio: 20, seguidores_tt_hoy: 20,
    abierto: true, bases: "", ganadores: []
  };
  CONFIG_INICIAL.bases = `BASES DEL SORTEO DE NAVIDAD ESSENCE & CO

Organiza: Essence & Co (@essence_y_co), San Francisco del Rincón, Guanajuato.

Fechas: del domingo 6 de diciembre al domingo 20 de diciembre de 2026. El sorteo se hace el 20 de diciembre a las 8:00 pm (hora del centro de México) y se transmite en vivo o se graba y se publica en nuestras redes.

Premios garantizados (ronda 1):
- Armaf Odyssey Mega (hombre)
- Lattafa Yara (mujer)

Premios extra (ronda 2): se suman si antes del sorteo @essence_y_co llega a 300 seguidores en Instagram y a 500 seguidores en TikTok.
- Rasasi Hawas Ice (hombre)
- Armaf Yum Yum (mujer)

Cómo participar (gratis, sin compra):
1. Sigue a @essence_y_co en Instagram.
2. Comenta el video del sorteo etiquetando a alguien.
3. Regístrate en essenceyco.com/sorteo y guarda tu número de participante.

Requisitos: ser mayor de 18 años y vivir en México. Una participación por persona. Comprar no es requisito ni aumenta tus probabilidades de ganar.

Cómo se elige a los ganadores: al azar entre todas las participaciones válidas. Una participación es válida si sigue a @essence_y_co en Instagram y comentó el video. En cada ronda salen 2 ganadores: el primero elige entre el perfume de hombre y el de mujer, y el segundo se lleva el otro. Nadie puede ganar dos premios.

Entrega: contactamos a los ganadores por WhatsApp. Tienen 48 horas para responder; si no responden, se elige a otro ganador. La entrega es en San Francisco del Rincón o León, Gto., o con envío dentro de México sin costo para el ganador.

Descalificación: se descalifican las cuentas falsas o creadas solo para el sorteo, los perfiles privados en los que no se pueda verificar el seguimiento, quien deje de seguir a @essence_y_co antes del sorteo y quien se registre más de una vez.

Premios: no se cambian por dinero ni por otro producto.

Promoción aparte: quien compre entre el 6 y el 20 de diciembre recibe un decant de regalo. Esta promoción no tiene relación con el sorteo ni da participaciones extra.

Uso del nombre: al participar aceptas que publiquemos tu usuario y tu número de participante para anunciar a los ganadores.

Datos personales: tu nombre, tus usuarios y tu WhatsApp se usan solo para el sorteo y, si lo aceptas, para mandarte promociones de Essence & Co. No los compartimos con nadie, y puedes pedir que los borremos cuando quieras escribiéndonos por WhatsApp.

Cambios: si por causas ajenas a Essence & Co hay que cambiar la fecha del sorteo, lo avisaremos en nuestras redes con anticipación.

Casos no previstos: los resuelve Essence & Co.

Esta promoción no está patrocinada, avalada ni administrada por Instagram, TikTok ni Facebook, ni está asociada a ellos.`;
  const LEYENDA = "Esta promoción no está patrocinada, avalada ni administrada por Instagram, TikTok ni Facebook.";

  const fmt = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
  const precio = n => fmt.format(n);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const wa = texto => "https://wa.me/" + WHATSAPP + (texto ? "?text=" + encodeURIComponent(texto) : "");
  function medir(evento, datos) { try { if (window.gtag) window.gtag("event", evento, datos || {}); } catch (e) {} }

  // Petición a Supabase con la llave pública o con la sesión del panel
  async function api(ruta, opciones) {
    const o = opciones || {};
    const r = await fetch(SB_URL + ruta, {
      method: o.method || "GET",
      headers: Object.assign({ apikey: SB_KEY, Authorization: "Bearer " + (o.token || SB_KEY), "Content-Type": "application/json" }, o.headers || {}),
      body: o.body === undefined ? undefined : JSON.stringify(o.body),
      cache: "no-store"
    });
    const texto = await r.text();
    let datos = null;
    try { datos = texto ? JSON.parse(texto) : null; } catch (e) { datos = texto; }
    if (!r.ok) { const err = new Error((datos && (datos.message || datos.error_description || datos.msg)) || "HTTP " + r.status); err.status = r.status; err.datos = datos; throw err; }
    return datos;
  }

  async function leerConfig() {
    try {
      const filas = await api("/rest/v1/sorteo_config?select=*&limit=1");
      if (Array.isArray(filas) && filas[0]) return Object.assign({}, CONFIG_INICIAL, filas[0], { _desdeSupabase: true });
    } catch (e) {}
    return Object.assign({}, CONFIG_INICIAL);
  }
  async function leerTotal() {
    try { const n = await api("/rest/v1/rpc/sorteo_total", { method: "POST", body: {} }); return typeof n === "number" ? n : null; }
    catch (e) { return null; }
  }

  const cerrado = c => !c.abierto || Date.now() > new Date(c.fecha_sorteo).getTime();
  const metasCumplidas = c => c.seguidores_ig_hoy >= c.meta_ig && c.seguidores_tt_hoy >= c.meta_tt;

  // Normaliza como lo hace Supabase: sin @ y en minúsculas; WhatsApp a 10 dígitos
  const usuario = s => String(s || "").trim().replace(/^@+/, "").toLowerCase();
  function whatsapp10(s) {
    let d = String(s || "").replace(/\D/g, "");
    if (d.length === 13 && d.startsWith("521")) d = d.slice(3);
    else if (d.length === 12 && d.startsWith("52")) d = d.slice(2);
    else if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
    return d;
  }

  // Bases: respeta saltos de línea; títulos y "Etiqueta:" en negritas; listas con "- " y "1. "
  function basesHtml(texto) {
    let t = String(texto || "").trim();
    if (!/no está patrocinada/i.test(t)) t += (t ? "\n\n" : "") + LEYENDA;
    return t.split(/\n\s*\n/).map(bloque => {
      const lineas = bloque.split("\n").map(l => l.trim()).filter(Boolean);
      if (lineas.length === 1 && lineas[0] === lineas[0].toUpperCase() && /[A-ZÁÉÍÓÚÑ]{4}/.test(lineas[0])) return "<h3>" + esc(lineas[0]) + "</h3>";
      let html = "", lista = null;
      lineas.forEach(l => {
        const viñeta = l.match(/^-\s+(.*)$/), numero = l.match(/^\d+\.\s+(.*)$/);
        const tipo = viñeta ? "ul" : numero ? "ol" : null;
        if (tipo) {
          if (lista !== tipo) { if (lista) html += "</" + lista + ">"; html += "<" + tipo + ">"; lista = tipo; }
          html += "<li>" + esc((viñeta || numero)[1]) + "</li>";
          return;
        }
        if (lista) { html += "</" + lista + ">"; lista = null; }
        const m = l.match(/^([^:]{2,60}):\s*(.*)$/);
        html += "<p>" + (m ? "<b>" + esc(m[1]) + ":</b> " + esc(m[2]) : esc(l)) + "</p>";
      });
      if (lista) html += "</" + lista + ">";
      return html;
    }).join("");
  }

  const fechaLarga = iso => new Date(iso).toLocaleString("es-MX", { timeZone: "America/Mexico_City", weekday: "long", day: "numeric", month: "long" }).replace(",", "");
  const horaCorta = iso => new Date(iso).toLocaleTimeString("es-MX", { timeZone: "America/Mexico_City", hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s?a\.?\s?m\.?/i, " am").replace(/\s?p\.?\s?m\.?/i, " pm");
  // Días que faltan según el calendario de la Ciudad de México (0 = hoy es el sorteo)
  function diasFaltan(iso) {
    const dia = d => new Date(d).toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" });
    return Math.round((new Date(dia(iso) + "T12:00:00Z") - new Date(dia(Date.now()) + "T12:00:00Z")) / 864e5);
  }

  return { SB_URL, SB_KEY, WHATSAPP, INSTAGRAM, TIKTOK, VIDEO_SORTEO, PREMIOS, CONFIG_INICIAL, LEYENDA,
    precio, esc, wa, medir, api, leerConfig, leerTotal, cerrado, metasCumplidas, usuario, whatsapp10, basesHtml,
    fechaLarga, horaCorta, diasFaltan };
})();
