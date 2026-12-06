// Andres Castaño — página personal. Sin dependencias.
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

  // La constelación: destaca un producto a la vez y cuenta qué es.
  const cons = document.getElementById("constelacion");
  if (cons) {
    const astros = [...cons.querySelectorAll(".astro")];
    const rayos = astros.map((a) => cons.querySelector(`#l-${a.dataset.id}`));
    const svg = cons.querySelector("svg");
    const foco = document.getElementById("foco");
    const fLogo = foco.querySelector(".foco__logo");
    const fNombre = foco.querySelector(".foco__nombre");
    const fTipo = foco.querySelector(".foco__tipo");
    const fFrase = foco.querySelector(".foco__frase");
    const pausa = document.getElementById("pausa");

    let actual = -1;
    let reloj = 0;
    let pausado = quieto;  // con «menos movimiento» no rota solo, pero responde al mouse y al teclado
    let encima = false;
    let aLaVista = true;

    const pintar = (n) => {
      const i = (n + astros.length) % astros.length;
      if (i === actual) return;
      actual = i;
      astros.forEach((a, k) => a.classList.toggle("activo", k === i));
      rayos.forEach((r, k) => r && r.classList.toggle("activa", k === i));
      const a = astros[i];
      fLogo.src = a.querySelector("img").getAttribute("src");
      fNombre.textContent = a.dataset.nombre;
      fTipo.textContent = a.dataset.tipo;
      fFrase.textContent = a.dataset.texto;
      if (!quieto) { foco.classList.remove("entra"); void foco.offsetWidth; foco.classList.add("entra"); }
    };

    const programar = () => {
      clearInterval(reloj);
      if (!pausado && !encima && aLaVista) reloj = setInterval(() => pintar(actual + 1), 3800);
    };

    const animaciones = () => {
      const quieta = pausado || !aLaVista;
      cons.classList.toggle("pausada", quieta);
      if (svg && svg.pauseAnimations) quieta ? svg.pauseAnimations() : svg.unpauseAnimations();
    };

    astros.forEach((a, k) => {
      const entrar = () => { encima = true; pintar(k); programar(); };
      const salir = () => { encima = false; programar(); };
      a.addEventListener("mouseenter", entrar);
      a.addEventListener("focus", entrar);
      a.addEventListener("mouseleave", salir);
      a.addEventListener("blur", salir);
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
