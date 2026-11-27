/*
  Stock en vivo de Essence & Co (tabla pública stock_publico de Supabase, la llena "Mi stock").
  Lo usan el catálogo (entrega inmediata / sobre pedido) y la página de decants (aromas disponibles).

  EssenceStock.guardado()  -> última copia guardada en este navegador, o null
  EssenceStock.leer()      -> Promise con las filas actuales; si falla la conexión, la copia guardada; si no hay nada, null
  Una tabla vacía cuenta como "sin datos": la página se queda como sin conexión.
*/
(function () {
  "use strict";
  var SB_URL = "https://edhbznlotzeoyujkwlkg.supabase.co";
  var SB_KEY = "sb_publishable_mW0WOCJs7Rb0DbAoLDbRCQ_YcFtcWV5"; // llave pública (publishable): solo lectura
  var CLAVE = "ec_stock";

  function guardado() {
    try {
      var f = JSON.parse(localStorage.getItem(CLAVE));
      return Array.isArray(f) && f.length ? f : null;
    } catch (e) { return null; }
  }

  var promesa = null;
  function leer() {
    if (promesa) return promesa;
    var control = "AbortController" in window ? new AbortController() : null;
    var reloj = control && setTimeout(function () { control.abort(); }, 8000);
    promesa = fetch(SB_URL + "/rest/v1/stock_publico?select=id,frascos,decant,precio5,precio10,updated_at", {
      headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY },
      cache: "no-store",
      signal: control ? control.signal : undefined
    })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (filas) {
        if (!Array.isArray(filas) || !filas.length) return guardado();
        try { localStorage.setItem(CLAVE, JSON.stringify(filas)); } catch (e) {}
        return filas;
      })
      .catch(function () { return guardado(); })
      .then(function (f) { clearTimeout(reloj); return f; });
    return promesa;
  }

  window.EssenceStock = { guardado: guardado, leer: leer };
})();
