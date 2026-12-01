/*
  Medición de visitas de Essence & Co (Google Analytics, G-898VVY3YKH).
  La etiqueta de Google va en el <head> de cada página; este archivo agrega:
    - window.medir(evento, datos): manda un evento sin romper nada si Google no cargó (bloqueador, sin internet).
    - click_whatsapp: cualquier enlace a WhatsApp que no sea el botón de enviar pedido del carrito.
    - el aviso de cookies (se oculta con "Entendido" y se recuerda en este navegador).
  Si gtag no carga, la página funciona exactamente igual.
*/
(function () {
  "use strict";

  function medir(evento, datos) { try { if (window.gtag) window.gtag("event", evento, datos || {}); } catch (e) {} }
  window.medir = medir;

  /* --- click_whatsapp: botones y enlaces a WhatsApp (los pedidos del carrito se miden aparte) --- */
  function ubicacion(a) {
    if (a.dataset.ubicacion) return a.dataset.ubicacion;
    if (a.dataset.wa && a.dataset.wa !== "general") return a.dataset.wa;            // mayoreo, socios, decants
    if (a.classList.contains("wa-flotante")) return "boton_flotante";
    if (a.closest(".cc-dialogo")) return "ficha_perfume";
    if (a.closest(".cc-vacio")) return "catalogo_sin_resultados";
    const zona = a.closest("[id], header, nav, footer, aside, section");
    if (zona) return zona.id || zona.className.split(" ")[0] || zona.tagName.toLowerCase();
    return "otro";
  }
  document.addEventListener("click", function (e) {
    const a = e.target.closest && e.target.closest('a[href*="wa.me/"]');
    if (!a || a.closest(".cc-c-panel")) return; // el envío del carrito manda pedido_whatsapp
    medir("click_whatsapp", { ubicacion: ubicacion(a) });
  }, true);

  /* --- aviso de cookies --- */
  const CLAVE = "ec_aviso_cookies";
  let visto = false;
  try { visto = localStorage.getItem(CLAVE) === "1"; } catch (e) {}
  if (visto) return;

  function mostrarAviso() {
    const aviso = document.createElement("div");
    aviso.className = "aviso-cookies";
    aviso.setAttribute("role", "region");
    aviso.setAttribute("aria-label", "Aviso de cookies");
    aviso.innerHTML = '<p>Usamos cookies para saber cuántas personas visitan la página.</p><button type="button">Entendido</button>';
    document.body.appendChild(aviso);
    const raiz = document.documentElement;
    // Los botones flotantes (carrito, WhatsApp) se recorren hacia arriba mientras se ve el aviso
    function ajustar() { raiz.style.setProperty("--alto-aviso-cookies", aviso.offsetHeight + "px"); }
    ajustar();
    raiz.classList.add("con-aviso-cookies");
    let observador = null;
    if ("ResizeObserver" in window) { observador = new ResizeObserver(ajustar); observador.observe(aviso); }
    else addEventListener("resize", ajustar);
    aviso.querySelector("button").addEventListener("click", function () {
      try { localStorage.setItem(CLAVE, "1"); } catch (e) {}
      if (observador) observador.disconnect();
      aviso.remove();
      raiz.classList.remove("con-aviso-cookies");
      raiz.style.removeProperty("--alto-aviso-cookies");
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mostrarAviso);
  else mostrarAviso();
})();
