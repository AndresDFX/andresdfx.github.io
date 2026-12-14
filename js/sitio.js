// Julian Castaño — página personal. Sin dependencias.
(() => {
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Textos en el idioma actual (ver js/ajustes.js). Sin ese archivo, se queda el español.
  const T = (window.i18n && window.i18n.T) || ((t, d) => (d ? t.replace(/\{(\w+)\}/g, (_, k) => d[k]) : t));
  const idiomaActual = () => (window.i18n && window.i18n.idioma) || "es";

  // Año del pie.
  const anio = document.getElementById("anio");
  if (anio) anio.textContent = String(new Date().getFullYear());

  // Cabecera: fondo al bajar.
  const cabecera = document.getElementById("cabecera");
  const alBajar = () => cabecera && cabecera.classList.toggle("con-fondo", scrollY > 8);
  addEventListener("scroll", alBajar, { passive: true });
  alBajar();

  // Menú del celular.
  const boton = document.getElementById("abrir-menu");
  const menu = document.getElementById("menu");
  const cerrarMenu = () => {
    if (!boton || !menu) return;
    boton.setAttribute("aria-expanded", "false");
    boton.setAttribute("aria-label", T("Abrir el menú"));
    menu.classList.remove("abierto");
  };
  if (boton && menu) {
    boton.addEventListener("click", () => {
      const abrir = boton.getAttribute("aria-expanded") !== "true";
      boton.setAttribute("aria-expanded", String(abrir));
      boton.setAttribute("aria-label", T(abrir ? "Cerrar el menú" : "Abrir el menú"));
      menu.classList.toggle("abierto", abrir);
    });
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) cerrarMenu(); });
    addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarMenu(); });
  }

  // Menú: en la portada se resalta solo la sección que se está leyendo. Las subpáginas ya marcan
  // la suya en el HTML, y ahí no se agrega otra. «Hablemos» es una llamada, no una sección.
  // En el héroe, en una sección sin enlace o fuera de ellas, ninguna.
  const enMenu = menu && !menu.querySelector('[aria-current="page"]') ? [...menu.querySelectorAll('a[href^="#"]:not(.menu__hablemos)')]
    .map((a) => [a, document.getElementById(decodeURIComponent(a.hash.slice(1)))])
    .filter(([, s]) => s) : [];
  if (enMenu.length) {
    let marcado = null, pendiente = false;
    const espiar = () => {
      pendiente = false;
      const linea = (cabecera ? cabecera.offsetHeight : 0) + innerHeight * 0.3;
      let actual = null;
      for (const [a, s] of enMenu) {
        const r = s.getBoundingClientRect();
        if (r.top <= linea && r.bottom > linea) actual = a;
      }
      if (actual === marcado) return;
      if (marcado) marcado.removeAttribute("aria-current");
      if (actual) actual.setAttribute("aria-current", "location");
      marcado = actual;
    };
    addEventListener("scroll", () => { if (!pendiente) { pendiente = true; requestAnimationFrame(espiar); } }, { passive: true });
    addEventListener("resize", espiar);
    espiar();
  }

  // Productos: la tarjeta se voltea al pasar el mouse, al tocarla o con Enter/Espacio en su
  // botón, y vuelve al salir el mouse o el foco, o al tocar fuera. Con movimiento reducido
  // el CSS cambia el giro por un fundido. Las dos caras están siempre en el DOM.
  const tarjetas = [...document.querySelectorAll(".producto")];
  const voltear = (t, si) => {
    t.classList.toggle("volteado", si);
    const b = t.querySelector(".producto__voltear");
    if (b) b.setAttribute("aria-expanded", String(si));
  };
  const conMouse = matchMedia("(hover: hover) and (pointer: fine)");
  // En la rejilla compacta (celular, ventana angosta) el reverso se abre como un panel sobre
  // los siete: abrirlo al pasar el mouse taparía las demás tarjetas, así que ahí solo se abre
  // con clic, toque o teclado.
  const compacta = matchMedia("(max-width: 860px)");
  const alPasar = () => conMouse.matches && !compacta.matches;
  tarjetas.forEach((t) => {
    t.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && alPasar()) voltear(t, true); });
    t.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && alPasar() && !t.contains(document.activeElement)) voltear(t, false); });
    t.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;                         // el enlace de Maqueta navega
      const b = e.target.closest(".producto__voltear");
      const tipo = e.pointerType || (e.detail === 0 ? "" : conMouse.matches ? "mouse" : "touch");
      if (b || tipo !== "mouse" || !alPasar()) {
        voltear(t, !t.classList.contains("volteado"));
        tarjetas.forEach((o) => o !== t && voltear(o, false));
      }
    });
    t.addEventListener("focusout", (e) => { if (!t.contains(e.relatedTarget) && (!t.matches(":hover") || !alPasar())) voltear(t, false); });
    t.addEventListener("keydown", (e) => { if (e.key === "Escape" && t.classList.contains("volteado")) { voltear(t, false); t.querySelector(".producto__voltear")?.focus(); } });
  });
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest(".producto")) tarjetas.forEach((t) => voltear(t, false));
  });

  // Aparecer al bajar.
  const revelar = document.querySelectorAll(".revela");
  if ("IntersectionObserver" in window && !quieto) {
    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px" });
    revelar.forEach((el) => io.observe(el));
  } else {
    revelar.forEach((el) => el.classList.add("visible"));
  }

  // La constelación: la tarjeta de un producto se abre al pasar el mouse, enfocarlo o tocarlo,
  // y se quita sola al irse (el mouse con 250 ms de gracia, el foco, un toque fuera, al salir
  // de la vista o al ocultar la pestaña). Un solo nodo resaltado a la vez: el anillo va con la tarjeta.
  // Mientras está abierta, la gráfica se queda quieta; al cerrarse vuelve a girar.
  const cons = document.getElementById("constelacion");
  if (cons) {
    const lienzo = cons.querySelector(".constelacion__lienzo");
    const astros = [...cons.querySelectorAll(".astro")];
    const rayos = astros.map((a) => cons.querySelector(`#l-${a.dataset.id}`));
    const svg = cons.querySelector("svg");
    const tarjeta = document.getElementById("tarjeta");
    const tLogo = tarjeta.querySelector(".tarjeta__logo");
    const tNombre = tarjeta.querySelector(".tarjeta__nombre");
    const tTipo = tarjeta.querySelector(".tarjeta__tipo");
    const tFrase = tarjeta.querySelector(".tarjeta__frase");
    const tEnlace = tarjeta.querySelector(".tarjeta__enlace");
    const tCual = tarjeta.querySelector(".tarjeta__cual");
    const pausa = document.getElementById("pausa");

    let actual = -1;
    let pausado = quieto;
    let aLaVista = true;
    const razones = new Set();  // puntero · foco · toque · muestra
    let reloj = 0;
    let callado = false;
    let interactuo = false;
    const LLAMA = 0;  // el nodo que late hasta la primera interacción
    if (!quieto) astros[LLAMA].classList.add("llama");

    const rect = (el, caja, m = 0) => {
      const r = el.getBoundingClientRect();
      return { l: r.left - caja.left - m, t: r.top - caja.top - m, r: r.right - caja.left + m, b: r.bottom - caja.top + m };
    };
    const choque = (x, y, w, h, o) => Math.max(0, Math.min(x + w, o.r) - Math.max(x, o.l)) * Math.max(0, Math.min(y + h, o.b) - Math.max(y, o.t));
    const acomodar = () => {
      if (actual < 0) return;
      const caja = lienzo.getBoundingClientRect();
      const W = caja.width, H = caja.height;
      const w = tarjeta.offsetWidth, h = tarjeta.offsetHeight;
      const borde = 4, paso = 4;
      const crece = astros[actual].offsetWidth * 0.1 + 6;
      const propio = rect(astros[actual], caja, crece);
      const otros = astros.filter((_, k) => k !== actual).map((a) => rect(a, caja, 4));
      let mejor = null;
      for (let x = borde; x <= W - borde - w + 0.5; x += paso) {
        for (let y = borde; y <= H - borde - h + 0.5; y += paso) {
          if (choque(x, y, w, h, propio) > 0) continue;
          const dx = Math.max(propio.l - (x + w), x - propio.r, 0);
          const dy = Math.max(propio.t - (y + h), y - propio.b, 0);
          const hueco = Math.hypot(dx, dy);
          if (hueco > 18) continue;
          let tapa = 0;
          for (const o of otros) tapa += choque(x, y, w, h, o);
          const centro = Math.hypot(x + w / 2 - W / 2, y + h / 2 - H / 2);
          const puntaje = tapa * 100 + hueco * 4 + centro * 0.05;
          if (!mejor || puntaje < mejor.puntaje) mejor = { x, y, puntaje };
        }
      }
      if (!mejor) mejor = { x: Math.min(Math.max(borde, propio.r + 8), W - borde - w), y: Math.min(Math.max(borde, propio.b + 8), H - borde - h) };
      tarjeta.style.left = `${Math.round(mejor.x)}px`;
      tarjeta.style.top = `${Math.round(mejor.y)}px`;
    };

    const animaciones = () => {
      const quieta = pausado || !aLaVista || actual >= 0;
      cons.classList.toggle("pausada", quieta);
      if (svg && svg.pauseAnimations) quieta ? svg.pauseAnimations() : svg.unpauseAnimations();
    };

    const cerrar = () => {
      clearTimeout(reloj);
      razones.clear();
      if (actual < 0) return;
      tarjeta.classList.add("oculta");
      astros[actual].classList.remove("activo");
      if (rayos[actual]) rayos[actual].classList.remove("activa");
      actual = -1;
      if (!interactuo && !quieto) astros[LLAMA].classList.add("llama");
      animaciones();
    };

    const abrir = (k, razon) => {
      clearTimeout(reloj);
      if (razon !== "muestra") { interactuo = true; razones.delete("muestra"); astros[LLAMA].classList.remove("llama"); }
      if (k !== actual) {
        razones.clear();
        if (actual >= 0) { astros[actual].classList.remove("activo"); if (rayos[actual]) rayos[actual].classList.remove("activa"); }
        actual = k;
        const a = astros[k];
        a.classList.add("activo");
        a.classList.remove("llama");
        if (rayos[k]) rayos[k].classList.add("activa");
        tLogo.src = a.querySelector("img").getAttribute("src");
        tNombre.textContent = a.dataset.nombre;
        tTipo.textContent = a.dataset.tipo;
        tFrase.textContent = a.dataset.texto;
        tCual.textContent = a.dataset.nombre;
        tEnlace.setAttribute("href", a.getAttribute("href"));
        tarjeta.classList.remove("oculta");
        acomodar();
        if (!quieto) { tarjeta.classList.remove("entra"); void tarjeta.offsetWidth; tarjeta.classList.add("entra"); }
        animaciones();
      }
      razones.add(razon);
    };

    const soltar = (razon, espera = 0) => {
      razones.delete(razon);
      clearTimeout(reloj);
      if (!razones.size) reloj = setTimeout(() => { if (!razones.size) cerrar(); }, espera);
    };

    const dentro = (el) => el && (el === tarjeta || tarjeta.contains(el) || astros.includes(el));

    astros.forEach((a, k) => {
      a.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") abrir(k, "puntero"); });
      a.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && k === actual) soltar("puntero", 250); });
      a.addEventListener("focus", () => { if (!callado) abrir(k, "foco"); });
      let tipo = "";
      a.addEventListener("pointerdown", (e) => { tipo = e.pointerType; });
      a.addEventListener("click", (e) => {
        if (tipo === "touch" || tipo === "pen") { e.preventDefault(); abrir(k, "toque"); }
        tipo = "";
      });
    });
    tarjeta.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && actual >= 0) { clearTimeout(reloj); razones.add("puntero"); } });
    tarjeta.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") soltar("puntero", 250); });
    tarjeta.addEventListener("focusin", () => { if (actual >= 0) { clearTimeout(reloj); razones.add("foco"); } });
    lienzo.addEventListener("focusout", (e) => { if (!dentro(e.relatedTarget)) soltar("foco"); });

    tarjeta.querySelector(".tarjeta__cerrar").addEventListener("click", () => {
      const volver = astros[actual];
      cerrar();
      if (volver) { callado = true; volver.focus({ preventScroll: true }); callado = false; }
    });

    // Un toque fuera (no un desplazamiento: ese lo cancela el navegador) cierra la tarjeta.
    let toqueFuera = null;
    document.addEventListener("pointerdown", (e) => {
      const fuera = !e.target.closest(".astro, .tarjeta");
      if (e.pointerType === "mouse") { if (fuera && actual >= 0) cerrar(); }
      else toqueFuera = fuera ? e.pointerId : null;
      if (razones.has("muestra")) cerrar();
      interactuo = interactuo || !fuera;
    }, true);
    document.addEventListener("pointerup", (e) => { if (toqueFuera === e.pointerId) { toqueFuera = null; cerrar(); } }, true);
    document.addEventListener("pointercancel", () => { toqueFuera = null; }, true);
    addEventListener("keydown", (e) => {
      if (razones.has("muestra")) cerrar();
      if (e.key === "Escape" && actual >= 0) cerrar();
    });

    const ponerPausa = (valor) => {
      pausado = valor;
      pausa.setAttribute("aria-pressed", String(pausado));
      pausa.setAttribute("aria-label", T(pausado ? "Reanudar la animación" : "Pausar la animación"));
      animaciones();
    };
    pausa.addEventListener("click", () => ponerPausa(!pausado));

    // La muestra: la primera vez que la gráfica se ve, abre sola un producto 3 s. Una vez por visita.
    let muestraHecha = quieto;
    try { muestraHecha = muestraHecha || sessionStorage.getItem("muestra") === "1"; } catch { /* sin almacenamiento */ }
    let relojMuestra = 0;
    const muestra = () => {
      if (muestraHecha || interactuo || actual >= 0 || !aLaVista) return;
      muestraHecha = true;
      try { sessionStorage.setItem("muestra", "1"); } catch { /* sin almacenamiento */ }
      abrir(LLAMA, "muestra");
      relojMuestra = setTimeout(() => { if (razones.has("muestra") && razones.size === 1) cerrar(); }, 3000);
    };

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        aLaVista = e.isIntersecting;
        if (!aLaVista) cerrar();
        animaciones();
        clearTimeout(relojMuestra);
        if (e.intersectionRatio >= 0.6 && !muestraHecha) relojMuestra = setTimeout(muestra, 900);
      }, { threshold: [0, 0.6] }).observe(lienzo);
    }
    document.addEventListener("visibilitychange", () => { aLaVista = !document.hidden; if (document.hidden) cerrar(); animaciones(); });
    if ("ResizeObserver" in window) new ResizeObserver(() => acomodar()).observe(lienzo);
    else addEventListener("resize", acomodar);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(acomodar);

    ponerPausa(pausado);
  }

  // Charlas: el carrusel. Un marco 16:9 del mismo tamaño para todas: el banner entero sobre una
  // copia difuminada y oscurecida de sí mismo. Avanza solo cada 5 s y se detiene con el mouse
  // encima, con el foco del teclado dentro, al tocarlo, fuera de la vista y con la pestaña oculta.
  // Con movimiento reducido no avanza solo. Sin JS queda una fila que se desliza con el dedo.
  // Las diapositivas del HTML son la única fuente: de ellas sale también la mini-tarjeta de «Sobre mí».
  const conFondo = (img, donde) => {
    const poner = () => {
      if (donde.querySelector(":scope > .marco16__fondo") || !(img.currentSrc || img.src)) return;
      const capa = document.createElement("span");
      capa.className = "marco16__fondo";
      capa.setAttribute("aria-hidden", "true");
      const copia = new Image();
      copia.alt = "";
      copia.decoding = "async";
      copia.src = img.currentSrc || img.src;
      capa.append(copia);
      donde.prepend(capa);
    };
    if (img.complete && img.naturalWidth) poner();
    else img.addEventListener("load", poner, { once: true });
  };
  const focoTeclado = (el) => { try { return el.matches(":focus-visible"); } catch { return true; } };

  const carrusel = document.getElementById("carrusel");
  const charlas = carrusel && (() => {
    const ventana = carrusel.querySelector(".carrusel__ventana");
    const pista = carrusel.querySelector(".carrusel__pista");
    const diapos = [...pista.querySelectorAll(".diapo")];
    const N = diapos.length;
    if (!N) return null;
    const cajaPuntos = carrusel.querySelector(".carrusel__puntos");
    const botonPausa = carrusel.querySelector(".carrusel__pausa");
    const ESPERA = 5000;
    const DURA = 520;   // la transición del CSS
    const HUECO = 24;   // px entre dos diapositivas mientras se deslizan
    const mod = (n) => ((n % N) + N) % N;
    const fuera = (s) => `translate3d(calc(${s * 100}% + ${s * HUECO}px), 0, 0)`;

    const primera = (lista) => (lista || "").split(",")[0].trim().split(/\s+/)[0];
    const fuentes = diapos.map((d) => {
      const img = d.querySelector("img");
      const fuente = d.querySelector("source");
      return { img, fuente, webp: primera(fuente && fuente.getAttribute("srcset")), jpg: img.getAttribute("src") };
    });

    // Se bajan la actual y sus dos vecinas; las demás, cuando les toca.
    const cargadas = new Set([0, 1, N - 1].map(mod));
    fuentes.forEach((f, k) => {
      if (cargadas.has(k)) return;
      if (f.fuente) { f.fuente.dataset.srcset = f.fuente.getAttribute("srcset"); f.fuente.removeAttribute("srcset"); }
      f.img.dataset.src = f.img.getAttribute("src");
      f.img.removeAttribute("src");
    });
    const cargar = (k) => {
      k = mod(k);
      if (cargadas.has(k)) return;
      cargadas.add(k);
      const f = fuentes[k];
      if (f.fuente && f.fuente.dataset.srcset) f.fuente.setAttribute("srcset", f.fuente.dataset.srcset);
      if (f.img.dataset.src) f.img.setAttribute("src", f.img.dataset.src);
    };
    fuentes.forEach((f) => conFondo(f.img, f.img.closest(".marco16")));

    let actual = 0;
    let relojAnim = 0;
    const puntos = diapos.map((_, k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "carrusel__punto";
      b.addEventListener("click", () => ir(k));
      cajaPuntos.append(b);
      return b;
    });
    // En el celular 17 puntos no caben en una fila: el CSS los cambia por este «3 / 17». Es solo
    // para la vista; el lector de pantalla ya oye «3 de 17» en la diapositiva que entra.
    const contador = document.createElement("p");
    contador.className = "carrusel__contador";
    contador.setAttribute("aria-hidden", "true");
    const numero = document.createElement("b");
    contador.append(numero, ` / ${N}`);
    cajaPuntos.after(contador);
    const rotular = () => {
      puntos.forEach((b, k) => b.setAttribute("aria-label", T("Charla {n} de {N}", { n: k + 1, N })));
      diapos.forEach((d, k) => d.setAttribute("aria-label", T("{n} de {N}", { n: k + 1, N })));
      botonPausa.setAttribute("aria-label", T(pausado ? "Reproducir el carrusel" : "Pausar el carrusel"));
    };
    document.addEventListener("idioma", rotular);

    const limpiar = () => {
      clearTimeout(relojAnim);
      diapos.forEach((d, k) => {
        d.classList.remove("mueve");
        d.style.transform = "";
        if (k !== actual) d.classList.remove("en-juego");
      });
    };
    const marcar = () => {
      diapos.forEach((d, k) => {
        const es = k === actual;
        d.classList.toggle("actual", es);
        d.inert = !es;
        if (es) d.removeAttribute("aria-hidden"); else d.setAttribute("aria-hidden", "true");
      });
      puntos.forEach((b, k) => (k === actual ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
      numero.textContent = String(actual + 1);
    };
    // Las dos diapositivas ya están donde arrancan: la que entra va al centro y la otra se va.
    const desplazar = (entra, sale, s) => {
      entra.classList.add("en-juego", "mueve");
      sale.classList.add("en-juego", "mueve");
      entra.style.transform = "translate3d(0, 0, 0)";
      sale.style.transform = fuera(-s);
      relojAnim = setTimeout(limpiar, DURA + 80);
    };
    const ir = (n, { dir = 0, sinAnimacion = false } = {}) => {
      const destino = mod(n);
      limpiar();
      [destino, destino + 1, destino - 1].forEach(cargar);
      if (destino !== actual) {
        const s = dir || (destino > actual ? 1 : -1);
        const entra = diapos[destino], sale = diapos[actual];
        actual = destino;
        if (!quieto && !sinAnimacion) {
          entra.classList.add("en-juego");
          entra.style.transform = fuera(s);
          void entra.offsetWidth;
          desplazar(entra, sale, s);
        }
      }
      marcar();
      programar();
    };

    // ¿Gira? Solo si nadie lo frenó: el botón, el mouse, el foco del teclado, un toque, la vista o la pestaña.
    let pausado = quieto;
    let encima = false, enfocado = false, tocado = false;
    let enVista = !("IntersectionObserver" in window);
    let reloj = 0, relojToque = 0;
    const girando = () => !pausado && !encima && !enfocado && !tocado && enVista && !document.hidden;
    const programar = () => {
      clearTimeout(reloj);
      const gira = girando();
      pista.setAttribute("aria-live", gira ? "off" : "polite");
      if (gira) reloj = setTimeout(() => ir(actual + 1, { dir: 1 }), ESPERA);
    };
    const ponerPausa = (valor) => {
      pausado = valor;
      botonPausa.dataset.pausado = String(pausado);
      botonPausa.setAttribute("aria-label", T(pausado ? "Reproducir el carrusel" : "Pausar el carrusel"));
      programar();
    };
    botonPausa.addEventListener("click", () => ponerPausa(!pausado));
    rotular();
    carrusel.querySelector(".carrusel__flecha--prev").addEventListener("click", () => ir(actual - 1, { dir: -1 }));
    carrusel.querySelector(".carrusel__flecha--next").addEventListener("click", () => ir(actual + 1, { dir: 1 }));

    carrusel.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { encima = true; programar(); } });
    carrusel.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { encima = false; programar(); } });
    const revisarFoco = () => {
      const a = document.activeElement;
      enfocado = !!a && carrusel.contains(a) && focoTeclado(a);
      programar();
    };
    carrusel.addEventListener("focusin", revisarFoco);
    carrusel.addEventListener("focusout", () => setTimeout(revisarFoco, 0));
    const tocar = () => {
      tocado = true;
      clearTimeout(relojToque);
      relojToque = setTimeout(() => { tocado = false; programar(); }, 9000);
      programar();
    };
    carrusel.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") tocar(); });

    // Deslizar con el dedo: la diapositiva sigue al dedo y la vecina asoma por el lado.
    let gesto = null;
    const moverA = (d, x) => { d.style.transform = `translate3d(${x}px, 0, 0)`; };
    ventana.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") return;
      gesto = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, activo: false, vecino: -1 };
    });
    ventana.addEventListener("pointermove", (e) => {
      if (!gesto || e.pointerId !== gesto.id) return;
      const dx = e.clientX - gesto.x, dy = e.clientY - gesto.y;
      if (!gesto.activo) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx)) { gesto = null; return; }  // vertical: la página se desplaza
        gesto.activo = true;
        limpiar();
        try { ventana.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
      }
      const w = ventana.clientWidth;
      const vecino = mod(actual + (dx < 0 ? 1 : -1));
      if (gesto.vecino !== vecino) {
        if (gesto.vecino >= 0 && gesto.vecino !== actual) { diapos[gesto.vecino].classList.remove("en-juego"); diapos[gesto.vecino].style.transform = ""; }
        gesto.vecino = vecino;
        cargar(vecino);
        diapos[vecino].classList.add("en-juego");
      }
      gesto.dx = dx;
      moverA(diapos[actual], dx);
      if (vecino !== actual) moverA(diapos[vecino], dx + (dx < 0 ? w + HUECO : -(w + HUECO)));
    });
    const soltarGesto = (e) => {
      if (!gesto || e.pointerId !== gesto.id) return;
      const g = gesto;
      gesto = null;
      tocar();
      if (!g.activo || g.vecino < 0 || g.vecino === actual) { limpiar(); return; }
      const w = ventana.clientWidth;
      const s = g.dx < 0 ? 1 : -1;
      const c = diapos[actual], v = diapos[g.vecino];
      if (e.type === "pointerup" && Math.abs(g.dx) >= Math.min(60, w * 0.18)) {
        actual = g.vecino;
        [actual + 1, actual - 1].forEach(cargar);
        desplazar(v, c, s);
        marcar();
      } else {
        c.classList.add("mueve");
        v.classList.add("mueve");
        c.style.transform = "translate3d(0, 0, 0)";
        v.style.transform = fuera(s);
        relojAnim = setTimeout(limpiar, DURA + 80);
      }
      programar();
    };
    ventana.addEventListener("pointerup", soltarGesto);
    ventana.addEventListener("pointercancel", soltarGesto);

    carrusel.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const accion = {
        ArrowLeft: () => ir(actual - 1, { dir: -1 }),
        ArrowRight: () => ir(actual + 1, { dir: 1 }),
        Home: () => ir(0, { dir: -1 }),
        End: () => ir(N - 1, { dir: 1 }),
      }[e.key];
      if (!accion) return;
      e.preventDefault();
      const enPunto = puntos.includes(document.activeElement);
      accion();
      if (enPunto) puntos[actual].focus();
    });

    document.addEventListener("visibilitychange", programar);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        enVista = e.isIntersecting && e.intersectionRatio >= 0.3;
        programar();
      }, { threshold: [0, 0.3, 0.6, 1] }).observe(carrusel);
    }

    ventana.removeAttribute("tabindex");
    carrusel.classList.add("listo");
    marcar();
    ponerPausa(pausado);
    return { ir: (k) => ir(k, { sinAnimacion: true }), fuentes, N };
  })();

  // «Sobre mí»: la cifra de charlas rota los mismos banners en pequeño. Un clic lleva al carrusel
  // y lo deja en esa misma charla.
  // Fuera de la página de charlas no hay carrusel: los banners salen de data-banners.
  const desdeAtributo = (el) => {
    const ruta = el.dataset.ruta || "img/charlas/";
    return (el.dataset.banners || "").split(",").filter(Boolean).map((n) => ({ webp: `${ruta}${n}.webp`, jpg: `${ruta}${n}.jpg` }));
  };
  // Llegar a la página de charlas con ?charla=N deja el carrusel en esa charla.
  if (charlas) {
    const n = Number(new URLSearchParams(location.search).get("charla"));
    if (Number.isInteger(n) && n > 0 && n < charlas.N) charlas.ir(n);
  }
  const marcos = [...document.querySelectorAll("[data-banners]")];
  for (const marco of marcos) {
    const mini = marco.closest("a");
    if (!mini) continue;
    const deCharlas = marco.classList.contains("cifra-charlas__marco");
    const fuentes = charlas && deCharlas ? charlas.fuentes : desdeAtributo(marco);
    const N = fuentes.length;
    if (!N) continue;
    const capas = [];
    let k = 0;
    let relojMini = 0, miniVista = false, miniEncima = false, miniFoco = false;
    const capa = (i) => {
      if (capas[i]) return capas[i];
      const f = fuentes[i];
      const c = document.createElement("span");
      c.className = "marco16__capa";
      const pic = document.createElement("picture");
      if (f.webp) {
        const s = document.createElement("source");
        s.type = "image/webp";
        s.srcset = f.webp;
        pic.append(s);
      }
      const img = new Image();
      img.className = "marco16__img";
      img.alt = "";
      img.decoding = "async";
      img.src = f.jpg;
      pic.append(img);
      c.append(pic);
      marco.append(c);
      conFondo(img, c);
      return (capas[i] = c);
    };
    const mostrar = (i) => {
      capa(i);
      capa((i + 1) % N);
      capas.forEach((c, j) => c && c.classList.toggle("activa", j === i));
    };
    const programarMini = () => {
      clearTimeout(relojMini);
      if (quieto || !miniVista || miniEncima || miniFoco || document.hidden) return;
      relojMini = setTimeout(() => { k = (k + 1) % N; mostrar(k); programarMini(); }, 3500);
    };
    mini.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { miniEncima = true; programarMini(); } });
    mini.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { miniEncima = false; programarMini(); } });
    mini.addEventListener("focus", () => { miniFoco = true; programarMini(); });
    mini.addEventListener("blur", () => { miniFoco = false; programarMini(); });
    mini.addEventListener("click", (e) => {
      if (!deCharlas) return;
      if (charlas) { charlas.ir(k); return; }
      if (k > 0 && !e.metaKey && !e.ctrlKey) { const u = new URL(mini.href); u.searchParams.set("charla", String(k)); mini.href = u.href; }
    });
    document.addEventListener("visibilitychange", programarMini);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        miniVista = e.isIntersecting;
        if (miniVista && !capas.length) mostrar(k);
        programarMini();
      }, { threshold: 0.4 }).observe(mini);
    } else {
      mostrar(k);
    }
  }

  // Las cifras de «Sobre mí» suben desde cero la primera vez que se ven.
  const nums = [...document.querySelectorAll("[data-cuenta]")];
  if (nums.length && !quieto && "IntersectionObserver" in window) {
    const contar = (el) => {
      const fin = Number(el.dataset.cuenta), antes = el.dataset.antes || "", t0 = performance.now(), dura = 1100;
      const paso = (t) => {
        const x = Math.min(1, (t - t0) / dura);
        el.textContent = antes + Math.round(fin * (1 - (1 - x) ** 3));
        if (x < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    };
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      setTimeout(() => contar(e.target), 120 + Number(getComputedStyle(e.target.closest(".cifra") || e.target).getPropertyValue("--i") || 0) * 90);
    }), { threshold: 0.6 });
    // El ancho final se fija antes de contar: el título no salta mientras sube el número.
    nums.forEach((el) => {
      if (!el.classList.contains("cifra__num")) { el.style.display = "inline-block"; el.style.minWidth = `${el.getBoundingClientRect().width}px`; }
      el.textContent = (el.dataset.antes || "") + "0"; io.observe(el);
    });
  }

  // El número de artículos de la portada sale de los mismos datos que el estante.
  const cuentaArticulos = document.getElementById("cuenta-articulos");
  if (cuentaArticulos && "fetch" in window) {
    fetch(cuentaArticulos.dataset.fuente || "data/articulos.json").then((r) => r.json()).then((d) => { if (Array.isArray(d) && d.length) cuentaArticulos.textContent = String(d.length); }).catch(() => {});
  }

  // «Lo que escribo»: el estante. Cada artículo es el lomo de un libro; los datos salen de
  // data/articulos.json (agregar un artículo = agregar una entrada) y sin JS, o si los datos no
  // llegan, se queda la lista simple del HTML. Al pasar el mouse o con el foco, el libro sale del
  // estante y abre su ficha, que se cierra sola igual que la tarjeta del gráfico.
  const estante = document.getElementById("estante");
  if (estante && estante.dataset.fuente && "fetch" in window) {
    fetch(estante.dataset.fuente)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((datos) => armarEstante(estante, Array.isArray(datos) ? datos : []))
      .catch(() => { /* se queda la lista sin JS */ });
  }

  function armarEstante(raiz, datos) {
    const lista = datos.filter((d) => d && d.id && d.titulo && d.url && d.tipo && /^\d{4}-\d{2}/.test(d.fecha || ""));
    if (!lista.length) return;
    const TIPO = {
      academico: { chip: "Académico", largo: "Artículo académico", sello: "DOI" },
      aws: { chip: "AWS Builder Center", largo: "Guía técnica", sello: "AWS" },
    };
    const tipoBase = (d) => TIPO[d.tipo] || { chip: d.tipo, largo: d.tipo, sello: "" };
    const tipoDe = (d) => { const t = tipoBase(d); return { chip: T(t.chip), largo: T(t.largo), sello: t.sello }; };
    const fechaDe = (d) => {
      const [a, m] = d.fecha.split("-").map(Number);
      return new Intl.DateTimeFormat(idiomaActual() === "en" ? "en-US" : "es", { month: "long", year: "numeric" }).format(new Date(a, m - 1, 1));
    };
    const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    // Un número estable a partir del id: el mismo libro mide lo mismo en cada visita.
    const semilla = (t) => { let h = 2166136261; for (const c of t) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
    const el = (etiqueta, clase, texto) => { const n = document.createElement(etiqueta); if (clase) n.className = clase; if (texto != null) n.textContent = texto; return n; };

    // Barra: filtros y contador.
    const barra = el("div", "estante__barra");
    const filtros = el("div", "estante__filtros");
    filtros.setAttribute("role", "group");
    filtros.setAttribute("aria-label", T("Filtrar los artículos"));
    const cuenta = el("p", "estante__cuenta");
    cuenta.setAttribute("aria-live", "polite");
    const tipos = [...new Set(lista.map((d) => d.tipo))];
    const anios = [...new Set(lista.map((d) => d.fecha.slice(0, 4)))].sort().reverse();
    const estado = { tipo: "", anio: "" };
    const chips = [];
    const chip = (texto, grupo, valor, traducir = true) => {
      const b = el("button", "filtro", traducir ? T(texto) : texto);
      if (traducir) b.dataset.es = texto;
      b.type = "button";
      b.dataset.grupo = grupo;
      b.dataset.valor = valor;
      b.setAttribute("aria-pressed", String(estado[grupo] === valor));
      b.addEventListener("click", () => { if (estado[grupo] !== valor) { estado[grupo] = valor; filtrar(); } });
      chips.push(b);
      return b;
    };
    filtros.append(chip("Todos", "tipo", ""), ...tipos.map((t) => chip(tipoBase({ tipo: t }).chip, "tipo", t)));
    if (anios.length > 1) {
      const sep = el("span", "filtros__sep");
      sep.setAttribute("aria-hidden", "true");
      filtros.append(sep, chip("Todos los años", "anio", ""), ...anios.map((a) => chip(a, "anio", a, false)));
    }
    barra.append(filtros, cuenta);

    // Los libros.
    const ol = el("ol", "estante__libros");
    ol.setAttribute("aria-label", T("Artículos publicados"));
    const libros = lista.map((d, i) => {
      const s = semilla(d.id);
      const t = tipoDe(d);
      const li = el("li", "estante__hueco");
      const b = el("button", `libro libro--${d.tipo}`);
      b.type = "button";
      b.style.setProperty("--h", (0.8 + ((s % 997) / 997) * 0.2).toFixed(3));
      b.style.setProperty("--w", (0.84 + (((s >>> 10) % 991) / 991) * 0.28).toFixed(3));
      b.style.setProperty("--tono", String((s >>> 20) % 3));
      b.style.setProperty("--i", String(i));
      b.dataset.tono = String((s >>> 20) % 3);
      b.tabIndex = i === 0 ? 0 : -1;
      b.setAttribute("aria-expanded", "false");
      b.setAttribute("aria-controls", "ficha");
      b.setAttribute("aria-haspopup", "dialog");
      const titulo = el("span", "libro__titulo", d.tituloCorto || d.titulo);
      if (d.idioma && d.idioma !== "es") titulo.lang = d.idioma;
      titulo.setAttribute("aria-hidden", "true");
      const sello = el("span", "libro__sello", t.sello);
      sello.setAttribute("aria-hidden", "true");
      b.append(titulo, sello);
      li.append(b);
      ol.append(li);
      return { d, li, b, visible: true };
    });

    const rotularLibros = () => libros.forEach(({ d, b }) => b.setAttribute("aria-label", `${d.titulo} — ${tipoDe(d).largo}, ${d.medio}, ${fechaDe(d)}`));
    rotularLibros();

    // La ficha: un recuadro al lado del libro con una flecha que lo señala (en el celular, o si no
    // cabe al lado, sube desde abajo como una hoja). Lleva la miniatura del artículo —un enlace de
    // verdad—, el tipo y la fecha, el título completo y «Leer artículo».
    const rutaImagenes = raiz.dataset.imagenes || "";
    const ficha = el("div", "ficha oculta");
    ficha.id = "ficha";
    ficha.setAttribute("role", "dialog");
    ficha.setAttribute("aria-labelledby", "ficha-titulo");
    const fMini = el("a", "ficha__miniatura");
    fMini.target = "_blank";
    fMini.rel = "noopener";
    fMini.tabIndex = -1;                       // mismo destino que «Leer artículo»: un solo enlace para teclado y lector
    fMini.setAttribute("aria-hidden", "true");
    const fPic = el("picture");
    const fWebp = el("source");
    fWebp.type = "image/webp";
    const fImg = el("img");
    fImg.alt = "";
    fImg.width = 480;
    fImg.height = 270;
    fImg.decoding = "async";
    fImg.addEventListener("error", () => { fMini.hidden = true; ficha.classList.add("sin-miniatura"); });
    fPic.append(fWebp, fImg);
    fMini.append(fPic);
    const fCab = el("div", "ficha__cab");
    const fTipo = el("span", "etiqueta ficha__tipo");
    const fMeta = el("p", "ficha__meta");
    fCab.append(fTipo, fMeta);
    const fTitulo = el("p", "ficha__titulo");
    fTitulo.id = "ficha-titulo";
    const fTemas = el("p", "ficha__temas");
    const fAcc = el("div", "ficha__acciones");
    const fLeer = el("a", "boton boton--lima boton--chico ficha__leer");
    fLeer.target = "_blank";
    fLeer.rel = "noopener";
    const fDoi = el("span", "ficha__doi");
    fAcc.append(fLeer, fDoi);
    const fCerrar = el("button", "ficha__cerrar");
    fCerrar.type = "button";
    fCerrar.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    ficha.append(fMini, fCab, fTitulo, fTemas, fAcc, fCerrar);

    const fallback = raiz.querySelector(".publicaciones");
    if (fallback) fallback.remove();
    raiz.append(barra, ol, ficha);
    raiz.classList.add("listo");

    // Abrir y cerrar la ficha. Se asoma con el mouse encima o con el foco del teclado (y se va sola
    // al salir); un clic, un toque, Enter o Espacio la abren de verdad: queda puesta y el foco entra
    // a ella. Se cierra con Escape, con su ✕ o tocando fuera, y el foco vuelve al libro.
    let actual = -1;
    const razones = new Set();  // puntero · foco · toque · fija
    let reloj = 0;
    let callado = false;
    const visibles = () => libros.filter((l) => l.visible);
    const angosta = matchMedia("(max-width: 640px)");

    const acomodar = () => {
      if (actual < 0) return;
      const r = libros[actual].b.getBoundingClientRect();
      const cab = (document.getElementById("cabecera") || { offsetHeight: 0 }).offsetHeight;
      const arriba = cab + 8, abajo = innerHeight - 8, izq = 8, der = innerWidth - 8;
      if (!angosta.matches) {
        ficha.classList.remove("ficha--hoja");
        const caja = raiz.getBoundingClientRect();
        const w = ficha.offsetWidth, h = ficha.offsetHeight;
        const ancla = r.top + r.height * 0.4;                  // la flecha apunta a la parte alta del lomo
        const yLado = Math.min(Math.max(ancla - h / 2, arriba), abajo - h);
        const xVert = Math.min(Math.max(r.left + r.width / 2 - w / 2, izq), der - w);
        const opciones = [
          { x: r.right + 16, y: yLado, flecha: "izquierda" },  // a la derecha del libro
          { x: r.left - 16 - w, y: yLado, flecha: "derecha" }, // a la izquierda
          { x: xVert, y: r.top - 16 - h, flecha: "abajo" },    // encima
          { x: xVert, y: r.bottom + 16, flecha: "arriba" },    // debajo
        ];
        const o = opciones.find((q) => q.x >= izq && q.x + w <= der && q.y >= arriba && q.y + h <= abajo);
        if (o) {
          const lateral = o.flecha === "izquierda" || o.flecha === "derecha";
          const pos = lateral ? ancla - o.y : r.left + r.width / 2 - o.x;
          ficha.dataset.flecha = o.flecha;
          ficha.style.setProperty("--flecha", `${Math.round(Math.min(Math.max(pos, 20), (lateral ? h : w) - 20))}px`);
          ficha.style.left = `${Math.round(o.x - caja.left)}px`;
          ficha.style.top = `${Math.round(o.y - caja.top)}px`;
          return;
        }
      }
      ficha.classList.add("ficha--hoja");
      delete ficha.dataset.flecha;
      ficha.style.left = ficha.style.top = "";
    };

    const llenar = ({ d, b }) => {
      const t = tipoDe(d);
      b.classList.add("abierto");
      b.setAttribute("aria-expanded", "true");
      fMini.hidden = !rutaImagenes;
      ficha.classList.toggle("sin-miniatura", !rutaImagenes);
      if (rutaImagenes) { fWebp.srcset = `${rutaImagenes}${d.id}.webp`; fImg.src = `${rutaImagenes}${d.id}.jpg`; fMini.href = d.url; }
      fTipo.textContent = t.chip;
      fTipo.classList.toggle("etiqueta--aws", d.tipo === "aws");
      const medio = d.medio && d.medio !== tipoBase(d).chip ? d.medio : "";
      fMeta.textContent = [medio, mayus(fechaDe(d))].filter(Boolean).join(" · ");
      fTitulo.textContent = d.titulo;
      if (d.idioma && d.idioma !== "es") fTitulo.lang = d.idioma; else fTitulo.removeAttribute("lang");
      fTemas.textContent = (d.temas || []).join(" · ");
      fTemas.hidden = !(d.temas || []).length;
      fLeer.href = d.url;
      fLeer.textContent = `${T("Leer artículo")} `;
      const flecha = el("span", "", "→");
      flecha.setAttribute("aria-hidden", "true");
      fLeer.append(flecha);
      fLeer.setAttribute("aria-label", `${T("Leer artículo")} ${T("(se abre en otra pestaña)")}`);
      fDoi.textContent = d.doi ? `DOI ${d.doi}` : "";
      fDoi.hidden = !d.doi;
      fCerrar.setAttribute("aria-label", T("Cerrar"));
    };

    const volverAl = (b) => { callado = true; b.focus({ preventScroll: true }); callado = false; };
    // modo: "" (se fue sola), "cerrar" (la ✕: el foco vuelve siempre), "fuera" (un toque fuera).
    const cerrar = (modo = "") => {
      clearTimeout(reloj);
      razones.clear();
      if (actual < 0) return;
      const { b } = libros[actual];
      const enFicha = ficha.contains(document.activeElement);
      b.classList.remove("abierto");
      b.setAttribute("aria-expanded", "false");
      actual = -1;
      ficha.classList.add("oculta");
      ficha.classList.remove("entra");
      if (modo === "fuera") {
        // Primero el navegador pone el foco donde se tocó; si quedó perdido, vuelve al libro.
        if (enFicha) setTimeout(() => { const a = document.activeElement; if (actual < 0 && (!a || a === document.body)) volverAl(b); }, 300);
      } else if (enFicha || modo === "cerrar") volverAl(b);
    };
    const abrir = (k, razon) => {
      clearTimeout(reloj);
      if (k !== actual) {
        razones.clear();
        if (actual >= 0) { libros[actual].b.classList.remove("abierto"); libros[actual].b.setAttribute("aria-expanded", "false"); }
        actual = k;
        llenar(libros[k]);
        ficha.classList.remove("oculta");
        if (!quieto) { ficha.classList.remove("entra"); void ficha.offsetWidth; ficha.classList.add("entra"); }
        acomodar();
      }
      razones.add(razon);
    };
    const soltar = (razon, espera = 0) => {
      razones.delete(razon);
      clearTimeout(reloj);
      if (!razones.size) reloj = setTimeout(() => { if (!razones.size) cerrar(); }, espera);
    };
    const dentro = (n) => n && (ficha.contains(n) || libros.some((l) => l.b === n));

    // Las miniaturas se piden la primera vez que alguien se acerca al estante.
    let precargadas = false;
    const precargar = () => {
      if (precargadas || !rutaImagenes) return;
      precargadas = true;
      libros.forEach(({ d }) => { const i = new Image(); i.decoding = "async"; i.src = `${rutaImagenes}${d.id}.webp`; });
    };
    ol.addEventListener("pointerover", precargar, { once: true });
    ol.addEventListener("focusin", precargar, { once: true });

    libros.forEach((l, k) => {
      const b = l.b;
      b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !razones.has("fija")) abrir(k, "puntero"); });
      b.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && k === actual) soltar("puntero", 250); });
      b.addEventListener("focus", () => {
        libros.forEach((o) => { o.b.tabIndex = o === l ? 0 : -1; });
        if (!callado && focoTeclado(b)) abrir(k, "foco");
      });
      let tipo = "";
      b.addEventListener("pointerdown", (e) => { tipo = e.pointerType; });
      b.addEventListener("click", () => {
        const razon = tipo === "touch" || tipo === "pen" ? "toque" : tipo === "mouse" ? "puntero" : "foco";
        tipo = "";
        // Otra vez sobre el mismo libro con la ficha puesta: se cierra (como cualquier desplegable).
        if (k === actual && razones.has("fija")) { cerrar("cerrar"); return; }
        abrir(k, razon);
        razones.add("fija");
        precargar();
        fLeer.focus({ preventScroll: true });
      });
    });
    fCerrar.addEventListener("click", () => cerrar("cerrar"));
    ficha.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && actual >= 0) { clearTimeout(reloj); razones.add("puntero"); } });
    ficha.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") soltar("puntero", 250); });
    ficha.addEventListener("focusin", () => { if (actual >= 0) { clearTimeout(reloj); razones.add("foco"); } });
    raiz.addEventListener("focusout", (e) => { if (!dentro(e.relatedTarget)) { razones.delete("fija"); soltar("foco"); } });

    // Flechas del teclado para moverse por el estante.
    ol.addEventListener("keydown", (e) => {
      const vis = visibles();
      const i = vis.findIndex((l) => l.b === document.activeElement);
      if (i < 0) return;
      const destino = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: vis.length - 1 }[e.key];
      if (destino === undefined) return;
      e.preventDefault();
      vis[Math.min(Math.max(destino, 0), vis.length - 1)].b.focus();
    });

    // Un toque fuera (no un desplazamiento) cierra la ficha; con el mouse, cualquier clic fuera.
    let toqueFuera = null;
    document.addEventListener("pointerdown", (e) => {
      const fueraDe = !e.target.closest(".libro, .ficha");
      if (e.pointerType === "mouse") { if (fueraDe && actual >= 0) cerrar("fuera"); }
      else toqueFuera = fueraDe ? e.pointerId : null;
    }, true);
    document.addEventListener("pointerup", (e) => { if (toqueFuera === e.pointerId) { toqueFuera = null; cerrar("fuera"); } }, true);
    document.addEventListener("pointercancel", () => { toqueFuera = null; }, true);
    addEventListener("keydown", (e) => { if (e.key === "Escape" && actual >= 0) cerrar(); });
    let pendiente = false;
    const reacomodar = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(() => { pendiente = false; acomodar(); }); } };
    ol.addEventListener("scroll", () => {
      if (actual < 0) return;
      const r = libros[actual].b.getBoundingClientRect(), c = ol.getBoundingClientRect();
      if (r.right < c.left || r.left > c.right) cerrar(); else reacomodar();
    }, { passive: true });
    addEventListener("resize", reacomodar);
    document.addEventListener("visibilitychange", () => { if (document.hidden) cerrar(); });

    // Filtrar: los que salen se deslizan fuera y los demás se reacomodan (FLIP).
    const pintarCuenta = () => {
      const n = visibles().length;
      cuenta.textContent = n === libros.length ? T("{n} publicados", { n }) : T("{n} de {N} publicados", { n, N: libros.length });
    };
    // Un clic rápido sobre otro filtro primero asienta la animación anterior (un solo reloj).
    let relojSalida = 0;
    const asentar = () => {
      clearTimeout(relojSalida);
      libros.forEach((l) => { l.li.hidden = !l.visible; l.li.classList.remove("saliendo", "entrando"); l.li.style.cssText = ""; });
    };
    const filtrar = () => {
      asentar();
      chips.forEach((b) => b.setAttribute("aria-pressed", String(estado[b.dataset.grupo] === b.dataset.valor)));
      cerrar();
      const pasa = (d) => (!estado.tipo || d.tipo === estado.tipo) && (!estado.anio || d.fecha.startsWith(estado.anio));
      const antes = new Map(libros.filter((l) => l.visible).map((l) => [l, l.li.getBoundingClientRect()]));
      const caja = ol.getBoundingClientRect();
      const salen = [], entran = [];
      libros.forEach((l) => {
        const ver = pasa(l.d);
        if (l.visible && !ver) salen.push(l);
        if (!l.visible && ver) entran.push(l);
        l.visible = ver;
      });
      const limpiarSalida = (l) => {
        l.li.hidden = !l.visible;
        l.li.classList.remove("saliendo");
        l.li.style.cssText = "";
      };
      if (quieto) {
        libros.forEach((l) => { l.li.hidden = !l.visible; l.li.style.cssText = ""; });
      } else {
        salen.forEach((l) => {
          const r = antes.get(l);
          l.li.style.position = "absolute";
          l.li.style.left = `${r.left - caja.left + ol.scrollLeft}px`;
          l.li.style.top = `${r.top - caja.top + ol.scrollTop}px`;
          l.li.style.width = `${r.width}px`;
        });
        entran.forEach((l) => { l.li.hidden = false; l.li.classList.add("entrando"); });
        // FLIP de los que se quedan.
        libros.forEach((l) => {
          if (!l.visible || !antes.has(l)) return;
          const a = antes.get(l), n = l.li.getBoundingClientRect();
          const dx = a.left - n.left, dy = a.top - n.top;
          if (dx || dy) { l.li.style.transition = "none"; l.li.style.transform = `translate(${dx}px, ${dy}px)`; }
        });
        void ol.offsetWidth;
        requestAnimationFrame(() => {
          libros.forEach((l) => {
            if (l.visible && antes.has(l)) { l.li.style.transition = ""; l.li.style.transform = ""; }
          });
          entran.forEach((l) => l.li.classList.remove("entrando"));
          salen.forEach((l) => l.li.classList.add("saliendo"));
        });
        relojSalida = setTimeout(() => salen.forEach(limpiarSalida), 420);
      }
      // El foco móvil (tabindex) siempre en un libro visible.
      const vis = visibles();
      if (vis.length && !vis.some((l) => l.b.tabIndex === 0)) libros.forEach((l) => { l.b.tabIndex = l === vis[0] ? 0 : -1; });
      pintarCuenta();
    };
    pintarCuenta();
    document.addEventListener("idioma", () => {
      cerrar();
      chips.forEach((b) => { if (b.dataset.es) b.textContent = T(b.dataset.es); });
      filtros.setAttribute("aria-label", T("Filtrar los artículos"));
      ol.setAttribute("aria-label", T("Artículos publicados"));
      rotularLibros();
      pintarCuenta();
    });

    // La entrada: la primera vez que se ve, los libros caen al estante uno tras otro (una vez por visita).
    let cayo = quieto;
    try { cayo = cayo || sessionStorage.getItem("estante") === "1"; } catch { /* sin almacenamiento */ }
    if (!cayo && "IntersectionObserver" in window) {
      ol.classList.add("espera");
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        try { sessionStorage.setItem("estante", "1"); } catch { /* sin almacenamiento */ }
        ol.classList.replace("espera", "cae");
        setTimeout(() => ol.classList.remove("cae"), 700 + libros.length * 80);
      }, { threshold: 0.35 });
      io.observe(ol);
    }
  }

  // «Con qué construyo»: el muro se enciende por grupo. Si nadie lo toca, recorre los grupos solo
  // cada 3 s; el primer clic, toque, tecla, foco o mouse encima lo detiene para siempre. Sin
  // movimiento: ni recorrido ni escalonado. El recorrido no se anuncia; lo que elige la persona, sí.
  const muro = document.getElementById("muro");
  if (muro) {
    const chipsMuro = [...muro.querySelectorAll(".muro__grupos .filtro")];
    chipsMuro.forEach((b) => { b.dataset.es = b.textContent.trim(); });
    const items = [...muro.querySelectorAll(".muro__logos li")];
    const estadoMuro = muro.querySelector(".muro__estado");
    const RONDA = ["nube", "ia", "devops", "codigo", "datos", "todos"];
    let grupo = "", vivo = !quieto, reloj = 0, aLaVista = true;
    const cuantos = (g) => (g === "todos" ? items.length : items.filter((li) => li.dataset.grupo === g).length);
    const contar = () => {
      const b = chipsMuro.find((c) => c.dataset.grupo === grupo);
      estadoMuro.textContent = !grupo ? T("{n} tecnologías", { n: items.length })
        : grupo === "todos" ? T("Todos los grupos: {n} tecnologías", { n: items.length })
        : T("{g}: {n} tecnologías", { g: T(b.dataset.es), n: cuantos(grupo) });
    };
    const encender = (g, anunciar) => {
      grupo = g;
      estadoMuro.setAttribute("aria-live", anunciar ? "polite" : "off");
      muro.dataset.grupo = g || "";
      muro.classList.toggle("muro--todo", g === "todos");
      items.forEach((li) => li.classList.toggle("encendido", g === "todos" || li.dataset.grupo === g));
      chipsMuro.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.grupo === g)));
      contar();
    };
    const programar = () => {
      clearTimeout(reloj);
      if (!vivo || document.hidden || !aLaVista) return;
      reloj = setTimeout(() => {
        encender(RONDA[(RONDA.indexOf(grupo) + 1) % RONDA.length], false);
        programar();
      }, grupo ? 3000 : 1200);
    };
    const parar = () => { if (vivo) { vivo = false; clearTimeout(reloj); } };
    chipsMuro.forEach((c) => c.addEventListener("click", () => { parar(); encender(grupo === c.dataset.grupo ? "" : c.dataset.grupo, true); }));
    muro.addEventListener("keydown", (e) => {
      const i = chipsMuro.indexOf(document.activeElement);
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (i < 0 || !d) return;
      e.preventDefault();
      chipsMuro[(i + d + chipsMuro.length) % chipsMuro.length].focus();
    });
    muro.addEventListener("pointerdown", parar);
    muro.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") parar(); });
    muro.addEventListener("focusin", parar);
    addEventListener("keydown", parar);
    document.addEventListener("visibilitychange", programar);
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { aLaVista = e.isIntersecting; programar(); }).observe(muro);
    document.addEventListener("idioma", contar);
    muro.classList.add("listo");
    encender("", false);
    programar();
  }

  // El recorrido: cuando entra en pantalla, la línea crece sola (unos 3,5 s) y enciende cada hito
  // al pasar; al llegar a «Hoy» se queda llena. No depende del scroll. Con movimiento reducido, llena.
  const recorrido = document.getElementById("recorrido");
  if (recorrido) {
    const hitos = [...recorrido.children];
    const DURA = 3500;
    let lleno = quieto ? 1 : 0;
    const largo = () => hitos[hitos.length - 1].offsetTop;
    const pintar = () => {
      const L = largo();
      recorrido.style.setProperty("--alto-linea", `${L}px`);
      recorrido.style.setProperty("--lleno", lleno.toFixed(4));
      for (const h of hitos) h.classList.toggle("pasado", h.offsetTop <= lleno * L + 0.5);
    };
    pintar();
    addEventListener("resize", pintar);
    if ("ResizeObserver" in window) { const ro = new ResizeObserver(pintar); ro.observe(recorrido); hitos.forEach((h) => ro.observe(h)); }
    if (!quieto) {
      // Un ciclo de unos 12 s mientras la sección esté a la vista: crece (3,5 s), se queda llena,
      // se vacía suave (1,2 s), una pausa corta y vuelve a crecer. Al salir de pantalla se reinicia.
      const VACIA = 1200, PAUSA = 800, CICLO = 12000;
      const suave = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
      let cuadro = 0, inicio = 0;
      const paso = (t) => {
        if (!inicio) inicio = t;
        const c = (t - inicio) % CICLO;
        if (c < DURA) lleno = suave(c / DURA);
        else if (c < CICLO - VACIA - PAUSA) lleno = 1;
        else if (c < CICLO - PAUSA) lleno = 1 - suave((c - (CICLO - VACIA - PAUSA)) / VACIA);
        else lleno = 0;
        pintar();
        cuadro = requestAnimationFrame(paso);
      };
      const parar = () => { cancelAnimationFrame(cuadro); cuadro = 0; inicio = 0; lleno = 0; pintar(); };
      if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver(([e]) => {
          if (e.isIntersecting) { if (!cuadro) cuadro = requestAnimationFrame(paso); }
          else if (cuadro) parar();
        }, { threshold: 0.3 });
        io.observe(recorrido);
      } else { lleno = 1; pintar(); }
    }
  }
})();

