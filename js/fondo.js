// Fondo del encabezado y de la parte alta del héroe (solo en el inicio): una topología de red
// —hexágonos y curvas de nivel de un campo suave, con unos pocos nodos sobre los picos— que se
// desvanece hacia el contenido. Dos lienzos dibujan la MISMA escena: uno dentro del encabezado
// (queda pegado arriba al bajar) y otro detrás del héroe.
// Es un dibujo quieto: no hay reloj ni animación (igual con movimiento reducido). Se vuelve a pintar
// solo cuando cambia algo que lo mueve de sitio: el ancho de la ventana, las fuentes o el idioma.
(() => {
  const cab = document.getElementById("cabecera");
  const heroe = document.getElementById("inicio");
  if (!cab || !heroe) return;

  const crear = (clase, padre) => {
    const c = document.createElement("canvas");
    c.className = "fondo-red " + clase;
    c.setAttribute("aria-hidden", "true");
    padre.prepend(c);
    return c;
  };
  const lienzoCab = crear("fondo-red--cab", cab);
  const lienzoHer = crear("fondo-red--heroe", heroe);
  if (!lienzoCab.getContext || !lienzoCab.getContext("2d")) { lienzoCab.remove(); lienzoHer.remove(); return; }
  let ctxCab = null, ctxHer = null;
  let W = 0, hCab = 0, ext = 0, H = 0;

  const ajustar = (c, w, h) => {
    const d = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.max(1, Math.round(w * d));
    c.height = Math.max(1, Math.round(h * d));
    c.style.width = w + "px";
    c.style.height = h + "px";
    const ctx = c.getContext("2d");
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return ctx;
  };

  // Azar con semilla: el mismo dibujo cada vez que se abre la página con ese ancho.
  const azar = (semilla) => () => {
    semilla = (semilla + 0x6d2b79f5) | 0;
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // Cuánto se ve la red en un punto: entera en el encabezado y arriba del héroe, se apaga hacia
  // abajo, y más tenue del lado del texto (a la izquierda en escritorio, en todo el ancho en celular).
  const peso = (x, y) => {
    const abajo = 1 - suave(hCab + ext * 0.2, hCab + ext, y);
    if (abajo <= 0) return 0;
    const lado = W > 900 ? 0.5 + 0.5 * suave(0.18, 0.72, x / W) : 0.72;
    const borde = suave(-0.02, 0.06, x / W) * suave(-0.02, 0.06, 1 - x / W);
    return abajo * lado * (0.35 + 0.65 * borde) * tapa(x, y);
  };

  // Detrás del texto (título, bajada, botones, enlaces del menú) la red baja al 28 %, y detrás del
  // grafo de productos —que ya es una red— al 18 %: el contenido conserva todo su contraste.
  let textos = [];
  const medirTextos = () => {
    const c = cab.getBoundingClientRect();
    textos = [];
    for (const el of heroe.querySelectorAll(".sobre, h1, .heroe__bajada, .bocadito, .heroe__acciones .boton")) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const arriba = r.top + scrollY;                     // en la escena, 0 = arriba de la cabecera
      textos.push({ x0: r.left - 6, x1: r.right + 6, y0: arriba - 6, y1: arriba + r.height + 6 });
    }
    for (const el of heroe.querySelectorAll(".constelacion__lienzo, .invitacion")) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const arriba = r.top + scrollY;
      textos.push({ x0: r.left, x1: r.right, y0: arriba, y1: arriba + r.height, suelo: 0.18, radio: 40 });
    }
    for (const el of cab.querySelectorAll(".menu a, .cabecera__hablemos, .idioma, .cabecera__menu")) {
      const r = el.getBoundingClientRect();
      if (!r.width || getComputedStyle(el).visibility === "hidden") continue;
      textos.push({ x0: r.left - 4, x1: r.right + 4, y0: r.top - c.top - 4, y1: r.bottom - c.top + 4 });
    }
  };
  const tapa = (x, y) => {
    let m = 1;
    for (const t of textos) {
      const d = Math.hypot(Math.max(t.x0 - x, 0, x - t.x1), Math.max(t.y0 - y, 0, y - t.y1));
      const suelo = t.suelo ?? 0.28, radio = t.radio ?? 16;
      if (d < radio) m = Math.min(m, suelo + (1 - suelo) * d / radio);
    }
    return m;
  };

  // El campo: unos bultos suaves más una ondulación leve. Sus alturas dan los hexágonos más vivos,
  // las curvas de nivel y los picos donde caen los nodos.
  let campo = null;
  const generarCampo = () => {
    const r = azar(Math.round(W / 40) * 104729 + 7);
    const bultos = Array.from({ length: 5 }, () => ({ x: r() * W, y: hCab + r() * ext * 0.9, s: (0.18 + r() * 0.22) * Math.max(W, 600), a: 0.5 + r() * 0.6 }));
    campo = (x, y) => {
      let v = 0;
      for (const b of bultos) v += b.a * Math.exp(-((x - b.x) ** 2 + (y - b.y) ** 2) / (2 * b.s * b.s));
      v += 0.12 * Math.sin(x / 130 + 1.3) * Math.cos(y / 90 - 0.4);
      return v;
    };
  };

  // ── Dibujo
  const VIOLETA = "184,173,255", LIMA = "200,241,80";
  const linea = (ctx, a, b, color, alfa) => {
    if (alfa < 0.004) return;
    ctx.strokeStyle = `rgba(${color},${alfa.toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  };
  const punto = (ctx, p, rad, color, alfa) => {
    if (alfa < 0.004) return;
    ctx.fillStyle = `rgba(${color},${alfa.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
  };
  const brillo = (ctx, p, rad, color, alfa) => {
    if (alfa < 0.004) return;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
    g.addColorStop(0, `rgba(${color},${alfa.toFixed(3)})`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
  };
  // ¿Esta pieza cae en el lienzo que se está pintando? (cada lienzo solo pinta su franja de la escena)
  let y0 = 0, y1 = 0;
  const dentro = (ya, yb) => Math.max(ya, yb) > y0 - 24 && Math.min(ya, yb) < y1 + 24;

  const topologia = (ctx) => {
    const f = campo;
    // Hexágonos: el trazo se aviva donde el campo es alto, como un mapa de cobertura.
    const s = W < 600 ? 20 : 28, hx = Math.sqrt(3) * s, vy = 1.5 * s;
    for (let fila = -1, y = 0; y < H + s; fila++, y = fila * vy) {
      if (!dentro(y - s, y + s)) continue;
      for (let col = -1; col * hx < W + hx; col++) {
        const cx = col * hx + (fila % 2 ? hx / 2 : 0), cy = y;
        const k = peso(cx, cy);
        if (k < 0.02) continue;
        const v = Math.min(1, Math.max(0, f(cx, cy)));
        const alfa = (0.016 + 0.046 * v) * k;
        ctx.strokeStyle = `rgba(${VIOLETA},${alfa.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let q = 0; q < 6; q++) {
          const ang = Math.PI / 6 + q * Math.PI / 3;
          const px = cx + s * Math.cos(ang), py = cy + s * Math.sin(ang);
          q ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.closePath(); ctx.stroke();
      }
    }
    // Curvas de nivel (cuadrados que marchan) sobre una rejilla de 10 px; la más alta, en lima.
    const c = 10, cols = Math.ceil(W / c) + 1, filas = Math.ceil(H / c) + 1;
    const v = new Float32Array(cols * filas);
    for (let j = 0; j < filas; j++) for (let i = 0; i < cols; i++) v[j * cols + i] = f(i * c, j * c);
    const TABLA = [[], [[3, 2]], [[2, 1]], [[3, 1]], [[0, 1]], [[3, 0], [2, 1]], [[0, 2]], [[3, 0]], [[3, 0]], [[0, 2]], [[0, 1], [3, 2]], [[0, 1]], [[3, 1]], [[2, 1]], [[3, 2]], []];
    const niveles = [0.28, 0.42, 0.56, 0.7, 0.84];
    niveles.forEach((nivel, n) => {
      const color = n === niveles.length - 1 ? LIMA : VIOLETA;
      for (let j = 0; j < filas - 1; j++) {
        const yA = j * c;
        if (!dentro(yA, yA + c)) continue;
        for (let i = 0; i < cols - 1; i++) {
          const tl = v[j * cols + i], tr = v[j * cols + i + 1], br = v[(j + 1) * cols + i + 1], bl = v[(j + 1) * cols + i];
          const caso = (tl > nivel) << 3 | (tr > nivel) << 2 | (br > nivel) << 1 | (bl > nivel);
          if (!caso || caso === 15) continue;
          const x = i * c, y = yA;
          const borde = (e) => {
            if (e === 0) return { x: x + c * (nivel - tl) / (tr - tl), y };
            if (e === 1) return { x: x + c, y: y + c * (nivel - tr) / (br - tr) };
            if (e === 2) return { x: x + c * (nivel - bl) / (br - bl), y: y + c };
            return { x, y: y + c * (nivel - tl) / (bl - tl) };
          };
          const k = peso(x + c / 2, y + c / 2);
          for (const [e1, e2] of TABLA[caso]) linea(ctx, borde(e1), borde(e2), color, (color === LIMA ? 0.11 : 0.085) * k);
        }
      }
    });
    // Unos pocos nodos de red sobre los picos del campo, cada uno unido a su vecino más cercano.
    const r = azar(Math.round(W / 40) * 31 + 3);
    const picos = [];
    for (let k = 0; k < 400 && picos.length < (W < 600 ? 6 : 12); k++) {
      const p = { x: r() * W, y: r() * (hCab + ext * 0.8) };
      if (f(p.x, p.y) > 0.62 && picos.every((q) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 > 110 ** 2)) picos.push(p);
    }
    picos.forEach((p, k) => {
      let mejor = null, d = Infinity;
      picos.forEach((q, j) => { if (j !== k) { const e = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (e < d) { d = e; mejor = q; } } });
      if (mejor && dentro(p.y, mejor.y)) linea(ctx, p, mejor, VIOLETA, 0.09 * peso((p.x + mejor.x) / 2, (p.y + mejor.y) / 2));
    });
    for (const p of picos) if (dentro(p.y, p.y)) { const k = peso(p.x, p.y); punto(ctx, p, 1.8, LIMA, 0.32 * k); brillo(ctx, p, 7, LIMA, 0.08 * k); }
  };

  const pintarEn = (ctx, desde, alto) => {
    ctx.clearRect(0, 0, W, alto);
    y0 = desde; y1 = desde + alto;
    ctx.save();
    ctx.translate(0, -desde);
    topologia(ctx);
    ctx.restore();
  };
  const pintar = () => { if (ctxCab) pintarEn(ctxCab, 0, hCab); if (ctxHer) pintarEn(ctxHer, hCab, ext); };

  // ── Medidas: la escena cubre el encabezado y una porción del héroe.
  const medir = () => {
    W = document.documentElement.clientWidth;
    hCab = cab.offsetHeight;
    ext = Math.round(Math.min(520, Math.max(240, innerHeight * 0.5)));
    H = hCab + ext;
    ctxCab = ajustar(lienzoCab, W, hCab);
    ctxHer = ajustar(lienzoHer, W, ext);
    medirTextos();
    generarCampo();
    pintar();
  };
  const repintarTextos = () => { medirTextos(); pintar(); };

  let relojMedida = 0, anchoPrevio = document.documentElement.clientWidth, altoPrevio = innerHeight;
  addEventListener("resize", () => {
    clearTimeout(relojMedida);
    relojMedida = setTimeout(() => {
      // En el celular, la barra del navegador cambia el alto al bajar: eso no rehace el dibujo.
      if (document.documentElement.clientWidth === anchoPrevio && Math.abs(innerHeight - altoPrevio) < 120) return;
      anchoPrevio = document.documentElement.clientWidth; altoPrevio = innerHeight;
      medir();
    }, 150);
  });

  medir();
  // Las fuentes y el idioma mueven el texto: se vuelve a medir dónde está para atenuar detrás.
  addEventListener("load", () => { if (cab.offsetHeight !== hCab) medir(); else repintarTextos(); });
  document.addEventListener("idioma", () => setTimeout(repintarTextos, 60));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(repintarTextos);
})();
