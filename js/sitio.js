(() => {
  const P = window.PRODUCTOS, $ = (s) => document.querySelector(s);
  const WA = "https://wa.me/573146541619?text=";
  const ESTADOS = { vivo: "En uso", piloto: "Piloto", prototipo: "Prototipo" };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const icono = (p, cls) => `<span class="${cls}" style="background:${p.color};color:#fff"><svg viewBox="0 0 24 24" aria-hidden="true">${p.icono}</svg></span>`;
  $("#anio").textContent = new Date().getFullYear();

  // datos del héroe
  const cats = [...new Set(P.map((p) => p.categoria))];
  $("#datos-heroe").innerHTML = [[P.length, "productos propios"], [P.filter((p) => p.estado === "vivo").length, "en uso hoy"], [cats.length, "áreas"]]
    .map(([n, t]) => `<li><strong>${n}</strong><span>${t}</span></li>`).join("");

  // vitrina: un mazo que rota
  const vit = $("#vitrina");
  vit.innerHTML = P.map((p) => `<div class="vitrina__carta">${icono(p, "vitrina__icono")}<h3>${esc(p.nombre)}</h3><p>${esc(p.linea)}</p></div>`).join("");
  const cartas = [...vit.children]; let i = 0;
  const pinta = () => cartas.forEach((c, k) => {
    const d = (k - i + cartas.length) % cartas.length;
    c.style.opacity = d < 3 ? String(1 - d * 0.3) : "0";
    c.style.zIndex = String(10 - d);
    c.style.transform = `translate(-50%,-50%) translateY(${d * 22}px) scale(${1 - d * 0.06}) rotate(${d * 3}deg)`;
  });
  pinta();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => { i = (i + 1) % cartas.length; pinta(); }, 3200);

  // filtros y rejilla
  let filtro = "Todos";
  const filtros = $("#filtros"), rejilla = $("#rejilla");
  const pintaFiltros = () => filtros.innerHTML = ["Todos", ...cats].map((c) => `<button class="chip" type="button" aria-pressed="${c === filtro}">${esc(c)}</button>`).join("");
  const pintaRejilla = () => rejilla.innerHTML = P.filter((p) => filtro === "Todos" || p.categoria === filtro).map((p) => `
    <button class="producto" type="button" data-slug="${p.slug}">
      <div class="producto__cabeza">${icono(p, "producto__icono")}<span class="estado estado--${p.estado}">${ESTADOS[p.estado]}</span></div>
      <h3>${esc(p.nombre)}</h3><p class="producto__linea">${esc(p.linea)}</p>
      <div class="producto__pie"><span>${esc(p.categoria)}</span><span>Ver más →</span></div>
    </button>`).join("");
  filtros.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; filtro = b.textContent; pintaFiltros(); pintaRejilla(); });
  pintaFiltros(); pintaRejilla();

  // ficha
  const ficha = $("#ficha");
  const abre = (slug) => {
    const p = P.find((x) => x.slug === slug); if (!p) return;
    const href = p.accion.url || WA + encodeURIComponent(p.accion.wa);
    $("#ficha-contenido").innerHTML = `
      <div class="producto__cabeza" style="justify-content:flex-start">${icono(p, "producto__icono")}<span class="estado estado--${p.estado}">${ESTADOS[p.estado]}</span></div>
      <h3 id="ficha-titulo">${esc(p.nombre)}</h3><p class="ficha__linea">${esc(p.linea)}</p>
      <h4>El problema</h4><p>${esc(p.problema)}</p>
      <h4>Qué hace</h4><ul>${p.hace.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
      <h4>Con qué está hecho</h4><p class="ficha__tec">${esc(p.tec)}</p>
      <div class="ficha__acciones"><a class="boton boton--acento" href="${href}" target="_blank" rel="noopener">${esc(p.accion.texto)}</a></div>`;
    ficha.showModal();
  };
  rejilla.addEventListener("click", (e) => { const b = e.target.closest(".producto"); if (b) abre(b.dataset.slug); });
  ficha.addEventListener("click", (e) => { if (e.target === ficha || e.target.closest("[data-cerrar]")) ficha.close(); });
  if (location.hash.length > 1 && P.some((p) => p.slug === location.hash.slice(1))) abre(location.hash.slice(1));
})();
