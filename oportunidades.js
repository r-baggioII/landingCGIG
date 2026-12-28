/* Videos de fondo en las tarjetas de oportunidades.
   Con mouse o teclado: se reproduce mientras la tarjeta está señalada y al salir vuelve la imagen fija.
   En pantallas táctiles, donde no hay cursor: se reproduce cuando la tarjeta ocupa el centro de la pantalla.
   No se descarga nada hasta ese momento. Con movimiento reducido o ahorro de datos queda la imagen. */
(() => {
  "use strict";
  const tarjetas = [...document.querySelectorAll(".opp--video")];
  if (!tarjetas.length || matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) return;
  const tactil = matchMedia("(hover: none)");

  const controles = new Map(tarjetas.map((tarjeta) => {
    const fondo = tarjeta.querySelector(".opp__fondo"), video = fondo.querySelector("video");
    let quiere = false, espera = 0;
    // La imagen se va recién cuando el video ya tiene un cuadro para mostrar
    video.addEventListener("playing", () => { if (quiere) fondo.classList.add("andando"); });
    // Si la decodificación falla a mitad de camino vuelve la imagen, y la próxima vez se intenta de nuevo
    video.addEventListener("error", () => fondo.classList.remove("andando"));
    const usar = (si) => {
      if (si === quiere) return;
      quiere = si;
      clearTimeout(espera);
      if (si && video.error) video.load();
      if (si) video.play().catch(() => {});              // si el navegador no lo deja, queda la imagen
      else { fondo.classList.remove("andando"); espera = setTimeout(() => video.pause(), 500); }
    };
    let encima = false, foco = false;
    const ver = () => { if (!tactil.matches) usar(encima || foco); };
    tarjeta.addEventListener("pointerenter", (ev) => { if (ev.pointerType !== "touch") { encima = true; ver(); } });
    tarjeta.addEventListener("pointerleave", () => { encima = false; ver(); });
    tarjeta.addEventListener("focusin", () => { foco = true; ver(); });
    tarjeta.addEventListener("focusout", () => { foco = false; ver(); });
    return [tarjeta, usar];
  }));

  const vigia = new IntersectionObserver((es) => es.forEach((e) => {
    if (tactil.matches || !e.isIntersecting) controles.get(e.target)(e.isIntersecting);
  }), { rootMargin: "-45% 0px -45% 0px" });
  const vigilar = () => tarjetas.forEach((t) => tactil.matches ? vigia.observe(t) : vigia.unobserve(t));
  tactil.addEventListener("change", vigilar);
  vigilar();
})();
