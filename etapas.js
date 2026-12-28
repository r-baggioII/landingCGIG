/* "Tres etapas clave": la tarjeta bajo el mouse, o la que se toca, pasa a ser la activa y queda así.
   En celular la activa es la que está a mitad de pantalla. */
(() => {
  "use strict";
  const etapas = [...document.querySelectorAll(".etapa")];
  const celular = matchMedia("(max-width:860px)");
  const activar = (e) => etapas.forEach((x) => x.classList.toggle("activa", x === e));
  etapas.forEach((e) => {
    e.addEventListener("pointerenter", (ev) => { if (ev.pointerType === "mouse" && !celular.matches) activar(e); });
    e.addEventListener("click", () => activar(e));
  });
  if (!("IntersectionObserver" in window)) return;
  const vigia = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting && celular.matches) activar(x.target); }), { rootMargin: "-45% 0px -45% 0px" });
  etapas.forEach((e) => vigia.observe(e));
})();
