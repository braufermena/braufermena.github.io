(function () {
  "use strict";

  // Número de WhatsApp (con 52 de México). Cámbialo solo aquí.
  var WHATSAPP = "524761102899";

  var MENSAJES = {
    general: "Hola Essence & Co, me interesa un perfume. ¿Me ayudan?",
    otro: "Hola Essence & Co, busco un perfume que no vi en el catálogo: "
  };

  function enlaceWA(texto) {
    return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(texto);
  }

  // Enlaces generales con mensaje ya escrito
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    var msg = MENSAJES[a.getAttribute("data-wa")];
    if (msg) a.href = enlaceWA(msg);
    a.target = "_blank";
    a.rel = "noopener";
  });

  // ——— Mayoreo ———
  var forma = document.getElementById("forma-mayoreo");
  forma.addEventListener("submit", function (e) {
    e.preventDefault();
    var nombre = forma.nombre.value.trim();
    var error = document.getElementById("m-nombre-error");
    if (!nombre) {
      forma.nombre.setAttribute("aria-invalid", "true");
      forma.nombre.setAttribute("aria-describedby", "m-nombre-error");
      error.hidden = false;
      forma.nombre.focus();
      return;
    }
    forma.nombre.removeAttribute("aria-invalid");
    error.hidden = true;

    var ciudad = forma.ciudad.value.trim();
    var piezas = forma.piezas.value;
    var intereses = Array.prototype.map.call(
      forma.querySelectorAll('input[name="interes"]:checked'), function (c) { return c.value; });

    var texto = "Hola Essence & Co, soy " + nombre + (ciudad ? " de " + ciudad : "") +
      ". Quiero comprar por mayoreo para revender";
    if (intereses.length) texto += ", perfumes " + intereses.join(" y ");
    texto += ".";
    if (piezas) texto += " Busco " + piezas.toLowerCase() + " piezas aprox.";
    texto += " ¿Me pasan la lista de precios de mayoreo?";

    window.open(enlaceWA(texto), "_blank", "noopener");
  });
  forma.nombre.addEventListener("input", function () {
    if (forma.nombre.value.trim()) {
      forma.nombre.removeAttribute("aria-invalid");
      document.getElementById("m-nombre-error").hidden = true;
    }
  });

  // ——— Barra de WhatsApp en celular ———
  var barra = document.querySelector(".barra-wa");
  var portada = document.querySelector(".portada");
  var pie = document.querySelector(".pie");
  if ("IntersectionObserver" in window && barra) {
    var enPortada = true, enPie = false;
    var actualizar = function () { barra.classList.toggle("visible", !enPortada && !enPie); };
    new IntersectionObserver(function (en) { enPortada = en[0].isIntersecting; actualizar(); }).observe(portada);
    new IntersectionObserver(function (en) { enPie = en[0].isIntersecting; actualizar(); }).observe(pie);
  }

  var anio = document.getElementById("anio");
  if (anio) anio.textContent = new Date().getFullYear();
})();
