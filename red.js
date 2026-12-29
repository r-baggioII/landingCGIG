/* Proyectos en tres pasos, siempre en el mismo escenario:
   1. Slider: los proyectos como tarjetas, una al lado de la otra. Pasan solos, sin fin, con una pausa en cada uno.
      También se puede deslizar, usar las flechas, frenarlo con el botón de pausa o elegir una.
   2. Conexiones: la tarjeta elegida se cierra en un círculo y va al centro; los proyectos conectados vuelan a su alrededor
      y las líneas crecen desde el centro. Las principales (marcadas en data.js) van en rojo. Tocar otro lo pone en el centro.
   3. Ficha: otro clic en el del centro y la cámara entra; su color inunda el escenario y aparece la información.
   Las líneas y el fondo se dibujan en un canvas; los proyectos son botones comunes, para que funcionen con teclado y lector de pantalla. */
(() => {
  "use strict";
  const red = document.querySelector("#red");
  if (!red) return;
  const $ = (s, el = red) => el.querySelector(s), $$ = (s, el = red) => [...el.querySelectorAll(s)];
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lienzo = $("canvas"), ctx = lienzo.getContext("2d"), panel = $(".viaje"), volver = $(".red__volver"), reordenar = $(".red__reordenar"), pantalla = $(".red__pantalla");
  const recorrido = document.querySelector("#recorrido"), pista = $(".pista", recorrido), cuenta = $(".slider__cuenta");
  const ROJO = COLOR.micelio, TOTAL = PROYECTOS.length, CENTRAL = 1.4;

  const mezcla = (a, b, t) => a + (b - a) * t;
  const tramo = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const suave = (t) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  const rebote = (t) => t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
  const punto = (c) => `<span class="punto" style="--c:${c}"></span>`;
  const vuelta = (v) => ((v + TOTAL / 2) % TOTAL + TOTAL) % TOTAL - TOTAL / 2; // distancia más corta en un slider sin fin

  /* ---------- Proyectos y conexiones ---------- */
  $("#red-nodos").innerHTML = PROYECTOS.map((p) => `
    <div class="nodo" data-id="${p.id}" style="--c:${p.color}">
      <button type="button" class="nodo__boton">
        <span class="nodo__emblema"><img src="assets/emblemas/${p.id}.webp" alt="" width="96" height="96" draggable="false"></span>
        <span class="nodo__texto"><span class="nodo__etapa">${p.etapa}</span><strong>${p.nombre}</strong><span class="nodo__que">${p.que}</span><span class="nodo__cta">Ver conexiones →</span></span>
      </button>
      <span class="nodo__pie" aria-hidden="true"><span class="nodo__nombre">${p.nombre}</span><span class="nodo__lazo"></span></span>
    </div>`).join("");
  // Estado de cada proyecto: x, y, m (1 tarjeta, 0 círculo), s (tamaño), a (opacidad), g (giro)
  const nodos = PROYECTOS.map((p, i) => {
    const el = $(`.nodo[data-id="${p.id}"]`);
    return { ...p, i, el, boton: $(".nodo__boton", el), emblema: $(".nodo__emblema", el), texto: $(".nodo__texto", el), pie: $(".nodo__pie", el), lazo: $(".nodo__lazo", el),
      x: 0, y: 0, m: 1, s: 1, a: 0, g: 0, de: null, t0: 0, dura: 1, casa: null, prestado: null, resalte: 1, fase: i * 2.4 };
  });
  const porId = Object.fromEntries(nodos.map((n) => [n.id, n]));
  const aristas = CONEXIONES.map(([a, b, corta, , principal], i) => ({
    a: porId[a], b: porId[b], corta, principal: !!principal, alfa: 0, crece: 0, t0: 0, activa: false, fase: (i * .37) % 1, curva: i % 2 ? .1 : -.1
  }));
  const deNodo = (n) => aristas.filter((e) => e.a === n || e.b === n);
  const otro = (e, n) => e.a === n ? e.b : e.a;

  /* ---------- Escenario ---------- */
  let W = 0, H = 0, D = 0, CW = 0, CH = 0, paso = 0, angosto = false, visible = false, reloj = 0, empezo = false;
  let vista = "slider", centro = null, orbita = [], senalado = null, arrastre = null, desliza = null, recienMovido = false;
  let pos = 0, meta = 0; // lugar del slider: el que se ve y el que se busca
  // Avance solo: PAUSA en cada proyecto y CAMBIO para pasar al siguiente. espera: milisegundos que lleva quieto
  const PAUSA = 2600, CAMBIO = 1300;
  let espera = -1200, cambio = null, pausado = quieto;
  const aguardar = (ms) => { espera = Math.min(espera, -ms); };   // después de tocar algo tarda un poco más en seguir
  const esporas = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), z: .25 + Math.random() * 1.1, f: Math.random() * 7 }));
  const raton = { x: 0, y: 0, sx: 0, sy: 0 };
  const medir = () => {
    W = red.clientWidth; H = red.clientHeight;
    if (!W) return;
    angosto = W < 720;
    D = angosto ? Math.min(68, W * .18) : Math.max(74, Math.min(120, W * .092, H * .14));
    CW = angosto ? Math.min(260, W * .7) : Math.max(232, Math.min(340, W * .25, H * .46));
    CH = Math.min(CW * 1.56, H - 150);
    paso = CW * 1.02 + (angosto ? 4 : 14);
    const dpr = Math.min(2, devicePixelRatio || 1);
    lienzo.width = W * dpr; lienzo.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    red.style.setProperty("--d", D + "px"); red.style.setProperty("--cw", CW + "px"); red.style.setProperty("--ch", CH + "px");
    pedir();
  };
  const dentro = (x, y) => { const l = angosto ? 56 : 92; return { x: Math.min(W - l, Math.max(l, x)), y: Math.min(H - D / 2 - 70, Math.max(D * .7, y)) }; };

  /* ---------- Dónde va cada proyecto en cada paso ---------- */
  const casaDe = (n) => {
    if (n.casa) return { x: n.casa.x * W, y: n.casa.y * H };
    const arriba = D / 2 + (angosto ? 16 : 26), abajo = H - D / 2 - (angosto ? 122 : 88), cy = (arriba + abajo) / 2;
    if (n === centro) return { x: W / 2, y: cy - (angosto ? 14 : 8) };
    const ang = -Math.PI / 2 + orbita.indexOf(n) / orbita.length * Math.PI * 2, c = Math.cos(ang);
    return { x: W / 2 + Math.sign(c) * Math.abs(c) ** (angosto ? .5 : .8) * (angosto ? W / 2 - 64 : Math.min(W * .38, W / 2 - 104, 560)), y: cy + Math.sin(ang) * (abajo - arriba) / 2 };
  };
  const objetivo = (n) => {
    if (n.prestado) return { ...n.prestado, m: 0, s: 1, a: 1, g: 0 };
    if (vista === "slider") {
      const o = vuelta(n.i - pos), lejos = Math.abs(o);
      return { x: W / 2 + o * paso, y: H / 2 - 30 + Math.min(9, o * o) * 7, m: 1, s: .88 + .12 * (1 - Math.min(1, lejos)), a: 1 - tramo(lejos, 3.1, 3.7), g: o * 1.5 };
    }
    if (n !== centro && !orbita.includes(n)) return { x: n.de.x, y: n.de.y + H * .22, m: n.de.m, s: n.de.s * .8, a: 0, g: n.de.g };
    const c = casaDe(n), r = { x: c.x, y: c.y, m: 0, s: n === centro ? CENTRAL : 1, a: 1, g: 0 };
    if (arrastre?.movio && arrastre.n === centro && n !== centro) { const h = casaDe(centro); r.x += (centro.x - h.x) * .2; r.y += (centro.y - h.y) * .2; }
    return r;
  };
  // Cada cambio de paso parte de donde está cada uno y llega, escalonado, a su nuevo lugar
  const partir = (n, demora = 0, dura = 900, curva = suave) => { n.de = { x: n.x, y: n.y, m: n.m, s: n.s, a: n.a, g: n.g }; n.t0 = reloj + (quieto ? 0 : demora); n.dura = quieto ? 1 : dura; n.curva = curva; };
  const asentar = () => nodos.forEach((n) => { partir(n); Object.assign(n, objetivo(n)); n.t0 = -1e9; });

  /* ---------- Cámara: quieta en el slider y en el grafo, entra al proyecto en la ficha ---------- */
  const parada = (n) => {
    if (!n) { const c = { x: W / 2, y: H / 2 }; return { foco: c, lugar: c, z: 1 }; }
    return angosto
      ? { foco: n, lugar: { x: 66, y: 72 }, z: 88 / (D * n.s) }
      : { foco: n, lugar: { x: W * .235, y: H * .5 }, z: Math.min(W * .34, H * .6) / (D * n.s) };
  };
  const cam = { desde: null, hacia: null, t: 1, dura: 1, x: 0, y: 0, z: 1, luego: null };
  const mirar = () => {
    const a = parada(cam.desde), b = parada(cam.hacia), e = suave(cam.t);
    // Entre dos fichas la cámara se aleja, cruza la red y se vuelve a acercar
    const salto = cam.desde && cam.hacia ? Math.sin(Math.PI * e) * .9 : 0;
    cam.z = Math.exp(mezcla(Math.log(a.z), Math.log(b.z), e) * (1 - salto));
    cam.x = mezcla(a.lugar.x, b.lugar.x, e) - mezcla(a.foco.x, b.foco.x, e) * cam.z;
    cam.y = mezcla(a.lugar.y, b.lugar.y, e) - mezcla(a.foco.y, b.foco.y, e) * cam.z;
    const paseo = quieto || vista !== "grafo" || cam.t < 1 ? 0 : 1;
    raton.sx += (raton.x * paseo - raton.sx) * .06; raton.sy += (raton.y * paseo - raton.sy) * .06;
    cam.x -= raton.sx * 10; cam.y -= raton.sy * 10;
  };
  const enPantalla = (x, y) => ({ x: x * cam.z + cam.x, y: y * cam.z + cam.y });

  /* ---------- Movimiento ---------- */
  const avanzarSolo = (ms) => {
    if (pausado || vista !== "slider" || desliza || cambio) return;
    espera += ms;
    if (espera < PAUSA) return;
    espera = 0;
    if ($("#red-nodos :focus-visible")) return;       // con teclado, la tarjeta elegida no se va
    meta = Math.round(meta) + 1; cambio = { de: pos, t: 0 }; actualizar();
  };
  const mover = (seg, ms) => {
    if (cambio) {
      cambio.t = Math.min(1, cambio.t + ms / CAMBIO);
      pos = mezcla(cambio.de, meta, suave(cambio.t));
      if (cambio.t === 1) cambio = null;
    } else if (!desliza?.movio) pos = quieto ? meta : pos + (meta - pos) * (1 - .87 ** seg);
    nodos.forEach((n) => {
      if (arrastre?.n === n && arrastre.movio) { n.x += (arrastre.x - n.x) * .4; n.y += (arrastre.y - n.y) * .4; return; }
      const o = objetivo(n), k = tramo(reloj, n.t0, n.t0 + n.dura), e = n.curva(k);
      for (const c of ["x", "y", "s", "g"]) n[c] = mezcla(n.de[c], o[c], e);
      n.m = mezcla(n.de.m, o.m, suave(tramo(k, 0, .75)));
      n.a = mezcla(n.de.a, o.a, tramo(k, 0, o.a ? .5 : .7));
      if (quieto || !o.a) return;
      const flote = e * (1 - n.m);
      n.x += Math.sin(reloj / 2100 + n.fase) * 5 * flote; n.y += Math.cos(reloj / 1700 + n.fase * 1.7) * 5 * flote;
    });
    aristas.forEach((e) => { e.crece = e.activa ? (quieto ? 1 : Math.max(e.crece, suave(tramo(reloj, e.t0, e.t0 + 650)))) : e.alfa < .02 ? 0 : e.crece; });
  };

  /* ---------- Dibujo ---------- */
  const enCurva = (a, m, b, t) => { const u = 1 - t; return { x: u * u * a.x + 2 * u * t * m.x + t * t * b.x, y: u * u * a.y + 2 * u * t * m.y + t * t * b.y }; };
  const dibujar = () => {
    const t = quieto ? 0 : reloj / 1000;
    ctx.clearRect(0, 0, W, H);

    // Esporas: más cerca o más lejos, para que el recorrido tenga profundidad
    ctx.fillStyle = "#000";
    esporas.forEach((s) => {
      const z = 1 + (cam.z - 1) * s.z * .6, k = s.z * .2;
      let x = s.x * W + Math.sin(t * .13 + s.f) * 26 + (cam.x - W / 2 * (1 - cam.z)) * k - pos * paso * k, y = s.y * H - t * 5 * s.z + (cam.y - H / 2 * (1 - cam.z)) * k;
      x = ((x % W) + W) % W; y = ((y % H) + H) % H;
      ctx.globalAlpha = (.05 + .09 * s.z) * (.6 + .4 * Math.sin(t * .8 + s.f * 3));
      ctx.beginPath(); ctx.arc(x, y, Math.min(5, (.5 + s.z) * z), 0, 7); ctx.fill();
    });

    // Ondas del proyecto que está en el centro: invitan a entrar
    if (centro && centro.m < .3) {
      const p = enPantalla(centro.x, centro.y), r = D * centro.s * cam.z;
      ctx.strokeStyle = "#000"; ctx.lineWidth = 1.25;
      for (let i = 0; i < 3; i++) {
        const k = quieto ? (i + 1) / 4 : (t * .25 + i / 3) % 1;
        ctx.globalAlpha = (1 - k) * .4 * (1 - centro.m / .3) * centro.a;
        ctx.beginPath(); ctx.arc(p.x, p.y, r * (.5 + k * .4), 0, 7); ctx.stroke();
      }
    }

    // Conexiones: crecen desde el centro
    ctx.lineCap = "round";
    aristas.forEach((e) => {
      const apagada = senalado && senalado !== centro && e.a !== senalado && e.b !== senalado;
      const buscada = e.activa ? (apagada ? .25 : 1) : 0;
      e.alfa = quieto ? buscada : e.alfa + (buscada - e.alfa) * .16;
      if (e.alfa < .02 || !e.crece) return;
      const c = e.b === centro ? e.b : e.a, o = otro(e, c), a = enPantalla(c.x, c.y), fin = enPantalla(o.x, o.y), k = (c === e.a ? 1 : -1) * e.curva + Math.sin(t * .7 + e.fase * 6) * .025;
      const m = { x: (a.x + fin.x) / 2 - (fin.y - a.y) * k, y: (a.y + fin.y) / 2 + (fin.x - a.x) * k }, g = e.crece;
      const b = enCurva(a, m, fin, g);
      ctx.globalAlpha = e.alfa * (e.principal ? 1 : .45) * Math.min(c.a, o.a); ctx.strokeStyle = e.principal ? ROJO : "#000"; ctx.lineWidth = e.principal ? 3.5 : 1.75;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mezcla(a.x, m.x, g), mezcla(a.y, m.y, g), b.x, b.y); ctx.stroke();
    });

    // El color del proyecto inunda el escenario al llegar a la ficha y se retira al salir
    const inundar = (n, k) => {
      if (!n || k <= 0) return 0;
      const p = enPantalla(n.x, n.y), lejos = Math.hypot(Math.max(p.x, W - p.x), Math.max(p.y, H - p.y));
      ctx.globalAlpha = 1; ctx.fillStyle = n.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, mezcla(D * n.s * .48 * cam.z, lejos + 4, k), 0, 7); ctx.fill();
      return k;
    };
    const sale = inundar(cam.desde, 1 - suave(tramo(cam.t, 0, cam.hacia ? .42 : .6)));
    const llega = inundar(cam.hacia, suave(tramo(cam.t, cam.desde ? .58 : .4, 1)));
    const tapa = Math.max(sale, llega), foco = sale > llega ? cam.desde : cam.hacia;

    // Proyectos
    nodos.forEach((n) => {
      const p = enPantalla(n.x, n.y), encima = n === senalado && !arrastre?.movio || arrastre?.n === n && arrastre.movio;
      const buscado = encima ? (n.m > .5 ? 1.035 : 1.1) : 1;
      n.resalte = quieto ? buscado : n.resalte + (buscado - n.resalte) * .16;
      const w = mezcla(D * .96, CW, n.m), h = mezcla(D * .96, CH, n.m), a = n.a * (n === foco ? 1 : Math.max(0, 1 - tapa * 2.5));
      const chico = CW * .56 / D, texto = tramo(n.m, .7, 1);
      n.el.style.transform = `translate(${p.x.toFixed(2)}px,${(p.y - (n.resalte - 1) * 260 * n.m).toFixed(2)}px) rotate(${n.g.toFixed(3)}deg) scale(${(cam.z * n.s * n.resalte).toFixed(4)})`;
      n.el.style.opacity = a.toFixed(3);
      n.el.style.visibility = a < .01 ? "hidden" : "";
      n.el.style.zIndex = n === foco || n === cam.hacia ? 30 : encima ? 25 : n === centro ? 20 : 10 - Math.round(Math.abs(vuelta(n.i - pos)));
      n.boton.style.cssText = `width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;border-radius:${mezcla(D / 2, 28, n.m).toFixed(1)}px`;
      n.emblema.style.transform = `translate(-50%,-50%) translateY(${(-(CH / 2 - 20 - CW * .28) * n.m).toFixed(1)}px) scale(${mezcla(1, chico, n.m).toFixed(4)})`;
      n.texto.style.opacity = texto.toFixed(3);
      n.pie.style.opacity = (tramo(n.m, .25, 0) * Math.max(0, 1 - Math.abs(cam.z - 1) * 1.6 - tapa * 2.5)).toFixed(3);
      const e = vista === "slider" ? null : n === centro ? orbita.length && aristas.find((q) => q.activa) : aristas.find((q) => q.activa && (q.a === n || q.b === n));
      n.lazo.classList.toggle("on", !!e && e.crece > .85);
    });
  };

  /* ---------- Reloj: solo corre con el escenario en pantalla ---------- */
  let pedido = 0, antes = 0;
  const pedir = () => { if (!pedido && visible && W) pedido = requestAnimationFrame(cuadro); };
  const cuadro = (ahora) => {
    pedido = 0;
    const ms = Math.min(50, ahora - antes || 16); antes = ahora; reloj += ms;
    if (!empezo) { empezo = true; nodos.forEach((n) => { Object.assign(n, objetivo(n)); n.x += W * .8; n.y += 60; n.g += 14; n.a = 0; partir(n, 120 + Math.max(0, vuelta(n.i) + 2) * 90, 1100, (k) => 1 - (1 - k) ** 4); }); }
    if (cam.t < 1) { cam.t = quieto ? 1 : Math.min(1, cam.t + ms / cam.dura); if (cam.t === 1) llegar(); }
    avanzarSolo(ms); mover(ms / 16.7, ms); mirar(); dibujar();
    pedir();
  };
  new ResizeObserver(medir).observe(red);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; antes = 0; pedir(); }, { threshold: .05 }).observe(red);

  /* ---------- En qué paso estamos ---------- */
  const PISTAS = {
    slider: () => quieto ? "Deslizá para recorrer los proyectos y elegí uno para ver con cuáles se conecta." : "Elegí un proyecto para ver con cuáles se conecta.",
    grafo: () => `${centro.nombre} se conecta con ${orbita.length} proyectos; en rojo, los principales. Tocalo otra vez para ver su ficha.`,
    ficha: () => "Elegí qué querés conocer del proyecto: alcance, conexiones, organizaciones o equipo."
  };
  const actualizar = () => {
    red.dataset.estado = vista;
    red.classList.toggle("dentro", vista === "ficha");
    if (pista.textContent !== PISTAS[vista]()) pista.textContent = PISTAS[vista]();   // solo se anuncia si cambia
    volver.textContent = vista === "ficha" ? "← Ver conexiones" : angosto ? "← Volver" : "← Todos los proyectos";
    volver.inert = vista === "slider";
    $(".slider").inert = vista !== "slider";
    cuenta.textContent = `${((Math.round(meta) % TOTAL) + TOTAL) % TOTAL + 1} / ${TOTAL}`;
    reordenar.hidden = vista !== "grafo" || !nodos.some((n) => n.casa);
    nodos.forEach((n) => {
      const enGrafo = vista === "grafo" && (n === centro || orbita.includes(n));
      n.el.inert = !(vista === "slider" || enGrafo);
      n.el.classList.toggle("central", vista !== "slider" && n === centro);
      n.boton.setAttribute("aria-label", enGrafo && n === centro ? `Abrir la ficha de ${n.nombre}` : `Ver las conexiones de ${n.nombre}`);
    });
  };
  const senalar = (n) => { senalado = n; };

  /* ---------- Paso 1: slider ---------- */
  const irA = (v) => { meta = v; cambio = null; aguardar(2000); actualizar(); };
  const irAProyecto = (n) => irA(Math.round(meta) + vuelta(n.i - Math.round(meta)));
  const verSlider = () => {
    if (vista === "slider") return;
    if (vista === "ficha") { salir(verSlider); return; }
    if (cam.t < 1) return;
    vista = "slider"; senalar(null);
    aristas.forEach((e) => { e.activa = false; });
    nodos.forEach((n) => { n.casa = null; });
    nodos.forEach((n) => partir(n, n === centro ? 0 : 80 + Math.abs(vuelta(n.i - pos)) * 60, 950));
    centro = null; orbita = []; aguardar(1500);
    actualizar();
  };
  const pausa = $(".slider__pausa");
  pausa.hidden = quieto;
  $(".slider").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b !== pausa) { irA(Math.round(meta) + Number(b.dataset.mover)); return; }
    pausado = !pausado; espera = PAUSA;                // al reanudar sigue enseguida
    pausa.classList.toggle("en-pausa", pausado);
    pausa.setAttribute("aria-label", pausado ? "Reanudar" : "Pausar");
  });
  red.addEventListener("pointerdown", (ev) => {
    if (vista !== "slider" || ev.button || ev.target.closest(".slider,.red__boton")) return;
    desliza = { id: ev.pointerId, ix: ev.clientX, x: ev.clientX, pos, v: 0, movio: false };
  });
  red.addEventListener("pointermove", (ev) => {
    if (!desliza || ev.pointerId !== desliza.id) return;
    if (!desliza.movio) {
      if (Math.abs(ev.clientX - desliza.ix) < 7) return;
      desliza.movio = true; cambio = null; desliza.pos = pos; desliza.ix = ev.clientX; senalar(null);
      red.setPointerCapture(ev.pointerId); red.classList.add("arrastrando");
    }
    desliza.v = mezcla(desliza.v, ev.clientX - desliza.x, .4); desliza.x = ev.clientX;
    pos = desliza.pos - (ev.clientX - desliza.ix) / paso;
  });
  const soltarSlider = (ev) => {
    if (!desliza || ev.pointerId !== desliza.id) return;
    if (desliza.movio) { avisarMovido(); irA(Math.round(pos - Math.max(-1.6, Math.min(1.6, desliza.v * 9 / paso)))); }
    desliza = null; red.classList.remove("arrastrando");
  };
  red.addEventListener("pointerup", soltarSlider);
  red.addEventListener("pointercancel", soltarSlider);
  const avisarMovido = () => { recienMovido = true; setTimeout(() => { recienMovido = false; }); };
  // Gesto lateral del panel táctil; el scroll vertical sigue siendo de la página
  let rueda = 0, frenaRueda = 0;
  red.addEventListener("wheel", (ev) => {
    if (vista !== "slider" || Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return;
    ev.preventDefault();
    if (reloj < frenaRueda) return;
    rueda += ev.deltaX;
    if (Math.abs(rueda) > 50) { irA(Math.round(meta) + Math.sign(rueda)); rueda = 0; frenaRueda = reloj + 260; }
  }, { passive: false });

  /* ---------- Paso 2: el elegido en el centro y sus conexiones alrededor ---------- */
  const formar = (n) => {
    centro = n; orbita = deNodo(n).map((e) => otro(e, n));
    nodos.forEach((m) => { m.casa = null; m.prestado = null; });
    aristas.forEach((e) => {
      const seguia = e.activa;
      e.activa = e.a === n || e.b === n;
      if (!e.activa) return;
      const o = otro(e, n);
      if (!seguia) { e.crece = 0; e.t0 = reloj + 650 + orbita.indexOf(o) * 80; }
      o.lazo.textContent = e.corta;
    });
    n.lazo.textContent = "Ver ficha →";
    pos = meta = n.i; cambio = null; // al volver, el slider queda en este proyecto
  };
  const verGrafo = (n) => {
    if (cam.t < 1) return;
    if (vista === "ficha") { salir(); return; }
    const desdeSlider = vista === "slider";
    nodos.forEach((m) => { m.lazo.classList.remove("on"); });
    vista = "grafo"; formar(n); senalar(null);
    nodos.forEach((m) => {
      // Los que no estaban a la vista nacen del proyecto elegido
      if (!desdeSlider && m.a < .05 && orbita.includes(m)) Object.assign(m, { x: n.x, y: n.y, m: 0, s: .2, g: 0 });
      partir(m, m === n ? 0 : 160 + Math.max(0, orbita.indexOf(m)) * 60, 900);
    });
    actualizar(); encuadrar();
  };
  const encuadrar = () => {
    if (document.fullscreenElement) return;
    const r = recorrido.getBoundingClientRect(), tope = document.querySelector(".cabecera")?.offsetHeight || 0;
    if (r.top < tope || r.bottom > innerHeight) window.scrollTo({ top: scrollY + r.top - tope - Math.max(0, (innerHeight - tope - r.height) / 2), behavior: quieto ? "auto" : "smooth" });
  };

  /* ---------- Señalar, arrastrar, elegir ---------- */
  const enEscenario = (ev) => { const r = red.getBoundingClientRect(); return { x: (ev.clientX - r.left - cam.x) / cam.z, y: (ev.clientY - r.top - cam.y) / cam.z }; };
  const ubicar = (n, x, y) => {
    let d = dentro(x, y);
    // Nadie queda encimado: si cae sobre otro proyecto, se corre al costado
    for (let i = 0; i < 6; i++) [centro, ...orbita].filter((m) => m !== n).forEach((m) => {
      const c = casaDe(m), dx = d.x - c.x || 1, dy = d.y - c.y, l = Math.hypot(dx, dy), falta = D * 1.7 - l;
      if (falta > 0) d = dentro(d.x + dx / l * falta, d.y + dy / l * falta);
    });
    n.casa = { x: d.x / W, y: d.y / H };
    [centro, ...orbita].forEach((m) => partir(m, 0, 600, rebote));
    actualizar();
  };
  nodos.forEach((n) => {
    n.el.addEventListener("pointerleave", () => { if (!arrastre) senalar(null); });
    n.el.addEventListener("focusin", (ev) => { if (!ev.target.matches(":focus-visible")) return; senalar(n); if (vista === "slider") irAProyecto(n); });
    n.el.addEventListener("focusout", () => { if (!arrastre) senalar(null); });
    n.el.addEventListener("click", () => {
      if (recienMovido || cam.t < 1) return;
      if (vista === "grafo" && n === centro) entrar(n);
      else if (vista !== "ficha") verGrafo(n);
    });
    n.boton.addEventListener("pointerdown", (ev) => {
      if (ev.button || vista !== "grafo" || cam.t < 1) return;
      const p = enEscenario(ev);
      arrastre = { n, ix: ev.clientX, iy: ev.clientY, dx: n.x - p.x, dy: n.y - p.y, x: n.x, y: n.y, movio: false };
      n.boton.setPointerCapture(ev.pointerId);
    });
    n.boton.addEventListener("pointermove", (ev) => {
      if (arrastre?.n !== n || !arrastre.movio && Math.hypot(ev.clientX - arrastre.ix, ev.clientY - arrastre.iy) < 7) return;
      arrastre.movio = true; red.classList.add("arrastrando");
      const p = enEscenario(ev), d = dentro(p.x + arrastre.dx, p.y + arrastre.dy);
      arrastre.x = d.x; arrastre.y = d.y;
    });
    const soltar = () => {
      if (arrastre?.n !== n) return;
      const { movio, x, y } = arrastre;
      arrastre = null; red.classList.remove("arrastrando");
      if (movio) { avisarMovido(); ubicar(n, x, y); senalar(null); }
    };
    n.boton.addEventListener("pointerup", soltar);
    n.boton.addEventListener("pointercancel", soltar);
    // Con teclado: en el slider las flechas pasan de proyecto; en el grafo mueven el nodo
    n.boton.addEventListener("keydown", (ev) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
      if (!d) return;
      if (vista === "slider") { if (!d[0]) return; ev.preventDefault(); nodos[(n.i + d[0] + TOTAL) % TOTAL].boton.focus({ preventScroll: true }); }
      else if (vista === "grafo") { ev.preventDefault(); const c = casaDe(n); ubicar(n, c.x + d[0] * 24, c.y + d[1] * 24); }
    });
  });
  red.addEventListener("pointermove", (ev) => {
    if (ev.pointerType !== "mouse") return;
    const id = ev.target.closest?.(".nodo")?.dataset.id;
    if (id && !arrastre && !desliza?.movio && vista !== "ficha") { senalar(porId[id]); aguardar(1000); }   // da tiempo a leer y elegir
    const r = red.getBoundingClientRect();
    raton.x = (ev.clientX - r.left) / r.width * 2 - 1; raton.y = (ev.clientY - r.top) / r.height * 2 - 1;
  });
  red.addEventListener("pointerleave", () => { raton.x = raton.y = 0; });
  reordenar.addEventListener("click", () => { nodos.forEach((n) => { n.casa = null; }); [centro, ...orbita].forEach((n) => partir(n, 0, 700)); actualizar(); });

  /* ---------- Paso 3: la ficha ---------- */
  const iniciales = (n) => n.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const PARTES = {
    Alcance: (n) => `<p>${n.alcance}</p>`,
    Conexiones: (n) => `<ul class="viaje__lazos">${deNodo(n).map((e) => {
      const o = otro(e, n);
      return `<li><button type="button" data-ir="${o.id}"><img src="assets/emblemas/${o.id}.webp" alt="" width="52" height="52"><span><strong>${o.nombre}</strong><span>${e.corta}</span></span></button></li>`;
    }).join("")}</ul>`,
    Organizaciones: (n) => `<ul class="guiones">${n.orgs.map((o) => `<li>${o}</li>`).join("")}</ul>`,
    Equipo: (n) => EQUIPO[n.id] ? `<ul class="viaje__equipo">${EQUIPO[n.id].map((q) => `
      <li>${q.foto ? `<img src="assets/equipo/${q.foto}.jpg" alt="" width="52" height="52">` : `<span class="viaje__ini" aria-hidden="true">${iniciales(q.nombre)}</span>`}<span><strong>${q.nombre}</strong><span>${q.rol}</span></span></li>`).join("")}</ul>` : "<p>[A completar]</p>"
  };
  const pintarPanel = (n) => {
    panel.innerHTML = `
      <p class="viaje__etapa">${punto(n.color)}${n.etapa}</p>
      <h2 tabindex="-1">${n.nombre}</h2>
      <p class="viaje__que">${n.que}</p>
      <div class="viaje__solapas" role="tablist" aria-label="Información de ${n.nombre}">${Object.keys(PARTES).map((t, i) => `<button type="button" role="tab" id="solapa-${i}" data-parte="${t}" aria-controls="viaje-parte" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${t}</button>`).join("")}</div>
      <div class="viaje__parte" id="viaje-parte" role="tabpanel" aria-labelledby="solapa-0" tabindex="0">${PARTES.Alcance(n)}</div>`;
  };
  const elegirParte = (b) => {
    $$("[role=tab]", panel).forEach((o) => { o.setAttribute("aria-selected", o === b); o.tabIndex = o === b ? 0 : -1; });
    const parte = $("#viaje-parte", panel);
    parte.setAttribute("aria-labelledby", b.id);
    parte.innerHTML = PARTES[b.dataset.parte](centro);
    parte.scrollTop = 0;
  };

  // La dirección acompaña a la ficha abierta (#proyectos/slug), así se puede compartir o recargar
  const anotar = () => {
    if (!location.hash.startsWith("#proyectos")) return;
    const enFicha = vista === "ficha";
    history.replaceState(history.state, "", "#proyectos" + (enFicha ? "/" + centro.slug : ""));
    document.title = document.title.replace(/^.*? · CGIC/, `${enFicha ? centro.nombre : "Proyectos"} · CGIC`);
  };
  const viajar = (hacia, dura) => {
    cam.desde = vista === "ficha" ? centro : null; cam.hacia = hacia; cam.t = 0; cam.dura = dura;
    senalar(null); raton.x = raton.y = 0;
    panel.classList.remove("abierto");
    pedir();
  };
  const entrar = (n) => {
    if (n === centro && vista === "ficha" || cam.t < 1) return;
    if (vista === "ficha") {
      // De una ficha a otra: si el destino no está conectado, espera al costado de la red
      if (!orbita.includes(n)) { n.prestado = { x: W * 1.35, y: H * .5 }; partir(n); Object.assign(n, objetivo(n)); n.t0 = -1e9; }
      viajar(n, 1700);
    } else { viajar(n, 1300); vista = "ficha"; anotar(); actualizar(); encuadrar(); }
  };
  const salir = (luego = null) => {
    if (cam.t < 1) return;
    viajar(null, 1000);
    cam.luego = luego; vista = "grafo"; anotar(); actualizar();
    centro.boton.focus({ preventScroll: true }); senalar(null);
  };
  const llegar = () => {
    const n = cam.hacia, luego = cam.luego;
    cam.desde = cam.luego = null;
    if (!n) { luego?.(); return; }
    // Con el color tapando todo, la red se rearma alrededor de este proyecto
    if (n !== centro) { formar(n); asentar(); aristas.forEach((e) => { if (e.activa) e.crece = 1; }); anotar(); actualizar(); }
    pintarPanel(n);
    panel.classList.add("abierto");
    $("h2", panel).focus({ preventScroll: true });
  };
  panel.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.parte) elegirParte(b);
    else if (b.dataset.ir) entrar(porId[b.dataset.ir]);
  });
  panel.addEventListener("keydown", (ev) => {
    const lado = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
    if (!lado || ev.target.getAttribute("role") !== "tab") return;
    const solapas = $$("[role=tab]", panel), b = solapas[(solapas.indexOf(ev.target) + lado + solapas.length) % solapas.length];
    elegirParte(b); b.focus();
  });

  /* ---------- Volver ---------- */
  const atras = () => vista === "ficha" ? salir() : verSlider();
  volver.addEventListener("click", atras);
  recorrido.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && vista !== "slider" && !document.fullscreenElement) atras(); });

  /* ---------- Pantalla completa ---------- */
  pantalla.hidden = !document.fullscreenEnabled;
  pantalla.addEventListener("click", () => document.fullscreenElement ? document.exitFullscreen() : red.requestFullscreen());
  document.addEventListener("fullscreenchange", () => { pantalla.textContent = document.fullscreenElement ? "Salir de pantalla completa" : "Pantalla completa"; });

  /* ---------- Direcciones ----------
     #proyectos abre el slider; #proyectos/slug entra directo a la ficha de ese proyecto (así llega "Ver proyecto" desde Quiénes somos). */
  const reiniciar = () => {
    if (vista === "slider") return;
    vista = "slider"; centro = cam.desde = cam.hacia = cam.luego = arrastre = null; orbita = []; cam.t = 1;
    aristas.forEach((e) => { e.activa = false; e.alfa = e.crece = 0; });
    nodos.forEach((n) => { n.casa = n.prestado = null; });
    panel.classList.remove("abierto"); senalar(null); asentar(); actualizar();
  };
  const abrirRuta = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    reiniciar();
    const [pagina, slug] = location.hash.slice(1).split("/"), n = pagina === "proyectos" && nodos.find((m) => m.slug === slug);
    if (!n) return;
    medir();
    empezo = true; vista = "grafo";
    formar(n); asentar();
    aristas.forEach((e) => { if (e.activa) e.crece = 1; });
    entrar(n);
  };
  window.addEventListener("hashchange", abrirRuta);
  actualizar();
  abrirRuta();
})();
