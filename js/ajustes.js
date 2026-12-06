/* Idioma (español / inglés). El sitio va solo en modo oscuro.
   El HTML está en español. Traducir no guarda estado: cada texto se busca en el diccionario
   (data/textos.js) hacia el idioma pedido, y si ya está en el otro idioma se busca al revés.
   Así sirve también para lo que sitio.js escribe después. El idioma inicial lo fija el script
   del <head> (antes de pintar), y aquí se aplica y se cambia. */
(() => {
  const raiz = document.documentElement;
  const EN = (window.TEXTOS && window.TEXTOS.en) || {};
  const ES = {};
  for (const k in EN) ES[EN[k]] = k;
  const ATRIBUTOS = ["aria-label", "aria-roledescription", "alt", "title", "data-tipo", "data-texto", "content"];

  let idioma = raiz.lang === "en" ? "en" : "es";
  const tabla = () => (idioma === "en" ? EN : ES);

  const buscar = (texto) => {
    const limpio = texto.replace(/\s+/g, " ").trim();
    if (!limpio) return null;
    const t = tabla()[limpio];
    if (t == null) return null;
    const [, antes, , despues] = texto.match(/^(\s*)([\s\S]*?)(\s*)$/);
    return antes + t + despues;
  };

  // Para lo que arma sitio.js: el texto en español (o una plantilla con {n}) en el idioma actual.
  const T = (es, datos) => {
    let t = idioma === "en" && EN[es] != null ? EN[es] : es;
    if (datos) t = t.replace(/\{(\w+)\}/g, (_, k) => (datos[k] != null ? datos[k] : ""));
    return t;
  };

  const traducir = (nodo) => {
    const recorre = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentNode && /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    for (let n = recorre.nextNode(); n; n = recorre.nextNode()) {
      const t = buscar(n.nodeValue);
      if (t != null && t !== n.nodeValue) n.nodeValue = t;
    }
    const conAtributo = nodo.querySelectorAll(ATRIBUTOS.map((a) => `[${a}]`).join(","));
    for (const el of conAtributo) {
      for (const a of ATRIBUTOS) {
        if (a === "content" && el.nodeName !== "META") continue;
        const v = el.getAttribute(a);
        if (!v) continue;
        const t = buscar(v);
        if (t != null && t !== v) el.setAttribute(a, t);
      }
    }
  };

  // Al cambiar de idioma los textos cambian de alto: se guarda qué había arriba de la pantalla
  // y se deja en el mismo sitio.
  const anclaArriba = () => {
    const y = (document.getElementById("cabecera") || { offsetHeight: 0 }).offsetHeight;
    // El primero que empieza bajo la cabecera, sin contar lo que va pegado (sticky) a la pantalla.
    const pegado = (el) => { for (; el && el !== document.body; el = el.parentElement) if (/sticky|fixed/.test(getComputedStyle(el).position)) return true; return false; };
    for (const el of document.querySelectorAll("main section, main h2, main h3, main h4, main p, main li, main article")) {
      const top = el.getBoundingClientRect().top;
      if (top >= y && el.offsetParent && !pegado(el)) return { el, top };
    }
    return null;
  };

  const urlCon = (lang) => {
    const u = new URL(location.href);
    u.searchParams.set("lang", lang);
    return u.pathname + u.search + u.hash;
  };

  const pintarControles = () => {
    document.querySelectorAll("[data-idioma]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.idioma === idioma)));
    const og = document.querySelector('meta[property="og:locale"]');
    if (og) og.setAttribute("content", idioma === "en" ? "en_US" : "es_CO");
  };

  const ponerIdioma = (lang, { guardar = true, url = true } = {}) => {
    const cambia = lang !== idioma;
    const ancla = cambia && scrollY > 0 ? anclaArriba() : null;
    // Sin el anclaje propio del navegador: lo hacemos aquí, una sola vez.
    if (ancla) { raiz.style.overflowAnchor = "none"; document.body.style.overflowAnchor = "none"; }
    idioma = lang;
    raiz.lang = lang;
    traducir(document.documentElement);
    if (guardar) { try { localStorage.setItem("idioma", lang); } catch { /* sin almacenamiento */ } }
    if (url) history.replaceState(history.state, "", urlCon(lang));
    pintarControles();
    if (cambia) document.dispatchEvent(new CustomEvent("idioma", { detail: lang }));
    if (ancla) {
      const suave = raiz.style.scrollBehavior;
      raiz.style.scrollBehavior = "auto";
      scrollTo(0, scrollY + ancla.el.getBoundingClientRect().top - ancla.top);
      raiz.style.scrollBehavior = suave;
      requestAnimationFrame(() => { raiz.style.overflowAnchor = ""; document.body.style.overflowAnchor = ""; });
    }
    raiz.classList.remove("i18n-espera");
  };

  window.i18n = { T, get idioma() { return idioma; }, traducir };

  document.querySelectorAll("[data-idioma]").forEach((b) => b.addEventListener("click", () => ponerIdioma(b.dataset.idioma)));
  const pedido = new URLSearchParams(location.search).get("lang");
  ponerIdioma(idioma, { guardar: pedido === "en" || pedido === "es", url: pedido === "en" || pedido === "es" });
})();
