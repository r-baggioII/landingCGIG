/* Antecedentes: documentos y resultados.
   - al pasar por un documento, su portada sale de la pila y queda arriba;
   - en los resultados, cada barra crece junto con su número. */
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

  /* ---------- Resultados ---------- */
  if (quieto.matches) return;
  const resultados = document.querySelector(".resultados"), DURACION = 1300, ESPERA = 180;
  const filas = [...resultados.children].map((li) => {
    const numero = li.querySelector("strong"), texto = numero.textContent;
    const [, antes, valor, despues] = texto.match(/^(\D*)(\d+)(.*)$/);
    // Los lectores de pantalla leen siempre el valor final
    numero.innerHTML = `<span class="oculto">${texto}</span><span aria-hidden="true"></span>`;
    return (k) => {
      li.style.setProperty("--avance", k.toFixed(4));
      numero.lastElementChild.textContent = antes + Math.round(valor * k) + despues;
    };
  });
  filas.forEach((poner) => poner(0));
  alVerse(resultados, .35, () => {
    const inicio = performance.now();
    const paso = (t) => {
      filas.forEach((poner, i) => poner(1 - (1 - Math.min(1, Math.max(0, (t - inicio - i * ESPERA) / DURACION))) ** 3));
      if (t - inicio < DURACION + filas.length * ESPERA) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  });
})();
