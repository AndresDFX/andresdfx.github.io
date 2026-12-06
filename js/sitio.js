// Página personal de Julian Castaño. Sin dependencias.
(() => {
  const $ = (s) => document.querySelector(s);
  const anio = $("#anio"); if (anio) anio.textContent = String(new Date().getFullYear());

  // cabecera sólida al bajar + barra de avance
  const cabecera = $("#cabecera"), barra = $("#progreso");
  const alBajar = () => {
    const y = window.scrollY, alto = document.documentElement.scrollHeight - innerHeight;
    cabecera.classList.toggle("cabecera--solida", y > 40);
    if (barra) barra.style.width = (alto > 0 ? Math.min(100, (y / alto) * 100) : 0) + "%";
  };
  addEventListener("scroll", alBajar, { passive: true }); alBajar();

  // menú en el celular
  const boton = $("#abrir-menu"), menu = $("#menu");
  const cerrar = () => { menu.classList.remove("menu--abierto"); boton.setAttribute("aria-expanded", "false"); boton.setAttribute("aria-label", "Abrir el menú"); };
  boton.addEventListener("click", () => {
    const abierto = menu.classList.toggle("menu--abierto");
    boton.setAttribute("aria-expanded", String(abierto));
    boton.setAttribute("aria-label", abierto ? "Cerrar el menú" : "Abrir el menú");
  });
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) cerrar(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") cerrar(); });
  document.addEventListener("click", (e) => { if (!e.target.closest("#menu, #abrir-menu")) cerrar(); });

  // pausar la órbita
  const orbita = $("#orbita"), pausa = $("#pausa");
  pausa.addEventListener("click", () => {
    const quieta = orbita.classList.toggle("orbita--pausa");
    pausa.setAttribute("aria-pressed", String(quieta));
    pausa.setAttribute("aria-label", quieta ? "Reanudar la animación" : "Pausar la animación");
  });

  // aparición al bajar
  const revela = document.querySelectorAll(".revela");
  if (!("IntersectionObserver" in window)) { revela.forEach((el) => el.classList.add("visible")); return; }
  const io = new IntersectionObserver((entradas) => entradas.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); }
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  revela.forEach((el) => io.observe(el));
})();
