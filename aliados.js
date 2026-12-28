/* Aliados: dos filas de logos que pasan sin parar, en sentidos opuestos y transparentes. Al hacer clic en uno toma todo su color
   y las filas se detienen; otro clic, o tocar en cualquier otro lado, las pone en marcha. También esperan mientras el cursor o el foco están encima.
   Con movimiento reducido no se mueven: se ven todos los logos juntos. */
(() => {
  "use strict";
  const seccion = document.querySelector(".aliados");
  if (!seccion) return;
  const cinta = seccion.querySelector(".aliados__cinta");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SEGUNDOS = 36; // lo que tarda una fila en dar la vuelta completa
  let elegido = null, encima = false, foco = false;

  const filas = [...cinta.querySelectorAll("ul")].map((lista, i) => {
    if (quieto) return { lista, vuelta: null };
    // Una segunda tanda igual, solo visual, para que el recorrido no tenga corte
    [...lista.children].forEach((li) => {
      const copia = li.cloneNode(true);
      copia.setAttribute("aria-hidden", "true");
      copia.firstElementChild.tabIndex = -1;
      lista.append(copia);
    });
    const pasos = [{ transform: "translateX(0)" }, { transform: "translateX(-50%)" }];
    if (i % 2) pasos.reverse();
    return { lista, alReves: i % 2 === 1, vuelta: lista.animate(pasos, { duration: SEGUNDOS * 1000, iterations: Infinity }) };
  });
  if (!quieto) seccion.classList.add("aliados--viva");

  const botones = [...cinta.querySelectorAll("button")];
  const nombre = (b) => b.firstElementChild.alt; // el original y su copia comparten nombre
  const marcha = () => filas.forEach(({ vuelta }) => { if (vuelta) elegido || encima || foco ? vuelta.pause() : vuelta.play(); });
  const elegir = (cual) => {
    elegido = cual;
    botones.forEach((b) => b.setAttribute("aria-pressed", nombre(b) === cual));
    marcha();
  };

  // Si el elegido quedó sobre un borde desvanecido, su fila se corre hasta mostrarlo entero
  const acomodar = (b) => {
    const fila = filas.find((f) => f.lista.contains(b));
    if (!fila.vuelta) return;
    const c = cinta.getBoundingClientRect(), q = b.getBoundingClientRect();
    const izq = c.left + c.width * .14, der = c.right - c.width * .08;
    const falta = q.left < izq ? izq - q.left : q.right > der ? Math.max(der - q.right, izq - q.left) : 0;
    if (!falta) return;
    const total = SEGUNDOS * 1000, desde = fila.vuelta.currentTime + total; // una vuelta de más, para no pasar de cero hacia atrás
    const tramo = falta / (fila.lista.scrollWidth / 2) * total * (fila.alReves ? 1 : -1), inicio = performance.now(), cual = elegido;
    (function paso() {
      if (elegido !== cual) return;
      const t = Math.min(1, (performance.now() - inicio) / 400);
      fila.vuelta.currentTime = desde + tramo * (1 - (1 - t) ** 3);
      if (t < 1) requestAnimationFrame(paso);
    })();
  };

  document.addEventListener("click", (ev) => {
    const b = ev.target.closest(".aliados__cinta button");
    if (b) { elegir(nombre(b) === elegido ? null : nombre(b)); if (elegido) acomodar(b); }
    else if (elegido) elegir(null);
  });
  seccion.addEventListener("keydown", (ev) => { if (ev.key === "Escape") elegir(null); });
  cinta.addEventListener("pointerenter", (ev) => { if (ev.pointerType === "mouse") { encima = true; marcha(); } });
  cinta.addEventListener("pointerleave", () => { encima = false; marcha(); });
  // Con teclado, la fila se corre hasta dejar el logo enfocado a la vista
  cinta.addEventListener("focusin", (ev) => {
    const fila = filas.find((f) => f.lista.contains(ev.target));
    if (!fila || !fila.vuelta || !ev.target.matches(":focus-visible")) return;
    foco = true; marcha();
    cinta.scrollLeft = 0;
    const li = ev.target.closest("li"), mitad = fila.lista.scrollWidth / 2;
    const x = li.offsetLeft - fila.lista.offsetLeft + li.offsetWidth / 2 - cinta.clientWidth / 2;
    const parte = ((x % mitad + mitad) % mitad) / mitad;
    fila.vuelta.currentTime = (fila.alReves ? 1 - parte : parte) * SEGUNDOS * 1000;
  });
  cinta.addEventListener("focusout", () => { foco = false; marcha(); });
})();
