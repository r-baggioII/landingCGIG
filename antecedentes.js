/* Documentos (en Antecedentes): al pasar por uno, su portada sale de la pila y queda arriba. */
(() => {
  "use strict";
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const alVerse = (el, cuanto, hacer) => {
    const vigia = new IntersectionObserver(([e]) => { if (e.isIntersecting) { vigia.disconnect(); hacer(); } }, { threshold: cuanto });
    vigia.observe(el);
  };

  /* ---------- Documentos (la lista y las portadas las arma scripts.js) ---------- */
  const docs = document.querySelector("#docs"), mesa = document.querySelector("#docs-mesa");
  let z = 20;
  const levantar = (i) => {
    const hoja = mesa.children[i], arriba = mesa.querySelector(".arriba");
    if (!hoja || hoja === arriba) return;
    const antes = getComputedStyle(hoja).zIndex;
    arriba.classList.remove("arriba"); hoja.classList.add("arriba");
    hoja.style.zIndex = ++z;
    if (quieto.matches) return;
    const afuera = { translate: "5% -64%", rotate: "7deg" };
    hoja.animate([
      { zIndex: antes, translate: "0 0", easing: "cubic-bezier(.4,0,.3,1)" },
      { zIndex: antes, ...afuera, offset: .45 },
      { zIndex: z, ...afuera, offset: .46, easing: "cubic-bezier(.3,0,.2,1)" },
      { zIndex: z, translate: "0 0", rotate: "0deg" },
    ], { duration: 640 });
  };
  const elegir = (ev) => { const li = ev.target.closest("li"); if (li) levantar([...docs.children].indexOf(li)); };
  docs.addEventListener("pointerover", (ev) => { if (ev.pointerType === "mouse") elegir(ev); });
  docs.addEventListener("focusin", elegir);
  if (!quieto.matches) {
    mesa.classList.add("mesa--espera");
    alVerse(mesa, .35, () => mesa.classList.remove("mesa--espera"));
  }
})();
