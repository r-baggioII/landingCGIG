/* Efectos al hacer scroll, en todas las páginas:
   - los textos y tarjetas suben y aparecen al entrar en pantalla, una sola vez;
   - los bloques de color se abren hasta ocupar todo el ancho;
   - el propósito se enciende palabra por palabra;
   - la foto de "¿Qué es CGIC?" se desplaza dentro de su marco;
   - la línea del tiempo se pinta a medida que se recorre. */
(() => {
  "use strict";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("con-efectos");
  const $$ = (s, d = document) => [...d.querySelectorAll(s)];
  const tramo = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));

  /* ---------- Aparecer ---------- */
  const APARECEN = [
    ".seccion>:is(.etiqueta,.t2,.t3,.grande,.bajada,.link,.botones)", ".que-es>*>*", ".que-es>img", ".sumate>*>*", ".existimos__cab>*",
    ".etapa", ".grilla>*", ".lineas>div", ".hito", ".docs>li", ".noticia", ".opp", ".equipo-card", ".aliados__cab>*", ".resultados>*", ".micelio",
  ].join(",");
  const vistos = new WeakSet();
  const revelar = (el, orden = 0) => {
    if (!el.classList.contains("por-ver")) return;
    el.classList.remove("por-ver");
    vigia.unobserve(el);
    el.animate([{ opacity: 0, translate: "0 44px" }, { opacity: 1, translate: "0 0" }], { duration: 800, delay: Math.min(orden, 6) * 80, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
  };
  const vigia = new IntersectionObserver((es) => {
    es.filter((e) => e.isIntersecting || e.boundingClientRect.bottom < 0).forEach((e, i) => revelar(e.target, i));
  }, { threshold: .1, rootMargin: "0px 0px -6% 0px" });
  const marcar = () => $$("[data-vista]:not([hidden])").forEach((vista) => $$(APARECEN, vista).forEach((el) => {
    if (vistos.has(el) || !el.offsetWidth) return;
    vistos.add(el); el.classList.add("por-ver"); vigia.observe(el);
  }));
  // Nada con foco de teclado queda invisible
  document.addEventListener("focusin", (e) => { const el = e.target.closest(".por-ver"); if (el) revelar(el); });

  /* ---------- Propósito, palabra por palabra ---------- */
  const proposito = document.querySelector(".proposito");
  [...proposito.childNodes].forEach((n) => {
    if (n.nodeType !== 3) return;
    const f = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach((p) => {
      if (!p.trim()) { f.append(p); return; }
      const s = document.createElement("span"); s.textContent = p; f.append(s);
    });
    n.replaceWith(f);
  });
  const palabras = [...proposito.children];

  /* ---------- Atados al scroll ---------- */
  const bloques = $$(".existimos__panel,.fondo-amarillo,[data-vista]:not([data-vista='inicio']) .fondo-piedra");
  const foto = document.querySelector(".que-es>img");
  bloques.forEach((b) => b.classList.add("crece"));
  let pedido = 0;
  const mover = () => {
    pedido = 0;
    const H = window.innerHeight, cerca = (r) => r.height && r.bottom > -100 && r.top < H + 100;
    bloques.forEach((b) => {
      const r = b.getBoundingClientRect();
      if (!r.height) return;
      // El recorte es siempre menor que el margen interno: nunca tapa el texto
      const k = tramo(r.top, H, H * .35), falta = (1 - k) ** 2;
      b.style.clipPath = falta > .001 ? `inset(${falta * 36}px ${falta * 3.6}% 0 round ${24 + falta * 40}px)` : "";
    });
    let r = proposito.getBoundingClientRect();
    if (cerca(r)) {
      const t = tramo(r.top + r.height / 2, H * .82, H * .42) * (palabras.length + 2);
      palabras.forEach((p, i) => { p.style.opacity = .16 + .84 * tramo(t, i, i + 2); });
    }
    r = foto.getBoundingClientRect();
    if (cerca(r)) foto.style.objectPosition = `50% ${100 - 70 * tramo(r.top, H, -r.height)}%`;
    $$(".hito__cuerpo").forEach((c) => { const q = c.getBoundingClientRect(); if (q.height) c.style.setProperty("--avance", tramo(H * .62, q.top, q.bottom).toFixed(3)); });
  };
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(mover); };
  window.addEventListener("scroll", pedir, { passive: true });
  window.addEventListener("resize", pedir);
  // scripts.js ya cambió de página cuando corre esto
  window.addEventListener("hashchange", () => { marcar(); mover(); });
  marcar(); mover();
})();
