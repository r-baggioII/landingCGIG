/* Versión 3D de la escena de inicio (index.html?escena=3d). Dibuja con WebGL, sin librerías.
   El guion, los textos y las medidas son los de escena.js; acá las letras tienen espesor, giran y
   vienen desde el fondo. Colores planos: un tono para el frente y dos para los costados, sin degradados.
   El plano z = 0 coincide con los píxeles de la pantalla, así las piezas quedan alineadas con los textos. */
window.CGIC_ESCENA_3D = (lienzo, alRecuperar) => {
  "use strict";
  const gl = lienzo.getContext("webgl", { antialias: true, alpha: false });
  if (!gl) return null;

  const TAU = Math.PI * 2, rad = (g) => g * Math.PI / 180, ESPESOR = 17, MONEDA = 8;
  const mezcla = (a, b, k) => a + (b - a) * k;
  const tramo = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const paso = (t, a, b) => { const k = tramo(t, a, b); return k * k * (3 - 2 * k); };
  // Valor en t a partir de una lista de [momento, valor]
  const claves = (t, lista) => {
    for (let i = 1; i < lista.length; i++) if (t < lista[i][0]) return mezcla(lista[i - 1][1], lista[i][1], paso(t, lista[i - 1][0], lista[i][0]));
    return lista[lista.length - 1][1];
  };
  const color = (h) => [1, 3, 5].map((i) => parseInt((h.length === 4 ? h.replace(/[^#]/g, "$&$&") : h).slice(i, i + 2), 16) / 255);

  // Frente, costado con luz y costado en sombra
  const TONOS = {
    "#fff": ["#fff", "#CECEAA", "#937A55"], "#000": ["#000", "#FF4A4A", "#C73636"],
    "#FF4A4A": ["#FF4A4A", "#C73636", "#8E2424"], "#FFFF66": ["#FFFF66", "#CFCF45", "#97972C"],
    "#FFC4A6": ["#FFC4A6", "#D99C7D", "#A06E54"], "#CECEAA": ["#CECEAA", "#A5A582", "#7A7A5C"],
    "#937A55": ["#937A55", "#715C3E", "#523F28"],
  };
  const tonos = (c) => new Float32Array(TONOS[c].flatMap(color));

  // Profundidad (fracción de la distancia de cámara) y vuelco de cada letra dispersa
  const FONDO = [.22, -.35, -.1, -.3, .12, -.2, .1, .2, .1, -.25, .15, -.1, -.4, .05, -.2, .28];
  const VUELCO = [[.7, -.8], [-.9, .6], [.5, 1], [1, .5], [-.6, .9], [.9, -.7], [-1, .4], [.5, .9], [-.7, -.8], [.8, .8], [.9, -.6], [-.5, 1], [1, -.5], [-.8, -.7], [.4, 1.1], [-.7, .7]];

  /* ---------- Geometría: cada vértice es posición, normal y si es costado ---------- */
  const malla = () => {
    const v = [];
    const cara = (a, b, c, d, na, nb, lado) => {     // dos triángulos: a-b-c y a-c-d; na para a y d, nb para b y c
      [[a, na], [b, nb], [c, nb], [a, na], [c, nb], [d, na]].forEach(([p, n]) => v.push(p[0], p[1], p[2], n[0], n[1], n[2], lado));
    };
    // Franja entre dos contornos (afuera y adentro) con sus paredes
    const franja = (fuera, dentro, e) => {
      for (let i = 1; i < fuera.length; i++) {
        const a = fuera[i - 1], b = fuera[i], c = dentro[i - 1], d = dentro[i];
        [e, -e].forEach((z) => { const n = [0, 0, Math.sign(z)]; cara([a[0], a[1], z], [b[0], b[1], z], [d[0], d[1], z], [c[0], c[1], z], n, n, 0); });
        cara([a[0], a[1], e], [b[0], b[1], e], [b[0], b[1], -e], [a[0], a[1], -e], [a[2], a[3], 0], [b[2], b[3], 0], 1);
        cara([c[0], c[1], e], [d[0], d[1], e], [d[0], d[1], -e], [c[0], c[1], -e], [c[2], c[3], 0], [d[2], d[3], 0], 1);
      }
    };
    const tapa = (a, b, n, e) => cara([a[0], a[1], e], [b[0], b[1], e], [b[0], b[1], -e], [a[0], a[1], -e], n, n, 1);
    return { v, franja, tapa };
  };
  const arco = (r, a, b, signo, n = 72) => Array.from({ length: n + 1 }, (_, i) => {
    const g = mezcla(a, b, i / n), x = Math.cos(g), y = Math.sin(g);
    return [r * x, r * y, x * signo, y * signo];
  });
  const vertices = (k, cierre) => {
    const m = malla(), e = ESPESOR, abierto = 1 - cierre;
    if (k === 2) {                                   // I → círculo chico
      const w = mezcla(19.55, 68.1, cierre) / 2, h = mezcla(124.34, 68.1, cierre) / 2, r = w * cierre, hueco = 14 * cierre;
      const fuera = [];
      [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => arco(r, q * TAU / 4, (q + 1) * TAU / 4, 1, 16).forEach((p) => fuera.push([p[0] + sx * (w - r), p[1] + sy * (h - r), p[2], p[3]])));
      fuera.push(fuera[0]);
      m.franja(fuera, fuera.map(([x, y]) => { const d = Math.hypot(x, y); return [x / d * hueco, y / d * hueco, -x / d, -y / d]; }), e);
    } else {                                         // C y G → círculos grandes
      const r = mezcla(53.67, 59.2, cierre), g = mezcla(20.33, 20.07, cierre) / 2;
      const a = k === 1 ? 0 : rad(27.5) * abierto, b = TAU - rad(k === 1 ? 43.2 : 25.6) * abierto;
      const fuera = arco(r + g, a, b, 1), dentro = arco(r - g, a, b, -1), fin = fuera.length - 1;
      m.franja(fuera, dentro, e);
      if (abierto > .001) {
        m.tapa(fuera[0], dentro[0], [Math.sin(a), -Math.cos(a), 0], e);
        m.tapa(fuera[fin], dentro[fin], [-Math.sin(b), Math.cos(b), 0], e);
      }
      if (k === 1 && abierto > .01) {                // travesaño de la G
        const x = mezcla(50, -4.3, abierto), x2 = 63.4, y = -6.78, y2 = 14.21;
        m.franja([[x, y, 0, -1], [x2, y, 0, -1]], [[x, y2, 0, 1], [x2, y2, 0, 1]], e);
        m.tapa([x, y], [x, y2], [-1, 0, 0], e); m.tapa([x2, y], [x2, y2], [1, 0, 0], e);
      }
    }
    return new Float32Array(m.v);
  };
  const moneda = () => { const m = malla(); m.franja(arco(49.4, 0, TAU, 1), arco(0, 0, TAU, 1), MONEDA); return new Float32Array(m.v); };

  /* ---------- Programas ---------- */
  const PLANO_V = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const PLANO_F = `precision highp float;
    uniform float dpr,alto;uniform vec3 blanco,amarillo;uniform vec4 cuadrado;uniform vec3 tinte;
    void main(){
      vec2 q=vec2(gl_FragCoord.x,alto-gl_FragCoord.y)/dpr;
      float m=.5/dpr;
      vec3 c=vec3(1.-smoothstep(-m,m,distance(q,blanco.xy)-blanco.z));
      vec2 d=abs(q-cuadrado.xy)-cuadrado.z+cuadrado.w;
      float caja=length(max(d,0.))+min(max(d.x,d.y),0.)-cuadrado.w;
      float a=max(caja,distance(q,amarillo.xy)-amarillo.z);
      gl_FragColor=vec4(mix(c,tinte,1.-smoothstep(-m,m,a)),1.);
    }`;
  const PIEZA_V = `attribute vec3 p,n;attribute float l;
    uniform mat3 giro;uniform vec3 lugar;uniform float u,camara;uniform vec2 pantalla;
    varying vec3 vn;varying float vl;varying vec2 vp;
    void main(){
      vec3 w=giro*(p*u)+lugar;float d=camara-w.z,f=camara*3.,c=camara*.05;
      vn=giro*n;vl=l;vp=p.xy;
      gl_Position.w=d;
      gl_Position.x=(w.x-pantalla.x*.5)*2./pantalla.x*camara;
      gl_Position.y=-(w.y-pantalla.y*.5)*2./pantalla.y*camara;
      gl_Position.z=((f+c)*d-2.*f*c)/(f-c);
    }`;
  const PIEZA_F = `precision highp float;
    varying vec3 vn;varying float vl;varying vec2 vp;
    uniform float dpr,alto,conRotulo;uniform vec3 blanco;uniform vec3 fuera[3],dentro[3];uniform sampler2D rotulo;
    void main(){
      vec2 q=vec2(gl_FragCoord.x,alto-gl_FragCoord.y)/dpr;
      float k=1.-smoothstep(-.5/dpr,.5/dpr,distance(q,blanco.xy)-blanco.z);
      vec3 cara=mix(fuera[0],dentro[0],k);
      if(conRotulo>.5)cara*=1.-texture2D(rotulo,vp/98.8+.5).a;
      float luz=step(-.05,dot(normalize(vn),vec3(-.5,-.75,.43)));
      vec3 lado=mix(mix(fuera[2],dentro[2],k),mix(fuera[1],dentro[1],k),luz);
      gl_FragColor=vec4(mix(cara,lado,step(.5,vl)),1.);
    }`;
  let plano, pz, cuadroB, quietas, movil, monedaB, texturas;
  const programa = (v, f) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([tipo, src]) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const uni = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace("[0]", ""); uni[n] = gl.getUniformLocation(p, n); }
    return { p, uni, a: (n) => gl.getAttribLocation(p, n) };
  };
  const guardar = (datos) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW); return { b, n: datos.length / 7 }; };
  const iniciar = () => {
    plano = programa(PLANO_V, PLANO_F); pz = programa(PIEZA_V, PIEZA_F);
    if (!plano || !pz) return false;
    cuadroB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cuadroB);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    quietas = [0, 1].map((cierre) => [0, 1, 2, 3].map((k) => guardar(vertices(k, cierre))));
    movil = [0, 1, 2, 3].map(() => gl.createBuffer());
    monedaB = guardar(moneda());
    texturas = {};
    return true;
  };
  if (!iniciar()) return null;
  lienzo.addEventListener("webglcontextlost", (e) => e.preventDefault());
  lienzo.addEventListener("webglcontextrestored", () => { if (iniciar()) alRecuperar(); });

  const rotular = (texto) => {
    const c = document.createElement("canvas"), x = c.getContext("2d");
    c.width = c.height = 512;
    x.font = "500 84px Outfit, Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(texto, 256, 260);
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return t;
  };

  /* ---------- Giros (matrices por filas) ---------- */
  const por = (a, b) => a.map((f) => [0, 1, 2].map((j) => f[0] * b[0][j] + f[1] * b[1][j] + f[2] * b[2][j]));
  const giro = (x, y, z) => {
    const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
    return por(por([[c, 0, d], [0, 1, 0], [-d, 0, c]], [[1, 0, 0], [0, a, -b], [0, b, a]]), [[e, -f, 0], [f, e, 0], [0, 0, 1]]);
  };

  return {
    medir: () => { Object.values(texturas).forEach((t) => gl.deleteTexture(t)); texturas = {}; },   // se rehacen con la fuente ya cargada
    pintar: (c) => {
      if (gl.isContextLost()) return;
      const { t, W, H, blanco, cuadrado: q } = c, dpr = lienzo.width / W, camara = Math.max(H * 1.25, W * .7);
      gl.viewport(0, 0, lienzo.width, lienzo.height);

      /* Fondo: negro, blanco que crece y cuadrado amarillo */
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(plano.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, cuadroB);
      const p = plano.a("p");
      gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
      const am = c.amarillo || { x: 0, y: 0, r: -9 };
      gl.uniform1f(plano.uni.dpr, dpr); gl.uniform1f(plano.uni.alto, lienzo.height);
      gl.uniform3f(plano.uni.blanco, blanco.x, blanco.y, blanco.r || -9);
      gl.uniform3f(plano.uni.amarillo, am.x, am.y, am.r);
      gl.uniform4f(plano.uni.cuadrado, q.x + q.lado / 2, q.y + q.lado / 2, q.lado / 2, q.radio);
      gl.uniform3fv(plano.uni.tinte, color("#FFFF66"));
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      /* Piezas */
      gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      gl.useProgram(pz.p);
      gl.uniform1f(pz.uni.dpr, dpr); gl.uniform1f(pz.uni.alto, lienzo.height);
      gl.uniform3f(pz.uni.blanco, blanco.x, blanco.y, blanco.r || -9);
      gl.uniform2f(pz.uni.pantalla, W, H); gl.uniform1f(pz.uni.camara, camara);
      gl.uniform1i(pz.uni.rotulo, 0);
      gl.uniform3fv(pz.uni.dentro, tonos("#000"));
      const dibujar = ({ b, n }, m, lugar, u, tono, rotulo) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        [["p", 3, 0], ["n", 3, 12], ["l", 1, 24]].forEach(([nombre, tam, desde]) => { const a = pz.a(nombre); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, tam, gl.FLOAT, false, 28, desde); });
        gl.uniformMatrix3fv(pz.uni.giro, false, [0, 1, 2].flatMap((j) => m.map((f) => f[j])));
        gl.uniform3fv(pz.uni.lugar, lugar); gl.uniform1f(pz.uni.u, u);
        gl.uniform3fv(pz.uni.fuera, tonos(tono));
        gl.uniform1f(pz.uni.conRotulo, rotulo ? 1 : 0);
        if (rotulo) gl.bindTexture(gl.TEXTURE_2D, texturas[rotulo] ||= rotular(rotulo));
        gl.drawArrays(gl.TRIANGLES, 0, n);
      };

      // El conjunto gira como un solo cuerpo: siempre de frente, sin llegar nunca al canto ni al espejo, para que se lea en cualquier punto
      const eje = [0, 1].map((i) => { const e = c.piezas, v = i ? "y" : "x"; return c.romper < 1 ? [c.apertura.x, c.apertura.y][i] : c.reunir < 1 ? [blanco.x, blanco.y][i] : (Math.min(...e.map((o) => o[v])) + Math.max(...e.map((o) => o[v]))) / 2; });
      const G = giro(
        claves(t, [[.30, 0], [.40, -.22], [.48, -.1], [.555, .42], [.64, .14], [.82, -.12], [.93, .14]]) - .2 * (1 - c.romper),
        claves(t, [[.30, 0], [.40, -.62], [.485, .45], [.57, -.62], [.64, -.42], [.82, .4], [.93, -.38]]) - .5 * (1 - c.romper), 0);
      const ubicar = (x, y, z) => { const d = [x - eje[0], y - eje[1], z]; return G.map((f, i) => f[0] * d[0] + f[1] * d[1] + f[2] * d[2] + (eje[i] || 0)); };

      const suelto = (1 - c.ordenar) * c.romper;
      gl.enable(gl.POLYGON_OFFSET_FILL);             // las copias superpuestas quedan detrás de la primera
      c.piezas.forEach((e, i) => {
        const [vx, vy] = VUELCO[i], vuelta = c.reunir < 1 ? c.reunir : 0, copia = Math.floor(i / 4);
        // Dispersas: cada una a su profundidad. Al reunirse hacen un salto hacia adelante o hacia atrás
        const z = c.reunir < 1 ? Math.min(FONDO[i], W < H ? .04 : 1) * camara * suelto + (Math.sin(Math.PI * vuelta) + Math.sin(Math.PI * c.romper) * .5) * camara * [.2, -.35, .05, -.6][copia] : 0;
        gl.polygonOffset(copia, copia * 4);
        const kz = (camara - z) / camara;
        const x = W / 2 + (e.x - W / 2) * mezcla(1, kz, c.romper < 1 ? c.romper : suelto), y = H / 2 + (e.y - H / 2) * mezcla(1, kz, c.romper < 1 ? c.romper : suelto);
        const propio = giro((suelto * .62 + Math.sin(Math.PI * c.ordenar) * .3) * vx, suelto * .62 * vy + Math.sin(Math.PI * vuelta) * (i % 2 ? .8 : -.8), e.giro);
        let m = quietas[0][e.k];
        if (c.reunir >= 1 && c.cierre >= 1) m = quietas[1][e.k];
        else if (c.reunir >= 1 && c.cierre > 0) {
          const datos = vertices(e.k, c.cierre);
          gl.bindBuffer(gl.ARRAY_BUFFER, movil[e.k]); gl.bufferData(gl.ARRAY_BUFFER, datos, gl.DYNAMIC_DRAW);
          m = { b: movil[e.k], n: datos.length / 7 };
        }
        dibujar(m, por(G, propio), ubicar(x, y, z), e.u, e.color);
      });

      // Actores, tecnología y territorio entran como fichas en los círculos y se retiran al aparecer el cuadrado
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.uniform3f(pz.uni.blanco, 0, 0, -9);
      c.pilares.forEach((o) => {
        const e = c.piezas[o.pieza], k = o.k * (1 - paso(t, .82, .86));
        if (k <= .01) return;
        dibujar(monedaB, por(G, giro((1 - k) * 2.4, (1 - k) * -1.2, 0)), ubicar(e.x, e.y, (1 - k) * 60 * e.u), e.u * mezcla(.3, 1, k), o.color, o.rotulo);
      });
    },
  };
};