/* Kicker del héroe: rota los roles cada 2,5 s; quieto con movimiento reducido o pestaña oculta. */
(function () {
  var giro = document.querySelector(".roles__giro");
  if (!giro) return;
  var items = giro.querySelectorAll(".roles__item"), i = 0, reloj = null;
  var quieto = window.matchMedia("(prefers-reduced-motion: reduce)");
  function paso() {
    var viejo = items[i];
    viejo.classList.remove("activo"); viejo.classList.add("saliendo");
    setTimeout(function () { viejo.classList.remove("saliendo"); }, 460);
    i = (i + 1) % items.length;
    items[i].classList.add("activo");
  }
  function ajustar() {
    clearInterval(reloj); reloj = null;
    if (!quieto.matches && !document.hidden) reloj = setInterval(paso, 2500);
  }
  document.addEventListener("visibilitychange", ajustar);
  if (quieto.addEventListener) quieto.addEventListener("change", ajustar);
  ajustar();
})();

/* Enlaces viejos a la sección «Lo que comparto» (ya no existe): van a Sobre mí, donde están las cifras que llevan a cada subpágina. */
(function () {
  if (!/^#(explora|comunidad)$/.test(location.hash)) return;
  history.replaceState(null, "", "#sobre-mi");
  function ir() { var d = document.getElementById("sobre-mi"); if (d) d.scrollIntoView({ behavior: "instant" }); }
  ir(); window.addEventListener("load", function () { setTimeout(ir, 0); });
})();

/* «Encuéntrame en»: el correo se arma al cargar (no queda en el HTML) y se puede copiar. */
(function () {
  var li = document.getElementById("red-correo");
  if (!li) return;
  var T = (window.i18n && window.i18n.T) || function (t) { return t; };
  var dir = ["andres_dfx", "hotmail.com"].join(String.fromCharCode(64));
  li.innerHTML = '<a class="red" href="mailto:' + dir + '"><svg class="red__trazo" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg><span class="red-correo__txt"></span></a>' +
    '<button class="red red-correo__copiar" type="button"><svg class="red__trazo" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><span class="solo-lector red-correo__nombre"></span></button>' +
    '<span class="red-correo__aviso" role="status" aria-live="polite"></span>';
  li.hidden = false;
  var txt = li.querySelector(".red-correo__txt"), nombre = li.querySelector(".red-correo__nombre"), boton = li.querySelector("button"), aviso = li.querySelector(".red-correo__aviso"), reloj = 0;
  var poner = function () { txt.textContent = T("Correo"); nombre.textContent = T("Copiar el correo"); };
  poner(); document.addEventListener("idioma", poner);
  boton.addEventListener("click", function () {
    var listo = function () { aviso.textContent = T("Copiado"); li.classList.add("copiado"); clearTimeout(reloj); reloj = setTimeout(function () { aviso.textContent = ""; li.classList.remove("copiado"); }, 2000); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(dir).then(listo, function () {});
    else { var a = document.createElement("textarea"); a.value = dir; document.body.append(a); a.select(); try { document.execCommand("copy"); listo(); } catch (e) {} a.remove(); }
  });
})();

// Inicio: cada sección mide una pantalla. Si el desplazamiento se detiene MUY cerca del borde de
// una sección (menos de ~6 % del alto), se termina de alinear. No es scroll-snap a propósito:
// con secciones de pantalla completa, el "proximity" de Chrome devolvía al principio cada giro
// corto de la rueda (medido: doce muescas espaciadas y la página seguía arriba). Esto nunca se
// pelea con la rueda: solo actúa cuando ya paró, solo dentro de esa ventana chica, y con
// movimiento reducido no actúa. Solo desde 861 px: en el celular y la tableta vertical cada
// sección mide lo que su contenido y no hay pantallas que alinear.
(() => {
  if (!document.documentElement.classList.contains("portada")) return;
  const secciones = [...document.querySelectorAll("main > section")];
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const pantallas = matchMedia("(min-width: 861px)");
  if (!secciones.length) return;
  let reloj = 0, tocando = false, ultimo = -1, gesto = 0, yProgramada = 0;
  // Solo después de un gesto de la persona (rueda, dedo, teclas de desplazamiento). Un enlace del
  // menú o un cambio de ancla ya llegan exactos, y tocarlos a medio camino los cortaba.
  const marcarGesto = () => { gesto = performance.now(); };
  addEventListener("wheel", marcarGesto, { passive: true });
  addEventListener("touchmove", marcarGesto, { passive: true });
  addEventListener("keydown", (e) => { if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"].includes(e.key)) marcarGesto(); });
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest('a[href*="#"]')) gesto = 0; }, true);
  addEventListener("hashchange", () => { gesto = 0; });
  const alinear = () => {
    if (!pantallas.matches || quieto.matches || tocando || document.hidden) return;
    if (!gesto || performance.now() - gesto > 2000) return;
    if (Math.abs(scrollY - yProgramada) > 1) return;     // todavía se está moviendo: espera el próximo final
    const cab = document.getElementById("cabecera")?.getBoundingClientRect().bottom || 0;
    const ventana = Math.min(64, innerHeight * 0.06);
    let mejor = null;
    for (const s of secciones) {
      const d = s.getBoundingClientRect().top - cab;
      if (Math.abs(d) >= 2 && Math.abs(d) <= ventana && (!mejor || Math.abs(d) < Math.abs(mejor))) mejor = d;
    }
    const fin = document.documentElement.scrollHeight - innerHeight;
    if (mejor === null || scrollY + mejor > fin + 1 || scrollY + mejor < 0) return;
    if (Math.abs(scrollY - ultimo) < 1) return;            // ya alineado por esta misma vía
    ultimo = scrollY + mejor;
    gesto = 0;
    scrollBy({ top: mejor, behavior: "smooth" });
  };
  const programar = () => { clearTimeout(reloj); yProgramada = scrollY; reloj = setTimeout(alinear, 160); };
  if ("onscrollend" in window) addEventListener("scrollend", programar, { passive: true });
  else addEventListener("scroll", programar, { passive: true });
  addEventListener("touchstart", () => { tocando = true; clearTimeout(reloj); }, { passive: true });
  addEventListener("touchend", () => { tocando = false; }, { passive: true });
  addEventListener("touchcancel", () => { tocando = false; }, { passive: true });
})();

// Guía para bajar: una flecha al pie de cada sección (menos la última) que lleva a la siguiente.
(function () {
  var secciones = Array.prototype.slice.call(document.querySelectorAll("body > section[id], main > section[id]"));
  secciones.forEach(function (s, i) {
    var sig = secciones[i + 1];
    if (!sig) return;
    if (getComputedStyle(s).position === "static") s.style.position = "relative";
    var a = document.createElement("a");
    a.className = "bajar";
    a.href = "#" + sig.id;
    a.setAttribute("aria-label", "Bajar a la siguiente sección");
    a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    s.appendChild(a);
  });
})();
