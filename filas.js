/* Quiénes somos: una fila por proyecto. Los datos salen de EQUIPO y TARJETAS_EQUIPO, en data.js.
   Las personas pasan sin parar, una fila hacia cada lado, como los logos de aliados. El scroll de la página las empuja un poco.
   Cada fila espera con el mouse encima y se puede arrastrar; hay un botón para pausar todas. Con movimiento reducido no se mueven.
   No hay copias: las personas se reparten para que nadie aparezca dos veces a la vez, aunque el equipo sea chico.
   Dirección va primera y queda quieta, con las dos personas a la vista (quieta: true). El color de cada proyecto va solo en su título. */
(() => {
  "use strict";
  const caja = document.querySelector("#filas");
  if (!caja) return;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pausa = caja.querySelector(".filas__pausa");
  const VELOCIDAD = 34; // píxeles por segundo
  const iniciales = (n) => n.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  caja.insertAdjacentHTML("beforeend", [{ id: "micelio", titulo: "Dirección", quieta: true }, ...TARJETAS_EQUIPO].map((t) => {
    const p = PROYECTOS.find((q) => q.id === t.id);
    return `
    <section class="fila${t.quieta || quieto ? " fila--quieta" : ""}" style="--c:${p.color}${p.color === COLOR.micelio ? ";--tinta:#fff" : ""}">
      <div class="fila__cab"><h2><span>${t.titulo}</span></h2>${t.quieta ? "" : `<a class="link" href="#proyectos/${p.slug}" aria-label="Ver proyecto ${t.titulo}">Ver proyecto →</a>`}</div>
      <div class="fila__cinta"><ul>${EQUIPO[t.id].map((q, n) => `
        <li style="--n:${n}">
          <span class="retrato"><span class="retrato__ini" aria-hidden="true">${iniciales(q.nombre)}</span>${q.foto ? `<img src="assets/equipo/${q.foto}.jpg" alt="" width="320" height="320" draggable="false"${q.zoom ? ` style="scale:${q.zoom}"` : ""}>` : ""}</span>
          <span class="fila__quien"><strong>${q.nombre}</strong><span>${q.rol}</span></span>
        </li>`).join("")}</ul></div>
    </section>`;
  }).join(""));
  caja.querySelectorAll(".retrato img").forEach((i) => i.addEventListener("error", () => i.remove()));
  if (quieto) { pausa.hidden = true; return; }
  caja.classList.add("filas--viva");

  /* ---------- Filas ---------- */
  const filas = [...caja.querySelectorAll(".fila:not(.fila--quieta)")].map((el, i) => ({
    el, cinta: el.querySelector(".fila__cinta"), gente: [...el.querySelectorAll("li")], lado: i % 2 ? 1 : -1,
    x: 0, vel: 0, ancho: 0, paso: 0, largo: 0, encima: false, arrastre: null, marcha: 1,
  }));
  let pausado = false, reloj = 0, ultimo = 0, visible = false, scrollAntes = window.scrollY;
  const mod = (a, b) => ((a % b) + b) % b;

  const medir = () => filas.forEach((f) => {
    const W = f.cinta.clientWidth, n = f.gente.length;
    if (!W) return;
    const antes = f.largo;
    f.ancho = f.gente[0].offsetWidth;
    // La vuelta entera es más larga que lo que se ve: quien sale por un lado ya no está a la vista cuando entra por el otro
    f.paso = Math.max(f.ancho + Math.min(56, W * .06), (W + f.ancho) / n);
    f.largo = f.paso * n;
    f.x = antes ? f.x * f.largo / antes : f.ancho + W * .13; // al comenzar, la primera persona queda entera a la izquierda
  });
  const ubicar = (f) => f.gente.forEach((li, i) => { li.style.transform = `translateX(${(mod(i * f.paso + f.x, f.largo) - f.ancho).toFixed(2)}px)`; });

  const cuadro = (ahora) => {
    reloj = 0;
    if (!visible) return;
    const dt = Math.min(.05, (ahora - ultimo) / 1000 || .016); ultimo = ahora;
    let vivo = false;
    filas.forEach((f) => {
      if (!f.largo) return;
      const meta = pausado || f.encima || f.arrastre || document.hidden ? 0 : 1; // frena y arranca de a poco
      f.marcha += (meta - f.marcha) * (1 - Math.exp(-6 * dt));
      if (Math.abs(meta - f.marcha) < .005) f.marcha = meta;
      if (!f.arrastre) { f.x += (f.lado * VELOCIDAD * f.marcha + f.vel) * dt; f.vel *= Math.exp(-3.2 * dt); if (Math.abs(f.vel) < 2) f.vel = 0; }
      if (f.marcha || f.vel || f.arrastre) vivo = true;
      ubicar(f);
    });
    if (vivo) andar();
  };
  function andar() {
    if (reloj || !visible) return;
    if (performance.now() - ultimo > 200) ultimo = performance.now() - 16;
    reloj = requestAnimationFrame(cuadro);
  }

  /* ---------- Manejo ---------- */
  pausa.addEventListener("click", () => {
    pausado = !pausado;
    pausa.classList.toggle("en-pausa", pausado);
    pausa.textContent = pausado ? "Reanudar" : "Pausar";
    andar();
  });
  window.addEventListener("scroll", () => {
    const d = window.scrollY - scrollAntes; scrollAntes = window.scrollY;
    if (!visible || pausado || Math.abs(d) > 400) return; // un salto de página no empuja
    filas.forEach((f) => { if (!f.encima && !f.arrastre) f.vel = Math.max(-420, Math.min(420, f.vel + f.lado * Math.abs(d) * 1.1)); });
    andar();
  }, { passive: true });
  filas.forEach((f) => {
    f.cinta.addEventListener("pointerenter", (ev) => { if (ev.pointerType === "mouse") { f.encima = true; f.vel = 0; f.cinta.classList.add("encima"); andar(); } });
    f.cinta.addEventListener("pointerleave", () => { f.encima = false; f.cinta.classList.remove("encima"); andar(); });
    f.cinta.addEventListener("pointerdown", (ev) => { if (!ev.button) f.arrastre = { id: ev.pointerId, x: ev.clientX, de: f.x, ant: ev.clientX, t: ev.timeStamp, v: 0, firme: false }; andar(); });
    f.cinta.addEventListener("pointermove", (ev) => {
      const a = f.arrastre;
      if (a?.id !== ev.pointerId) return;
      if (!a.firme) { if (Math.abs(ev.clientX - a.x) < 5) return; a.firme = true; f.cinta.setPointerCapture(ev.pointerId); f.cinta.classList.add("arrastrando"); }
      a.v = a.v * .6 + (ev.clientX - a.ant) / Math.max(1, ev.timeStamp - a.t) * 400; a.ant = ev.clientX; a.t = ev.timeStamp;
      f.x = a.de + ev.clientX - a.x; andar();
    });
    const soltar = (ev) => {
      const a = f.arrastre;
      if (a?.id !== ev.pointerId) return;
      f.arrastre = null; f.cinta.classList.remove("arrastrando");
      if (a.firme && ev.timeStamp - a.t < 90) f.vel = Math.max(-1600, Math.min(1600, a.v));
      andar();
    };
    ["pointerup", "pointercancel"].forEach((t) => window.addEventListener(t, soltar));
  });
  document.addEventListener("visibilitychange", andar);

  /* ---------- Comienzo ---------- */
  new IntersectionObserver((es) => { visible = es.at(-1).isIntersecting; andar(); }).observe(caja);
  const vigia = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    vigia.unobserve(e.target); e.target.classList.add("vista");
    setTimeout(() => e.target.classList.add("lista"), 1500); // después, el mouse responde sin demora
  }), { threshold: .3 });
  caja.querySelectorAll(".fila").forEach((el) => vigia.observe(el));
  new ResizeObserver(() => { medir(); filas.forEach((f) => f.largo && ubicar(f)); }).observe(caja);
})();
