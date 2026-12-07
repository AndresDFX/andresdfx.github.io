// Vista previa de fondos (/fondos/): cinco propuestas de un fondo "de redes" para el encabezado
// y la parte alta del héroe. Dos lienzos que dibujan la MISMA escena: uno dentro del encabezado
// (queda pegado arriba al bajar) y otro detrás del héroe, que se desvanece hacia el contenido.
// Sin dependencias. Se pausa con la pestaña oculta o con el héroe fuera de la vista, y con
// movimiento reducido todas las propuestas quedan quietas.
(() => {
  const raiz = document.documentElement;
  const cab = document.getElementById("cabecera");
  const heroe = document.getElementById("inicio");
  const franja = document.querySelector(".franja-fondos");
  if (!cab || !heroe) return;

  const NOMBRES = {
    0: "Actual, sin red",
    1: "Malla de nodos",
    2: "Red que respira",
    3: "Constelación con paralaje",
    4: "Topología de nube",
    5: "Paquetes viajando",
  };
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const conMouse = matchMedia("(hover: hover) and (pointer: fine)");

  // ── La franja: su alto entra en el de la cabecera, así las secciones siguen midiendo una pantalla.
  const medirFranja = () => franja && raiz.style.setProperty("--franja-alto", franja.offsetHeight + "px");
  medirFranja();
  if (franja && "ResizeObserver" in window) new ResizeObserver(medirFranja).observe(franja);

  // ── Lienzos
  const crear = (clase, padre) => {
    const c = document.createElement("canvas");
    c.className = "fondo-red " + clase;
    c.setAttribute("aria-hidden", "true");
    padre.prepend(c);
    return c;
  };
  const lienzoCab = crear("fondo-red--cab", cab);
  const lienzoHer = crear("fondo-red--heroe", heroe);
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

  // ── Azar con semilla: la misma red cada vez que se abre la página con ese ancho.
  const azar = (semilla) => () => {
    semilla = (semilla + 0x6d2b79f5) | 0;
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // Cuánto se ve la red en un punto: entera en el encabezado y arriba del héroe, se apaga hacia
  // abajo, y más tenue detrás del texto (a la izquierda en escritorio, en todo el ancho en celular).
  const peso = (x, y) => {
    const abajo = 1 - suave(hCab + ext * 0.2, hCab + ext, y);
    if (abajo <= 0) return 0;
    const lado = W > 900 ? 0.5 + 0.5 * suave(0.18, 0.72, x / W) : 0.72;
    const borde = suave(-0.02, 0.06, x / W) * suave(-0.02, 0.06, 1 - x / W);
    return abajo * lado * (0.35 + 0.65 * borde) * tapa(x, y);
  };

  // Detrás del texto (título, bajada, botones, enlaces del menú) la red baja al 28 %: así ningún
  // pulso ni paquete pasa brillando por debajo de una letra.
  let textos = [];
  const medirTextos = () => {
    const fr = franja ? franja.offsetHeight : 0, c = cab.getBoundingClientRect();
    textos = [];
    for (const el of heroe.querySelectorAll(".sobre, h1, .heroe__bajada, .bocadito, .heroe__acciones .boton")) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const arriba = r.top + scrollY - fr;                     // en la escena, 0 = arriba de la cabecera
      textos.push({ x0: r.left - 6, x1: r.right + 6, y0: arriba - 6, y1: arriba + r.height + 6 });
    }
    // El grafo de productos ya es una red: detrás de él la de fondo casi desaparece.
    for (const el of heroe.querySelectorAll(".constelacion__lienzo, .invitacion")) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const arriba = r.top + scrollY - fr;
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

  // ── La red: nodos repartidos en una rejilla con ruido, cada uno unido a sus dos o tres vecinos.
  let nodos = [], aristas = [], vecinos = [];
  const generarRed = () => {
    const r = azar(Math.round(W / 40) * 7919 + 13);
    const paso = W < 600 ? 66 : W < 1100 ? 80 : 94;
    nodos = [];
    for (let y = -paso * 0.5; y < H + paso * 0.5; y += paso) {
      for (let x = -paso * 0.5; x < W + paso * 0.5; x += paso) {
        if (r() < 0.22) continue;
        nodos.push({ x: x + r() * paso, y: y + r() * paso, z: r(), fase: r() * Math.PI * 2, lima: r() < 0.12 });
      }
    }
    const vistas = new Set();
    aristas = [];
    vecinos = nodos.map(() => []);
    const lim = (paso * 1.75) ** 2;
    nodos.forEach((a, i) => {
      const cerca = [];
      nodos.forEach((b, j) => { if (j !== i) { const d = (a.x - b.x) ** 2 + (a.y - b.y) ** 2; if (d < lim) cerca.push([j, d]); } });
      cerca.sort((p, q) => p[1] - q[1]);
      for (const [j] of cerca.slice(0, r() < 0.4 ? 3 : 2)) {
        const k = i < j ? i + "-" + j : j + "-" + i;
        if (vistas.has(k)) continue;
        vistas.add(k);
        aristas.push([i, j]);
        vecinos[i].push(j);
        vecinos[j].push(i);
      }
    });
  };

  // ── Topología (propuesta 4): hexágonos y curvas de nivel de un campo suave.
  let campo = null;
  const generarCampo = () => {
    const r = azar(Math.round(W / 40) * 104729 + 7);
    const bultos = Array.from({ length: 5 }, () => ({ x: r() * W, y: hCab + r() * ext * 0.9, s: (0.18 + r() * 0.22) * Math.max(W, 600), a: 0.5 + r() * 0.6 }));
    const f = (x, y) => {
      let v = 0;
      for (const b of bultos) v += b.a * Math.exp(-((x - b.x) ** 2 + (y - b.y) ** 2) / (2 * b.s * b.s));
      v += 0.12 * Math.sin(x / 130 + 1.3) * Math.cos(y / 90 - 0.4);
      return v;
    };
    campo = { f, r };
  };

  // ── Movimiento (propuestas 2, 3 y 5)
  let pulsos = [], paquetes = [];
  const sembrarPulsos = () => {
    const r = azar(99);
    const n = W < 600 ? 2 : 4;
    pulsos = Array.from({ length: n }, (_, k) => nuevoPulso(r, k * 0.9));
  };
  const nuevoPulso = (r, retraso = 0) => {
    const i = Math.floor(r() * nodos.length);
    const j = vecinos[i]?.length ? vecinos[i][Math.floor(r() * vecinos[i].length)] : i;
    return { de: i, a: j, t: -retraso, dur: 2.2 + r() * 1.4, saltos: 4 + Math.floor(r() * 4), lima: r() < 0.5, vida: 0, r };
  };
  const sembrarPaquetes = () => {
    const r = azar(7);
    const n = W < 600 ? 7 : 14;
    paquetes = Array.from({ length: n }, () => nuevoPaquete(r, true));
  };
  const nuevoPaquete = (r, alAzar = false) => {
    const i = Math.floor(r() * nodos.length);
    const j = vecinos[i]?.length ? vecinos[i][Math.floor(r() * vecinos[i].length)] : i;
    return { de: i, a: j, t: alAzar ? r() : 0, vel: 20 + r() * 16, saltos: 5 + Math.floor(r() * 6), lima: r() < 0.3, vida: alAzar ? 1 : 0, r };
  };
  const avanzarCamino = (p) => {
    const op = vecinos[p.a].filter((k) => k !== p.de);
    if (!op.length || --p.saltos <= 0) return false;
    p.de = p.a;
    p.a = op[Math.floor(p.r() * op.length)];
    p.t = 0;
    return true;
  };

  // Paralaje (propuesta 3): el mouse mueve más los nodos "cercanos" (z alto).
  const mouse = { x: 0, y: 0, ax: 0, ay: 0 };
  const pos = (n) => (activo === 3 ? { x: n.x + mouse.x * (0.2 + n.z * 0.8) * 18, y: n.y + mouse.y * (0.2 + n.z * 0.8) * 10 } : n);

  // ── Dibujo
  const VIOLETA = "184,173,255", LIMA = "200,241,80", TINTA = "238,240,250";
  const linea = (ctx, a, b, color, alfa, ancho = 1) => {
    if (alfa < 0.004) return;
    ctx.strokeStyle = `rgba(${color},${alfa.toFixed(3)})`;
    ctx.lineWidth = ancho;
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
  // ¿Esta pieza cae en el lienzo que se está pintando? (cada lienzo solo pinta su franja)
  let y0 = 0, y1 = 0;
  const dentro = (ya, yb) => Math.max(ya, yb) > y0 - 24 && Math.min(ya, yb) < y1 + 24;

  const malla = (ctx, aLinea, aNodo, tiempo) => {
    for (const [i, j] of aristas) {
      const a = pos(nodos[i]), b = pos(nodos[j]);
      if (!dentro(a.y, b.y)) continue;
      const k = peso((a.x + b.x) / 2, (a.y + b.y) / 2);
      const z = activo === 3 ? 0.55 + 0.45 * (nodos[i].z + nodos[j].z) / 2 : 1;
      linea(ctx, a, b, VIOLETA, aLinea * k * z, activo === 3 ? 0.6 + 0.5 * z : 1);
    }
    for (const n of nodos) {
      const p = pos(n);
      if (!dentro(p.y, p.y)) continue;
      let k = peso(p.x, p.y);
      if (tiempo != null) k *= 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(tiempo * (Math.PI * 2 / 7.5) + n.fase));
      const rad = activo === 3 ? 0.9 + n.z * 1.6 : 1.25 + n.z * 0.6;
      const z = activo === 3 ? 0.45 + 0.55 * n.z : 1;
      punto(ctx, p, rad, n.lima ? LIMA : TINTA, (n.lima ? aNodo * 1.5 : aNodo) * k * z);
    }
  };

  const topologia = (ctx) => {
    const { f } = campo;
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
    // Curvas de nivel (cuadrados que marchan) sobre una rejilla de 10 px.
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
    // Unos pocos "nodos de red" sobre los picos del campo, unidos entre sí.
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

  const pintarPulsos = (ctx) => {
    for (const p of pulsos) {
      if (p.t < 0 || !p.vida) continue;
      const a = nodos[p.de], b = nodos[p.a];
      const t = Math.min(1, p.t);
      const q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      if (!dentro(Math.min(a.y, b.y), Math.max(a.y, b.y))) continue;
      const k = peso(q.x, q.y) * p.vida;
      const color = p.lima ? LIMA : VIOLETA;
      const largo = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const L = Math.min(54, largo * t);
      const cola = { x: q.x - (b.x - a.x) / largo * L, y: q.y - (b.y - a.y) / largo * L };
      const g = ctx.createLinearGradient(cola.x, cola.y, q.x, q.y);
      g.addColorStop(0, `rgba(${color},0)`);
      g.addColorStop(1, `rgba(${color},${(0.5 * k).toFixed(3)})`);
      ctx.strokeStyle = g; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(cola.x, cola.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      brillo(ctx, q, 6, color, 0.32 * k);
      if (t > 0.8) brillo(ctx, b, 9, color, 0.18 * k * (t - 0.8) / 0.2);
    }
  };

  const pintarPaquetes = (ctx) => {
    for (const p of paquetes) {
      const a = nodos[p.de], b = nodos[p.a];
      if (!dentro(Math.min(a.y, b.y), Math.max(a.y, b.y))) continue;
      const q = { x: a.x + (b.x - a.x) * p.t, y: a.y + (b.y - a.y) * p.t };
      const k = peso(q.x, q.y) * p.vida;
      const color = p.lima ? LIMA : VIOLETA;
      if (!quieto.matches) {
        const largo = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const L = Math.min(22, largo * p.t);
        const cola = { x: q.x - (b.x - a.x) / largo * L, y: q.y - (b.y - a.y) / largo * L };
        const g = ctx.createLinearGradient(cola.x, cola.y, q.x, q.y);
        g.addColorStop(0, `rgba(${color},0)`);
        g.addColorStop(1, `rgba(${color},${(0.32 * k).toFixed(3)})`);
        ctx.strokeStyle = g; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(cola.x, cola.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      }
      punto(ctx, q, 1.5, color, 0.6 * k);
      brillo(ctx, q, 5, color, 0.22 * k);
    }
  };

  let activo = 1, tiempo = 0;
  const pintarEn = (ctx, desde, alto) => {
    ctx.clearRect(0, 0, W, alto);
    if (!activo) return;
    y0 = desde; y1 = desde + alto;
    ctx.save();
    ctx.translate(0, -desde);
    if (activo === 1) malla(ctx, 0.085, 0.17);
    if (activo === 2) { malla(ctx, 0.07, 0.17, quieto.matches ? null : tiempo); pintarPulsos(ctx); }
    if (activo === 3) malla(ctx, 0.08, 0.2);
    if (activo === 4) topologia(ctx);
    if (activo === 5) { malla(ctx, 0.042, 0.075); pintarPaquetes(ctx); }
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
    generarRed();
    generarCampo();
    sembrarPulsos();
    sembrarPaquetes();
    if (quieto.matches) estatico();
    pintar();
  };
  // Con movimiento reducido: un cuadro fijo que dice lo mismo (pulsos a medio camino, paquetes quietos).
  const estatico = () => {
    pulsos.forEach((p) => { p.t = 0.6; p.vida = 1; });
    paquetes.forEach((p) => { p.vida = 1; });
  };

  // ── El reloj: solo corre si la propuesta se mueve, la pestaña está a la vista y el héroe también.
  let raf = 0, antes = 0, ultimoCuadro = 0, heroeVisible = true;
  const seMueve = () => !quieto.matches && (activo === 2 || activo === 5 || (activo === 3 && conMouse.matches));
  const paso = (t) => {
    raf = 0;
    if (!seMueve() || document.hidden || !heroeVisible) { antes = 0; return; }
    const dt = antes ? Math.min(0.1, (t - antes) / 1000) : 0;
    antes = t;
    let quedaQuieto = false;
    if (activo === 2) {
      tiempo += dt;
      for (const p of pulsos) {
        p.t += dt / p.dur;
        p.vida = Math.min(1, p.vida + dt * 1.5);
        if (p.t >= 1 && !avanzarCamino(p)) Object.assign(p, nuevoPulso(p.r, 0.4 + p.r() * 1.2));
      }
    }
    if (activo === 5) {
      for (const p of paquetes) {
        const a = nodos[p.de], b = nodos[p.a];
        const largo = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        p.t += dt * p.vel / largo;
        p.vida = Math.min(1, p.vida + dt * 1.2);
        if (p.t >= 1 && !avanzarCamino(p)) Object.assign(p, nuevoPaquete(p.r));
      }
    }
    if (activo === 3) {
      mouse.x += (mouse.ax - mouse.x) * Math.min(1, dt * 4);
      mouse.y += (mouse.ay - mouse.y) * Math.min(1, dt * 4);
      quedaQuieto = Math.abs(mouse.ax - mouse.x) < 0.002 && Math.abs(mouse.ay - mouse.y) < 0.002;
    }
    if (t - ultimoCuadro >= 33) { ultimoCuadro = t; pintar(); }   // ~30 cuadros por segundo bastan
    if (activo === 3 && quedaQuieto) { pintar(); antes = 0; return; } // el paralaje descansa hasta otro movimiento
    raf = requestAnimationFrame(paso);
  };
  const arrancar = () => { if (!raf && seMueve() && !document.hidden && heroeVisible) raf = requestAnimationFrame(paso); };

  addEventListener("pointermove", (e) => {
    if (activo !== 3 || e.pointerType !== "mouse" || !conMouse.matches || quieto.matches) return;
    mouse.ax = (e.clientX / innerWidth - 0.5) * 2;
    mouse.ay = (e.clientY / innerHeight - 0.5) * 2;
    arrancar();
  }, { passive: true });
  document.addEventListener("visibilitychange", () => { antes = 0; arrancar(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { heroeVisible = e.isIntersecting; antes = 0; arrancar(); }).observe(heroe);
  }
  const alCambiarMovimiento = () => { if (quieto.matches) { estatico(); mouse.x = mouse.y = mouse.ax = mouse.ay = 0; } pintar(); arrancar(); };
  quieto.addEventListener?.("change", alCambiarMovimiento);
  let relojMedida = 0, anchoPrevio = 0, altoPrevio = 0;
  addEventListener("resize", () => {
    clearTimeout(relojMedida);
    relojMedida = setTimeout(() => {
      // En el celular, la barra del navegador cambia el alto al bajar: eso no rehace la red.
      if (document.documentElement.clientWidth === anchoPrevio && Math.abs(innerHeight - altoPrevio) < 120) return;
      anchoPrevio = document.documentElement.clientWidth; altoPrevio = innerHeight;
      medir();
    }, 150);
  });

  // ── El selector (y ?f=N en la dirección)
  const botones = [...document.querySelectorAll(".franja-fondos [data-f]")];
  const nombre = document.querySelector(".franja-fondos__nombre");
  const elegir = (n, escribir = true) => {
    n = Number.isInteger(n) && n >= 0 && n <= 5 ? n : 1;
    activo = n;
    for (let k = 0; k <= 5; k++) raiz.classList.toggle("fondo-" + k, k === n);
    botones.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.f) === n)));
    if (nombre) nombre.textContent = " · " + (n ? n + " · " + NOMBRES[n] : NOMBRES[0]);
    if (escribir) {
      const u = new URL(location.href);
      u.searchParams.set("f", String(n));
      history.replaceState(history.state, "", u);
    }
    mouse.x = mouse.y = mouse.ax = mouse.ay = 0;
    antes = 0;
    if (quieto.matches) estatico();
    pintar();
    arrancar();
  };
  botones.forEach((b) => b.addEventListener("click", () => elegir(Number(b.dataset.f))));

  let inicial = 1;
  try { const q = new URLSearchParams(location.search).get("f"); if (q !== null && /^[0-5]$/.test(q)) inicial = Number(q); } catch (e) { /* sin URLSearchParams: la 1 */ }
  anchoPrevio = document.documentElement.clientWidth; altoPrevio = innerHeight;
  medir();
  elegir(inicial, false);
  // La franja puede cambiar de alto con las fuentes: se vuelve a medir el encabezado al cargar.
  addEventListener("load", () => { medirFranja(); if (cab.offsetHeight !== hCab) medir(); else { medirTextos(); pintar(); } });
  document.addEventListener("idioma", () => setTimeout(() => { medirTextos(); pintar(); }, 60));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { medirTextos(); pintar(); });
})();
