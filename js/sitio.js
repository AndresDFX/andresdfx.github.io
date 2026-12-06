// Julian Castaño — página personal. Sin dependencias.
(() => {
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    boton.setAttribute("aria-label", "Abrir el menú");
    menu.classList.remove("abierto");
  };
  if (boton && menu) {
    boton.addEventListener("click", () => {
      const abrir = boton.getAttribute("aria-expanded") !== "true";
      boton.setAttribute("aria-expanded", String(abrir));
      boton.setAttribute("aria-label", abrir ? "Cerrar el menú" : "Abrir el menú");
      menu.classList.toggle("abierto", abrir);
    });
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) cerrarMenu(); });
    addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarMenu(); });
  }

  // Las fichas de tecnologías entran una tras otra.
  document.querySelectorAll(".grupo li").forEach((li) => {
    li.style.setProperty("--i", String([...li.parentElement.children].indexOf(li)));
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
      pausa.setAttribute("aria-label", pausado ? "Reanudar la animación" : "Pausar la animación");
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

  // El recorrido se llena a medida que se baja.
  const recorrido = document.getElementById("recorrido");
  if (recorrido) {
    const hitos = [...recorrido.children];
    let pendiente = false;
    // El centro de cada punto queda a 23 px del borde de arriba de su hito (ver el CSS).
    const CENTRO = 23;
    const medir = () => {
      pendiente = false;
      const largo = hitos[hitos.length - 1].offsetTop;
      recorrido.style.setProperty("--alto-linea", `${largo}px`);
      const caja = recorrido.getBoundingClientRect();
      const meta = innerHeight * 0.62;
      const lleno = Math.min(1, Math.max(0, (meta - caja.top - CENTRO) / Math.max(1, largo)));
      recorrido.style.setProperty("--lleno", lleno.toFixed(3));
      for (const h of hitos) h.classList.toggle("pasado", h.getBoundingClientRect().top + CENTRO <= meta);
    };
    const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(medir); } };
    if (quieto) {
      const fijar = () => recorrido.style.setProperty("--alto-linea", `${hitos[hitos.length - 1].offsetTop}px`);
      recorrido.style.setProperty("--lleno", "1");
      hitos.forEach((h) => h.classList.add("pasado"));
      fijar();
      addEventListener("resize", fijar);
    } else {
      addEventListener("scroll", pedir, { passive: true });
      addEventListener("resize", pedir);
      medir();
    }
  }
})();
