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

  // La constelación: destaca un producto a la vez y cuenta qué es en una tarjeta que flota
  // junto a su nodo, dentro de la gráfica, en el lado donde quepa sin taparlo.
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
    let reloj = 0;
    let pausado = quieto;  // con «menos movimiento» no rota solo, pero responde al mouse, al tacto y al teclado
    let encima = false;    // el puntero o el foco están en un nodo o en la tarjeta
    let fijado = 0;        // un toque en el celular detiene la rotación un rato
    let aLaVista = true;
    let ultimo = 0;
    let callado = false;

    // Pone la tarjeta junto al nodo elegido, entera dentro de la gráfica y sin tapar ese nodo.
    // Entre los sitios posibles prefiere el que tape menos los otros nodos y quede más pegado.
    const rect = (el, caja, m = 0) => {
      const r = el.getBoundingClientRect();
      return { l: r.left - caja.left - m, t: r.top - caja.top - m, r: r.right - caja.left + m, b: r.bottom - caja.top + m };
    };
    const choque = (x, y, w, h, o) => Math.max(0, Math.min(x + w, o.r) - Math.max(x, o.l)) * Math.max(0, Math.min(y + h, o.b) - Math.max(y, o.t));
    const acomodar = () => {
      if (actual < 0 || tarjeta.classList.contains("oculta")) return;
      const caja = lienzo.getBoundingClientRect();
      const W = caja.width, H = caja.height;
      const w = tarjeta.offsetWidth, h = tarjeta.offsetHeight;
      const borde = 4, paso = 4;
      // El nodo crece al activarse y flota unos píxeles: se cuenta con eso.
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
          if (hueco > 18) continue;  // «junto al nodo»: a menos de 18 px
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

    // La tarjeta se puede cerrar (la ×, Escape o tocar un espacio vacío de la gráfica):
    // así se alcanza un nodo que haya quedado debajo de ella.
    const cerrar = () => {
      tarjeta.classList.add("oculta");
      astros.forEach((a) => a.classList.remove("activo"));
      rayos.forEach((r) => r && r.classList.remove("activa"));
      actual = -1;
      fijar();
    };

    const pintar = (n) => {
      const i = (n + astros.length) % astros.length;
      ultimo = i;
      if (i === actual && !tarjeta.classList.contains("oculta")) return;
      actual = i;
      tarjeta.classList.remove("oculta");
      astros.forEach((a, k) => a.classList.toggle("activo", k === i));
      rayos.forEach((r, k) => r && r.classList.toggle("activa", k === i));
      const a = astros[i];
      tLogo.src = a.querySelector("img").getAttribute("src");
      tNombre.textContent = a.dataset.nombre;
      tTipo.textContent = a.dataset.tipo;
      tFrase.textContent = a.dataset.texto;
      tCual.textContent = a.dataset.nombre;
      tEnlace.setAttribute("href", a.getAttribute("href"));
      acomodar();
      if (!quieto) { tarjeta.classList.remove("entra"); void tarjeta.offsetWidth; tarjeta.classList.add("entra"); }
    };

    const programar = () => {
      clearInterval(reloj);
      if (!pausado && !encima && !fijado && aLaVista) reloj = setInterval(() => pintar(actual < 0 ? ultimo + 1 : actual + 1), 5000);
    };

    const animaciones = () => {
      const quieta = pausado || !aLaVista;
      cons.classList.toggle("pausada", quieta);
      if (svg && svg.pauseAnimations) quieta ? svg.pauseAnimations() : svg.unpauseAnimations();
    };

    // Con el dedo, tocar un nodo lo elige y muestra su tarjeta; no salta a la sección.
    // Con el mouse o el teclado, el enlace sigue llevando al producto, como siempre.
    let tipoPuntero = "";
    function fijar() {
      clearTimeout(fijado);
      fijado = setTimeout(() => { fijado = 0; programar(); }, 12000);
      programar();
    }
    astros.forEach((a, k) => {
      const entrar = () => { encima = true; if (!callado) pintar(k); programar(); };
      const salir = () => { encima = false; programar(); };
      a.addEventListener("mouseenter", entrar);
      a.addEventListener("focus", entrar);
      a.addEventListener("mouseleave", salir);
      a.addEventListener("blur", salir);
      a.addEventListener("pointerdown", (e) => { tipoPuntero = e.pointerType; });
      a.addEventListener("click", (e) => {
        if (tipoPuntero === "touch" || tipoPuntero === "pen") {
          e.preventDefault();
          pintar(k);
          fijar();
        }
        tipoPuntero = "";
      });
    });
    // Mientras se lee o se usa la tarjeta, no cambia sola.
    tarjeta.addEventListener("mouseenter", () => { encima = true; programar(); });
    tarjeta.addEventListener("mouseleave", () => { encima = false; programar(); });
    tarjeta.addEventListener("focusin", () => { encima = true; programar(); });
    tarjeta.addEventListener("focusout", () => { encima = false; programar(); });
    tarjeta.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") fijar(); });
    tarjeta.querySelector(".tarjeta__cerrar").addEventListener("click", () => {
      const volver = astros[ultimo];
      cerrar();
      encima = false;
      // El foco vuelve a su nodo sin reabrir la tarjeta.
      if (volver) { callado = true; volver.focus({ preventScroll: true }); callado = false; }
    });
    lienzo.addEventListener("pointerdown", (e) => {
      if (!e.target.closest(".astro, .tarjeta")) cerrar();
    });
    cons.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !tarjeta.classList.contains("oculta")) { e.stopPropagation(); cerrar(); }
    });

    const ponerPausa = (valor) => {
      pausado = valor;
      pausa.setAttribute("aria-pressed", String(pausado));
      pausa.setAttribute("aria-label", pausado ? "Reanudar la animación" : "Pausar la animación");
      animaciones();
      programar();
    };
    pausa.addEventListener("click", () => ponerPausa(!pausado));

    // Fuera de la pantalla no anima: ahorra batería en el celular.
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { aLaVista = e.isIntersecting; animaciones(); programar(); }).observe(cons);
    }
    document.addEventListener("visibilitychange", () => { aLaVista = !document.hidden; animaciones(); programar(); });
    // Si cambia el tamaño (girar el celular, cargar las fuentes), la tarjeta se vuelve a acomodar.
    if ("ResizeObserver" in window) {
      new ResizeObserver(() => acomodar()).observe(lienzo);
    } else {
      addEventListener("resize", acomodar);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(acomodar);

    pintar(0);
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
