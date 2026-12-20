// =====================================================================================================================
// dibu.js — el dibujante de personajes del motor: personajes «dibu» (trazo grueso a mano, colores planos). Desde el 08-12-2026 es
// el ÚNICO: el reparto, los figurantes del banco, las multitudes y los retratos del decorado salen todos de aquí (el dueño: «cambia
// todos los stick figures por estos personajes nuevos, incluso los extra»). Los de cabeza redonda de personaje.js ya no se pintan.
//
// Módulo ES; de personaje.js solo toma los 25 objetos de mano de siempre. Mismo contrato: pinta UN personaje en un
// CanvasRenderingContext2D de 900 x 1100 unidades (x = 450 es su eje, las suelas pisan en y = 1060) y es función pura de
// (aspecto, estado). Mira de frente, girado tres cuartos hacia la DERECHA del lienzo; el motor voltea la tarjeta cuando mira a la
// izquierda.
//
// Lo que cambia respecto a personaje.js:
//   · Cada personaje es un ESQUELETO con medidas propias (cabeza, cuello, torso, brazos, piernas, manos, pies): hay
//     morfologías muy distintas (flaco, bajo y ancho, huevo, niño, alto, pera, fuerte), TALLAS (de «mini» a «gigante»: cambia el
//     cuerpo y la cabeza se conserva) y monstruos (un solo bulto con cara, cuernos, cresta, cola, garras). Nada de «la misma
//     silueta con otra ropa». Los humanos son proporcionados: la cabeza no pasa de un cuarto de la figura salvo en las tallas bajas.
//   · Estilo medido sobre referencias: contorno negro ≈ 2,2 % de la altura, más grueso abajo y a la derecha, interior ≈ 0,8×;
//     colores planos sin sombras ni líneas de tono; nunca de frente del todo (ojo lejano 0,65-0,95×, rasgos corridos 12-25 %
//     hacia donde mira); capas boca < bigote/barba < nariz; la oreja va dentro de la cabeza, delante del pelo y SEPARADA de los
//     ojos (piel entre los dos); el pelo es UNA masa.
//   · La línea «tiembla» como un dibujo a mano (campo de deformación suave, determinista por personaje) y puede hervir
//     (`hervor`): cada pocos fotogramas el trazo cambia un pelo, como en la animación dibujada.
//   · La boca al hablar tiene formas (visemas A, E, I, O, U, M, F, L, S) además de la apertura de siempre.
//   · El cuerpo actúa: cada expresión trae su actitud (hombros, tronco, cabeza), al andar los brazos van opuestos (el de delante
//     —el lejano, el del lado al que va— pasa por detrás del cuerpo: es el único brazo que se esconde, y a propósito), al agacharse
//     o sentarse las DOS rodillas se doblan hacia delante, y al hablar con énfasis se adelanta y ladea la cabeza.
//   · VESTUARIO: 40 sombreros, 7 cosas en los ojos (gafas, parche, antifaz, monóculo…), 21 prendas, 17 dibujos de tela, 8 piernas,
//     12 calzados y 20 complementos, sueltos o por TEMAS (`vestuario: 'pirata'`: 35 temas que visten de arriba abajo). Un monstruo
//     va como vino al mundo salvo que su ficha le ponga algo: entonces lleva sombrero, gafas, prenda y complementos como cualquiera.
//   · OBJETOS de mano: los 25 de siempre y casi 100 más dibujados con el mismo lápiz, con color, tamaño, texto e icono a elegir.
//
// API
//   crearAspectoDibu(def, nombre)   rellena lo que falte: lo que no se da se GENERA con la semilla (def.semilla o el
//                                   nombre del actor), siempre igual para la misma semilla. Lo que se da, manda.
//   generarDibu(semilla, opciones)  un humano nuevo (aspecto completo, serializable). opciones = campos que se fijan.
//   generarMonstruo(semilla, opc)   un monstruo nuevo.
//   generarVestuario(tema, semilla, { genero })   la ropa de un tema, suelta, para mezclar en una ficha (lo normal es `vestuario: 'tema'`).
//   generarObjeto(tema, semilla, { evita })       un objeto de mano propio de un tema de vestuario o de una categoría.
//   dibujarDibu(ctx, aspecto, estado)   pinta. PURA.
//   anclasDibu(aspecto, estado)     { coronilla, cabeza, ojos, boca, pecho, manoIzq, manoDer, pies, tope }
//   medidasDibu(aspecto)            { cima, cara, cuerpo, pisada, centro, asiento, baja } en fracciones de la altura: lo que la cámara necesita para encuadrarlo
//   centroDibu(aspecto, estado)     cuánto se adelanta la cabeza con el cuerpo como está (expresión, inclinación, agachado, sentado, andando): lo que se centra de cerca
//   retratoDibu(ctx, def, x, y, lado, estado)   la cabeza y los hombros de un personaje en un cuadrado de un lienzo cualquiera (cuadros, billetes, carteles)
//   visemaDe(texto, k)              forma de boca de una palabra en su fracción k (0..1) → 'A','E','I','O','U','M','F','L','S' | null
//   lugarArmaDibu(arma)             dónde lleva guardada alguien su arma (un nombre de objeto o { nombre, donde… }): 'espalda' | 'cinto' | null
//   Listas: MORFOLOGIAS, TALLAS, CARAS_DIBU, OJOS_DIBU, NARICES, PELOS_DIBU, BARBAS, BIGOTES, GAFAS_DIBU, SOMBREROS_DIBU, PRENDAS,
//   PATRONES_DIBU, PIERNAS_DIBU, CALZADOS, COMPLEMENTOS, COMPLEMENTOS_MONSTRUO, ROLES_DIBU, VESTUARIOS, CUERPOS_MONSTRUO (y CUERNOS_,
//   OREJAS_, CRESTAS_, COLAS_, DIENTES_, MANCHAS_MONSTRUO), EXPRESIONES_DIBU, POSES_DIBU, MANOS_DIBU, OBJETOS_DIBU,
//   CATEGORIAS_OBJETO, ICONOS_OBJETO, TEMAS_OBJETO, OBJETOS_CON_TIEMPO.
//
// ESTADO: el mismo de personaje.js (expresion, boca, parpadeo, mira, pose, poseDe, poseK, t, anda, paso, agachado,
//   inclinacion, espaldas, objeto, mano, colorObjeto, manoIzq, manoDer, brazoIzq, brazoDer, piernaIzq, piernaDer, collar) y además:
//   `visema` (forma de la boca al hablar), `hervor` (entero: fase del temblor de la línea), `cabeceo` (−1..1: la cabeza acompaña
//   lo que dice), `sentado` (0..1), `enfasis` (0..1: se echa adelante al recalcar), `ladeo` (grados de la cabeza), `hablando` (tiene la
//   palabra, aunque en este fotograma tenga la boca cerrada) y `espejo` (la tarjeta está volteada: lo escrito en un objeto se pinta al
//   revés para que se lea). `poseK` admite de −0,25 a 1,3: anticipación
//   y rebote al cambiar de pose. `objeto` es un nombre o { nombre, color, color2, tam (0,4..2,2), texto, icono }. `arma`: el objeto que
//   lleva GUARDADO, a la espalda o al cinto (un nombre o { nombre, color, tam, donde: 'espalda' | 'cinto' }); mientras sea también el
//   `objeto`, lo tiene en la mano. Las poses `a_la_espalda` y `al_cinto` llevan la mano a su empuñadura (ver `sitioArma`).
// CAPAS (de frente): alas, pelo de detrás, capa, cola, brazo a la espalda, piernas y zapatos, prenda, cuello, brazos, hombreras,
//   cabeza (lo del sombrero que va por detrás, cráneo, barba, pelo, oreja, sombrero, boca, bigote, cristales, ojos, lo que tapa
//   los ojos, nariz, cejas, lo del sombrero que va por encima), la mano que tapa la cara y, lo último, LO QUE LLEVA EN LA MANO, con
//   solo esa mano por encima (el dueño, 07-12-2026: «los objetos en mano van delante de todo excepto las manos»). Agachado o sentado,
//   las piernas pasan por delante de la prenda (las rodillas a la vista; la pierna de atrás, sobre la otra), salvo con falda, vestido
//   o cualquier prenda de vuelo. De espaldas: al revés: los brazos, los primeros, por detrás del cuerpo (también los que cuelgan, que se
//   abren lo justo para que asome la mano), y por encima de todo las alas y, sobre ellas, EL ARMA QUE LLEVA A LA ESPALDA (el dueño,
//   08-12-2026: «las armas, sobre todo en la espalda, en layers; y los brazos, de último, atrás del cuerpo»). De frente, esa arma va
//   detrás del cuerpo (asoma el puño por encima del hombro) y la del cinto, sobre la ropa y bajo los brazos. Las alas son de monstruos:
//   un humano solo las lleva de disfraz (vestuarios 'cielo' y 'terror', o `disfraz: true` en su ficha).
//   LOS BRAZOS (el dueño, 08-12-2026: «los brazos deben ir delante del cuerpo, a menos que sea intencional; y los antebrazos deben ir
//   delante de los brazos»). Un brazo solo va por detrás del cuerpo A PROPÓSITO: la pose `atras` y, al andar, el brazo lejano, LLEVE LO
//   QUE LLEVE EN LA MANO («al caminar con algo en la mano con el brazo lejano, este debe quedar en layers atrás del cuerpo y el brazo
//   cercano debe verse aún arriba de todo»): lo que lleva (una maleta, pero también una taza, un helado o una espada) va con su mano, por
//   detrás del cuerpo, y el brazo cercano —con lo suyo, si lleva algo— queda por delante de todo. Es la única vez que lo que lleva en la
//   mano no va delante de todo. Nunca se esconde un brazo para dejar ver otra cosa. Y cada brazo se pinta en dos
//   pasadas (`pintaBrazo`): el brazo entero con su manga y, encima, el antebrazo otra vez con su mano y su trozo de manga, de modo que
//   al doblar el codo el antebrazo, el puño y la mano pisan al brazo y a la manga (antes la manga del brazo los tapaba); la línea del
//   pliegue nace afilada en el codo. Si el brazo está tan encogido que no hay sitio (a media transición entre dos poses), se pinta de
//   una vez, como siempre.
//   CÓMO SE AGARRA (el dueño, 08-12-2026): lo que tiene asa (taza, jarra, regadera) se coge POR EL ASA (ver «EL ASA», en los objetos); lo
//   corto que se empuña (espada, daga, martillo, hacha…) no se lleva tieso hacia arriba con el brazo caído, sino bajo, con la punta hacia
//   el suelo y hacia fuera (ver B_ABAJO_PUNTA; la espada también cuando no cabe tendida: ver `bajoCorto`); y el pulgar va del lado del
//   cuerpo, salvo en los puños que se cierran por delante con el antebrazo hacia dentro (`pensar`, `cruzados`, `frotar`), que enseñan el
//   dorso con el pulgar por arriba (ver `dorso`, en las poses); lo mismo la mano que se lleva al pecho al hablar y cualquier antebrazo
//   articulado que cruce por delante del cuerpo con el codo bajo (ver `arts`, en `armar`).
//   LA BOCA: una boca abierta no lleva dientes alrededor (ver «LOS DIENTES», en las expresiones). La de un monstruo va por DELANTE de sus
//   hombros (del hombro al codo, el brazo queda debajo) y por DETRÁS del antebrazo, la mano y lo que lleve (ver `pintaMonstruo`).
// COMPATIBILIDAD: una ficha con su semilla tiene que dar SIEMPRE el mismo personaje: los repartos de las series se heredan de un
//   episodio a otro y cada episodio copia el motor del día. Al ampliar el generador: los rasgos nuevos llevan su dado nuevo
//   (`f.pieza('clave nueva', …)`, `R('clave nueva')`), y una pieza nueva de una tabla que ya existe se añade a la tabla pero NO a las
//   listas con pesos de su dado (cambiarían los personajes ya hechos): quien la quiera la pide por su nombre. No se tocan los
//   pesos, el orden ni las medidas que ya salen de un dado.
// =====================================================================================================================
import { TABLA_OBJETOS as OBJ1, dibujarObjeto } from './personaje.js';
import { CALCOS, FIGURAS_CALCO, COLOR_FIGURA } from './calcos-simple.js';

export const LIENZO_DIBU = Object.freeze({ ancho: 900, alto: 1100, cx: 450, suelo: 1060, altura: 860 });
const CX = 450, SUELO = 1060, ANCHO = 900;
// EL MARGEN DEL LIENZO (el dueño, 09-12-2026: «a veces se nota el límite de un personaje y lo corta; no deben tener ese límite, porque los brazos se
// deforman por mantenerse dentro»). Todos se pintan un poco reducidos dentro de su lienzo y su tarjeta crece lo mismo (es el `encaje` de siempre, que
// ya compensan el reparto y la multitud): miden igual en pantalla, pero alrededor les queda sitio de sobra —un cuarto de su altura a cada lado y casi
// media por arriba— para estirar un brazo con lo que lleve sin tocar el borde. `encajeL` guarda el encaje sin margen, para lo que se mide con el
// lienzo viejo a propósito (la espada de siempre, que estira su hoja hasta el borde).
const HOLGURA = 0.72;
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const DETRAS = 0, LADO = 1, FRENTE = 2, CARA = 3;
const BOCA_DENTRO = '#5a2028', LENGUA = '#e0737c', DIENTES = '#fbf7ee', LAGRIMA = '#7fd0ff', BLANCO = '#ffffff';

// ---------------------------------------------------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------------------------------------------------
const lim = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mix = (a, b, t) => a + (b - a) * t;
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const col = (v, d) => (typeof v === 'string' && v ? v : d);
const clave = (v) => String(v ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\s-]+/g, '_');
const elegir = (v, tabla, d) => { const k = clave(v); return Object.prototype.hasOwnProperty.call(tabla, k) ? k : d; };

/** semilla entera a partir de un número o un texto */
function semillaDe(s) {
  if (typeof s === 'number' && Number.isFinite(s)) return (Math.floor(Math.abs(s)) % 2147483647) + 1;
  let h = 2166136261; const t = String(s ?? 'dibu');
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 2147483646) + 1;
}
/** azar con semilla (mulberry32): r() en [0,1), r.entre, r.elige, r.prob */
function azar(semilla) {
  let a = (Math.imul(semilla | 0, 2654435761) ^ 0x9e3779b9) >>> 0;
  const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.entre = (lo, hi) => lo + (hi - lo) * f();
  f.elige = (l) => l[Math.min(l.length - 1, Math.floor(f() * l.length))];
  f.prob = (p) => f() < p;
  return f;
}
const rgb = (c) => { let h = String(c).replace('#', ''); if (h.length === 3) h = h.split('').map((x) => x + x).join(''); const n = parseInt(h, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(lim(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mezclaColor = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(mix(A[0], B[0], t), mix(A[1], B[1], t), mix(A[2], B[2], t)); };
const oscuro = (c, k = 0.72) => { const [r, g, b] = rgb(c); return hex(r * k, g * k, b * k); };
const luz = (c) => { const [r, g, b] = rgb(c); return 0.3 * r + 0.59 * g + 0.11 * b; };

// ---------------------------------------------------------------------------------------------------------------------
// Geometría (listas de puntos [x, y])
// ---------------------------------------------------------------------------------------------------------------------
/** spline Catmull-Rom por los puntos de control (cerrada o abierta) */
function CR(P, cerrada = true, seg = 10) {
  const n = P.length, o = [], g = (i) => (cerrada ? P[((i % n) + n) % n] : P[Math.max(0, Math.min(n - 1, i))]), m = cerrada ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      o.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
    }
  }
  if (!cerrada) o.push(P[n - 1]);
  return o;
}
/** Bézier cuadrática muestreada */
function qb(p0, c, p1, n = 12) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]); } return o; }
/** tubo de ancho variable alrededor de una línea ya muestreada (W: anchos repartidos a lo largo) → polígono cerrado */
function tuboLinea(p, W) {
  const n = p.length, I = [], D = [];
  const wAt = (u) => { const x = u * (W.length - 1), i = Math.min(W.length - 2, Math.floor(x)), f = x - i; return W.length === 1 ? W[0] : W[i] * (1 - f) + W[i + 1] * f; };
  for (let i = 0; i < n; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const w = wAt(n > 1 ? i / (n - 1) : 0) / 2; I.push([p[i][0] - ty * w, p[i][1] + tx * w]); D.push([p[i][0] + ty * w, p[i][1] - tx * w]);
  }
  return [...I, ...D.reverse()];
}
/**
 * Un TROZO del tubo de `tuboLinea(p, W)`, con sus mismos bordes, para repintar encima el final de un tubo ya pintado (`trozo` y `orla` del
 * lápiz). Da dos contornos: `r`, el trozo desde la longitud dR de la línea hasta su final (lo que se rellena), y `t`, el mismo trozo desde
 * dT, ensanchado `mas` por cada lado y alargado `sigue` recto por su final (donde cabe su tinta; un dT negativo lo alarga también hacia
 * atrás). Si la línea se dobla junto al arranque más cerrada que el ancho del tubo, los cortes que vienen después (las secciones de lado a
 * lado) cruzan al del arranque por dentro de la curva y asomarían por detrás de él: cada uno se acorta hasta donde lo toca (y el del
 * arranque, hasta el primero que lo cruza), y el borde de dentro pasa por esos puntos. Los dos contornos los comparten: ahí, entre uno y
 * otro no queda sitio para la tinta, y la línea del pliegue nace afilada en el codo. Lejos del arranque el trozo es el tubo de siempre,
 * con sus mismas vueltas: si la línea hace un gancho junto a la muñeca, ahí no se toca nada (acortarlo dejaba una muesca en el puño).
 */
function trozoTubo(p, W, dR, dT, mas = 0, sigue = 0) {
  const n = p.length, I = [], D = [], LA = [0];
  const wAt = (u) => { const x = u * (W.length - 1), i = Math.min(W.length - 2, Math.floor(x)), f = x - i; return W.length === 1 ? W[0] : W[i] * (1 - f) + W[i + 1] * f; };
  for (let i = 0; i < n; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const w = wAt(n > 1 ? i / (n - 1) : 0) / 2; I.push([p[i][0] - ty * w, p[i][1] + tx * w]); D.push([p[i][0] + ty * w, p[i][1] - tx * w]);
    if (i) LA.push(LA[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  }
  const T = LA[n - 1], aR = lim(dR, 0, T), aT = lim(dT, 0, T), a0 = Math.min(aR, aT), a1 = Math.max(aR, aT);
  if (n < 2 || T - a1 < 0.5) return { r: null, t: null };
  // los cortes: los dos arranques y las muestras de la línea que quedan después; de cada uno, su punto del eje y sus dos extremos
  const C = [], m2 = (A, B, f) => [mix(A[0], B[0], f), mix(A[1], B[1], f)];
  const pon = (d) => { let i = 1; while (i < n - 1 && LA[i] < d) i++; const f = lim((d - LA[i - 1]) / ((LA[i] - LA[i - 1]) || 1)); C.push({ d, e: m2(p[i - 1], p[i], f), I: m2(I[i - 1], I[i], f), D: m2(D[i - 1], D[i], f) }); };
  pon(a0); if (a1 - a0 > 0.5) pon(a1);
  for (let i = 0; i < n - 1; i++) if (LA[i] > a0 + 0.5 && Math.abs(LA[i] - a1) > 0.5) C.push({ d: LA[i], e: p[i], I: I[i], D: D[i] });
  C.push({ d: T, e: p[n - 1], I: I[n - 1], D: D[n - 1] });
  C.sort((x, y) => x.d - y.d);
  const N = C.length, nC = a1 - a0 > 0.5 ? 2 : 1, R = { I: [], D: [] }, O = { I: [], D: [] };
  for (const k of ['I', 'D']) {
    // cada medio corte ancho (del eje a su extremo ensanchado): hasta dónde llega antes de cruzarse con el del arranque (o los del arranque,
    // si el relleno y la tinta arrancan en sitios distintos); solo cuentan los de cerca: tres veces el medio ancho
    const dir = C.map((c) => { const x = c[k][0] - c.e[0], y = c[k][1] - c.e[1], h = Math.hypot(x, y) || 1; return [x / h, y / h, h]; }), tope = dir.map((q) => q[2] + mas);
    const cerca = 3 * (dir[0][2] + mas);
    for (let i = 0; i < nC; i++) for (let j = i + 1; j < N && C[j].d - C[i].d <= cerca; j++) {
      const bx = dir[i][0], by = dir[i][1], dx = dir[j][0], dy = dir[j][1], ex = C[j].e[0] - C[i].e[0], ey = C[j].e[1] - C[i].e[1], den = bx * dy - by * dx;
      if (Math.abs(den) < 1e-9) continue;
      const u = (ex * dy - ey * dx) / den, v = (ex * by - ey * bx) / den;
      if (u > 0 && u < dir[i][2] + mas && v > 0 && v < dir[j][2] + mas) { if (u < tope[i]) tope[i] = u; if (v < tope[j]) tope[j] = v; }
    }
    // Del lado en que el arranque queda pisado (por dentro de la curva) el sitio de la tinta se abre poco a poco: de un corte al siguiente no
    // crece más que lo que le toca para coger su grosor a lo largo de dos veces y media ese grosor, y vuelve a empezar de cero en cada corte
    // acortado. Así la línea del pliegue nace afilada donde el antebrazo se despega del brazo, en vez de arrancar de golpe (en un brazo
    // doblado en horquilla los cortes acortados llegan lejos, y la línea arrancaba con todo su grosor a medio antebrazo).
    const pisado = dT >= dR && (tope[0] < dir[0][2] + mas - 1e-6 || (nC > 1 && tope[1] < dir[1][2] + mas - 1e-6)), rampa = 2.5 * mas || 1;
    let mA = 0, dA = aT;   // lo que se ensanchó el corte anterior, y dónde estaba
    for (let i = 0; i < N; i++) {
      const c = C[i], q = dir[i], en = (h) => [c.e[0] + q[0] * h, c.e[1] + q[1] * h], m = pisado ? Math.min(mas, mA + mas * Math.max(0, c.d - dA) / rampa) : mas;
      if (c.d >= aR - 1e-6) R[k].push(tope[i] < q[2] ? en(tope[i]) : c[k]);
      // (donde los dos contornos comparten punto, o donde al ancho aún no le toca ensanchar, este se mete 1,5 u por debajo del relleno: si sus
      //  bordes cayeran justo uno sobre otro quedaría entre los dos un hilo de tinta)
      if (c.d >= aT - 1e-6) {
        O[k].push(en(tope[i] < q[2] + Math.min(m, 1.5) ? Math.max(0, tope[i] - 1.5 * lim((q[2] + 1.5 - tope[i]) / 1.5)) : Math.min(tope[i], q[2] + (m < 1.5 ? 2 * m - 1.5 : m))));
        mA = Math.max(0, Math.min(m, tope[i] - q[2])); dA = c.d;
      }
    }
  }
  const recto = (q, r, largo, alFinal) => { const l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, ex = ((q[0] - r[0]) / l) * largo, ey = ((q[1] - r[1]) / l) * largo; for (const k of ['I', 'D']) { const S = O[k], z = S[alFinal ? S.length - 1 : 0], y = [z[0] + ex, z[1] + ey]; if (alFinal) S.push(y); else S.unshift(y); } };
  if (sigue > 0) recto(p[n - 1], p[n - 2], sigue, 1);
  if (dT < 0) recto(p[0], p[1], -dT, 0);
  return { r: [...R.I, ...R.D.reverse()], t: [...O.I, ...O.D.reverse()] };
}
/** largo de una línea muestreada */
const largoLinea = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
/** punto y dirección (unitaria) de una línea muestreada a la longitud d → [x, y, tx, ty] */
function enLinea(p, d) {
  let s = 0;
  for (let i = 1; i < p.length; i++) {
    const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (l > 1e-6 && (s + l >= d || i === p.length - 1)) { const f = lim((d - s) / l); return [mix(p[i - 1][0], p[i][0], f), mix(p[i - 1][1], p[i][1], f), (p[i][0] - p[i - 1][0]) / l, (p[i][1] - p[i - 1][1]) / l]; }
    s += l;
  }
  return [p[0][0], p[0][1], 1, 0];
}
/** ¿pasa algún lado de los polígonos `polis` por la franja que cruza la dirección (tx, ty) en el punto (x, y): de a0 a a1 a lo largo y ±B a lo ancho? */
function pisaFranja(polis, x, y, tx, ty, a0, a1, B) {
  for (const q of polis) {
    const n = q.length;
    for (let i = 0; i < n; i++) {
      const h = q[i], g = q[(i + 1) % n], ua = (h[0] - x) * tx + (h[1] - y) * ty, va = (g[0] - x) * tx + (g[1] - y) * ty;
      if ((ua < a0 && va < a0) || (ua > a1 && va > a1)) continue;
      const ub = (h[1] - y) * tx - (h[0] - x) * ty, vb = (g[1] - y) * tx - (g[0] - x) * ty;
      let b0 = ub, b1 = vb;
      if (Math.abs(va - ua) > 1e-9) { const k0 = lim((a0 - ua) / (va - ua)), k1 = lim((a1 - ua) / (va - ua)); b0 = mix(ub, vb, k0); b1 = mix(ub, vb, k1); }
      if (b0 * b1 <= 0 || Math.min(Math.abs(b0), Math.abs(b1)) <= B) return true;
    }
  }
  return false;
}
/** tubo por puntos de control (spline abierta) */
const tubo = (C, W, seg = 10) => tuboLinea(C.length > 2 ? CR(C, false, seg) : C, W);
/** polígono de esquinas redondeadas: vértices [x, y, r]; r = distancia de corte sobre cada lado (0 = esquina viva) */
function rpoly(P, n = 5) {
  const N = P.length, o = [];
  for (let i = 0; i < N; i++) {
    const a = P[(i + N - 1) % N], b = P[i], c = P[(i + 1) % N], r = b[2] || 0;
    if (!r) { o.push([b[0], b[1]]); continue; }
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, ra = Math.min(r, la * 0.5), rc = Math.min(r, lc * 0.5);
    const q = qb([b[0] + (a[0] - b[0]) * ra / la, b[1] + (a[1] - b[1]) * ra / la], [b[0], b[1]], [b[0] + (c[0] - b[0]) * rc / lc, b[1] + (c[1] - b[1]) * rc / lc], n);
    for (const p of q) o.push(p);
  }
  return o;
}
/** superelipse (n = 2 elipse; mayor = más cuadrada), ensanchada arriba con k, girada rot radianes */
function ovo(cx, cy, rx, ry, rot = 0, k = 0, n = 2, N = 36) {
  const o = [], c0 = Math.cos(rot), s0 = Math.sin(rot);
  for (let i = 0; i < N; i++) {
    const t = (i / N) * TAU, c = Math.cos(t), s = Math.sin(t);
    const x = rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * (1 - k * s), y = ry * Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
    o.push([cx + x * c0 - y * s0, cy + x * s0 + y * c0]);
  }
  return o;
}
/** dedo: cápsula con la base en B, hacia el ángulo ang (grados; 0 = arriba, + = derecha), largo y ancho; punta redonda (o en garra) */
function dedo(bx, by, ang, len, w, punta = 1, base = 0) {
  const a = ang * RAD, ux = Math.sin(a), uy = -Math.cos(a), nx = -Math.cos(a), ny = -Math.sin(a), h = w / 2, r = h * punta, r0 = h * base;
  return rpoly([[bx + nx * h, by + ny * h, r0], [bx + ux * len + nx * h * punta, by + uy * len + ny * h * punta, r], [bx + ux * len - nx * h * punta, by + uy * len - ny * h * punta, r], [bx - nx * h, by - ny * h, r0]]);
}
const giraPts = (pts, ang, ox = 0, oy = 0) => { const c = Math.cos(ang), s = Math.sin(ang); return pts.map((p) => [ox + p[0] * c - p[1] * s, oy + p[0] * s + p[1] * c]); };
/** recorta una línea muestreada entre las fracciones de longitud u0..u1 */
function tramo(p, u0, u1) {
  const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const T = L[L.length - 1] || 1, en = (d) => { let i = 1; while (i < p.length - 1 && L[i] < d) i++; const f = (d - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return [mix(p[i - 1][0], p[i][0], f), mix(p[i - 1][1], p[i][1], f)]; };
  const o = [en(u0 * T)]; for (let i = 0; i < p.length; i++) if (L[i] > u0 * T && L[i] < u1 * T) o.push(p[i]); o.push(en(u1 * T)); return o;
}
/** aplica una matriz afín de canvas [a,b,c,d,e,f] */
const ap = (M, x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];

// ---------------------------------------------------------------------------------------------------------------------
// El lápiz: relleno plano + tinta por fuera de cada forma, con temblor de mano. La tinta va DETRÁS de los rellenos de
// su grupo: varias formas del mismo grupo se funden en una sola silueta (brazo + mano, pelvis + piernas, pelo + flequillo).
// ---------------------------------------------------------------------------------------------------------------------
function crearLapiz(ctx, tinta, semilla, fase = 0, hierve = 0, simple = false, bn = false) {
  // blanco y negro (el dueño, 14-12-2026: «mejor no uses colores»): lo oscuro va a tinta y todo lo demás a papel blanco
  const sinColor = (c) => { const m = /^#([0-9a-f]{6})$/i.exec(c || ''); if (!m) return c; const n = parseInt(m[1], 16); return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255) < 60 ? tinta : '#ffffff'; };
  const r = azar(semilla * 31 + 7), F = [];
  for (let i = 0; i < 9; i++) {
    const lento = i < 3, vivo = i >= 6, k = lento ? r.entre(0.006, 0.016) : r.entre(0.045, 0.085), an = r.entre(0, TAU);
    const f = { kx: k * Math.cos(an), ky: k * Math.sin(an), p: r.entre(0, TAU) + (vivo ? fase * 2.1 * (i - 5) : 0), q: r.entre(0, TAU) + (vivo ? fase * 1.3 * (i - 4) : 0), a: (lento ? 2.1 : vivo ? 0.62 * hierve : 1) * (simple ? (lento ? 1.25 : 0.1) : 1) };   // el monigote: formas algo torcidas (a mano) pero línea sin temblor
    if (f.a > 0) F.push(f);
  }
  const nF = F.length;
  const campo = (x, y) => { let dx = 0, dy = 0; for (let i = 0; i < nF; i++) { const f = F[i], u = x * f.kx + y * f.ky; dx += Math.sin(u + f.p) * f.a; dy += Math.cos(u * 1.07 + f.q) * f.a; } return [x + dx, y + dy]; };
  /** remuestrea (tramos ≤ 14 u) y deforma */
  const prep = (pts) => {
    const o = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(d / 14));
      for (let k = 0; k < m; k++) o.push(campo(a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m));
    }
    return o;
  };
  /** contorno desplazado hacia fuera w (más grueso abajo y a la derecha, con algo de pulso) */
  const borde = (p, w) => {
    const n = p.length; let ar = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
    const sg = ar >= 0 ? 1 : -1, o = new Array(n), ph = p[0][0] * 0.013 + p[0][1] * 0.017;
    for (let i = 0; i < n; i++) {
      const a = p[(i + n - 1) % n], c = p[(i + 1) % n]; let tx = c[0] - a[0], ty = c[1] - a[1]; const l = Math.hypot(tx, ty);
      if (l < 1e-6) { o[i] = p[i]; continue; }
      tx /= l; ty /= l; const nx = ty * sg, ny = -tx * sg;
      const v = lim(1 + 0.24 * (0.83 * ny + 0.55 * nx) + 0.13 * Math.sin(i * 0.23 + ph) + 0.07 * Math.sin(i * 0.071 + ph * 1.7) + (simple ? 0.2 * Math.sin(i * 0.16 + ph * 5.3) : 0), simple ? 0.5 : 0.6, simple ? 1.6 : 1.5) * w;   // el lápiz aprieta más y menos, despacio: nada de borde dentado
      o[i] = [p[i][0] + nx * v, p[i][1] + ny * v];
    }
    return o;
  };
  const sub = (p) => { ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); ctx.closePath(); };
  const camino = (p) => { ctx.beginPath(); sub(p); };
  const pinta = (p, c) => { camino(p); ctx.fillStyle = bn ? sinColor(c) : c; ctx.fill(); };
  // dibujo simple (el dueño, 13-12-2026): el color va pálido y mal puesto, como a rotulador: papel blanco debajo y el color corrido dentro de la forma
  const palido = (c) => { const m = /^#([0-9a-f]{6})$/i.exec(c || ''); if (!m) return c; const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, l = 0.3 * r + 0.59 * g + 0.11 * b;
    if (l < 30 || l > 244) return c; const k = l < 90 ? 0.55 : 0.42; return '#' + [r, g, b].map((v) => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0')).join(''); };
  const relleno = !simple ? pinta : (p, c) => { const c2 = palido(c); if (c2 === c) { pinta(p, c); return; } pinta(p, '#ffffff'); ctx.save(); camino(p); ctx.clip(); pinta(p.map((q) => [q[0] - 7, q[1] + 6]), c2); ctx.restore(); };
  const L = {
    tinta, prep,
    /**
     * formas [{ p, c, w, t }] (p = puntos, c = color, w = grosor de tinta; 0 = sin tinta, t = color de tinta propio): primero toda la tinta,
     * luego los rellenos. Una forma puede ser, en vez de un contorno, un TROZO de otra ya pintada que se repinta encima (el antebrazo sobre
     * el brazo): `trozo` (sus puntos, de `trozoTubo`, en vez de `p`) y `orla: { de, en }` (su tinta es la del contorno `de` —la forma entera,
     * con su mismo pulso— y solo dentro del contorno `en`). Así el trozo no trae tinta nueva en el corte ni cambia el grosor del contorno.
     */
    grupo(formas) {
      const F2 = [];
      for (const f of formas) {
        if (!f) continue;
        const q = f.p && f.p.length > 2 ? prep(f.p) : null, trozo = f.trozo && f.trozo.length > 2 ? prep(f.trozo) : null;
        if (q || trozo) F2.push({ q: q || trozo, c: f.c, w: f.w, t: f.t, orla: trozo ? (f.orla && f.orla.en && f.orla.en.length > 2 ? { de: prep(f.orla.de), en: prep(f.orla.en) } : 0) : null });
      }
      for (const f of F2) if (f.w > 0) {
        if (f.orla) { ctx.save(); camino(f.orla.en); ctx.clip(); pinta(borde(f.orla.de, f.w), f.t || tinta); ctx.restore(); }
        else if (f.orla === null) pinta(borde(f.q, f.w), f.t || tinta);
      }
      // el monigote se dibuja como a lápiz: una segunda pasada fina que no cae justo encima de la primera (boceto). En un grupo de varias
      // formas va ANTES de los rellenos, para que no raye por dentro la silueta que forman entre todas (una sola línea)
      const boceto = () => { if (simple && ctx.stroke) for (const f of F2) if (f.w > 0 && f.orla === null && f.q.length > 5) {
        const q = f.q, n = q.length, a = f.w * 0.85, ph = q[0][0] * 0.011 + q[0][1] * 0.007;
        ctx.beginPath();
        for (let i = 0; i <= n; i++) { const p = q[i % n], x = p[0] + a * Math.sin(i * 0.17 + ph), y = p[1] + a * Math.cos(i * 0.13 + ph * 1.9); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.lineWidth = Math.max(1.2, f.w * 0.42); ctx.strokeStyle = bn ? sinColor(f.t || tinta) : f.t || tinta; ctx.globalAlpha = 0.75; ctx.lineJoin = 'round'; ctx.stroke(); ctx.globalAlpha = 1;
      } };
      for (const f of F2) if (f.c) relleno(f.q, f.c);   // sin segunda pasada de boceto (el dueño, 14-12-2026: «quítale las líneas de boceto»)
    },
    /** una forma suelta con su tinta */
    forma(p, c, w, t) { L.grupo([{ p, c, w, t }]); },
    /** relleno sin tinta */
    plano(p, c) { if (p && p.length > 2) relleno(prep(p), c); },
    /** trazo de tinta afinado: línea de control C y anchos W */
    trazo(C, W, c) { const p = tubo(C, W, 8); if (p.length > 2) pinta(prep(p), c || tinta); },
    /** aro de grosor w centrado en el contorno p (monturas, anillos) */
    aro(p, w, c) { if (!p || p.length < 3) return; const q = prep(p); ctx.beginPath(); sub(borde(q, w / 2)); sub(borde(q, -w / 2)); ctx.fillStyle = bn ? sinColor(c || tinta) : c || tinta; ctx.fill('evenodd'); },
    /** lo que pinte fn queda recortado dentro de la forma p */
    dentro(p, fn) { if (!p || p.length < 3) return; ctx.save(); camino(prep(p)); ctx.clip(); fn(); ctx.restore(); },
    /** lo que pinte fn queda recortado FUERA de la forma p y de su tinta (de grosor w) */
    fuera(p, w, fn) { if (!p || p.length < 3) { fn(); return; } const q = prep(p); ctx.save(); ctx.beginPath(); ctx.rect(-4000, -4000, 9000, 9000); sub(w > 0 ? borde(q, w) : q); ctx.clip('evenodd'); fn(); ctx.restore(); },
  };
  return L;
}
const circ = (x, y, r, n = 20) => ovo(x, y, r, r, 0, 0, 2, n);
/** recorta el polígono P por el semiplano f(p) >= 0 (Sutherland-Hodgman; exacto si P es convexo) */
function corta(P, f) {
  const o = [], n = P.length;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], fa = f(a), fb = f(b);
    if (fa >= 0) o.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return o;
}
/** ¿está el punto dentro del polígono? */
function dentroDe(P, x, y) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) c = !c; }
  return c;
}
/** ¿se pisan dos polígonos? (un vértice de uno dentro del otro, o dos lados que se cruzan) */
function seSolapan(P, Q) {
  let a0 = 1e9, a1 = 1e9, a2 = -1e9, a3 = -1e9, b0 = 1e9, b1 = 1e9, b2 = -1e9, b3 = -1e9;
  for (const p of P) { if (p[0] < a0) a0 = p[0]; if (p[0] > a2) a2 = p[0]; if (p[1] < a1) a1 = p[1]; if (p[1] > a3) a3 = p[1]; }
  for (const p of Q) { if (p[0] < b0) b0 = p[0]; if (p[0] > b2) b2 = p[0]; if (p[1] < b1) b1 = p[1]; if (p[1] > b3) b3 = p[1]; }
  if (a2 < b0 || b2 < a0 || a3 < b1 || b3 < a1) return false;
  for (const p of P) if (dentroDe(Q, p[0], p[1])) return true;
  for (const p of Q) if (dentroDe(P, p[0], p[1])) return true;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], ux = b[0] - a[0], uy = b[1] - a[1];
    for (let j = 0; j < Q.length; j++) {
      const c = Q[j], d = Q[(j + 1) % Q.length], vx = d[0] - c[0], vy = d[1] - c[1];
      if ((ux * (c[1] - a[1]) - uy * (c[0] - a[0])) * (ux * (d[1] - a[1]) - uy * (d[0] - a[0])) < 0 && (vx * (a[1] - c[1]) - vy * (a[0] - c[0])) * (vx * (b[1] - c[1]) - vy * (b[0] - c[0])) < 0) return true;
    }
  }
  return false;
}
/** el polígono p engordado w hacia fuera (para medir si algo lo pisa, no para pintarlo) */
function engorda(p, w) {
  const n = p.length; let ar = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
  const sg = ar >= 0 ? 1 : -1;
  return p.map((q, i) => { const a = p[(i + n - 1) % n], c = p[(i + 1) % n], tx = c[0] - a[0], ty = c[1] - a[1], l = Math.hypot(tx, ty) || 1; return [q[0] + (ty / l) * sg * w, q[1] - (tx / l) * sg * w]; });
}
/** cortes de un polígono con la horizontal y → sus x, ordenadas */
function xsEn(P, y) {
  const o = [];
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] <= y) !== (b[1] <= y)) o.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); }
  return o.sort((p, q) => p - q);
}

// ---------------------------------------------------------------------------------------------------------------------
// Tablas: expresiones, poses, manos, visemas
// ---------------------------------------------------------------------------------------------------------------------
// Expresión = cejas + párpados + pupila + boca:
//   ca  giro de las cejas en grados (+ = enfado: el extremo de la nariz baja; - = pena)     cy  cejas arriba (+) en alturas de ojo
//   cd  una ceja más alta que la otra (+ = la del ojo lejano)                             ab  tamaño del ojo
//   ps  párpado de arriba 0..1      pi  párpado de abajo 0..1      pa  caída del párpado en grados (+ = enfado)     pu  tamaño de la pupila
//   ojo ojos cerrados o especiales: 'feliz' (^), 'dormido' (‿), 'prieto' (> <), 'espiral', 'guino'
//   bf  forma de la boca: 'linea', 'abierta', 'o', 'dientes', 'onda'      bw ancho      bc curva (+ sonrisa, - pena)      bo cuánto se abre
//   bs  boca torcida (+ = sube la comisura del lado al que mira)      dt / db dientes de arriba / abajo      lg lengua (2 = fuera)
//   LOS DIENTES (el dueño, 08-12-2026: «esa boca abierta con dientes alrededor de la boca se ve mal, quítale los dientes; la de los dientes
//   apretados juntos, esa sí está bien»): una boca ABIERTA no lleva dientes alrededor. Ni las dos filas a la vez («esa boca con dientes arriba
//   y abajo déjala sin dientes», el dueño, 08-12-2026; dt y db juntos no pintan nada) ni los colmillos o la sierra de un monstruo, que solo
//   le asoman con la boca cerrada y callado (mientras tiene la palabra, `hablando`, tampoco con la boca cerrada: aparecerían y
//   desaparecerían entre palabra y palabra). Se quedan la boca de dientes apretados (bf 'dientes') y la fila de ARRIBA, sola: la de la risa
//   y la de quien habla con la boca abierta, también con la boca apenas abierta de la I y la S («mejor que se les vean los dientes
//   superiores nomás», el dueño, 08-12-2026; unas horas fueron sin ninguno).
//   sd  sin dientes: con esa expresión no se enseña NINGUNO, ni callado ni hablando. La llevan el grito, el pánico y el llanto («en grito,
//   pánico y llorar que no muestre dientes», el dueño, 08-12-2026).
//   habla: el gesto de la boca al hablar ('n' neutro, 'f' feliz, 't' triste, 'e' enfadado)
// Y el CUERPO, que también actúa (la cara sola no hace un dibujo animado): cada expresión trae su actitud.
//   inc  se echa hacia delante (+) o hacia atrás (-), en grados        hom  sube (+) o deja caer (-) los hombros, en largos de torso
//   est  se estira (+) o se encoge (-) de la cadera para arriba         braz los brazos caídos se abren (+) o se pegan al cuerpo (-)
//   cabx la cabeza se adelanta (+) o se retira (-), en medias cabezas   tiem tiembla (0..1)      bota  bota al reír o al llorar (0..1,5)
//   rubor colorete en las mejillas          fuerza  lo fuerte que es el gesto (0..1): lo que se encoge y se estira al cambiar a él
const X0 = { ca: 0, cy: 0, cd: 0, ab: 1, ps: 0, pi: 0, pa: 0, pu: 1, ojo: null, bf: 'linea', bw: 1, bc: 0.22, bo: 0, bs: 0, dt: 0, db: 0, sd: 0, lg: 0, ladeo: 0, baja: 0, mira: null, lagrimas: 0, sudor: 0, mareo: 0, brillo: 0, respira: 0, habla: 'n',
  inc: 0, hom: 0, est: 0, braz: 0, cabx: 0, tiem: 0, bota: 0, rubor: 0, fuerza: 0.4 };
const ex = (o) => Object.freeze(Object.assign({}, X0, o));
const MICRO_CARA = ['ca', 'cy', 'cd', 'ab', 'ps', 'pi', 'pa', 'pu', 'bc', 'bs', 'bw'];   // lo que un microgesto puede mover: cejas, párpados, pupila y comisuras
const EXPR = {
  neutro: ex({ fuerza: 0.2 }),
  contento: ex({ cy: 0.14, pi: 0.16, bc: 0.8, bw: 1.15, habla: 'f', inc: -1.5, est: 0.015 }),
  risa: ex({ cy: 0.22, ojo: 'feliz', bf: 'abierta', bo: 0.8, bc: 1, bw: 1.25, dt: 1, lg: 1, habla: 'f', ladeo: -3, inc: -5, est: 0.03, hom: 0.05, bota: 1, fuerza: 0.8 }),
  sorpresa: ex({ cy: 0.55, ab: 1.14, pu: 0.66, bf: 'o', bo: 0.75, bw: 0.55, inc: -6, est: 0.05, hom: 0.1, braz: 0.6, fuerza: 1 }),
  miedo: ex({ ca: -20, cy: 0.4, ab: 1.15, pu: 0.5, bf: 'dientes', bo: 0.5, bc: -0.5, bw: 1.05, habla: 't', inc: -8, est: 0.02, hom: 0.14, braz: 0.3, tiem: 1, fuerza: 1 }),
  enfado: ex({ ca: 26, cy: -0.24, ps: 0.24, pa: 20, bc: -0.75, bw: 0.95, habla: 'e', ladeo: 2, inc: 6, hom: 0.1, est: -0.01, cabx: 0.08, braz: 0.25, fuerza: 0.9 }),
  triste: ex({ ca: -24, cy: 0.04, ps: 0.3, pa: -16, bc: -0.8, bw: 0.8, baja: 0.04, mira: [0, 0.45], habla: 't', ladeo: -4, inc: 5, hom: -0.08, est: -0.045, cabx: 0.05, braz: -0.5, fuerza: 0.6 }),
  pensativo: ex({ ca: -4, cy: 0.18, cd: 0.4, bc: 0, bw: 0.55, bs: 0.6, mira: [0.5, -0.75], ladeo: -4, inc: -1 }),
  sospecha: ex({ ca: 10, cy: -0.26, cd: 0.3, ps: 0.48, pi: 0.3, bc: -0.1, bw: 0.65, bs: -0.4, mira: [0.9, 0], habla: 'e', inc: 4, cabx: 0.07, fuerza: 0.5 }),
  dormido: ex({ cy: -0.08, ojo: 'dormido', bf: 'o', bo: 0.35, bw: 0.3, ladeo: -8, baja: 0.04, respira: 1, inc: 3, est: -0.03, hom: -0.06, fuerza: 0.3 }),
  guino: ex({ cy: 0.16, ojo: 'guino', bc: 0.85, bw: 1.1, bs: 0.3, habla: 'f', ladeo: 4, inc: -2, fuerza: 0.5 }),
  pillo: ex({ ca: 12, cd: 0.45, ps: 0.3, pa: 8, bc: 0.7, bs: 0.9, mira: [0.5, 0], habla: 'f', inc: 3, hom: 0.04, fuerza: 0.5 }),
  llorando: ex({ ca: -28, cy: 0.12, ojo: 'prieto', bf: 'abierta', bo: 0.75, bc: -0.9, sd: 1, lg: 1, lagrimas: 1, baja: 0.02, habla: 't', inc: 6, est: -0.03, hom: 0.06, bota: 0.6, fuerza: 0.9 }),
  mareado: ex({ ca: -8, cy: 0.1, cd: -0.3, ojo: 'espiral', bf: 'onda', bw: 0.9, mareo: 1, habla: 't', est: -0.02, fuerza: 0.6 }),
  serio: ex({ ca: 6, cy: -0.14, ps: 0.16, bc: 0, bw: 0.8, habla: 'e', fuerza: 0.3 }),
  grito: ex({ ca: 22, cy: 0.02, ab: 1.1, pu: 0.7, ps: 0.1, pa: 14, bf: 'abierta', bo: 1.1, bc: -0.35, bw: 1.25, sd: 1, lg: 1, habla: 'e', inc: 8, est: 0.05, hom: 0.12, cabx: 0.1, braz: 0.5, fuerza: 1 }),
  asco: ex({ ca: 14, cy: -0.1, cd: 0.3, ps: 0.38, pi: 0.3, bf: 'onda', bw: 0.85, bc: -0.5, lg: 2, habla: 't', ladeo: -3, inc: -6, hom: 0.06, cabx: -0.06, fuerza: 0.7 }),
  dolor: ex({ ca: -16, cy: -0.02, ojo: 'prieto', bf: 'dientes', bo: 0.5, bc: -0.3, bw: 1.1, habla: 't', inc: 7, est: -0.04, hom: 0.12, fuerza: 0.9 }),
  aburrido: ex({ cy: -0.2, ps: 0.52, bc: -0.15, bw: 0.7, mira: [0, 0.2], ladeo: -6, inc: 3, est: -0.04, hom: -0.08, braz: -0.4, fuerza: 0.3 }),
  orgulloso: ex({ cy: 0.28, ojo: 'dormido', bc: 0.8, bw: 0.9, bs: 0.35, habla: 'f', ladeo: 5, baja: -0.03, inc: -5, est: 0.035, hom: 0.03, fuerza: 0.5 }),
  nervioso: ex({ ca: -18, cy: 0.3, ab: 1.06, pu: 0.6, bf: 'dientes', bo: 0.42, bc: 0.4, bw: 1.15, sudor: 1, habla: 't', hom: 0.1, braz: -0.2, tiem: 0.7, fuerza: 0.6 }),
  codicia: ex({ ca: 10, cy: 0.3, ab: 1.1, pu: 1.3, brillo: 1, bf: 'abierta', bo: 0.5, bc: 1, bw: 1.3, dt: 1, lg: 1, habla: 'f', inc: 6, est: 0.02, cabx: 0.08, fuerza: 0.8 }),
  // las extremas (2026-12-07): para los remates, los sustos y las broncas
  panico: ex({ ca: -26, cy: 0.62, ab: 1.3, pu: 0.34, bf: 'abierta', bo: 1.2, bc: -0.6, bw: 1.15, sd: 1, lg: 1, sudor: 1, habla: 't', inc: -9, est: 0.06, hom: 0.16, braz: 0.7, tiem: 1, fuerza: 1 }),
  rabia: ex({ ca: 34, cy: -0.3, ab: 1.1, pu: 0.5, ps: 0.2, pa: 26, bf: 'dientes', bo: 0.7, bc: -0.7, bw: 1.3, habla: 'e', ladeo: 3, inc: 9, hom: 0.14, cabx: 0.12, braz: 0.3, tiem: 0.6, fuerza: 1 }),
  asombro: ex({ cy: 0.7, ab: 1.26, pu: 0.5, bf: 'o', bo: 1.15, bw: 0.7, inc: -5, est: 0.05, hom: 0.08, fuerza: 1 }),
  carcajada: ex({ cy: 0.3, ojo: 'prieto', bf: 'abierta', bo: 1.2, bc: 1, bw: 1.4, dt: 1, lg: 1, habla: 'f', ladeo: -5, inc: -9, est: 0.04, hom: 0.06, bota: 1.4, fuerza: 1 }),
  ojitos: ex({ ca: -14, cy: 0.3, ab: 1.2, pu: 1.5, brillo: 1, bc: 0.5, bw: 0.6, habla: 'f', ladeo: -6, inc: 2, hom: 0.06, braz: -0.5, fuerza: 0.7 }),
  ko: ex({ cy: -0.05, ojo: 'aspa', bf: 'onda', bw: 0.9, lg: 2, ladeo: -10, baja: 0.05, inc: 4, est: -0.05, hom: -0.1, braz: -0.3, habla: 't', fuerza: 0.8 }),
  desprecio: ex({ ca: 8, cy: 0.1, cd: 0.6, ps: 0.5, pi: 0.1, bc: -0.4, bw: 0.6, bs: -0.8, mira: [-0.6, 0.2], habla: 'e', ladeo: 6, inc: -4, est: 0.01, fuerza: 0.5 }),
  verguenza: ex({ ca: -16, cy: 0.1, ps: 0.2, bf: 'onda', bc: 0.3, bw: 0.5, mira: [-0.5, 0.5], rubor: 1, habla: 't', ladeo: -7, baja: 0.03, inc: 3, hom: 0.12, est: -0.03, braz: -0.6, fuerza: 0.6 }),
};
export const EXPRESIONES_DIBU = Object.freeze(Object.keys(EXPR));
/** las expresiones que se mueven solas (tiemblan, botan, lloran, sudan, respiran): el motor les pasa el tiempo */
export const EXPRESIONES_CON_TIEMPO = Object.freeze(Object.keys(EXPR).filter((k) => { const x = EXPR[k]; return !!(x.tiem || x.bota || x.mareo || x.lagrimas || x.sudor || x.respira || x.ojo === 'espiral'); }));
/** lo fuerte que es cada expresión (0..1): el motor lo usa para el «take» (se encoge y se estira) al cambiar a ella */
export const FUERZA_EXPRESION = Object.freeze(Object.fromEntries(Object.entries(EXPR).map(([k, v]) => [k, v.fuerza])));

// Poses: las del motor, con sus mismos números (mano [x, y] y codo [x, y] respecto al hombro, en largos de brazo; x + = hacia
// fuera; con abs, x + = hacia donde mira). Aquí además: `mano` (forma de la mano por defecto), `gm` (giro de la muñeca,
// grados: + = dedos hacia arriba), `cab` (la mano va a un punto de la CABEZA, en medias cabezas: llega aunque el brazo sea corto), `cin` (va a la cintura)
// y `dorso` (true: se ve el dorso de la mano; false: la palma; sin él lo decide la dirección del antebrazo, ver `resolver` en `armar`).
// `arma` ('espalda' | 'cinto'): la mano va a la empuñadura del arma que lleva guardada ahí, si la lleva (ver `sitioArma`).
const br = (mx, my, cx, cy, capa, extra) => Object.assign({ mx, my, cx, cy, capa, abs: false, cuelga: 0, bal: 0, sube: 0, obj: 10, mov: null, mano: 'relajada', gm: 0, cab: null, cin: false, dorso: null, codoBajo: false, arma: null }, extra);
const B_ABAJO = br(0.12, 0.97, 0.13, 0.48, LADO, { cuelga: 1, bal: 1, obj: 8 });
const B_ABAJO_OBJ = br(0.36, 0.88, 0.28, 0.42, LADO, { cuelga: 1, bal: 0.4, obj: 4 });
// Con el brazo caído, lo corto que se empuña (una espada, una daga, un cuchillo, un martillo, un hacha, una maza, un bate…) no se sostiene
// tieso hacia arriba: la muñeca no da para eso («la espada no puede mantenerse erguida hacia arriba», el dueño, 08-12-2026). Se lleva baja,
// con la punta hacia el suelo y hacia fuera. Lo `firme` (lo que se apoya en el suelo o tiene que ir derecho: una lanza, un báculo, una
// escoba, una bandera, una antorcha, un cetro, una sartén) sigue como estaba, con B_ABAJO_OBJ.
const B_ABAJO_PUNTA = br(0.22, 0.94, 0.19, 0.46, LADO, { cuelga: 1, bal: 0.6, obj: 128 });
const B_SENALAR_OBJ = br(0.6, -0.06, 0.28, 0.14, LADO, { obj: 80 });
// La mano CERCANA tendida ella sola (ofrecer con una mano): sale del hombro de atrás, así que va casi estirada para asomar por delante del
// cuerpo; con las dos (`ofrecer_dos`, lo grande) se queda más recogida, junto a la otra.
const B_OFRECE_CERCA = br(1.02, 0.26, 0.52, 0.22, FRENTE, { abs: true, obj: 20, mano: 'plana', dorso: true });
const POSE = {
  abajo: { ambos: B_ABAJO },
  // el brazo hacia la CÁMARA (estilo simple, 18-12-2026): visto de frente casi no tiene largo, un muñón en el hombro; encima va la mano de foto (`manoFoto`)
  al_frente: { actor: br(0.1, 0.2, 0.06, 0.1, FRENTE, { mano: 'puno' }), otro: B_ABAJO },
  jarras: { ambos: br(0.12, 0.6, 0.48, 0.24, LADO, { obj: 30, mano: 'puno', cin: true }) },
  senalar: { actor: br(0.97, -0.1, 0.5, -0.02, LADO, { obj: 80, mano: 'senala' }), otro: B_ABAJO, haciaMirada: true },
  arriba: { ambos: br(0.5, -0.86, 0.34, -0.38, LADO, { obj: 4, mano: 'abierta' }) },
  sostener: { actor: br(0.5, 0.16, 0.14, 0.46, FRENTE, { obj: 12, mano: 'agarra' }), otro: B_ABAJO },
  // USAR lo que se lleva: a la boca (el megáfono al hablar, beber, morder) o al ojo (el catalejo). COMER: con el objeto delante en una mano,
  // la otra va del objeto a la boca y vuelve (`comer_coge` es el extremo de abajo; reparto.js alterna entre las dos).
  usar: { actor: br(-0.1, -0.2, 0.3, 0.3, CARA, { mano: 'agarra', cab: [0.42, 0.06, 'boca'] }), otro: B_ABAJO },
  usar_ojo: { actor: br(-0.1, -0.2, 0.3, 0.3, CARA, { mano: 'agarra', cab: [0.5, 0.02, 'ojos'] }), otro: B_ABAJO },
  comer: { actor: br(-0.1, -0.2, 0.3, 0.3, CARA, { mano: 'puno', cab: [0.1, 0.05, 'boca'] }), otro: br(0.1, 0.44, 0.3, 0.34, FRENTE, { obj: 8, mano: 'agarra' }), comer: true },
  comer_coge: { actor: br(-0.42, 0.34, 0.06, 0.46, FRENTE, { mano: 'puno' }), otro: br(0.1, 0.44, 0.3, 0.34, FRENTE, { obj: 8, mano: 'agarra' }), comer: true },
  // Al teclear y al ofrecer, los dos antebrazos van hacia delante (hacia donde mira) y la mano CERCANA enseñaba el pulgar por debajo, al revés
  // que la lejana: con `dorso: true` queda por arriba, como el de la otra («esos pulgares deberían ir arriba», el dueño, 08-12-2026).
  teclear: { d: br(0.5, 0.44, 0.1, 0.48, FRENTE, { abs: true, mov: 'teclas', mano: 'plana' }), i: br(0.8, 0.46, 0.4, 0.42, FRENTE, { abs: true, mov: 'teclas', mano: 'plana', dorso: true }) },
  empujar: { d: br(0.95, 0.04, 0.48, 0.1, LADO, { abs: true, obj: 75, mano: 'abierta', gm: 65 }), i: br(1.02, 0.1, 0.5, 0.18, FRENTE, { abs: true, obj: 75, mano: 'abierta', gm: 65 }) },
  cruzados: { d: br(-0.5, 0.3, 0.04, 0.42, FRENTE, { mano: 'puno', dorso: true }), i: br(-0.5, 0.37, 0.04, 0.46, FRENTE, { mano: 'puno', dorso: true }) },
  saludar: { actor: br(0.6, -0.66, 0.44, 0.02, LADO, { mov: 'saludo', obj: 6, mano: 'abierta' }), otro: B_ABAJO },
  pensar: { actor: br(-0.1, -0.1, 0.26, 0.36, CARA, { obj: 20, mano: 'puno', cab: [0.42, 0.98], dorso: true, codoBajo: true }), otro: br(-0.66, 0.42, -0.02, 0.5, FRENTE, { mano: 'puno', dorso: true }) },
  encoger: { ambos: br(0.66, 0.26, 0.3, 0.4, LADO, { sube: 14, obj: 0, mano: 'abierta', gm: 25 }) },
  taparse: { ambos: br(-0.11, -0.58, 0.34, -0.02, CARA, { mano: 'plana', cab: [0.34, 0.02, 'ojos'] }) },
  celebrar: { ambos: br(0.62, -0.8, 0.42, -0.28, LADO, { mov: 'festejo', obj: -4, mano: 'puno' }) },
  atras: { ambos: br(-0.16, 0.66, 0.26, 0.38, DETRAS) },
  // ofrecer: tiende UNA mano, la de `mano` (la que lleva el objeto, o la que lo va a coger), y el otro brazo cuelga. Las dos solo con algo
  // grande («no necesitan usar ambas manos para pasar objetos a menos que sean grandes», el dueño, 08-12-2026): lo decide `brazosDe` con
  // lo que lleva (ver `aDosManos`). `ofrecer_dos` las tiende siempre (para recibir algo grande, o pedir con las dos).
  ofrecer: { d: br(0.66, 0.3, 0.22, 0.44, FRENTE, { abs: true, obj: 20, mano: 'plana' }), i: br(0.92, 0.36, 0.46, 0.4, FRENTE, { abs: true, obj: 20, mano: 'plana', dorso: true }) },
  ofrecer_dos: { d: br(0.66, 0.3, 0.22, 0.44, FRENTE, { abs: true, obj: 20, mano: 'plana' }), i: br(0.92, 0.36, 0.46, 0.4, FRENTE, { abs: true, obj: 20, mano: 'plana', dorso: true }) },
  llamar: { actor: br(0.27, -0.56, 0.5, 0.02, CARA, { obj: -8, mano: 'plana', cab: [0.7, 0.02, 'boca'] }), otro: B_ABAJO },
  frotar: { ambos: br(-0.25, 0.36, 0.14, 0.44, FRENTE, { mov: 'frote', mano: 'puno', dorso: true }) },
  rascar: { actor: br(0.27, -0.84, 0.52, -0.3, CARA, { mov: 'rasca', mano: 'garra', cab: [0.62, -0.86] }), otro: B_ABAJO },
  alto: { actor: br(0.86, -0.26, 0.46, 0.06, LADO, { obj: 0, mano: 'abierta', gm: 62 }), otro: B_ABAJO },
  abrir: { ambos: br(0.92, 0.08, 0.46, 0.1, LADO, { obj: 30, mano: 'abierta' }) },
  // las de comedia (2026-12-07, solo del generador): el susto, el ruego, la mano en la frente, las manos en la cabeza, el puño en alto y el apocado
  susto: { ambos: br(0.5, -0.16, 0.52, 0.3, LADO, { sube: 12, obj: 0, mano: 'abierta', gm: 48 }) },
  suplicar: { ambos: br(-0.2, 0.04, 0.3, 0.42, FRENTE, { mano: 'plana', gm: 62 }) },
  facepalm: { actor: br(0.05, -0.5, 0.44, 0.02, CARA, { mano: 'plana', cab: [0.12, -0.22, 'ojos'] }), otro: B_ABAJO },
  desesperar: { ambos: br(0.2, -0.82, 0.56, -0.26, CARA, { mov: 'rasca', mano: 'garra', cab: [0.6, -0.74] }) },
  puno: { actor: br(0.52, -0.74, 0.5, -0.12, LADO, { mov: 'festejo', obj: 0, mano: 'puno' }), otro: br(0.12, 0.6, 0.48, 0.24, LADO, { obj: 30, mano: 'puno', cin: true }) },
  timido: { ambos: br(-0.2, 0.66, 0.12, 0.42, FRENTE, { sube: 8, mov: 'frote', mano: 'puno' }) },
  // Echar mano al arma guardada («haz que las armas las puedan equipar y desequipar para usarlas», el dueño, 08-12-2026): la mano de `mano`
  // va a su empuñadura —por encima del hombro, o al cinto— y el otro brazo cuelga. Son el gesto de sacarla y de guardarla (el motor pasa
  // por ellas con `saca` y `guarda`) y valen sueltas: la mano en el pomo, sin sacarla. Sin arma guardada, la mano va al mismo sitio.
  // A la espalda el brazo va por DETRÁS del cuerpo: la mano se mete tras el hombro, y lo que saca sale de ahí detrás.
  a_la_espalda: { actor: br(0.2, -0.26, 0.56, -0.12, DETRAS, { arma: 'espalda', mano: 'puno', obj: 200 }), otro: B_ABAJO },
  al_cinto: { actor: br(-0.52, 0.6, 0.16, 0.44, FRENTE, { arma: 'cinto', mano: 'puno', obj: 200, dorso: true }), otro: B_ABAJO },
};
export const POSES_DIBU = Object.freeze(Object.keys(POSE));
const MANOS = { relajada: 1, abierta: 1, puno: 1, senala: 1, paz: 1, pulgar: 1, plana: 1, garra: 1, agarra: 1, ok: 1 };
export const MANOS_DIBU = Object.freeze(Object.keys(MANOS));

// Visemas: forma de la boca al hablar. w = ancho, d = cuánto abre, o = redonda, dt/db = dientes, lg = lengua
// La I y la S (la boca casi cerrada de casi todas las consonantes) llevan SOLO la fila de arriba, como las demás: antes llevaban las dos, una
// arriba y otra abajo con la boca entreabierta («esa boca con dientes arriba y abajo déjala sin dientes», el dueño, 08-12-2026), y sin
// ninguna tampoco: «mejor que se les vean los dientes superiores nomás» (el mismo día). Ningún visema lleva dt y db a la vez.
const VIS = {
  A: { w: 0.95, d: 1, dt: 1, lg: 1 }, E: { w: 1.1, d: 0.58, dt: 1 }, I: { w: 1.16, d: 0.36, dt: 1 }, O: { w: 0.62, d: 0.86, o: 1 }, U: { w: 0.42, d: 0.52, o: 1 },
  M: { w: 0.92, d: 0 }, F: { w: 0.86, d: 0.26, dt: 1 }, L: { w: 0.9, d: 0.55, dt: 1, lg: 1 }, S: { w: 1, d: 0.3, dt: 1 },
};
const LETRA = {
  a: 'A', e: 'E', i: 'I', o: 'O', u: 'U', y: 'I', w: 'U', m: 'M', b: 'M', p: 'M', f: 'F', v: 'F', l: 'L', s: 'S', z: 'S', c: 'S', x: 'S', j: 'S', g: 'S', k: 'S', q: 'S', t: 'S', d: 'S', n: 'S', r: 'S',
  а: 'A', я: 'A', е: 'E', э: 'E', ё: 'O', и: 'I', ы: 'I', й: 'I', о: 'O', у: 'U', ю: 'U', м: 'M', б: 'M', п: 'M', ф: 'F', в: 'F', л: 'L', с: 'S', з: 'S', т: 'S', д: 'S', н: 'S', р: 'S', к: 'S', г: 'S', х: 'S', ш: 'S', ж: 'S', ч: 'S', ц: 'S', щ: 'S',
  α: 'A', ε: 'E', η: 'I', ι: 'I', υ: 'I', ο: 'O', ω: 'O', μ: 'M', β: 'F', π: 'M', φ: 'F', λ: 'L', σ: 'S', ς: 'S', τ: 'S', δ: 'S', ν: 'S', ρ: 'S', κ: 'S', γ: 'S', χ: 'S', θ: 'S', ζ: 'S', ξ: 'S', ψ: 'M',
};
/**
 * La forma de la boca de una palabra en la fracción k (0..1) de su duración: 'A', 'E', 'I', 'O', 'U', 'M', 'F', 'L', 'S'.
 * null si la palabra no tiene letras que sepamos leer (otros alfabetos): entonces la boca abre y cierra como siempre.
 */
export function visemaDe(texto, k) {
  const t = String(texto ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''), v = [];
  for (const ch of t) { const f = LETRA[ch]; if (f && f !== v[v.length - 1]) v.push(f); }
  if (!v.length) return null;
  return v[Math.min(v.length - 1, Math.max(0, Math.floor(lim(num(k, 0)) * v.length)))];
}

// ---------------------------------------------------------------------------------------------------------------------
// Estado y esqueleto (lo comparten dibujarDibu y anclasDibu; humanos y monstruos)
// ---------------------------------------------------------------------------------------------------------------------
function artic(v, claves) {
  if (!v || typeof v !== 'object') return null;
  const r = {}; let alguno = false;
  for (const k of claves) { r[k] = lim(num(v[k], 0), -180, 180); if (typeof v[k] === 'number') alguno = true; }
  r.mezcla = lim(num(v.mezcla, 1));
  if (typeof v.dorso === 'boolean') r.dorso = v.dorso;   // (Padel Family) fija qué cara de la mano se ve, para que el pulgar no cambie de lado al moverse
  return alguno ? r : null;
}
const OTRO_NOMBRE = { neutral: 'neutro', feliz: 'contento', alegre: 'contento', enfadado: 'enfado', furioso: 'enfado', asustado: 'miedo', sorprendido: 'sorpresa', riendo: 'risa', llora: 'llorando', gritando: 'grito', guino: 'guino', dormida: 'dormido', aburrida: 'aburrido' };
function leerEstado(e) {
  e = e || {};
  const m = Array.isArray(e.mira) ? e.mira : [0, 0], paso = num(e.paso, 0), ob = objetoDe(e.objeto, e.colorObjeto), ar = objetoDe(e.arma);
  return {
    expresion: elegir(OTRO_NOMBRE[clave(e.expresion)] || e.expresion, EXPR, 'neutro'),
    boca: lim(num(e.boca, 0)), visema: typeof e.visema === 'string' && VIS[e.visema] ? e.visema : null,
    parpadeo: lim(num(e.parpadeo, 0)), micro: e.micro && typeof e.micro === 'object' ? e.micro : null,   // micro: el microgesto del momento (lo que se suma a la expresión)
    mx: lim(num(m[0], 0), -1, 1), my: lim(num(m[1], 0), -1, 1), camara: !!e.camara,
    pose: elegir(e.pose, POSE, 'abajo'), poseDe: e.poseDe ? elegir(e.poseDe, POSE, null) : null, poseK: lim(num(e.poseK, 1), -0.25, 1.3),
    t: num(e.t, 0), anda: lim(num(e.anda, 0)), paso: paso - Math.floor(paso), agachado: lim(num(e.agachado, 0)),
    sentado: lim(num(e.sentado === true ? 1 : e.sentado, 0)), enfasis: lim(num(e.enfasis, 0)), ladeo: lim(num(e.ladeo, 0), -25, 25),
    inclinacion: lim(num(e.inclinacion, 0), -30, 30), espaldas: !!e.espaldas,
    manoFoto: e.manoFoto ? (typeof e.manoFoto === 'object' ? e.manoFoto : { imagen: String(e.manoFoto) }) : null, tMano: num(e.tMano, 0),   // la mano de foto del estilo simple (ver pintaManoFoto)
    objetoFoto: e.objetoFoto ? (typeof e.objetoFoto === 'object' ? e.objetoFoto : { imagen: String(e.objetoFoto) }) : null,   // el objeto de foto en la mano (un recorte cargado con cargarRecortes)
    mastica: lim(num(e.mastica, 0), -1, 1), vaiven: lim(num(e.vaiven, 0), -40, 40), suelto: e.suelto && typeof e.suelto === 'object' ? e.suelto : null,
    objeto: ob ? ob.nombre : null, objO: ob, espejo: !!e.espejo, conObjeto: !!e.conObjeto, mano: clave(e.mano) === 'izq' ? 0 : 1,   // objO: el objeto con sus retoques (color, tamaño, rótulo); espejo: la tarjeta está volteada (lo escrito se pinta al revés para leerse bien)
    arma: ar ? ar.nombre : null, armaO: ar, armaEn: ar ? lugarArma(ar.nombre, e.arma && typeof e.arma === 'object' ? e.arma.donde : null) : null,   // el arma que lleva encima (guardada, si no es lo que tiene en la mano)
    manos: [elegir(e.manoIzq, MANOS, null), elegir(e.manoDer, MANOS, null)],
    arts: [artic(e.brazoIzq, ['hombro', 'codo']), artic(e.brazoDer, ['hombro', 'codo'])],
    pierts: [artic(e.piernaIzq, ['cadera', 'rodilla']), artic(e.piernaDer, ['cadera', 'rodilla'])],
    hervor: Math.floor(num(e.hervor, 0)), cabeceo: lim(num(e.cabeceo, 0), -1, 1), hablando: !!e.hablando,
    collar: typeof e.collar === 'string' && ES_COLOR.test(e.collar) ? e.collar : null, brilloCollar: lim(num(e.brilloCollar, 0)), collarRajado: !!e.collarRajado,
  };
}
/**
 * ¿Le cabe en el lienzo, tendido hacia fuera, lo que empuña con el brazo caído? A un monstruo ancho de brazos cortos no: la mano le queda
 * pegada al borde y al suelo, y lo que empuña no le cabe tendido. Ese lo lleva derecho, como siempre, salvo la espada, que baja de otra
 * manera (ver `bajoCorto`). Se decide con el cuerpo en reposo (hombro, largo del brazo y tamaño del objeto), no con la mano de este
 * fotograma: así no cambia de un paso a otro.
 */
function cabeBajo(A, E) {
  const O = OBJ[E.objeto], s = E.mano ? 1 : -1, L = A.brazoL, e = E.objeto === 'espada' ? A.encajeL : A.encaje, largo = puntaDe(E.objeto, O) * escalaObjeto(A, O, E.objO.tam);
  const x = CX + (A.tipo === 'monstruo' ? A.cabX : 0) + s * (A.xHom + 0.22 * L), y = A.yHom + 0.94 * L;
  const sitio = s > 0 ? CX + (ANCHO - CX) / e - 28 - x : x - (CX - CX / e) - 28;
  const baja = Math.min(Math.sin(38 * RAD), lim((SUELO - 10 - y) / largo));   // cuánto puede bajar la punta: el seno del ángulo bajo la horizontal
  return sitio >= 0.7 * largo * Math.sqrt(1 - baja * baja);
}
/**
 * La espada, cuando no cabe tendida (`cabeBajo`): tampoco se queda derecha («la espada no puede mantenerse erguida hacia arriba», el dueño,
 * 08-12-2026). Su hoja se estira hasta donde quepa, así que se lleva baja igual, apuntando al rincón libre del lienzo —entre el borde y el
 * suelo—, que es hacia donde más hoja le queda. Solo si ni así le queda hoja (menos que el ancho de su guarda) sigue derecha. Se decide
 * con el cuerpo en reposo, como `cabeBajo`, para que no cambie de un paso a otro. Devuelve el brazo de la pose, o null.
 */
const BAJOS_CORTOS = new Map();
function bajoCorto(A, E) {
  const s = E.mano ? 1 : -1, L = A.brazoL, e = A.encajeL, k = escalaObjeto(A, OBJ[E.objeto], E.objO.tam), hl = 60 * A.manoK + A.G;
  const hx = CX + (A.tipo === 'monstruo' ? A.cabX : 0) + s * A.xHom, hy = A.yHom, x0 = CX - CX / e, x1 = CX + (ANCHO - CX) / e;
  const f = lim(Math.min(s > 0 ? (x1 - hl - hx) / (0.22 * L) : (hx - x0 - hl) / (0.22 * L), (SUELO - 8 - hy) / (0.94 * L)));   // el brazo se encoge lo que el lienzo le obligue (ver `armar`)
  const x = hx + s * 0.22 * L * f, y = hy + 0.94 * L * f;
  const sitio = Math.max(1, (s > 0 ? x1 - x : x - x0) - 28 * k), caida = Math.max(1, SUELO - y - 4 * k);   // con los márgenes de la espada, a su escala
  const a = Math.max(38 * RAD, Math.atan2(caida, sitio));
  if (Math.min(sitio / Math.cos(a), caida / Math.sin(a)) / k - 34 < 90) return null;
  const g = Math.round(90 + a / RAD);
  let b = BAJOS_CORTOS.get(g);
  if (!b) { b = br(0.22, 0.94, 0.19, 0.46, LADO, { cuelga: 1, bal: 0.6, obj: g }); BAJOS_CORTOS.set(g, b); }
  return b;
}
/**
 * Mete la mano (dx, dy) hacia dentro del lienzo, y el codo la mitad: el brazo se encoge. Con un brazo sin largo (un monstruo muy ancho:
 * hombro, codo y mano en el mismo punto) la mano mira hacia donde diga el empujón, y uno de nada —la holgura de la caja de lo que lleva—
 * bastaba para darle la vuelta al puño. Con un empujón pequeño, a ese brazo se le pone el codo donde deja a la mano mirando a donde
 * miraba (ver `trazaBrazo`: su dirección sigue en cero).
 */
function empujaMano(b, dx, dy) {
  if (!dx && !dy) return;
  const sinLargo = Math.abs(b.mx - b.hx) + Math.abs(b.my - b.hy) + Math.abs(b.cx - b.hx) + Math.abs(b.cy - b.hy) < 1e-6;
  b.mx += dx; b.my += dy;
  if (sinLargo && Math.abs(dx) + Math.abs(dy) < 14) { b.cx = 0.75 * b.mx + 0.25 * b.hx; b.cy = 0.75 * b.my + 0.25 * b.hy; } else { b.cx += dx / 2; b.cy += dy / 2; }
}
/**
 * La espada de siempre lleva la hoja que le quepa entre la mano y el borde del lienzo (personaje.js). A un monstruo —la mano pegada al borde
 * y la espada más grande, a la escala de sus manos— le quedaba en un puñal en cuanto apuntaba hacia fuera: al señalar, en jarras, a media
 * subida («la espada en monstruos a veces se ve enana», el dueño, 08-12-2026). Aquí se le hace sitio a la hoja ENTERA, por este orden:
 *   1. la mano se recoge hacia dentro (el brazo se dobla) hasta un 30 % de su largo: a una persona con eso le basta y sigue apuntando igual;
 *   2. si no basta y la espada apunta hacia arriba, se ENDEREZA lo justo —hasta ponerse derecha—, que es hacia donde un cuerpo ancho tiene
 *      sitio. Cerca de la horizontal se endereza menos (y en la horizontal, nada): así no da un bandazo al pasar por ella entre dos poses;
 *   3. lo que aún falte, la mano se recoge más, hasta el 45 % del brazo.
 * Solo si ni así cabe (agachado junto al suelo, o a mitad de un cambio de pose) lleva la hoja algo más corta. `cin` (0..1): la mano va
 * apoyada en la cintura y no se recoge. Mueve la mano de `b` y devuelve el ángulo.
 */
function sitioEspada(A, b, ang, k, cin, xMin, xMax, yMin) {
  const NEC = 266 * k, m = 28 * k, L = A.brazoL;
  const falta = (a) => {   // lo que habría que mover la mano para que la hoja entera quepa apuntando hacia `a`
    const ux = Math.sin(a), uy = -Math.cos(a);
    return [ux > 0 ? Math.min(0, xMax - m - NEC * ux - b.mx) : ux < 0 ? Math.max(0, xMin + m - NEC * ux - b.mx) : 0,
      uy > 0 ? Math.min(0, SUELO - 4 * k - NEC * uy - b.my) : uy < 0 ? Math.max(0, yMin + 16 * k - NEC * uy - b.my) : 0];
  };
  const cuanto = (a) => { const q = falta(a); return Math.hypot(q[0], q[1]); };
  let d = cuanto(ang);
  if (d < 0.5) return ang;
  const libre = 0.3 * L * (1 - cin), tope = (0.45 - 0.3 * cin) * L;
  if (d > libre && Math.cos(ang) > 0) {
    const sg = ang < 0 ? -1 : 1, a0 = Math.abs(ang), max = Math.min(a0, 6 * (Math.PI / 2 - a0)), en = (g) => cuanto(sg * (a0 - g));
    let lo = 0, hi = max;
    for (let i = 0; i < 24; i++) { const g1 = lo + (hi - lo) / 3, g2 = hi - (hi - lo) / 3; if (en(g1) <= en(g2)) hi = g2; else lo = g1; }   // el giro con el que menos falta
    let g = (lo + hi) / 2;
    if (en(g) <= libre) { lo = 0; hi = g; for (let i = 0; i < 24; i++) { const gm = (lo + hi) / 2; if (en(gm) <= libre) hi = gm; else lo = gm; } g = hi; }   // …o el menor con el que basta lo libre
    ang = sg * (a0 - g); d = cuanto(ang);
  }
  const q = falta(ang), r = d > tope ? tope / d : 1;
  empujaMano(b, q[0] * r, q[1] * r);
  return ang;
}
/**
 * Dónde se lleva guardada un arma: 'espalda' | 'cinto'. Al cinto, lo corto (una daga, un cuchillo, una varita, una llave); a la espalda, lo
 * demás (una espada, un hacha, un mazo, un escudo, un saco) y siempre lo que se lleva derecho (una lanza, un báculo, un arco). `pedido`: el
 * `donde` de la ficha, que manda salvo en eso último.
 */
// LA ESPALDA ES PARA LAS ARMAS (el dueño, 09-12-2026: «las herramientas como el taladro solo se pueden guardar en la cadera y no en la espalda»):
// lo que no es un arma (ni algo que se cuelga a la espalda por lo que es: un saco, una guitarra, una bandera) va SIEMPRE al cinto, lo pida quien lo pida.
const A_LA_ESPALDA = { espada: 1, lanza: 1, escudo: 1, arco: 1, hacha: 1, maza: 1, garrote: 1, tridente: 1, baculo: 1, cetro: 1, bate: 1, saco: 1, guitarra: 1, bandera: 1 };
const ARMA_AL_CINTO = { ...A_LA_ESPALDA, daga: 1, cuchillo: 1, varita: 1, saco: 0, guitarra: 0, bandera: 0 };
function lugarArma(nombre, pedido) {
  const O = OBJ[nombre], d = clave(pedido), largo = O.tipo === 'largo', e = O.d ? O.e : O.e || 1;
  if (!A_LA_ESPALDA[nombre]) return 'cinto';
  if (largo && O.firme) return 'espalda';
  if (d === 'cinto' || d === 'cintura' || d === 'cinturon') return 'cinto';
  if (d === 'espalda') return 'espalda';
  return (largo ? puntaDe(nombre, O) * e <= 180 : (O.m[0] + O.m[1]) * e <= 190) ? 'cinto' : 'espalda';
}
/** para el motor: dónde lleva guardada alguien su arma (`arma`: un nombre o { nombre, donde… }): 'espalda', 'cinto' o null si no es un objeto */
export function lugarArmaDibu(arma) { const o = objetoDe(arma); return o ? lugarArma(o.nombre, arma && typeof arma === 'object' ? arma.donde : null) : null; }
/**
 * El arma que se lleva GUARDADA («haz que las armas las puedan equipar y desequipar para usarlas», el dueño, 08-12-2026). Con el cuerpo en
 * reposo y luego llevada a donde está ahora (`enCuerpo`):
 *   · a la espalda, lo que se empuña: el puño asoma por encima del hombro de la mano que la saca (por fuera de la cabeza) y la hoja cruza
 *     la espalda hacia la cadera contraria; lo que se lleva derecho (una lanza, un báculo), cruzado con la punta hacia arriba; lo demás
 *     (un escudo, un saco), centrado en la espalda;
 *   · al cinto: en la cadera de atrás (la del brazo cercano), colgando hacia abajo y hacia atrás.
 * Devuelve { donde, s, x, y, ang } —el origen del objeto (por donde se empuña) y hacia dónde apunta, en el lienzo—, { mx, my } —donde lo
 * agarra la mano que va a por él— y `angMano`: el mismo ángulo contado para que, al mezclarse con el de la pose siguiente, la punta gire
 * por delante (la mano lejana) o por detrás (la cercana), no por dentro del cuerpo.
 */
function sitioArma(A, E, enCuerpo, xMin, xMax, yMin) {
  const O = OBJ[E.arma], k = escalaObjeto(A, O, E.armaO.tam), s = E.mano ? 1 : -1, L = A.brazoL, mon = A.tipo === 'monstruo';
  const largo = O.tipo === 'largo', empuna = largo && !O.firme, donde = E.armaEn;
  let px, py, ux = 0, uy = -1, ox, oy;   // P: donde la agarra la mano · u: hacia dónde apunta · O: el origen del objeto
  if (donde === 'cinto') {
    // un ARMA al cinto se desenvaina cruzando el brazo (va siempre al mismo costado); una HERRAMIENTA, o cualquier otra cosa, cuelga del lado de
    // la mano que la usa y se saca con esa misma mano, sin cruzar («al ser una herramienta lo debe sacar con la mano del mismo lado», el dueño, 11-12-2026)
    const lado = ARMA_AL_CINTO[E.arma] ? -1 : s;
    if (mon) { px = lado * 0.5 * A.cintura[0]; py = A.cintura[1]; } else { px = lado * 0.62 * A.T.cw; py = A.T.yCint + 5; }
    if (empuna) { ux = lado * Math.sin(26 * RAD); uy = Math.cos(26 * RAD); }
    // lo que no es largo (un taladro, una linterna) CUELGA del cinto, no va centrado en él: casi todo queda por debajo de la cintura, sobre la
    // cadera, y la mano baja hasta allí a cogerlo («más abajo en la cintura debe ir», el dueño, 09-12-2026; antes subía hasta el pecho)
    if (!largo) py += 0.85 * O.m[2] * k;
    ox = px; oy = py;
  } else {
    if (mon) { const y = Math.max(-0.86 * A.b, A.yHom - A.cabY - 0.5 * L); px = s * (bordeDer(A.craneoP, y, A.a) + 10 + 14 * k); py = A.cabY + y; }
    else { px = s * Math.max(A.xHom + 6, s * A.cabX + A.a + 8 + 14 * k); py = A.yHom - 0.2 * L; }   // por encima del hombro y por fuera de la cabeza (que es grande y lo taparía): se tiene que ver
    ox = px; oy = py;
    if (empuna) { const tx = mon ? -s * 0.25 * A.a : -s * 0.5 * A.T.cw, ty = mon ? A.cabY + 0.62 * A.b : A.T.yCad, d = Math.hypot(tx - px, ty - py) || 1; ux = (tx - px) / d; uy = (ty - py) / d; }
    else if (E.arma === 'arco') {   // el arco va terciado, en mitad de la espalda («debe ir más en la espalda», el dueño, 08-12-2026): la cuerda cruza el pecho
      ox = s * 30 * k * Math.cos(34 * RAD); oy = (mon ? A.cabY + 0.42 * A.b : A.yHom + 0.42 * A.T.torsoL) + 30 * k * Math.sin(34 * RAD);
      ux = s * Math.sin(34 * RAD); uy = -Math.cos(34 * RAD);
    }
    else if (largo) { ux = s * Math.sin(24 * RAD); uy = -Math.cos(24 * RAD); }
    else { ox = s * (mon ? 0.5 * A.a : 0.62 * A.xHom); oy = (mon ? A.cabY - 0.1 * A.b : A.yHom + 0.36 * A.T.torsoL) + ((O.m[2] - O.m[3]) * k) / 2; }   // asoma por ese lado
  }
  const o = enCuerpo(ox, oy), q = enCuerpo(ox + 100 * ux, oy + 100 * uy), m = enCuerpo(px, py);
  let ang = Math.atan2(q[0] - o[0], o[1] - q[1]);
  if (empuna && Math.cos(ang) < 0) {   // hacia abajo no se clava en el suelo: se tiende lo que haga falta (como en la mano, ver `armar`)
    const largoO = puntaDe(E.arma, O) * k, cae = SUELO - 10 - o[1];
    if (-Math.cos(ang) * largoO > cae) ang = (ang < 0 ? -1 : 1) * Math.acos(-lim(cae / largoO));
  }
  let dx = 0, dy = 0; const mg = 26 * k + 8;   // ni el puño ni la mano se salen del lienzo
  for (const p of [o, m]) {
    if (p[0] + dx > xMax - mg) dx = xMax - mg - p[0]; else if (p[0] + dx < xMin + mg) dx = xMin + mg - p[0];
    if (p[1] + dy < yMin + mg) dy = yMin + mg - p[1]; else if (p[1] + dy > SUELO - 12) dy = SUELO - 12 - p[1];
  }
  if (largo && Math.cos(ang) > 0) { const cima = o[1] + dy - puntaDe(E.arma, O) * k * Math.cos(ang); if (cima < yMin + 14) dy += yMin + 14 - cima; }   // lo que va derecho no asoma por arriba del lienzo
  let am = ang; if (s > 0) { if (am < -Math.PI / 2) am += TAU; } else if (am > Math.PI / 2) am -= TAU;
  return { donde, s, x: o[0] + dx, y: o[1] + dy, ang, angMano: am, mx: m[0] + dx, my: m[1] + dy };
}
/**
 * Lo que se da y se coge con las DOS manos: lo que abulta o pesa, y cualquier cosa agrandada (`tam` ≥ 1,35) que no se empuñe ni cuelgue de
 * su asa. Lo demás pasa de una mano a otra con una sola.
 */
const A_DOS_MANOS = new Set(['caja', 'tarta', 'saco', 'almohada', 'maceta', 'portatil', 'hucha', 'trofeo', 'guitarra', 'bola_cristal']);
const aDosManos = (E) => !!E.objeto && (A_DOS_MANOS.has(E.objeto) || ((E.objO.tam0 ?? E.objO.tam) >= 1.35 && OBJ[E.objeto].tipo === 'plano' && !OBJ[E.objeto].asa));
// CÓMO SE TOMA CADA COSA (el dueño, 13-12-2026: «que corrija cómo se toman y cómo se comportan los objetos»). En la PALMA, por debajo (la
// mano no la tapa); con las DOS manos, una a cada lado (al llevarlo: poses `abajo` y `sostener`; en un gesto, con una y la otra libre); lo
// COLGANTE se balancea (`vaiven`, lo pone reparto.js) y el globo flota.
const EN_PALMA = new Set(['tarta', 'lingote', 'corona', 'maceta', 'vela', 'bola_cristal']);
const DOS_CARGA = new Set(['caja', 'almohada', 'balon', 'hucha', 'portatil']);
// SEGÚN SU USO («se toman de acuerdo a su uso», el dueño, 13-12-2026): lo que se usa con las dos manos cruzado por delante del cuerpo, con
// `sostener` o `usar`. ang: grados desde la vertical (la punta hacia el lado de la otra mano); a / b: por dónde lo cogen la mano que lo
// lleva y la otra, a lo largo del objeto (0 = el agarre, negativo = hacia la punta). La guitarra: una mano rasguea en la boca y la otra en
// el mástil; con cualquier otra pose se lleva colgando del mástil.
const CRUZADOS = { guitarra: { ang: 65, a: -84, b: -196 }, escoba: { ang: 20, a: 10, b: -120 }, pala: { ang: 30, a: 20, b: -110 }, pico: { ang: 32, a: 20, b: -100 },
  mazo: { ang: 32, a: 20, b: -90 }, hacha: { ang: 32, a: 20, b: -80 }, bate: { ang: 28, a: 20, b: -34 }, desatascador: { ang: 30, a: 10, b: -80 } };
const AL_OJO = new Set(['catalejo', 'camara', 'lupa']);
// LO QUE SE MUERDE (el dueño, 13-12-2026: «las cosas que no se comen a pedacitos, como una dona, se comen desde la dona»): con `comer`, es
// la propia cosa la que va a la boca en su mano; de un cubo, una bolsa o unas palomitas se coge con la otra mano.
const MORDER_EN = { pizza: [0, -122, -72], platano: [14, -120, -30], zanahoria: [0, -112, -40], helado: [0, -150, -22] };   // por dónde se muerde (x, y del objeto) y su giro
export const OBJETOS_DE_MORDER = Object.freeze(['manzana', 'platano', 'zanahoria', 'pizza', 'hamburguesa', 'helado', 'donut', 'muslo', 'pescado', 'piruleta', 'queso', 'pan', 'huevo', 'hueso']);
// el punto por donde se usa (en unidades del objeto, con la mano derecha), su giro en grados y si va al ojo
const USO = { megafono: [-52, -49, 0, false], microfono: [0, -100, -28, false], camara: [0, -57, 0, true], lupa: [42, -92, -50, true] };
export const OBJETOS_AL_HABLAR = Object.freeze(['megafono', 'microfono']);
export const OBJETOS_COLGANTES = Object.freeze(['cubo', 'bolsa', 'saco', 'maletin', 'farol', 'maleta', 'toalla', 'pollo_goma', 'globo']);
const BEBIDAS = new Set(['botella', 'vaso', 'taza', 'copa', 'jarra', 'cafe', 'pocion']);
/** la caja de un objeto alrededor de su agarre: [izquierda, derecha, arriba, abajo] */
function cajaAgarre(nombre, O) {
  if (O.m) return O.m;
  const p = cajaDe(nombre, O); let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
  return [-x0, x1, -y0, y1];
}

/** los dos brazos [izq, der] de una pose (quién actúa, ajustes por objeto) */
function brazosDe(nombre, E, A) {
  if (nombre === 'usar' && AL_OJO.has(E.objeto)) nombre = 'usar_ojo';
  const P = POSE[nombre], largo = E.objeto && OBJ[E.objeto].tipo === 'largo';
  let r;
  if (P.comer) return E.mano ? [P.actor, P.otro] : [P.otro, P.actor];   // la mano del objeto lo sostiene delante; la libre va y viene
  // CON ALGO EN UNA MANO, EL GESTO LO HACE LA OTRA (el dueño, 13-12-2026: «se tapan la cara con los objetos que tienen en la mano… deberían
  // expresarse con la mano desocupada, a menos que sea intencional»): saludar, pensar, llamar, rascarse, la mano en la frente, el alto y el puño
  // van con la mano libre; y en los gestos de las dos manos a la cara (taparse, desesperar) la del objeto se queda abajo con él.
  // `conObjeto: true` en el estado lo hace a propósito con la mano que lo lleva (taparse la boca con la servilleta, saludar con el sombrero).
  const libreSolo = E.objeto && !E.conObjeto && !largo && nombre !== 'sostener' && nombre !== 'usar' && nombre !== 'usar_ojo';
  if ((EN_PALMA.has(E.objeto) || E.objeto === 'globo') && nombre === 'abajo') return E.mano ? [B_ABAJO, POSE.sostener.actor] : [POSE.sostener.actor, B_ABAJO];
  if (P.ambos) r = libreSolo && P.ambos.capa === CARA ? (E.mano ? [P.ambos, B_ABAJO] : [B_ABAJO, P.ambos]) : [P.ambos, P.ambos];
  else if (P.actor) { let lado = P.haciaMirada ? (E.mx < -0.25 ? 0 : 1) : E.mano, otro = P.otro; if (libreSolo) { if (lado === E.mano) lado = E.mano ? 0 : 1; otro = B_ABAJO; } r = lado ? [otro, P.actor] : [P.actor, otro]; }   // facepalm: con la mano libre, o el objeto le tapa la cara
  else if (nombre === 'ofrecer' && !aDosManos(E)) r = E.mano ? [B_ABAJO, P.d] : [B_OFRECE_CERCA, B_ABAJO];   // con una mano: la suya
  else r = [P.i, P.d];
  if (largo) {
    const m = E.mano;
    if (r[m] === B_ABAJO) {
      const bajo = OBJ[E.objeto].firme ? B_ABAJO_OBJ : cabeBajo(A, E) ? B_ABAJO_PUNTA : (E.objeto === 'espada' && bajoCorto(A, E)) || B_ABAJO_OBJ;
      r = m ? [r[0], bajo] : [bajo, r[1]];
    }
    else if (nombre === 'senalar' && r[m] !== B_ABAJO) r = m ? [r[0], B_SENALAR_OBJ] : [B_SENALAR_OBJ, r[1]];
  }
  return r;
}

/**
 * El esqueleto en el lienzo: marco del cuerpo M, marco de la cabeza (enCab), brazos, piernas y objeto.
 * Un humano tiene cuello y la cabeza gira la mitad que el cuerpo; en un monstruo la «cabeza» es el propio cuerpo.
 */
function armar(A, E) {
  // lo de la marca de los monstruos, a la medida de quien lo lleva (objKm: la escala de sus manos; objK: la de los objetos normales)
  for (const Q of [E.objO, E.armaO]) if (Q && Q.marca) Q.tam = Q.tam0 * Math.max(TAM_MARCA, (A.objKm || 1) / (A.objK || 1));
  // MICROGESTOS (el dueño, 13-12-2026: «hacerlos más vivos»): sobre la expresión que lleva, un gesto pequeño y breve (una ceja que salta, los
  // ojos que se entornan, una comisura que sube). `micro` trae lo que se suma a cada medida de la cara; el cuerpo no se toca.
  let X = EXPR[E.expresion]; const mon = A.tipo === 'monstruo';
  if (E.micro) { X = Object.assign({}, X); for (const k of MICRO_CARA) if (typeof E.micro[k] === 'number') X[k] += E.micro[k]; if (typeof E.micro.ojo === 'string') X.ojo = E.micro.ojo; X.ps = lim(X.ps); X.pi = lim(X.pi); X.ab = Math.max(0.6, X.ab); X.pu = Math.max(0.4, X.pu); }
  const anda = E.anda, fase = TAU * E.paso, sen = E.sentado, ag = E.agachado * (1 - sen), L = A.brazoL, u = L / 250;
  // la actitud del cuerpo: la de la expresión, lo que dice (cabeceo) y, al agacharse, el tronco que se echa adelante
  const act = mon ? 0.6 : 1;   // un monstruo es un bulto: se inclina y se estira menos
  const inc = (E.inclinacion + 3 * anda + A.postura + X.inc * act * (1 - 0.5 * sen) + (mon ? 0 : 12 * ag) + 1.6 * E.cabeceo + (X.mareo ? 3 * Math.sin(E.t * 2.3) : 0)) * RAD;
  const bote = A.bote * anda * Math.abs(Math.sin(fase)) + (X.bota ? 5 * X.bota * Math.abs(Math.sin(E.t * 15)) : 0);
  const yTob = SUELO - A.pieAlto, yCad = yTob - A.piernaL;
  const c = Math.cos(inc), sn = Math.sin(inc), dy = 0.5 * (ag + sen) * A.piernaL - bote;
  const dx = -0.2 * (ag + sen) * A.piernaL * (mon ? 0.4 : 1) + (X.tiem && A.dibujo !== 'simple' ? 2.5 * X.tiem * Math.sin(E.t * 47) : 0);   // al agacharse o sentarse, la cadera se va atrás
  const est = 1 + X.est * act + 0.012 * Math.abs(E.cabeceo);            // se estira o se encoge de la cadera para arriba
  const M = mon ? [c, sn, -sn, c, CX - (c * CX - sn * yCad) + dx, yCad - (sn * CX + c * yCad) + dy]
    : [c, sn, -sn * est, c * est, CX - (c * CX - sn * est * yCad) + dx, yCad - (sn * CX + c * est * yCad) + dy];

  // cabeza (en un monstruo, el bulto entero: al agacharse se aplasta y con la actitud se estira, sin despegarse de las patas)
  const ladeo = (A.ladeo + X.ladeo + E.ladeo + (X.mareo ? 5 * Math.sin(E.t * 3.1) : 0) + 5 * E.cabeceo + 2 * anda * Math.sin(2 * fase)) * RAD;
  let rotCab, cabX, cabY, ecx = 1, ecy = 1;
  if (mon) {
    ecx = (1 + 0.08 * ag) * (1 - 0.5 * (est - 1)); ecy = (1 - 0.16 * ag) * est;
    rotCab = inc + ladeo * 0.4; const p = ap(M, CX + A.cabX, A.cabY - A.b * (ecy - 1)); cabX = p[0]; cabY = p[1];
  } else {
    rotCab = inc * 0.5 + ladeo;
    const piv = ap(M, CX + A.cabX * 0.45, A.yBar);                 // gira sobre la barbilla
    cabX = piv[0] + A.cabX * 0.55 + Math.sin(rotCab) * A.b + X.cabx * A.a; cabY = piv[1] - Math.cos(rotCab) * A.b;
  }
  cabY += (X.respira ? 3 * Math.sin(E.t * 1.7) : 0) + (mon ? 0.014 : 0.03) * A.b * E.cabeceo - (X.bota ? 3 * X.bota * Math.abs(Math.sin(E.t * 15 + 0.7)) : 0);
  // la mandíbula: al abrir mucho la boca, la cara se alarga hacia abajo (la cabeza no es un balón rígido)
  let abre = 0;
  if (E.boca > 0.02) { const v = VIS[E.visema]; abre = (v ? v.d * (0.62 + 0.38 * E.boca) : E.boca) * 0.85; }
  else if (X.bf === 'abierta' || X.bf === 'o') abre = X.bo;
  const mand = mon ? 0 : 0.1 * lim(abre * (1 + 0.3 * E.enfasis), 0, 1.3) + 0.075 * Math.abs(E.mastica || 0), yM = 0.25 * A.b;   // al masticar la mandíbula baja y sube con la boca cerrada
  const cr = Math.cos(rotCab), sr = Math.sin(rotCab);
  const enCab = (x, y) => { x *= ecx; y *= ecy; if (mand && y > yM) y += mand * 1.33 * (y - yM); return [cabX + x * cr - y * sr, cabY + x * sr + y * cr]; };
  const fx = 0.045 * A.a * E.mx, fy = (0.035 * E.my + X.baja) * A.b;   // los rasgos acompañan un poco a la mirada

  // límites del lienzo (con `encaje` el personaje se pinta reducido: caben más unidades)
  const e = A.encaje, xMin = CX - CX / e, xMax = CX + (ANCHO - CX) / e, yMin = SUELO - SUELO / e;

  // brazos
  const pa = brazosDe(E.pose, E, A), k = E.poseK, pb = E.poseDe && k !== 1 ? brazosDe(E.poseDe, E, A) : null;
  // los hombros: suben o caen con la actitud; al andar se ve al personaje casi de lado y los dos se juntan hacia el eje
  const subeX = X.hom * (mon ? 0.1 * A.b : A.T.torsoL) + (mon ? 0.006 : 0.012) * A.b * Math.abs(E.cabeceo);
  const hombro = mon ? (s, sube) => enCab(s * A.xHom, A.yHom - A.cabY - sube - subeX)
    : (s, sube) => ap(M, CX + s * A.xHom * (1 - (s > 0 ? 0.42 : 0.26) * anda), A.yHom - sube - subeX);
  const cintura = mon ? (s) => enCab(s * A.cintura[0], A.cintura[1] - A.cabY) : (s) => ap(M, CX + s * A.cintura[0], A.cintura[1]);
  // el arma que lleva guardada: su sitio en el cuerpo (y a dónde va la mano que la saca o la guarda)
  const enCuerpo = mon ? (x, y) => enCab(x, y - A.cabY) : (x, y) => ap(M, CX + x, y);
  const guard = E.arma ? sitioArma(A, E, enCuerpo, xMin, xMax, yMin) : null, enArma = (q) => !!(q.arma && guard && guard.donde === q.arma);
  const xEje = Math.min(A.xHom, 0.95 * L);   // hasta dónde llega un brazo hacia dentro (en un cuerpo muy ancho no alcanza el eje)
  const dentro = (v) => (v >= 0 ? v * L : (-v <= 0.32 ? (v / 0.32) * xEje : -(xEje + (-v - 0.32) * L)));   // -0,32 = el eje del cuerpo
  const resolver = (b, s, out) => {
    const kx = b.abs ? 1 : s;
    let mx = (b.abs ? b.mx * L : dentro(b.mx)) * kx, my = b.my * L, cx = (b.abs ? b.cx * L : dentro(b.cx)) * kx, cy = b.cy * L;
    if (b.cab) {   // la mano va a un punto de la cabeza: se deshace el giro del cuerpo para seguir en su marco
      const ref = b.cab[2] === 'ojos' ? [A.ojosX, A.ojosY] : b.cab[2] === 'boca' ? [A.bocaX, A.bocaY] : [0, 0];
      const q = enCab(ref[0] + s * b.cab[0] * A.a, ref[1] + b.cab[1] * A.b), h = hombro(s, 0), dx = q[0] - h[0], dy2 = q[1] - h[1];
      mx = c * dx + sn * dy2; my = -sn * dx + c * dy2;
      const d = Math.hypot(mx, my) || 1; let nx = -my / d, ny = mx / d; if (nx * s + ny * 0.6 < 0) { nx = -nx; ny = -ny; }
      cx = mx / 2 + nx * d * 0.3; cy = my / 2 + ny * d * 0.3;
      // El puño en la barbilla (`codoBajo`, el pensar): con la mano a un palmo del hombro, ese codo a 0,3 de la distancia dejaba el brazo
      // entero en un arquito que quedaba debajo de la cabeza y fundido con el torso: se veía el puño, pero no el brazo que lo llevaba
      // («cuando piensan se debería delimitar el brazo que no tiene contorno negro también», el dueño, 08-12-2026). Ahora el brazo va
      // DOBLADO: el codo cae por debajo del hombro, a la altura del puño del otro brazo (que lo sostiene), y el antebrazo sube hasta la
      // barbilla con su línea. Con el brazo corto de un monstruo, que ya va estirado para llegar, sigue como estaba.
      if (b.codoBajo) { const w = lim((L - d) / (0.4 * L)); if (w > 0) { cx = mix(cx, 0.45 * mx, w); cy = mix(cy, Math.max(0.31 * L, my + 0.5 * L), w); } }
    }
    if (b.cin) {   // la mano va a la cintura; el codo sale hacia fuera lo que dé el brazo
      const q = cintura(s), h = hombro(s, 0), dx = q[0] - h[0], dy2 = q[1] - h[1];
      mx = c * dx + sn * dy2; my = -sn * dx + c * dy2;
      const d = Math.hypot(mx, my) || 1, hh = Math.sqrt(Math.max(0.04 * d * d, 0.2 * L * L - 0.25 * d * d));
      cx = mx / 2 + s * hh * 0.92; cy = my / 2 - hh * 0.2;
    }
    if (enArma(b)) {   // la mano va a la empuñadura del arma guardada; el codo, hacia fuera
      const h = hombro(s, 0), dx = guard.mx - h[0], dy2 = guard.my - h[1];
      mx = c * dx + sn * dy2; my = -sn * dx + c * dy2;
      let d = Math.hypot(mx, my) || 1; if (d > 1.15 * L) { mx *= (1.15 * L) / d; my *= (1.15 * L) / d; d = 1.15 * L; }
      const hh = Math.sqrt(Math.max(0, 0.25 * L * L - 0.25 * d * d)); let nx = -my / d, ny = mx / d; if (nx * s < 0) { nx = -nx; ny = -ny; }
      cx = mx / 2 + nx * hh * 0.9; cy = my / 2 + ny * hh * 0.9;
    }
    // ¿Se ve el dorso de la mano o la palma? Con el antebrazo hacia abajo (el brazo caído, las manos en la cintura o juntas por delante), el
    // dorso: el pulgar queda del lado del cuerpo. Hacia arriba o al frente, la palma: el pulgar también mira hacia dentro. Así, al subir y al
    // bajar los brazos los pulgares apuntan siempre hacia adentro (el dueño, 08-12-2026; antes el brazo derecho caído lo enseñaba hacia fuera).
    // Se decide con la pose en reposo, sin su vaivén, para que la mano no cambie de cara de un fotograma a otro.
    // Con el antebrazo cruzado por delante del cuerpo (los brazos cruzados, el que se cruza y el puño en la barbilla al pensar, las manos que se
    // frotan) esa cuenta enseñaba la palma y dejaba el pulgar por debajo de la mano: ahí la pose lo dice ella (`dorso: true`) y el pulgar queda
    // por arriba, del otro lado («en pensar y cruzado de brazos los pulgares deben ir al otro lado de la mano», el dueño, 08-12-2026).
    out.dorso = b.dorso != null ? b.dorso : !b.cab && Math.sin(Math.atan2(1.5 * my - 2 * cy, 1.5 * mx - 2 * cx) - b.gm * (b.abs ? 1 : s) * RAD) > 0.1;
    if (b.mov === 'saludo') { const w = Math.sin(E.t * 9.5); mx += 26 * u * w * s; my += 7 * u * w * w; }
    else if (b.mov === 'teclas') { my -= 11 * u * Math.abs(Math.sin(E.t * 11 + (s > 0 ? 0 : 1.6))); }
    else if (b.mov === 'festejo') { const w = Math.sin(E.t * 10 + (s > 0 ? 0 : 1.3)); my += 13 * u * w; mx += 5 * u * w * s; }
    else if (b.mov === 'frote') { const q = E.t * 9 + (s > 0 ? 0 : Math.PI); mx += 7 * u * Math.cos(q); my += 9 * u * Math.sin(q); }
    else if (b.mov === 'rasca') { my += 9 * u * Math.sin(E.t * 13); }
    out.mx = mx; out.my = my; out.cx = cx; out.cy = cy;
    return out;
  };
  const brazos = [], ra = {}, rb = {};
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1, a = pa[i];
    resolver(a, s, ra);
    let mx = ra.mx, my = ra.my, cx = ra.cx, cy = ra.cy, cuelga = a.cuelga, bal = a.bal, sube = a.sube, obj = a.obj * (a.abs ? 1 : s), capa = a.capa, forma = a.mano, gm = a.gm * (a.abs ? 1 : s), dorso = ra.dorso;
    let cin = a.cin ? 1 : 0, wArma = enArma(a) ? 1 : 0;   // wArma: cuánto está esta mano en el arma guardada (0..1)
    let aCinto = a.arma === 'cinto' ? 1 : 0;   // cuánto está esta mano yendo al cinto (0..1), haya o no algo guardado allí
    if (pb) {
      const b = pb[i];
      aCinto = mix(b.arma === 'cinto' ? 1 : 0, aCinto, lim(k));
      resolver(b, s, rb);
      cin = mix(b.cin ? 1 : 0, cin, lim(k));
      if (enArma(a) !== enArma(b)) wArma = enArma(a) ? lim(k) : 1 - lim(k);
      mx = mix(rb.mx, mx, k); my = mix(rb.my, my, k); cx = mix(rb.cx, cx, k); cy = mix(rb.cy, cy, k);
      cuelga = lim(mix(b.cuelga, cuelga, k)); bal = lim(mix(b.bal, bal, k)); sube = mix(b.sube, sube, k);
      // el ángulo de lo que lleva: el de la pose que echa mano al arma lo pone el arma (más abajo, con `wArma`); aquí queda el de la otra
      { let ob = b.obj * (b.abs ? 1 : s); if (enArma(a) && !enArma(b)) obj = ob; else if (enArma(b) && !enArma(a)) ob = obj; obj = mix(ob, obj, k); }
      gm = mix(b.gm * (b.abs ? 1 : s), gm, k);
      if (k < 0.5) { capa = b.capa; forma = b.mano; dorso = rb.dorso; }
    }
    const ar = E.arts[i];
    if (ar) {   // articulaciones: hombro y codo en grados (0 = brazo caído; + = hacia fuera/arriba) sustituyen a la pose en este brazo
      const Lu = 0.5 * L, h = ar.hombro * RAD, t2 = (ar.hombro + ar.codo) * RAD, w = ar.mezcla;
      const ex2 = s * Math.sin(h) * Lu, ey = Math.cos(h) * Lu;
      cx = mix(cx, ex2, w); cy = mix(cy, ey, w);
      mx = mix(mx, ex2 + s * Math.sin(t2) * Lu, w); my = mix(my, ey + Math.cos(t2) * Lu, w);
      bal *= 1 - w; obj = mix(obj, (ar.hombro + 0.5 * ar.codo) * s, w); gm *= 1 - w;
      if (w > 0.5 && (capa === DETRAS || capa === CARA)) capa = LADO;
      // El antebrazo articulado: hacia abajo, el dorso (el pulgar, del lado del cuerpo). Y con el codo bajo y el antebrazo cruzado por delante del
      // cuerpo (la mano al pecho de quien habla), también el dorso: enseñando la palma, el pulgar quedaba por debajo de la mano («ese pulgar
      // debería ir hacia arriba», el dueño, 08-12-2026). Con el codo en alto (la mano va a la cabeza), la palma, como en las poses de la cara.
      // Y con el codo bajo y el antebrazo doblado del todo hacia la cara (el dedo a la boca de quien prueba algo), también el dorso: «esa mano debería ir
      // al revés» (el dueño, 12-12-2026: Loretta probaba la crema enseñando la palma, con el pulgar hacia fuera).
      if (w > 0.5) dorso = Math.cos(t2) > 0.1 || (Math.sin(t2) < -0.5 && Math.cos(h) > 0) || (ar.codo <= -120 && Math.cos(h) > 0);
      if (w > 0.5 && ar.dorso != null) dorso = ar.dorso;   // (Padel Family)
    }
    if (cuelga > 0.5 && X.braz) { mx += s * X.braz * 0.14 * L; cx += s * X.braz * 0.1 * L; }   // la actitud: brazos que se abren o se pegan al cuerpo
    if (anda && bal) {
      // balanceo al andar: cada brazo va al revés que la pierna de su lado (y que el otro brazo), con el codo algo doblado al ir adelante
      const q = (i ? -1 : 1) * 0.36 * Math.cos(fase) * anda * bal, qm = q * 1.2 - 0.12 * anda * bal, qc = q * 0.85;
      [mx, my, cx, cy] = [mx * Math.cos(qm) - my * Math.sin(qm), mx * Math.sin(qm) + my * Math.cos(qm), cx * Math.cos(qc) - cy * Math.sin(qc), cx * Math.sin(qc) + cy * Math.cos(qc)];
      // y el brazo del lado al que mira (el lejano: va andando hacia allí) pasa por DETRÁS del cuerpo: los dos brazos no se balancean por delante.
      // Es el único que se esconde, y a propósito: «los brazos deben ir delante del cuerpo, a menos que sea intencional» (el dueño, 08-12-2026).
      // Lleve lo que lleve en la mano: «al caminar con algo en la mano con el brazo lejano, este debe quedar en layers atrás del cuerpo y el
      // brazo cercano debe verse aún arriba de todo» (el dueño, 08-12-2026). Lo que lleva va con su mano, por detrás del cuerpo (`oculto`): asoma
      // por delante de él cuando el brazo se adelanta y se esconde tras él cuando vuelve, como el propio brazo. El cercano, con lo suyo, sigue
      // por delante de todo. (Antes, con algo pequeño en la mano lejana se quedaban los dos brazos delante y lo que llevaba tapaba al cercano.)
      if (i === 1 && anda > 0.5 && capa === LADO && cuelga > 0.5 && !E.espaldas) capa = DETRAS;
    }
    const h = hombro(s, sube);
    const giro = (x, y) => [mix(M[0] * x + M[2] * y, x, cuelga), mix(M[1] * x + M[3] * y, y, cuelga)];
    const m = giro(mx, my), cc = giro(cx, cy);
    if (!mon && !a.cab && capa !== CARA && capa !== DETRAS && !(ar && ar.mezcla > 0.5)) {   // una mano levantada no se queda detrás de la cabeza: sale por su lado (la que el plano coloca con articulaciones se queda donde se puso y va por encima)
      const py = h[1] + m[1], rel = h[0] + m[0] - cabX, alc = A.anchoCab + 34 * A.manoK, s2 = a.abs ? 1 : s, yB = cabY + 0.75 * A.b;
      if (py < yB && rel * s2 < alc) { const d = (s2 * alc - rel) * lim((yB - py) / (0.45 * A.b)); m[0] += d; cc[0] += d * 0.5; }
    }
    // De espaldas, el brazo que cuelga va por DETRÁS del cuerpo («los brazos, de último, atrás del cuerpo. Desde esta perspectiva», el dueño,
    // 08-12-2026). Para que no se quede tapado entero —con una prenda ancha el personaje parecía manco— se abre lo justo: la muñeca sale
    // entera por el borde de la silueta (la prenda y su faldón; en un monstruo, el bulto con su pelo) a su altura, y con ella la mano. Nunca
    // se abre más de medio brazo (a un cuerpo en pera, ancho abajo, le asoma lo que se pueda), y andando, la mitad: ahí se balancea.
    if (E.espaldas && capa === LADO && cuelga > 0 && !(ar && ar.mezcla > 0.5)) {
      const py = h[1] + m[1];
      let borde, eje;
      if (mon) { borde = bordeDer(A.cuerpoP || A.craneoP, py - cabY, 0); eje = cabX; }
      else {
        const T = A.T, pr = A.prenda;
        borde = bordeDer(A.torsoP, py, CX) - CX; eje = ap(M, CX, T.yCad)[0];
        if (pr && pr.largoK > 0.02) {
          const y0 = T.yCad - 0.14 * T.torsoL, y1 = Math.min(SUELO - 6, T.yCad + pr.largoK * A.piernaL);
          const w1 = Math.max(T.kw + (pr.vuelo - 1) * Math.min(T.kw, 0.1 * H) + 6, pr.largoK > 0.8 ? A.sep + A.piernaG1 * 0.5 + 16 : 0);
          if (py >= y0 && py <= y1) borde = Math.max(borde, mix(T.kw * 0.97, w1, (py - y0) / Math.max(1, y1 - y0)));
        }
      }
      const falta = Math.min(0.5 * L, borde + 0.5 * (A.G + A.brazoG1) + 16 * A.manoK - (h[0] + m[0] - eje) * s) * cuelga * (1 - 0.5 * lim(anda));
      if (falta > 0) { m[0] += s * falta; cc[0] += s * falta * 0.5; }
    }
    // la mano (y lo que lleve) no se sale del lienzo: si hace falta, el brazo se encoge
    const mo = E.objeto && i === E.mano && OBJ[E.objeto].m, hl = 60 * A.manoK + A.G, ko = E.objeto ? escalaObjeto(A, OBJ[E.objeto], E.objO.tam) : 1;   // hl: lo que la mano sobresale de la muñeca
    const mg = mo ? [Math.max(mo[0] * ko, hl), Math.max(mo[1] * ko, hl), Math.max(mo[2] * ko, hl), mo[3] * ko] : [hl, hl, hl, 8];
    // (con el margen del lienzo —HOLGURA— ya no pasa con el brazo estirado; solo la espada de siempre, que mide su hoja con el lienzo viejo, sigue dentro de él)
    let f = 1; const vieja = E.objeto === 'espada' && i === E.mano, eL = A.encajeL, xA = vieja ? CX - CX / eL : xMin, xB = vieja ? CX + (ANCHO - CX) / eL : xMax, yA = vieja ? SUELO - SUELO / eL : yMin;
    if (m[0] > 0) f = Math.min(f, (xB - mg[1] - h[0]) / m[0]); else if (m[0] < 0) f = Math.min(f, (xA + mg[0] - h[0]) / m[0]);
    if (m[1] > 0) f = Math.min(f, (SUELO - mg[3] - h[1]) / m[1]); else if (m[1] < 0) f = Math.min(f, (yA + mg[2] - h[1]) / m[1]);
    f = lim(f);
    const lleva = E.objeto && i === E.mano;
    brazos.push({ i, hx: h[0], hy: h[1], cx: h[0] + cc[0] * f, cy: h[1] + cc[1] * f, mx: h[0] + m[0] * f, my: h[1] + m[1] * f, capa, obj, gm, cuelga, dorso, aCinto, cin: ar ? cin * (1 - ar.mezcla) : cin, wArma: ar ? wArma * (1 - ar.mezcla) : wArma,
      forma: E.manos[i] || (lleva ? (OBJ[E.objeto].tipo === 'plano' ? 'agarra' : 'puno') : forma), lado: s });
  }

  // piernas y pies
  const piernas = [], Lp = Math.hypot(A.sep - A.cadSep, A.piernaL);
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1, f = fase + (i ? Math.PI : 0);
    const avance = Math.cos(f) * anda, alza = Math.max(0, -Math.sin(f)) * anda;
    const cad = ap(M, CX, yCad); cad[0] += s * mix(A.cadSep, A.cadSep * 0.4, anda);
    let ax = CX + s * mix(A.sep * (1 + 0.3 * ag), A.sep * 0.3, anda) + A.zancada * avance + 0.3 * sen * Lp, ay = yTob - A.alzaPie * alza;
    const dx2 = ax - cad[0], dy2 = ay - cad[1], d = Math.hypot(dx2, dy2) || 1;
    const hh = d < Lp ? Math.sqrt(Lp * Lp / 4 - d * d / 4) * 0.85 : 0;
    let nx = -dy2 / d, ny = dx2 / d; if (nx < 0) { nx = -nx; ny = -ny; }
    // las DOS rodillas se doblan hacia delante, hacia donde mira (andando, agachado o sentado): nunca una a cada lado, como una rana
    let rod = [(cad[0] + ax) / 2 + nx * hh, (cad[1] + ay) / 2 + ny * hh];
    const pj = E.pierts[i]; let giroPie = 0;
    if (pj) {   // cadera (0 = recta; + = hacia la derecha de la pantalla) y rodilla (+ = la pantorrilla se dobla hacia atrás)
      const a1 = pj.cadera * RAD, a2 = (pj.cadera - pj.rodilla) * RAD, w = pj.mezcla, mitad = Lp / 2;
      const kx = cad[0] + Math.sin(a1) * mitad, ky = cad[1] + Math.cos(a1) * mitad;
      const tx = kx + Math.sin(a2) * mitad, ty = Math.min(yTob, ky + Math.cos(a2) * mitad);
      rod = [mix(rod[0], kx, w), mix(rod[1], ky, w)]; ax = mix(ax, tx, w); ay = mix(ay, ty, w);
      // EL ZAPATO SIGUE A LA PIERNA (el dueño, 13-12-2026: «la pierna se mueve pero el zapato mantiene su orientación»): gira lo que gira la
      // pantorrilla, salvo que el pie esté apoyado en el suelo (ahí pisa plano).
      if (ay < yTob - 2) giroPie = -Math.atan2(ax - rod[0], ay - rod[1]) * w;
    }
    piernas.push({ i, cad, rod, ax, ay, giro: -0.5 * alza * Math.cos(f) + giroPie, alza });
  }

  // objeto en la mano
  let objeto = null;
  if (E.objeto) {
    const O = OBJ[E.objeto], b = brazos[E.mano], Q = E.objO, ko = escalaObjeto(A, O, Q.tam);
    let ang = 0;
    // LA LINTERNA VA PERPENDICULAR AL BRAZO (el dueño, 13-12-2026: «así es como se afirma una linterna»): empuñada, cruza el puño a 90° del
    // antebrazo, con el foco hacia delante (hacia donde mira) o, con el brazo tendido al frente, hacia arriba.
    if (O.perp) {
      const ux = b.mx - b.cx, uy = b.my - b.cy, l = Math.hypot(ux, uy) || 1;
      let px = -uy / l, py = ux / l;
      if (px - 0.35 * py < 0) { px = -px; py = -py; }
      ang = Math.atan2(px, -py);
    }
    if (O.tipo === 'largo') {
      ang = b.obj;
      if (E.objeto === 'lanza') { const q = lim((Math.abs(ang) - 30) / 40); ang *= 0.15 + 0.85 * q * q * (3 - 2 * q); }
      else if (O.firme) ang *= E.objeto === 'bandera' ? 0.14 : typeof O.firme === 'number' ? O.firme : 0.35;
      ang = ang * RAD + inc * (O.firme ? 0.2 : 0.5);
      if (b.wArma > 0 && E.objeto === E.arma) ang = mix(ang, guard.angMano, b.wArma);   // recién cogida de su sitio (o a punto de dejarla): como iba guardada
      // lo que apunta hacia abajo (la espada que se lleva baja) no se clava en el suelo ni se queda en un muñón: con la mano muy baja —un
      // monstruo de brazos cortos, alguien agachado o sentado— se tiende lo que haga falta para caber entero, hasta quedar horizontal
      // (La espada que no cabe tendida —`bajoCorto`— ya apunta a donde más sitio tiene y lleva la hoja que quepa: ni se tiende ni pide caja.)
      const corta = E.objeto === 'espada' && !cabeBajo(A, E);
      if (Math.cos(ang) < 0 && !corta) {
        const largoO = puntaDe(E.objeto, O) * ko, cae = SUELO - 10 - b.my;
        if (-Math.cos(ang) * largoO > cae) ang = (ang < 0 ? -1 : 1) * Math.acos(-lim(cae / largoO));
      }
      if (E.objeto === 'espada') ang = sitioEspada(A, b, ang, ko, b.cin, xMin, xMax, yMin);   // con su hoja entera
      // Lo que se empuña (lo que no es `firme`) tiene que caber con su CAJA entera: ahora pasa por estar tendido hacia fuera (bajo, o a media
      // subida desde ahí) y con los cuatro puntos de su silueta se le salía del lienzo la esquina de la cabeza. La espada de siempre estira
      // su hoja hasta donde quepa (personaje.js): derecha se queda como estaba, y baja se le hace sitio a la hoja entera.
      const co = Math.cos(ang), so = Math.sin(ang);
      let pts = O.firme || E.objeto === 'espada' ? O.pts : cajaDe(E.objeto, O);
      if (E.objeto === 'espada' && co < 0 && !corta) { const y0 = -(104 + 162 * lim(-co / 0.5)); pts = [-54, y0, 54, y0, -54, 52, 54, 52]; }
      let dx = 0, dy2 = 0;
      for (let j = 0; j < pts.length; j += 2) {
        const px = b.mx + (pts[j] * co - pts[j + 1] * so) * ko, py = b.my + (pts[j] * so + pts[j + 1] * co) * ko;
        if (px + dx > xMax - 14) dx = xMax - 14 - px; else if (px + dx < xMin + 14) dx = xMin + 14 - px;
        if (py + dy2 > SUELO - 2) dy2 = SUELO - 2 - py; else if (py + dy2 < yMin + 14) dy2 = yMin + 14 - py;
      }
      empujaMano(b, dx, dy2);
    } else if (O.asa) {
      // Lo que se agarra por el asa queda entero del lado de fuera del puño. La cuenta de arriba (la de la muñeca) no sabe hacia dónde apunta
      // el puño, y a un cuerpo ancho con el brazo tendido no le queda sitio: aquí se mira su caja y la mano se mete hacia dentro lo que falte.
      const p0 = trazaBrazo(A, b).TF([[18, 0]])[0], w = O.m[1] * ko;
      let dx = 0, dy2 = 0;
      if (E.mano) { if (p0[0] + w > xMax - 6) dx = xMax - 6 - w - p0[0]; } else if (p0[0] - w < xMin + 6) dx = xMin + 6 + w - p0[0];
      if (p0[1] + O.m[3] * ko > SUELO - 2) dy2 = SUELO - 2 - O.m[3] * ko - p0[1]; else if (p0[1] - O.m[2] * ko < yMin + 6) dy2 = yMin + 6 + O.m[2] * ko - p0[1];
      empujaMano(b, dx, dy2);
    }
    const pu = O.asa ? trazaBrazo(A, b).TF([[18, 0]])[0] : [b.mx, b.my];   // lo que se agarra por el asa va centrado en el puño
    objeto = { nombre: E.objeto, O, x: pu[0], y: pu[1], ang, capa: b.capa, mano: E.mano, // al guardarlo en la cintura (o al sacarlo de ella) el BRAZO queda por delante de lo que lleva («al guardarlo en la cintura el brazo debe quedar por delante», el dueño, 09-12-2026): se pinta con su brazo, debajo de él
      oculto: E.espaldas ? b.capa !== DETRAS : b.capa === DETRAS || b.aCinto > 0.3, s: E.mano ? 1 : -1, c: Q.c || O.c, c2: Q.c2, tam: Q.tam, marca: Q.marca, texto: Q.texto, icono: Q.icono, espejo: E.espejo, t: E.t, abierto: E.pose !== 'teclear' };
  }
  if (objeto) {
    const n = objeto.nombre, b = brazos[E.mano], ko = escalaObjeto(A, objeto.O, E.objO.tam), [bi, bd, ba, bb] = cajaAgarre(n, objeto.O);
    const llevando = (E.pose === 'sostener' || E.pose === 'abajo') && !E.espaldas && !E.arts[0] && !E.arts[1];
    const pon = (br2, q, forma, lado) => {   // lleva una mano a un punto del lienzo, con el codo hacia fuera y abajo
      const L0 = A.brazoL; let dx = q[0] - br2.hx, dy = q[1] - br2.hy, d = Math.hypot(dx, dy) || 1;
      if (d > 0.98 * L0) { dx *= 0.98 * L0 / d; dy *= 0.98 * L0 / d; d = 0.98 * L0; }
      const hh = Math.sqrt(Math.max(0, 0.25 * L0 * L0 - 0.25 * d * d)); let nx = -dy / d, ny = dx / d; if (nx * lado + ny * 0.6 < 0) { nx = -nx; ny = -ny; }
      br2.mx = br2.hx + dx; br2.my = br2.hy + dy; br2.cx = br2.hx + dx / 2 + nx * hh * 0.9; br2.cy = br2.hy + dy / 2 + ny * hh * 0.9; br2.capa = FRENTE; br2.forma = forma; br2.dorso = true; br2.gm = 0; br2.cuelga = 0;
    };
    if (E.suelto) {
      // AL CAERSE SE LE ESCAPA: sale volando hacia donde cae la cabeza, da la vuelta, bota una vez y se queda en el suelo, más allá de ella.
      // La cuenta se hace en la pantalla (suelo horizontal) y se deshace el giro de la tarjeta para pintarlo en el lienzo.
      const q = E.suelto, rot = num(q.rot, 0), ld = num(q.lado, 1) < 0 ? -1 : 1, x = Math.max(0, num(q.k, 0));
      const h = 0.17 * H * Math.abs(Math.sin(rot)), dir = rot >= 0 ? -1 : 1, rad = Math.max(30, 0.5 * Math.max(bi + bd, ba + bb) * ko * 0.7);
      const lejos = SUELO - rad - 10, u = lim(x / 0.55);   // más allá de la coronilla, sin salirse del lienzo
      const wx = mix(ld * 140, dir * lejos, u), bote = u < 1 ? 0 : Math.abs(Math.sin((x - 0.55) * 11)) * 90 * Math.exp(-6 * (x - 0.55));
      const wy = u < 1 ? mix(340, rad, u) + 260 * 4 * u * (1 - u) : rad + bote;
      const c0 = Math.cos(rot), s0 = Math.sin(rot), vx = wx, vy = wy - h, lx = c0 * vx + s0 * vy, ly = -s0 * vx + c0 * vy;
      const giroW = dir * (u * 2 * Math.PI + 1.9 * u), ang = (giroW + rot) * ld;
      const cx0 = (bd - bi) / 2 * ko, cy0 = (bb - ba) / 2 * ko;   // el objeto gira sobre su centro
      objeto.x = CX + lx * ld - (cx0 * Math.cos(ang) - cy0 * Math.sin(ang)); objeto.y = SUELO - ly - (cx0 * Math.sin(ang) + cy0 * Math.cos(ang));
      objeto.ang = ang; objeto.suelto = true; objeto.oculto = false;
      if (!E.manos[E.mano]) b.forma = 'abierta';
    } else if (CRUZADOS[n] && (E.pose === 'sostener' || E.pose === 'usar') && !E.espaldas && !E.arts[0] && !E.arts[1] && !E.manos[0] && !E.manos[1]) {
      const C = CRUZADOS[n], s = E.mano ? 1 : -1, L0 = A.brazoL, usa = E.pose === 'usar' ? lim(E.poseK) : 0, toca = n === 'guitarra';
      const ang = -s * (C.ang + (toca ? 0 : 6 * usa * Math.sin(E.t * 6))) * RAD, sa = Math.sin(ang), ca = Math.cos(ang);
      let bx = (brazos[0].hx + brazos[1].hx) / 2 + s * (0.12 * L0 + (toca ? 0 : 16 * usa * Math.sin(E.t * 6))), by = (brazos[0].hy + brazos[1].hy) / 2 + 0.6 * L0;
      { const dx = bx - b.hx, dy = by - b.hy, d = Math.hypot(dx, dy); if (d > 0.86 * L0) { bx = b.hx + dx * 0.86 * L0 / d; by = b.hy + dy * 0.86 * L0 / d; } }   // en un cuerpo ancho, hasta donde llega la mano que lo lleva
      const ox = bx + C.a * ko * sa, oy = by - C.a * ko * ca, en = (p) => [ox - p * ko * sa, oy + p * ko * ca];
      const m1 = en(C.a); if (toca) m1[1] += 15 * usa * Math.sin(E.t * 11);   // rasguea
      pon(b, m1, toca ? 'relajada' : 'puno', s);
      const otro = brazos[1 - E.mano]; let pb = C.b;
      for (let j = 0; j < 8; j++) { const q = en(pb); if (Math.hypot(q[0] - otro.hx, q[1] - otro.hy) <= 0.97 * L0) break; pb = mix(pb, C.a, 0.2); }
      const llega = Math.hypot(en(pb)[0] - otro.hx, en(pb)[1] - otro.hy) <= 0.985 * L0;   // con los brazos cortos de un monstruo ancho la otra mano no llega: lo lleva con una
      if (llega) pon(otro, en(pb), toca ? 'agarra' : 'puno', -s);
      if (toca) {   // el codo del que rasguea, SIEMPRE hacia fuera y algo atrás, sea cual sea el cuerpo (en uno ancho se doblaba hacia dentro)
        const dx = b.mx - b.hx, dy = b.my - b.hy, d = Math.hypot(dx, dy) || 1, hh = Math.sqrt(Math.max(0.03 * L0 * L0, 0.25 * L0 * L0 - 0.25 * d * d));
        let nx = -dy / d, ny = dx / d; if (nx * s < 0) { nx = -nx; ny = -ny; }
        b.cx = b.hx + dx / 2 + nx * hh * 0.9; b.cy = b.hy + dy / 2 + ny * hh * 0.9; objeto.brazoSobre = true;
      }
      objeto.x = ox; objeto.y = oy; objeto.ang = ang; objeto.dos = llega; objeto.oculto = false; objeto.capa = FRENTE;
    } else if (n === 'guitarra' && !E.espaldas) {   // se lleva por el mástil, con la caja colgando
      const g = 176 * ko; if (E.pose === 'abajo') objeto.ang = (E.mano ? 1 : -1) * 6 * RAD + (objeto.ang - (E.mano ? 1 : -1) * 6 * RAD) * 0.15;
      objeto.x = b.mx - g * Math.sin(objeto.ang); objeto.y = b.my + g * Math.cos(objeto.ang);
    } else if (DOS_CARGA.has(n) && llevando && !E.manos[0] && !E.manos[1] && (E.mano === 0 || E.mano === 1)) {
      const L0 = A.brazoL, xm = (brazos[0].hx + brazos[1].hx) / 2 + 6, ym = (brazos[0].hy + brazos[1].hy) / 2 + 0.56 * L0;
      const ancho = (bi + bd) * ko, alto = (ba + bb) * ko, medio = Math.min(0.5 * ancho, 0.62 * L0);
      for (let i = 0; i < 2; i++) {
        const br2 = brazos[i], s = i ? 1 : -1;
        br2.mx = xm + s * medio; br2.my = ym + 0.08 * L0; br2.cx = br2.hx + s * 0.34 * L0; br2.cy = br2.hy + 0.5 * L0; br2.capa = FRENTE; br2.forma = 'plana'; br2.dorso = true; br2.gm = 0;
      }
      const ang = 0, cx0 = (bd - bi) / 2 * ko, cy0 = (bb - ba) / 2 * ko;
      const ymc = ym - Math.min(0.18 * alto, 0.12 * L0);
      objeto.x = xm - (cx0 * Math.cos(ang) - cy0 * Math.sin(ang)); objeto.y = ymc - (cx0 * Math.sin(ang) + cy0 * Math.cos(ang));
      objeto.ang = ang; objeto.dos = true; objeto.oculto = false; objeto.capa = FRENTE;
    } else if (EN_PALMA.has(n) && !E.espaldas) {
      objeto.x = b.mx - (bd - bi) / 2 * ko; objeto.y = b.my - bb * ko - 6; objeto.ang = 0; objeto.palma = true;
    } else if (E.pose === 'usar' && n === 'catalejo' && !E.espaldas) {
      // EL CATALEJO se mira por el extremo fino: ese va al ojo y el tubo sale hacia fuera, casi horizontal; la mano lo sujeta por el grueso,
      // lejos de la cara («el catalejo arréglalo», el dueño, 13-12-2026; antes la mano iba al ojo y se miraba por el extremo ancho).
      const s = E.mano ? 1 : -1, ang = -s * 151 * RAD, q = enCab(A.ojosX + s * Math.min(0.3 * A.a, 45), A.ojosY), px = s * 130 * ko, py = -97 * ko;
      const ox = q[0] - (px * Math.cos(ang) - py * Math.sin(ang)), oy = q[1] - (px * Math.sin(ang) + py * Math.cos(ang));
      // la mano, en el tubo: por el extremo grueso si llega; si no, más cerca de la cara
      for (let j = 0, u = 0.08; j < 8; j++, u += 0.09) { const hx2 = mix(ox, q[0], u), hy2 = mix(oy, q[1], u); pon(b, [hx2, hy2], 'agarra', s); if (Math.hypot(b.mx - hx2, b.my - hy2) < 2) break; }
      objeto.x = ox; objeto.y = oy; objeto.ang = ang; objeto.capa = FRENTE; objeto.oculto = false;
    } else if (E.pose === 'usar' && (USO[n] || BEBIDAS.has(n) || OBJETOS_DE_MORDER.includes(n)) && !E.espaldas) {
      // por donde se usa (la boquilla del megáfono, la cabeza del micrófono, la lente de la lupa, el visor de la cámara, el borde del vaso) va
      // a la boca o al ojo; la mano se queda en su agarre, fuera de la cara («la lupa, el micrófono», el dueño, 13-12-2026)
      const w = lim(E.poseK), sm = E.mano ? 1 : -1, U = USO[n], den = !!objeto.O.dentro, kk = ko * (objeto.O.d ? 1 : objeto.O.e || 1);
      const mu = !U && OBJETOS_DE_MORDER.includes(n);   // lo que se muerde: su parte de arriba, a la boca, apenas inclinado
      const ME = mu && MORDER_EN[n];
      const ux = U ? sm * U[0] * kk : den ? -sm * 96 * ko : ME ? ME[0] * ko : mu ? (bd - bi) / 2 * ko : 0, uy = U ? U[1] * kk : den ? -44 * ko : ME ? ME[1] * ko : mu ? ((bb - ba) / 2 - 0.22 * (ba + bb)) * ko : -ba * ko, ang = sm * (U ? U[2] : den ? -42 : ME ? ME[2] : mu ? -16 : -48) * RAD, ojo = U && U[3];
      const q = enCab(ojo ? A.ojosX + sm * Math.min(0.3 * A.a, 45) : A.bocaX + sm * (U ? 0.06 : 0.12) * A.a, ojo ? A.ojosY : A.bocaY + (n === 'microfono' ? 0.16 * A.b : 0));
      if (w > 0.5) {
        pon(b, [q[0] - (ux * Math.cos(ang) - uy * Math.sin(ang)), q[1] - (ux * Math.sin(ang) + uy * Math.cos(ang))], 'agarra', sm * 0.2);   // el codo, más abajo que afuera
        objeto.x = b.mx; objeto.y = b.my; objeto.ang = ang; objeto.capa = FRENTE; objeto.oculto = false;
      }
    }
    else if (E.vaiven && OBJETOS_COLGANTES.includes(n)) objeto.ang += E.vaiven * RAD;
  }
  if (objeto && !objeto.suelto && A.tipo !== 'monstruo' && !E.espaldas && (EN_PALMA.has(objeto.nombre) || objeto.nombre === 'globo')) {
    const b = brazos[E.mano], ko = escalaObjeto(A, objeto.O, E.objO.tam), [bi, bd] = cajaAgarre(objeto.nombre, objeto.O), s = E.mano ? 1 : -1;
    const falta = s > 0 ? cabX + A.a + bi * ko - objeto.x : objeto.x - (cabX - A.a - bd * ko);
    if (falta > 0) { b.mx += s * falta; b.cx += s * falta * 0.5; objeto.x += s * falta; }
  }
  // el arma guardada, si no es lo que lleva en la mano
  let arma = null;
  if (guard && E.arma !== E.objeto) { const O = OBJ[E.arma], Q = E.armaO; arma = { nombre: E.arma, O, x: guard.x, y: guard.y, ang: guard.ang, donde: guard.donde, mano: E.mano, s: guard.s, c: Q.c || O.c, c2: Q.c2, tam: Q.tam, marca: Q.marca, texto: Q.texto, icono: Q.icono, espejo: E.espejo, t: E.t, abierto: false }; }
  return { X, M, inc, yTob, yCad, dy, cab: { x: cabX, y: cabY, rot: rotCab }, enCab, fx, fy, brazos, piernas, objeto, arma, fase, anda, abre, mand, dobla: Math.max(ag, sen), atras: E.espaldas };
}

// ---------------------------------------------------------------------------------------------------------------------
// Catálogo: morfologías, piezas y colores
// ---------------------------------------------------------------------------------------------------------------------
const H = 860;
const TINTA = '#1f1414', CREMA = '#f1e6cc', HUESO = '#f3ead0';
const PIELES = ['#f2c7a6', '#f6d5bb', '#e9b48e', '#d99c70', '#bf8259', '#99613f', '#7a4a30', '#f0c39c'];
const PELOS_C = ['#2a2224', '#4a3020', '#7a4a22', '#b8792e', '#e3b23c', '#c8502a', '#8c8f96', '#ebe7df', '#232c4a'];
const ROPAS_C = ['#3fa58f', '#d9534a', '#3d5a9d', '#e2a33b', '#5b9bd0', '#7b5ea7', '#e07a3f', '#4c9a58', '#c94f7c', '#8a6a4f', '#5a6470', '#efe6d0', '#2f3640', '#9bbf4a', '#e8c9a0'];
const PANTS_C = ['#3d4f7d', '#4a4e57', '#6b4f3a', '#2f3640', '#5d7052', '#8a6a4f', '#3b3b58', '#7a8496'];
const ZAPAS_C = ['#d9534a', '#2f3640', '#6b4f3a', '#efe6d0', '#3d4f7d', '#e2a33b', '#4c9a58'];
const MONSTRUOS_C = ['#6cbf5a', '#8a63c9', '#4a9fd4', '#e07a3f', '#d9534a', '#3fa58f', '#e58fb1', '#d9b23c', '#7d8792', '#9bc53d', '#5a4fcf', '#b05ec9', '#48b5a6', '#c9743a'];

// Morfologías (fracciones de la altura; las alturas se normalizan para llenar el lienzo). cab = cabeza, cabW = ancho/alto de
// la cabeza, cue = cuello (negativo: la cabeza se hunde en el cuerpo), tor = torso, pna = pierna, pie = alto del tobillo,
// hom / pec / cin / cad = anchos de hombros, pecho, cintura y cadera, bra = brazo, braG / pnaG / tob = grosores, sep = separación de
// los pies, mano = tamaño de la mano, pieL = largo del pie.
// PROPORCIONES (el dueño, 07-12-2026: «los humanos se ven demasiado feos, hazlos más proporcionales, elimina las cabezas gigantes»):
// la cabeza de un adulto es del 23 al 30 % de su altura (de tres cabezas y media a cuatro y pico), con cuello, torso largo, piernas de un
// tercio largo y brazos que llegan a medio muslo; la de un niño o un «bajo», hasta el 37 %. Ninguna morfología pasa de ahí. Quien tenga que
// ser un bajito de cabeza grande y cuerpo pequeño lo pide con `talla` (más abajo): la cabeza mide lo mismo y es el cuerpo el que encoge.
const MORF = {
  medio: { cab: 0.3, cabW: 0.8, cue: 0.03, tor: 0.25, pna: 0.33, pie: 0.055, hom: 0.215, pec: 0.225, cin: 0.2, cad: 0.205, bra: 0.3, braG: 0.03, pnaG: 0.062, tob: 0.042, sep: 0.125, mano: 0.82, pieL: 0.15 },
  flaco: { cab: 0.29, cabW: 0.72, cue: 0.045, tor: 0.24, pna: 0.36, pie: 0.055, hom: 0.175, pec: 0.18, cin: 0.155, cad: 0.16, bra: 0.315, braG: 0.025, pnaG: 0.05, tob: 0.036, sep: 0.105, mano: 0.8, pieL: 0.15 },
  cabezon: { cab: 0.37, cabW: 0.9, cue: 0, tor: 0.25, pna: 0.26, pie: 0.055, hom: 0.2, pec: 0.215, cin: 0.205, cad: 0.205, bra: 0.26, braG: 0.028, pnaG: 0.058, tob: 0.042, sep: 0.115, mano: 0.8, pieL: 0.145 },
  zancudo: { cab: 0.47, cabW: 0.75, cue: -0.26, tor: 0.26, pna: 0.9, pie: 0.03, hom: 0.3, pec: 0.2, cin: 0.2, cad: 0.2, bra: 0.2, braG: 0.026, pnaG: 0.085, tob: 0.08, sep: 0.2, mano: 0.6, pieL: 0.085, libre: 1 },   // el bulto de patas largas: medio cuerpo son dos patas gordas
  redondo: { cab: 0.5, cabW: 1.07, cue: 0, tor: 0.3, pna: 0.13, pie: 0.03, hom: 0.18, pec: 0.195, cin: 0.2, cad: 0.2, bra: 0.2, braG: 0.024, pnaG: 0.046, tob: 0.036, sep: 0.11, mano: 0.7, pieL: 0.06 },   // medido en el canal: cabeza casi redonda, cuerpo del 57 % de su ancho (70-90 % con los brazos)
  monigote: { cab: 0.5, cabW: 1.3, cue: 0, tor: 0.26, pna: 0.13, pie: 0.03, hom: 0.15, pec: 0.165, cin: 0.17, cad: 0.17, bra: 0.185, braG: 0.024, pnaG: 0.046, tob: 0.036, sep: 0.095, mano: 0.7, pieL: 0.06 },   // el del dibujo simple: casi todo cabeza, cuerpo y patas cortos
  bulto: { cab: 0.78, cabW: 0.6, cue: -0.5, tor: 0.5, pna: 0.12, pie: 0.05, hom: 0.53, pec: 0.2, cin: 0.2, cad: 0.2, bra: 0.25, braG: 0.028, pnaG: 0.04, tob: 0.034, sep: 0.13, mano: 0.62, pieL: 0.1, libre: 1 },   // figura de una pieza: la «cabeza» es todo el cuerpo y el torso queda dentro
  bajo: { cab: 0.33, cabW: 0.96, cue: -0.01, tor: 0.3, pna: 0.23, pie: 0.055, hom: 0.29, pec: 0.33, cin: 0.35, cad: 0.34, bra: 0.26, braG: 0.034, pnaG: 0.072, tob: 0.05, sep: 0.17, mano: 0.88, pieL: 0.155 },
  huevo: { cab: 0.27, cabW: 0.84, cue: -0.015, tor: 0.38, pna: 0.22, pie: 0.05, hom: 0.25, pec: 0.37, cin: 0.47, cad: 0.42, bra: 0.28, braG: 0.03, pnaG: 0.06, tob: 0.042, sep: 0.19, mano: 0.8, pieL: 0.15 },
  nino: { cab: 0.36, cabW: 0.92, cue: 0.005, tor: 0.25, pna: 0.25, pie: 0.05, hom: 0.185, pec: 0.2, cin: 0.2, cad: 0.2, bra: 0.24, braG: 0.027, pnaG: 0.054, tob: 0.04, sep: 0.105, mano: 0.72, pieL: 0.13 },
  alto: { cab: 0.245, cabW: 0.76, cue: 0.045, tor: 0.27, pna: 0.4, pie: 0.05, hom: 0.2, pec: 0.205, cin: 0.17, cad: 0.175, bra: 0.345, braG: 0.026, pnaG: 0.052, tob: 0.037, sep: 0.11, mano: 0.82, pieL: 0.155 },
  pera: { cab: 0.29, cabW: 0.8, cue: 0.015, tor: 0.3, pna: 0.28, pie: 0.055, hom: 0.19, pec: 0.215, cin: 0.29, cad: 0.345, bra: 0.29, braG: 0.029, pnaG: 0.07, tob: 0.045, sep: 0.16, mano: 0.8, pieL: 0.15 },
  fuerte: { cab: 0.25, cabW: 0.88, cue: -0.005, tor: 0.34, pna: 0.31, pie: 0.055, hom: 0.37, pec: 0.4, cin: 0.27, cad: 0.25, bra: 0.33, braG: 0.052, pnaG: 0.072, tob: 0.05, sep: 0.15, mano: 1, pieL: 0.165 },
};
export const MORFOLOGIAS = Object.freeze(Object.keys(MORF));
// Tallas: lo que mide el CUERPO (de la barbilla al suelo) respecto a lo normal de su morfología. La cabeza se queda como está: un
// `bajito` es una cabeza normal sobre un cuerpo pequeño (cabeza ≈ 38 % de la figura; nunca más del 43 %), y un `gigante`, un cuerpo
// enorme con la cabeza pequeña. Vale para cualquier morfología (un fuerte bajito, una pera alta) y cambia también su altura en metros.
const TALLA = { mini: 0.5, bajito: 0.68, normal: 1, alto: 1.14, gigante: 1.32 };
export const TALLAS = Object.freeze(Object.keys(TALLA));
/** de una morfología y una talla: las alturas de cada tramo (sin normalizar) y cuánto cambian los anchos y la estatura */
function tramos(m, talla, cab, tor, pna, cue) {
  const kT = TALLA[talla] ?? 1, cue1 = cue, tor1 = tor, pna1 = pna, pie1 = m.pie, resto1 = cue1 + tor1 + pna1 + pie1;
  const cueT = cue1 * kT, torT = tor1 * Math.pow(kT, 0.85), pnaT = pna1 * Math.pow(kT, 1.15), pieT = pie1 * Math.pow(kT, 0.5), restoT = cueT + torT + pnaT + pieT;
  const cabT = m.libre ? cab : Math.min(cab, 0.754 * restoT);                       // la cabeza no pasa del 43 % de la figura
  return { kT, cab: cabT, cue: cueT, tor: torT, pna: pnaT, pie: pieT, suma: cabT + restoT, estatura: (cabT + restoT) / (cab + resto1), cuerpo: restoT / resto1 };
}
// forma de la cabeza: superelipse de arriba (nSup) y de abajo (nInf), barbilla (ancho al 80 % / ancho máximo) y cono (se estrecha arriba)
const CARAS = {
  ovalo: { nSup: 2.3, nInf: 2.25, menton: 0.76, cono: 0 },
  redonda: { nSup: 2.1, nInf: 2.1, menton: 0.9, cono: 0 },
  bulto: { nSup: 2.5, nInf: 4.2, menton: 1.02, cono: 0.1 },
  tubo: { nSup: 4.5, nInf: 7, menton: 1, cono: 0 },   // un saco: redondo arriba, casi recto abajo
  caja: { nSup: 3.0, nInf: 2.9, menton: 0.92, cono: 0 },
  huevo: { nSup: 2.3, nInf: 2.05, menton: 0.6, cono: 0 },
  pera: { nSup: 2.1, nInf: 2.7, menton: 1.06, cono: 0.24 },
};
export const CARAS_DIBU = Object.freeze(Object.keys(CARAS));
// ojos: d = diámetro del ojo cercano (fracción del ANCHO DE LA CABEZA: así un ojo no se come una cabeza pequeña), ratio = lejano/cercano,
// sep = distancia entre centros / suma de radios (< 1 se montan; dos aros que se tocan justo parecen gafas, por eso no hay 1),
// alto = alto/ancho, pup = pupila, y = altura en la cabeza (los ojos van hacia la mitad de la cara, con frente encima, no pegados a la coronilla)
const OJOS = {
  grandes: { d: [0.29, 0.34], ratio: [0.84, 0.93], sep: [0.8, 0.9], alto: [1.08, 1.2], pup: [0.44, 0.52], y: [-0.2, -0.05] },
  saltones: { d: [0.34, 0.39], ratio: [0.86, 0.95], sep: [0.8, 0.88], alto: [1.02, 1.12], pup: [0.36, 0.44], y: [-0.3, -0.12] },
  separados: { d: [0.2, 0.24], ratio: [0.86, 0.95], sep: [1.5, 1.8], alto: [1, 1.15], pup: [0.46, 0.54], y: [-0.16, 0] },
  medios: { d: [0.24, 0.29], ratio: [0.85, 0.95], sep: [1.12, 1.3], alto: [1.1, 1.2], pup: [0.42, 0.5], y: [-0.18, -0.03] },
  altos: { d: [0.19, 0.23], ratio: [0.86, 0.95], sep: [1.15, 1.35], alto: [1.4, 1.65], pup: [0.48, 0.56], y: [-0.2, -0.04] },
  punto: { d: [0.07, 0.09], ratio: [0.88, 1], sep: [3, 4], alto: [1, 1.1], pup: [1, 1], y: [-0.12, 0.04], punto: true },
  bultito: { d: [0.085, 0.1], ratio: [0.94, 1], sep: [2.3, 2.7], alto: [1, 1.1], pup: [1, 1], y: [-0.56, -0.48], punto: true },   // los del bulto: dos puntos arriba, bien separados
  bolita: { d: [0.115, 0.135], ratio: [0.92, 1], sep: [1.7, 2], alto: [1, 1.1], pup: [1, 1], y: [-0.14, 0], punto: true },   // el punto gordo del dibujo simple
};
export const OJOS_DIBU = Object.freeze(Object.keys(OJOS));
// narices: perfil abierto que apunta hacia donde mira, en unidades de su tamaño (x hacia delante, y hacia abajo); alto = lo que baja;
// t = su tamaño, en anchos de cabeza (pequeña: una nariz, no un pico que le saca media cara)
const NARIZ = {
  cuna: { p: [[0, 0], [0.25, -0.02], [0.57, 0.02], [0.86, 0.125], [1, 0.3], [0.89, 0.46], [0.61, 0.54], [0.32, 0.57], [0.11, 0.61]], t: [0.2, 0.27], alto: 0.61 },
  gancho: { p: [[0, 0], [0.2, 0.04], [0.5, 0.2], [0.74, 0.5], [0.8, 0.8], [0.66, 0.96], [0.42, 0.98], [0.2, 0.92], [0.06, 0.86]], t: [0.18, 0.24], alto: 0.98 },
  pico: { p: [[0, 0], [0.3, 0.06], [0.66, 0.2], [1, 0.4], [0.7, 0.47], [0.38, 0.5], [0.12, 0.5]], t: [0.2, 0.26], alto: 0.5 },
  patata: { p: [[0.05, 0], [0.4, -0.08], [0.78, 0.08], [0.96, 0.4], [0.82, 0.72], [0.5, 0.86], [0.2, 0.78], [0.04, 0.6]], t: [0.16, 0.21], alto: 0.86 },
  bola: { p: [[0.16, 0.1], [0.5, -0.04], [0.86, 0.14], [1, 0.5], [0.86, 0.86], [0.5, 1], [0.16, 0.88], [0, 0.6]], t: [0.13, 0.17], alto: 1 },
  chata: { p: [[0, 0.1], [0.4, 0], [0.86, 0.2], [1, 0.6], [0.7, 0.95], [0.3, 1]], t: [0.09, 0.12], alto: 1 },
  ninguna: null,
};
export const NARICES = Object.freeze(Object.keys(NARIZ));
const PELO = { calvo: 1, corto: 1, tupe: 1, rizado: 1, pincho: 1, entradas: 1, corona: 1, cresta: 1, melena: 1, largo: 1, coleta: 1, mono: 1, coletas: 1 };
export const PELOS_DIBU = Object.freeze(Object.keys(PELO));
const BARBA = { completa: 1, perilla: 1 }, BIGOTE = { cepillo: 1, manillar: 1, morsa: 1 }, CEJAS = { finas: 0.014, normales: 0.024, gruesas: 0.036 };
// gafas y lo demás que va en los ojos. Con cristales, los ojos pasan a ser dos puntos tras el cristal; `ojos`: los del personaje se quedan como son
const GAFAS = { redondas: {}, cuadradas: {}, sol: { oscuras: true }, buceo: { banda: true }, monoculo: { ojos: true }, parche: { ojos: true }, antifaz: { ojos: true } };
export const BARBAS = Object.freeze(Object.keys(BARBA)), BIGOTES = Object.freeze(Object.keys(BIGOTE)), GAFAS_DIBU = Object.freeze(Object.keys(GAFAS));
// sombreros y tocados (los quince primeros son los de siempre; ver TOPE_SOMB para lo que levantan y SOMB_C para su color de fábrica)
const SOMB = { gorra: 1, gorro: 1, ducha: 1, copa: 1, corona: 1, casco: 1, chef: 1, ala: 1, mago: 1, boina: 1, lazo: 1, cinta: 1, panuelo: 1, vikingo: 1, policia: 1,
  vaquero: 1, tricornio: 1, bombin: 1, capucha: 1, turbante: 1, militar: 1, minero: 1, explorador: 1, birrete: 1, paja: 1, laurel: 1, romano: 1, faraon: 1, astronauta: 1,
  auriculares: 1, orejeras: 1, diadema: 1, flor: 1, napoleon: 1, bruja: 1, enfermera: 1, fez: 1, mexicano: 1, fiesta: 1, cuernos: 1, aureola: 1 };
const SOMB_ABIERTO = new Set(['lazo', 'cinta', 'flor', 'corona', 'laurel', 'auriculares', 'orejeras', 'diadema', 'cuernos', 'aureola', 'astronauta', 'faraon', 'enfermera', 'fiesta', 'birrete']);   // no tapan la coronilla: el pelo se ve entero
export const SOMBREROS_DIBU = Object.freeze(Object.keys(SOMB));
// prendas: manga (0 sin, 1 corta, 2 larga), cuello, largoK (cuánto de la pierna tapa: 0 = hasta la cadera) y vuelo de la falda.
// `mangaC2`: las mangas son de la camisa de debajo (color 2); `lleva`: complementos que trae puestos; `conjunto`: el pantalón es de la misma tela;
// `piel`: el torso va al aire (su color es el de la piel)
const PRENDA = {
  camiseta: { manga: 1, cuello: 'redondo', largoK: 0, vuelo: 1 },
  camisa: { manga: 2, cuello: 'camisa', largoK: 0, vuelo: 1 },
  sudadera: { manga: 2, cuello: 'capucha', largoK: 0, vuelo: 1 },
  jersey: { manga: 2, cuello: 'alto', largoK: 0, vuelo: 1 },
  traje: { manga: 2, cuello: 'traje', largoK: 0.08, vuelo: 1 },
  tirantes: { manga: 0, cuello: 'u', largoK: 0, vuelo: 1 },
  peto: { manga: 1, cuello: 'redondo', largoK: 0, vuelo: 1 },
  vestido: { manga: 1, cuello: 'redondo', largoK: 0.5, vuelo: 1.5 },
  tunica: { manga: 2, cuello: 'v', largoK: 0.97, vuelo: 1.22 },
  bata: { manga: 2, cuello: 'traje', largoK: 0.56, vuelo: 1.06, pantalon: true },             // `pantalon`: aunque sea larga, debajo se ve lo de las piernas
  polo: { manga: 1, cuello: 'camisa', largoK: 0, vuelo: 1 },
  chaqueta: { manga: 2, cuello: 'chaqueta', largoK: 0, vuelo: 1 },                           // abierta, con la camiseta (color 2) debajo
  abrigo: { manga: 2, cuello: 'traje', largoK: 0.58, vuelo: 1.08, pantalon: true },          // largo y cruzado, con solapas y botones
  chaleco: { manga: 2, cuello: 'traje', largoK: 0, vuelo: 1, mangaC2: true },                // sobre una camisa del color 2
  armadura: { manga: 2, cuello: 'gola', largoK: 0.1, vuelo: 1.05, lleva: ['hombreras'] },    // peto de metal con hombreras
  poncho: { manga: 2, cuello: 'v', largoK: 0, vuelo: 1, mangaC2: true },
  mono: { manga: 2, cuello: 'camisa', largoK: 0, vuelo: 1, conjunto: true },                 // de una pieza, con cremallera (mecánico, astronauta, preso)
  toga: { manga: 1, cuello: 'v', largoK: 0.9, vuelo: 1.16, lleva: ['banda'] },               // túnica clara con el paño cruzado al hombro
  kimono: { manga: 2, cuello: 'cruzado', largoK: 0.9, vuelo: 1.1 },                          // cruzado, con faja ancha del color 2
  pieles: { manga: 0, cuello: 'hombro', largoK: 0.3, vuelo: 1.06 },                          // a un solo hombro, con el bajo a picos (prehistoria)
  desnudo: { manga: 0, cuello: 'ninguno', largoK: 0, vuelo: 1, piel: true },                 // el torso al aire (playa, boxeo, sumo)
};
export const PRENDAS = Object.freeze(Object.keys(PRENDA));
const PATRON = { liso: 1, franja: 1, rayas: 1, topos: 1, mitad: 1, botones: 1, emblema: 1,
  rayas_v: 1, cuadros: 1, rombos: 1, zigzag: 1, flores: 1, camuflaje: 1, estrella: 1, corazon: 1, rayo: 1, cruz: 1 };
export const PATRONES_DIBU = Object.freeze(Object.keys(PATRON));
const SOLO_DELANTE = new Set(['emblema', 'estrella', 'corazon', 'rayo', 'cruz', 'botones']), POR_TODO = new Set(['topos', 'flores', 'rayas_v', 'cuadros', 'camuflaje']);
// lo de las piernas: t = cómo se pinta, k = hasta dónde llega (fracción de la pierna)
const PIERNAS = { pantalon: { t: 'pantalon' }, corto: { t: 'corto', k: 0.42 }, falda: { t: 'falda', k: 0.46 }, nada: { t: 'nada' },
  bermudas: { t: 'corto', k: 0.62 }, banador: { t: 'corto', k: 0.2 }, minifalda: { t: 'falda', k: 0.28 }, falda_larga: { t: 'falda', k: 0.88 } };
export const PIERNAS_DIBU = Object.freeze(Object.keys(PIERNAS));
const CALZADO = { zapatilla: 1, zapato: 1, bota: 1, fino: 1, descalzo: 1, sandalia: 1, chancla: 1, bota_alta: 1, tacon: 1, pantufla: 1, aleta: 1, zapaton: 1 };
export const CALZADOS = Object.freeze(Object.keys(CALZADO));
const COMP = { cinturon: 1, corbata: 1, pajarita: 1, capa: 1, bufanda: 1, delantal: 1, insignia: 1,
  mochila: 1, bolso: 1, guantes: 1, medalla: 1, hombreras: 1, tirantes: 1, panuelo_cuello: 1, banda: 1, alas: 1, alas_murcielago: 1, estetoscopio: 1, perlas: 1, guirnalda: 1 };
export const COMPLEMENTOS = Object.freeze(Object.keys(COMP));
// lo que un monstruo puede llevar encima (un bulto sin cuello ni hombros: no todo le sirve)
const COMP_M = new Set(['cinturon', 'corbata', 'pajarita', 'capa', 'bufanda', 'delantal', 'insignia', 'guantes', 'medalla', 'tirantes', 'banda', 'alas', 'alas_murcielago', 'perlas', 'guirnalda']);
export const COMPLEMENTOS_MONSTRUO = Object.freeze([...COMP_M]);
const MANGA = { sin: 0, corta: 1, larga: 2 }, LARGO = { cadera: 0, muslo: 0.28, rodilla: 0.52, pies: 0.97 };
// oficios: un atajo que fija piezas (lo que se dé a mano sigue mandando)
const ROLES = {
  rey: { genero: 'hombre', sombrero: 'corona', colorSombrero: '#e9c46a', prenda: 'tunica', ropa: '#a8322d', ropa2: '#e9c46a', complementos: ['capa'], edad: 'adulto' },
  reina: { genero: 'mujer', sombrero: 'corona', colorSombrero: '#e9c46a', prenda: 'vestido', largo: 'pies', ropa: '#7b5ea7', ropa2: '#e9c46a' },
  mago: { sombrero: 'mago', colorSombrero: '#3d4f9d', prenda: 'tunica', ropa: '#3d4f9d', ropa2: '#e9c46a', barba: 'completa', bigote: 'morsa', edad: 'viejo', genero: 'hombre' },
  cocinero: { sombrero: 'chef', colorSombrero: '#f4f1ea', prenda: 'camisa', ropa: '#f4f1ea', complementos: ['delantal'] },
  policia: { sombrero: 'policia', colorSombrero: '#2c4470', prenda: 'camisa', ropa: '#3d5a9d', pantalon: '#26344d', patron: 'botones', complementos: ['insignia', 'cinturon'] },
  obrero: { sombrero: 'casco', colorSombrero: '#f2c230', prenda: 'peto', ropa: '#e07a3f', ropa2: '#efe6d0', calzado: 'bota' },
  oficinista: { prenda: 'traje', ropa: '#4a4e57', complementos: ['corbata'], calzado: 'zapato', sombrero: null },
  cientifico: { prenda: 'bata', ropa: '#f4f1ea', ropa2: '#5b9bd0', gafas: 'redondas', sombrero: null },
  medico: { prenda: 'bata', ropa: '#f4f1ea', ropa2: '#3fa58f', complementos: ['insignia'], sombrero: null },
  granjero: { sombrero: 'ala', colorSombrero: '#d9b25c', prenda: 'peto', ropa: '#4c6fa8', ropa2: '#d9534a', calzado: 'bota' },
  pirata: { sombrero: 'panuelo', colorSombrero: '#c0392b', prenda: 'camisa', manga: 'corta', patron: 'rayas', ropa: '#efe6d0', ropa2: '#2f3640', calzado: 'bota', complementos: ['cinturon'] },
  vikingo: { sombrero: 'vikingo', colorSombrero: '#9aa7b4', prenda: 'tunica', largo: 'muslo', ropa: '#8a6a4f', ropa2: '#d9b25c', barba: 'completa', bigote: 'morsa', genero: 'hombre', calzado: 'bota', complementos: ['cinturon'] },
  deportista: { prenda: 'tirantes', piernas: 'corto', calzado: 'zapatilla', sombrero: 'cinta', patron: 'franja' },
  ladron: { sombrero: 'gorro', colorSombrero: '#2f3640', prenda: 'jersey', patron: 'rayas', ropa: '#2f3640', ropa2: '#efe6d0', pantalon: '#2f3640' },
  campesina: { genero: 'mujer', prenda: 'vestido', complementos: ['delantal'], sombrero: 'panuelo' },
  caballero: { sombrero: 'casco', colorSombrero: '#aab4c0', prenda: 'jersey', ropa: '#9aa7b4', ropa2: '#7d8792', pantalon: '#5a6470', calzado: 'bota', complementos: ['cinturon', 'capa'] },
};
export const ROLES_DIBU = Object.freeze(Object.keys(ROLES));
// ---------------------------------------------------------------------------------------------------------------------
// Vestuarios: un tema viste al personaje de arriba abajo (`vestuario: 'oeste'` en la ficha). De cada pieza sale UNA opción con el
// dado del tema: el mismo personaje con el mismo tema va siempre igual, y dos personajes del mismo tema van distintos pero a juego.
// Opciones separadas por «|», con su peso («*n»; 1 si no lo trae); «-» = sin ella; en `complementos`, varios a la vez con «+». Las
// claves que acaban en «_m» son las de ellas. Los colores son listas de las que sale uno («=ropa»: el mismo que la prenda). `si`: lo
// que cambia según la prenda que haya salido. Lo que la ficha fija a mano manda sobre el tema, y un oficio (`rol`), también.
// ---------------------------------------------------------------------------------------------------------------------
const TONO = { negro: '#2f3640', gris: '#5a6470', marino: '#26344d', azul: '#3d5a9d', celeste: '#5b9bd0', blanco: '#f4f1ea', crema: '#efe6d0', rojo: '#d9534a', granate: '#a8322d', verde: '#4c9a58', oliva: '#5d7052',
  caqui: '#c9b68a', marron: '#8a6a4f', cuero: '#6b4f3a', mostaza: '#e2a33b', naranja: '#e07a3f', rosa: '#c94f7c', morado: '#7b5ea7', turquesa: '#3fa58f', oro: '#e9c46a', plata: '#aab4c0', vaquero: '#3d4f7d', lima: '#9bbf4a', paja: '#e2c27a' };
const VESTUARIO = (({ negro, gris, marino, azul, celeste, blanco, crema, rojo, granate, verde, oliva, caqui, marron, cuero, mostaza, naranja, rosa, morado, turquesa, oro, plata, vaquero, lima, paja }) => ({
  calle: { prenda: 'camiseta*4|sudadera*3|camisa*2|chaqueta*3|polo*2|jersey*2', prenda_m: 'camiseta*3|vestido*3|jersey*2|chaqueta*3|sudadera*2|tirantes|polo', sombrero: '-*6|gorra*2|gorro', sombrero_m: '-*6|gorra|gorro|lazo|flor', gafas: '-*9|sol',
    calzado: 'zapatilla*4|zapato|bota', complementos: '-*6|mochila*2|bolso|cinturon', complementos_m: '-*5|bolso*3|mochila' },
  oficina: { prenda: 'traje*4|camisa*3|chaleco*2', prenda_m: 'chaqueta*3|camisa*3|traje*2|vestido*2', sombrero: '-', calzado: 'zapato', calzado_m: 'zapato*2|fino*2|tacon', piernas: 'pantalon', piernas_m: 'pantalon*2|falda*2',
    complementos: 'corbata*5|-*2|pajarita|tirantes+corbata', complementos_m: '-*4|bolso*2|perlas', ropa: [gris, marino, negro, azul], pantalon: [gris, marino, negro] },
  fiesta: { prenda: 'traje*5|chaleco', prenda_m: 'vestido', largo_m: 'rodilla|pies', sombrero: '-*6|copa|fiesta', sombrero_m: '-*6|diadema|flor|fiesta', calzado: 'zapato', calzado_m: 'tacon*3|fino', piernas: 'pantalon',
    complementos: 'pajarita*5|corbata*2|pajarita+banda', complementos_m: 'perlas*3|-*2|bolso|perlas+bolso', ropa: [negro, marino, granate, morado], ropa_m: [rojo, morado, rosa, turquesa, negro, oro], pantalon: [negro, marino] },
  deporte: { prenda: 'tirantes*3|camiseta*3|polo', patron: 'franja*3|liso*2|rayas_v|estrella|rayo', piernas: 'corto*4|bermudas|pantalon', sombrero: '-*3|cinta*2|gorra', gafas: '-', calzado: 'zapatilla', complementos: '-*5|medalla' },
  playa: { prenda: 'desnudo*3|polo*3|tirantes*2|camiseta', prenda_m: 'tirantes*3|vestido*3|camiseta*2', patron: 'flores*4|liso*2|rayas|topos', piernas: 'banador*3|bermudas*3|corto*2', piernas_m: 'corto*3|minifalda*2|falda|banador',
    sombrero: '-*3|ala*2|gorra*2|paja', sombrero_m: '-*2|ala*3|flor*2|gorra', gafas: 'sol*4|-*5|buceo', calzado: 'chancla*4|sandalia*3|descalzo*3|aleta', complementos: '-*5|guirnalda*2' },
  invierno: { prenda: 'abrigo*4|jersey*3|sudadera*2|chaqueta*2', patron: 'liso*4|rombos|zigzag|cuadros', sombrero: 'gorro*5|orejeras*2|-*2|capucha', complementos: 'bufanda*5|bufanda+guantes*4|guantes*2|-', calzado: 'bota*4|bota_alta*2', piernas: 'pantalon' },
  noche: { prenda: 'camisa*3|camiseta*2|bata*2', patron: 'rayas_v*4|topos*2|estrella|liso|cuadros', conjunto: true, piernas: 'pantalon*3|corto', sombrero: '-*4|gorro', gafas: '-', calzado: 'pantufla*4|descalzo*2', complementos: '-',
    ropa: [celeste, rosa, crema, turquesa, morado, lima] },
  escuela: { prenda: 'polo*3|camisa*3|jersey*2|sudadera', prenda_m: 'polo*3|camisa*2|jersey*2|vestido*2', piernas: 'pantalon*2|corto*2|bermudas', piernas_m: 'falda*4|pantalon*2|corto', sombrero: '-*6|gorra', sombrero_m: '-*5|lazo*2|cinta',
    complementos: 'mochila*5|-*2|mochila+corbata', calzado: 'zapatilla*3|zapato*2' },
  cocina: { prenda: 'camisa*3|polo', sombrero: 'chef*5|panuelo|-', complementos: 'delantal*4|delantal+panuelo_cuello*2', calzado: 'zapato|zapatilla', piernas: 'pantalon', ropa: [blanco], colorSombrero: [blanco], pantalon: [negro, gris, marino] },
  hospital: { prenda: 'bata*4|camisa*2|polo', sombrero: '-', sombrero_m: '-*3|enfermera*2', gafas: '-*4|redondas', complementos: 'estetoscopio*4|insignia*2|-|estetoscopio+insignia', calzado: 'zapatilla|zapato', piernas: 'pantalon',
    ropa: [blanco, celeste, turquesa], ropa2: [turquesa, celeste, azul], pantalon: [celeste, turquesa, blanco, marino] },
  ciencia: { prenda: 'bata', sombrero: '-', gafas: 'redondas*3|cuadradas*2|buceo*2|-*2', complementos: '-*3|guantes*2|insignia', calzado: 'zapato|zapatilla', ropa: [blanco], ropa2: [celeste, turquesa, morado, lima] },
  obra: { prenda: 'peto*3|camisa*2|camiseta*2|mono*2|chaleco', patron: 'cuadros*2|liso*3', sombrero: 'casco*6|minero|gorra|-', colorSombrero: ['#f2c230', '#f2c230', naranja, blanco], complementos: '-*3|guantes*2|cinturon*2|guantes+cinturon', calzado: 'bota',
    piernas: 'pantalon', ropa: [naranja, mostaza, azul, vaquero, rojo], ropa2: [crema, blanco, '#f2c230'] },
  granja: { prenda: 'peto*4|camisa*3|chaleco', prenda_m: 'peto*2|vestido*3|camisa*2', patron: 'cuadros*4|liso*2', sombrero: 'ala*4|paja|gorra|-*2', sombrero_m: 'ala*3|panuelo*3|-*2', complementos: '-*3|tirantes*2|panuelo_cuello*2', complementos_m: '-*2|delantal*3|panuelo_cuello',
    calzado: 'bota*3|bota_alta*2', colorSombrero: ['#d9b25c', '#c9955a', paja], ropa: [vaquero, rojo, verde, mostaza, marron], pantalon: [vaquero, marron, oliva] },
  oeste: { prenda: 'chaleco*4|camisa*3|poncho*2|abrigo', prenda_m: 'camisa*3|chaleco*2|vestido*3', patron: 'liso*3|cuadros*2|botones*2', sombrero: 'vaquero*9|-', gafas: '-', complementos: 'panuelo_cuello*4|panuelo_cuello+cinturon*3|insignia+cinturon*2|cinturon', calzado: 'bota*3|bota_alta',
    colorSombrero: [marron, cuero, crema, negro, '#c9955a'], ropa: [marron, cuero, granate, negro, oliva, mostaza], ropa2: [crema, blanco, rojo, celeste], pantalon: [vaquero, marron, cuero, gris] },
  pirata: { prenda: 'camisa*4|chaleco*2|abrigo*2|tirantes', patron: 'rayas*4|liso*3', sombrero: 'panuelo*4|tricornio*4|-', gafas: 'parche*4|-*5', complementos: 'cinturon*4|banda*2|cinturon+banda', calzado: 'bota_alta*3|bota*2|descalzo', piernas: 'pantalon*3|bermudas*2',
    colorSombrero: [rojo, negro, granate, marino], ropa: [crema, rojo, negro, granate, marino], ropa2: [negro, crema, rojo, oro], pantalon: [marron, negro, marino, cuero] },
  medieval: { prenda: 'tunica*4|camisa*2|chaleco*2|jersey', prenda_m: 'vestido*4|tunica*2', largo: 'muslo*3|rodilla*2', largo_m: 'pies*3|rodilla', patron: 'liso', sombrero: '-*5|capucha*2|gorro|ala', sombrero_m: '-*4|panuelo*3|capucha|diadema', gafas: '-',
    complementos: 'cinturon*5|-*2|cinturon+bolso', complementos_m: 'cinturon*3|delantal*3|-*2', calzado: 'bota*3|zapato|descalzo', ropa: [marron, oliva, crema, granate, mostaza, gris, verde], ropa2: [crema, cuero, oro], pantalon: [marron, cuero, gris, oliva] },
  batalla: { prenda: 'armadura*5|tunica*2', largo: 'muslo', patron: 'liso', sombrero: 'casco*5|-*2|capucha', gafas: '-', complementos: 'cinturon*3|capa*2|cinturon+capa*2', calzado: 'bota*2|bota_alta', colorSombrero: [plata, '#9aa7b4'],
    ropa: [plata, '#9aa7b4', '#8c96a3'], ropa2: [rojo, azul, oro, verde], pantalon: [gris, negro, marron] },
  vikingos: { prenda: 'tunica*4|chaleco*2|pieles', largo: 'muslo', patron: 'liso', sombrero: 'vikingo*5|-*2|capucha', gafas: '-', complementos: 'cinturon*4|capa*2|cinturon+capa*2', calzado: 'bota*3|bota_alta', ropa: [marron, oliva, granate, gris, cuero], ropa2: [mostaza, crema, cuero] },
  realeza: { prenda: 'tunica*3|abrigo*2|traje', prenda_m: 'vestido', largo_m: 'pies', patron: 'liso', sombrero: 'corona*6|diadema', sombrero_m: 'diadema*4|corona*4', complementos: 'capa*4|capa+medalla*2|banda+medalla*2|capa+hombreras', complementos_m: 'perlas*3|capa*2|perlas+capa*2',
    calzado: 'zapato|bota', calzado_m: 'fino|tacon', colorSombrero: [oro], ropa: [granate, morado, marino, azul, rojo], ropa2: [oro] },
  magia: { prenda: 'tunica*5|abrigo', largo: 'pies', patron: 'estrella*3|liso*3', sombrero: 'mago*5|capucha*2|-', sombrero_m: 'bruja*5|capucha*2|mago', complementos: 'capa*3|cinturon*2|-*2', calzado: 'bota|zapato|fino', colorSombrero: '=ropa',
    ropa: [morado, marino, negro, '#3d4f9d', oliva], ropa2: [oro, plata, lima] },
  terror: { prenda: 'tunica*3|traje*2|mono', largo: 'pies', patron: 'liso', sombrero: 'cuernos*3|bruja*2|capucha*2|copa|-', complementos: 'capa*4|alas_murcielago*2|-', calzado: 'bota|zapato', colorSombrero: '=ropa', ropa: [negro, granate, morado], ropa2: [rojo, negro, lima],
    si: { tunica: {}, traje: { largo: 'cadera' }, mono: { largo: 'cadera' } } },
  cielo: { prenda: 'tunica', largo: 'pies', patron: 'liso', sombrero: 'aureola*5|laurel|-', gafas: '-', complementos: 'alas*5|alas+banda', calzado: 'sandalia|descalzo', ropa: [blanco, crema, '#e8f0f7'], ropa2: [oro, celeste], colorSombrero: ['#f6d55c'] },
  roma: { prenda: 'toga*5|tunica*2|armadura*2', patron: 'liso', sombrero: 'laurel*4|-*4', sombrero_m: 'laurel*2|-*4|diadema|cinta', gafas: '-', calzado: 'sandalia', complementos: '-*4|capa|cinturon', ropa: [blanco, crema], ropa2: [granate, morado, oro, rojo], colorSombrero: [oro, '#5c9a4a'],
    si: { armadura: { sombrero: 'romano*5|-', sombrero_m: 'romano*5|-', largo: 'muslo', complementos: 'capa*3|cinturon|capa+cinturon', ropa: ['#c9a227', plata, '#b08d57'], ropa2: [granate, rojo], colorSombrero: ['#c9a227', plata] } } },
  egipto: { prenda: 'desnudo*3|tunica*3|tirantes*2', prenda_m: 'vestido*3|tunica*2', largo_m: 'pies*2|rodilla', patron: 'liso', piernas: 'falda*3|corto', sombrero: 'faraon*4|-*4|cinta*2', sombrero_m: 'diadema*3|-*3|cinta*2|faraon', gafas: '-',
    complementos: 'guirnalda*3|cinturon*3|-*2|guirnalda+cinturon*2', calzado: 'sandalia*3|descalzo*2', ropa: [blanco, crema], ropa2: [oro, turquesa], pantalon: [blanco, crema], colorSombrero: [oro], colorComplementos: [oro, turquesa] },
  prehistoria: { prenda: 'pieles', patron: 'topos*3|liso*2', sombrero: '-', gafas: '-', calzado: 'descalzo', complementos: '-*3|perlas', ropa: [marron, mostaza, cuero, naranja, '#c9955a'], ropa2: [cuero, negro, marron], colorComplementos: ['#f3ead0'] },
  selva: { prenda: 'camisa*4|chaleco*2|polo', patron: 'botones*3|liso', piernas: 'bermudas*3|pantalon*2|corto', sombrero: 'explorador*6|ala*2|-', complementos: 'mochila*3|cinturon*2|panuelo_cuello*2|mochila+cinturon*2', calzado: 'bota*3|bota_alta',
    ropa: [caqui, oliva, crema], ropa2: [crema, blanco, oliva], pantalon: [caqui, oliva, marron], colorSombrero: [caqui, crema, '#d9c9a0'] },
  desierto: { prenda: 'tunica*4|chaleco', patron: 'liso', sombrero: 'turbante*6|fez*2|-', gafas: '-', calzado: 'sandalia*3|descalzo|bota', complementos: 'cinturon*3|banda*2|-*2', ropa: [crema, blanco, caqui, celeste, granate], ropa2: [granate, oro, marino, turquesa],
    colorSombrero: [blanco, crema, granate, celeste], si: { chaleco: { largo: 'cadera' } } },
  oriente: { prenda: 'kimono', patron: 'liso', sombrero: '-*3|paja*3', sombrero_m: '-*3|flor*2|paja', gafas: '-', calzado: 'sandalia*2|chancla', complementos: '-', ropa: [granate, marino, turquesa, morado, crema, rosa, negro], ropa2: [oro, crema, rojo, negro], colorSombrero: [paja] },
  militar: { prenda: 'camisa*3|chaqueta*2|mono', patron: 'camuflaje*4|liso*2|botones', sombrero: 'militar*5|boina*2|gorra', complementos: 'cinturon*3|medalla*2|hombreras+medalla|cinturon+mochila', calzado: 'bota', piernas: 'pantalon',
    ropa: [oliva, caqui, '#6f7f4f'], ropa2: [caqui, oliva], pantalon: '=ropa', colorSombrero: '=ropa' },
  espacio: { prenda: 'mono', patron: 'liso*3|franja*2|emblema*2', sombrero: 'astronauta*5|-*2', gafas: '-', complementos: 'guantes*3|mochila*2|guantes+mochila*2|insignia', calzado: 'bota*2|bota_alta', ropa: [blanco, naranja, plata], ropa2: [azul, rojo, marino],
    zapato: [blanco, gris, plata], colorSombrero: [blanco] },
  superheroe: { prenda: 'mono*3|jersey', patron: 'rayo*3|estrella*3|emblema*2|corazon', gafas: 'antifaz*6|-*2', sombrero: '-', complementos: 'capa*5|capa+cinturon*3|cinturon', calzado: 'bota_alta*3|bota', piernas: 'pantalon',
    ropa: [rojo, azul, verde, morado, mostaza, turquesa], ropa2: [oro, blanco, negro, rojo], pantalon: '=ropa' },
  circo: { prenda: 'mono*2|camisa*2|chaqueta*2|peto', patron: 'topos*4|rombos*3|rayas_v*2|estrella', sombrero: 'fiesta*3|copa*2|bombin*2|-', complementos: 'pajarita*4|tirantes*2|-', calzado: 'zapaton*5|zapato', ropa: [rojo, mostaza, turquesa, rosa, morado, lima, naranja],
    ropa2: [blanco, crema, mostaza, rojo] },
  ladrones: { prenda: 'jersey*4|sudadera*2', patron: 'rayas*5|liso', gafas: 'antifaz*5|-', sombrero: 'gorro*4|gorra|-', complementos: '-*3|guantes*3|bolso', calzado: 'zapatilla', piernas: 'pantalon', ropa: [negro], ropa2: [crema, blanco], pantalon: [negro],
    colorSombrero: [negro], colorComplementos: [negro] },
  detective: { prenda: 'abrigo', sombrero: 'ala*4|bombin*2|-', gafas: '-*4|monoculo', complementos: 'corbata*2|bufanda|-*2', calzado: 'zapato', ropa: [caqui, '#b89b6a', gris, marron], ropa2: [blanco, crema], colorSombrero: '=ropa', pantalon: [gris, marron, negro] },
  graduacion: { prenda: 'tunica', largo: 'pies', patron: 'liso', sombrero: 'birrete', complementos: '-*2|banda', calzado: 'zapato', calzado_m: 'zapato|fino|tacon', ropa: [negro, marino, granate], ropa2: [oro, crema], colorSombrero: '=ropa' },
}))(TONO);
export const VESTUARIOS = Object.freeze(Object.keys(VESTUARIO));
const SIN_DIBUJO = new Set(['traje', 'abrigo', 'bata', 'armadura', 'chaleco', 'desnudo', 'poncho', 'toga', 'kimono', 'peto']);   // prendas a las que un tema no les pone dibujo en la tela
const LISAS = new Set(['traje', 'bata', 'tunica', 'peto', 'abrigo', 'armadura', 'chaleco', 'toga', 'kimono', 'desnudo', 'poncho', 'mono', 'chaqueta']);   // las que el dado deja lisas
/** lo que un tema le pone a un personaje: { prenda, patron, sombrero, gafas, piernas, calzado, complementos, colores… } (R: el dado de cada pieza) */
function vestir(tema, R, mujer) {
  const V0 = VESTUARIO[tema], o = {}; if (!V0) return o;
  const una = (V, k) => {
    const src = mujer && V[k + '_m'] !== undefined ? V[k + '_m'] : V[k]; if (src === undefined) return undefined;
    const r = R('vest:' + k);
    if (Array.isArray(src)) return r.elige(src);
    if (typeof src !== 'string' || src[0] === '=') return src;
    const v = peso(r, src.split('|').map((s) => { const q = s.split('*'); return [q[0], q[1] ? Number(q[1]) : 1]; }));
    return k === 'complementos' ? (v === '-' ? [] : v.split('+')) : v === '-' ? null : v;
  };
  o.prenda = una(V0, 'prenda');
  const V = V0.si && V0.si[o.prenda] ? { ...V0, ...V0.si[o.prenda] } : V0, claves = new Set();
  for (const k of Object.keys(V)) if (k !== 'si' && k !== 'prenda' && k !== 'prenda_m') claves.add(k.endsWith('_m') ? k.slice(0, -2) : k);
  for (const k of claves) { const v = una(V, k); if (v !== undefined) o[k] = v; }
  if (o.prenda === undefined) delete o.prenda;
  if (SIN_DIBUJO.has(o.prenda)) delete o.patron;
  for (const k of Object.keys(o)) if (typeof o[k] === 'string' && o[k][0] === '=') { const de = o[o[k].slice(1)]; if (typeof de === 'string' && de[0] !== '=') o[k] = de; }   // «=ropa» con la ropa ya elegida por el tema
  return o;
}
/**
 * La ropa de un tema para un personaje, suelta: { prenda, patron, sombrero, gafas, piernas, calzado, complementos, ropa… }, lista para
 * mezclar en una ficha. Es lo que hace `vestuario: 'tema'` en la ficha (que es lo normal: así el resto sigue saliendo de su semilla).
 * `opciones.genero`: 'mujer' usa las piezas de ellas.
 */
export function generarVestuario(tema, semilla, opciones) {
  const o = opciones && typeof opciones === 'object' ? opciones : {}, sN = semillaDe(semilla ?? 'vestuario');
  return vestir(clave(tema), (k) => azar(sN ^ semillaDe('g:' + k)), clave(o.genero) === 'mujer');
}
// otros nombres con los que se pide lo mismo
const ALIAS_COMP = { panuelo: 'panuelo_cuello', collar_perlas: 'perlas', collar: 'perlas', guante: 'guantes', hombrera: 'hombreras', charreteras: 'hombreras', alas_angel: 'alas', lei: 'guirnalda', bandolera: 'bolso', fonendo: 'estetoscopio', faja: 'banda',
  alas_demonio: 'alas_murcielago', tirante: 'tirantes' };
// monstruos: ratio = ancho/alto del bulto, panza = a qué altura es más ancho, nS / nI = cuadratura de arriba y abajo, cono = se estrecha
// arriba, pna = patas, bra = brazos, hom = altura de los hombros en el bulto
const CUERPO = {
  gordo: { ratio: 1.2, panza: 0.66, nS: 2.3, nI: 2.6, cono: 0.14, pna: 0.1, bra: 0.3, hom: 0.5 },
  erguido: { ratio: 0.66, panza: 0.6, nS: 2.4, nI: 2.8, cono: 0.1, pna: 0.13, bra: 0.32, hom: 0.42 },
  bola: { ratio: 0.98, panza: 0.52, nS: 2, nI: 2.05, cono: 0, pna: 0.11, bra: 0.28, hom: 0.5 },
  pera: { ratio: 0.9, panza: 0.74, nS: 2.1, nI: 2.7, cono: 0.4, pna: 0.1, bra: 0.3, hom: 0.55 },
  ancho: { ratio: 1.5, panza: 0.62, nS: 2.6, nI: 2.9, cono: 0.06, pna: 0.09, bra: 0.3, hom: 0.5 },
};
export const CUERPOS_MONSTRUO = Object.freeze(Object.keys(CUERPO));
const ALAS_M = { murcielago: 1, plumas: 1 };   // las alas de nacimiento de un monstruo
export const ALAS_MONSTRUO = Object.freeze(Object.keys(ALAS_M));
const CUERNOS = { cono: 1, curvo: 1, toro: 1, antena: 1, uno: 1 }, OREJAS_M = { punta: 1, caida: 1, redonda: 1, aleta: 1 }, CRESTA = { pinchos: 1, pelo: 1 }, COLA = { punta: 1, maza: 1, corta: 1 };
const DIENTES_T = { colmillos: 1, sierra: 1, cuadrados: 1, uno: 1 }, MANCHAS = { topos: 1, rayas: 1, placas: 1 }, TAM_OJO = { pequenos: [0.028, 0.036], medios: [0.04, 0.05], grandes: [0.055, 0.066] };
export const CUERNOS_MONSTRUO = Object.freeze(Object.keys(CUERNOS)), OREJAS_MONSTRUO = Object.freeze(Object.keys(OREJAS_M)), CRESTAS_MONSTRUO = Object.freeze(Object.keys(CRESTA)), COLAS_MONSTRUO = Object.freeze(Object.keys(COLA)), DIENTES_MONSTRUO = Object.freeze(Object.keys(DIENTES_T)), MANCHAS_MONSTRUO = Object.freeze(Object.keys(MANCHAS));

// ---------------------------------------------------------------------------------------------------------------------
// Generadores: de una semilla a una FICHA con nombres de piezas y colores (lo que se escribe en reparto.js).
// Cada rasgo tiene su propio dado: fijar un rasgo no cambia los demás.
// ---------------------------------------------------------------------------------------------------------------------
const NINGUNO = new Set(['', 'no', 'ninguno', 'ninguna', 'nada', 'sin', 'false', 'null', 'none']);
const ES_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const peso = (r, lista) => { let t = 0; for (const q of lista) t += q[1]; let x = r() * t; for (const q of lista) { x -= q[1]; if (x <= 0) return q[0]; } return lista[lista.length - 1][0]; };
const lejos = (a, b) => { const A = rgb(a), B = rgb(b); return Math.abs(A[0] - B[0]) + Math.abs(A[1] - B[1]) + Math.abs(A[2] - B[2]); };
/** un color de la lista que no se parezca a los de `evita` */
function colorLibre(r, lista, evita, minimo = 110) {
  let mejor = lista[0], md = -1;
  for (let i = 0; i < 12; i++) { const c = r.elige(lista); let d = 1e9; for (const e of evita) if (e) d = Math.min(d, lejos(c, e)); if (d >= minimo) return c; if (d > md) { md = d; mejor = c; } }
  return mejor;
}
function fichador(sem, F, rol, d) {
  const sN = semillaDe(sem), R = (k) => azar(sN ^ semillaDe('g:' + k));
  const dado = (k) => (F[k] !== undefined ? F[k] : rol && rol[k] !== undefined ? rol[k] : undefined);
  return {
    R, dado,
    /** una pieza de una tabla: lo fijado manda, luego el oficio, luego el dado. `opcional`: puede no llevar (null) */
    pieza(k, tabla, fn, opcional) {
      const v = dado(k);
      if (v !== undefined) {
        if (opcional && (v === null || v === false || NINGUNO.has(clave(v)))) return (d[k] = null);
        const q = clave(v); if (Object.prototype.hasOwnProperty.call(tabla, q)) return (d[k] = q);
      }
      return (d[k] = fn(R(k)));
    },
    color(k, fn) { const v = dado(k); return (d[k] = typeof v === 'string' && ES_COLOR.test(v) ? v : fn(R(k))); },
    si(k, fn) { const v = dado(k); return (d[k] = typeof v === 'boolean' ? v : fn(R(k))); },
  };
}

/**
 * Un humano nuevo. `semilla`: número o texto (el mismo da siempre el mismo personaje). `fijos`: los rasgos que se quieren
 * fijar ({ genero, edad, morfologia, rol, pelo, ropa… }); el resto sale del dado. Devuelve la ficha completa, que se puede
 * pegar tal cual en el reparto (lleva `estilo: 'dibu'`).
 */
// el color de un sombrero que la ficha fija sin decir su color
const SOMB_C = { corona: '#e9c46a', chef: '#f4f1ea', copa: '#2f3640', casco: '#aab4c0', vikingo: '#9aa7b4', policia: '#2c4470',
  vaquero: '#8a6a4f', tricornio: '#2f3640', bombin: '#2f3640', turbante: '#f4f1ea', militar: '#5d7052', minero: '#f2c230', explorador: '#d9c9a0', birrete: '#2f3640', paja: '#e2c27a', laurel: '#5c9a4a', romano: '#c9a227',
  faraon: '#e9c46a', astronauta: '#f4f1ea', auriculares: '#3a3f4b', orejeras: '#e58fb1', diadema: '#e9c46a', napoleon: '#26344d', bruja: '#3b3b58', enfermera: '#f4f1ea', fez: '#b5352d', mexicano: '#e2c27a', cuernos: '#c0392b', aureola: '#f6d55c' };
// lo que mide cada uno (metros) si la ficha no dice `altura`
const ALTURA = { medio: [1.66, 1.8], flaco: [1.7, 1.82], cabezon: [1.4, 1.55], monigote: [1.4, 1.55], redondo: [1.45, 1.6], bulto: [1.3, 1.5], zancudo: [1.6, 1.8], bajo: [1.42, 1.56], huevo: [1.58, 1.72], nino: [1.12, 1.3], alto: [1.86, 2], pera: [1.58, 1.72], fuerte: [1.8, 1.94] };
const ALTURA_M = { gordo: [1.5, 1.8], erguido: [1.9, 2.4], bola: [1.1, 1.5], pera: [1.5, 1.9], ancho: [1.25, 1.5] };   // los anchos, más bajos: lo que manda en un vídeo vertical es el ancho
// Una ficha escrita a la manera de personaje.js (ropa: { color, color2, patron }, sombrero: 'chistera', barba: 'larga'…) también se entiende.
// Desde el 08-12-2026 TODOS los personajes salen de aquí (los de cabeza redonda y cuerpo de tubo ya no se pintan), así que una ficha de las
// de antes —la que no dice `estilo: 'dibu'`— se traduce entera: ver PATRON_VIEJO y el final de `traduce`. Las que ya decían `estilo: 'dibu'`
// se leen como siempre, para que sigan dando el mismo personaje.
const PATRON_VIEJO = { escamas: { prenda: 'armadura' }, traje: { prenda: 'traje' }, peto: { prenda: 'peto' }, chaleco: { prenda: 'chaleco' }, delantal: { comp: 'delantal' }, remiendos: {} };
const TINTA_VIEJA = '#2a1a2e', PALO_VIEJO = '#231a2b';   // el contorno y el color de brazos y piernas que traía por defecto una ficha de las de antes
const VIEJO = {
  sombrero: { chistera: 'copa', cocinero: 'chef', casco_obra: 'casco', yelmo: 'casco', sombrero: 'ala', pamela: 'ala', visera: 'gorra', bonete: 'gorro', gorro_ducha: 'ducha', gorro_de_ducha: 'ducha', gorro_bano: 'ducha', shower_cap: 'ducha', pirata: 'tricornio', cowboy: 'vaquero', halo: 'aureola', salacot: 'explorador', bicornio: 'napoleon',
    tiara: 'diadema', cascos: 'auriculares', graduacion: 'birrete', conico: 'paja', escafandra: 'astronauta', sombrero_mexicano: 'mexicano', charro: 'mexicano', cucurucho: 'fiesta', nemes: 'faraon', casco_romano: 'romano', casco_militar: 'militar', casco_minero: 'minero' },
  barba: { larga: 'completa', corta: 'completa' }, bigote: { fino: 'cepillo', grande: 'manillar' },
  gafas: { gafas: 'redondas', lentes: 'redondas', gafas_de_sol: 'sol', oscuras: 'sol', mascara: 'antifaz', protectoras: 'buceo', gafas_de_buceo: 'buceo', parche_ojo: 'parche' },
  patron: { franjas: 'franja', puntos: 'topos', mitades: 'mitad', banda: 'franja', lunares: 'topos', rayas_verticales: 'rayas_v', cuadro: 'cuadros', escoces: 'cuadros', hawaiana: 'flores', flor: 'flores', militar: 'camuflaje' },
  prenda: { gabardina: 'abrigo', chaqueton: 'abrigo', cazadora: 'chaqueta', americana: 'chaqueta', sueter: 'jersey', overol: 'peto', mono_trabajo: 'mono', coraza: 'armadura', torso_desnudo: 'desnudo', sin_camisa: 'desnudo', taparrabos: 'pieles', quimono: 'kimono' },
  piernas: { pantalones: 'pantalon', pantalon_corto: 'corto', shorts: 'corto', bermuda: 'bermudas', traje_de_bano: 'banador' },
  calzado: { zapatillas: 'zapatilla', deportivas: 'zapatilla', zapatos: 'zapato', botas: 'bota', botas_altas: 'bota_alta', sandalias: 'sandalia', chanclas: 'chancla', tacones: 'tacon', pantuflas: 'pantufla', zapatillas_de_casa: 'pantufla', aletas: 'aleta', zapatones: 'zapaton' },
};
function traduce(F0) {
  const F = { ...F0 }, antigua = clave(F0.estilo) !== 'dibu', r0 = F0.ropa && typeof F0.ropa === 'object' ? F0.ropa : null;
  const deTubo = !!r0 || ['tubo', 'tunica'].includes(clave(F0.cuerpo));   // tiene la forma de una ficha de las de antes
  if (r0) {
    const r = r0; delete F.ropa;
    if (r.color) F.ropa = r.color;
    if (r.color2 && F.ropa2 === undefined) F.ropa2 = r.color2;
    if (r.patron && F.patron === undefined) F.patron = r.patron;
    if (r.corbata && F.complementos === undefined) F.complementos = ['corbata'];
    if (antigua) {
      if (r.cinturon) { F.complementos = [...(Array.isArray(F.complementos) ? F.complementos : []), 'cinturon']; if (typeof r.cinturon === 'string' && F.colorComplementos === undefined) F.colorComplementos = r.cinturon; }
      if (r.letra && (F.patron === undefined || clave(F.patron) === 'liso')) F.patron = 'emblema';
    }
  }
  if (antigua) {
    const pv = typeof F.patron === 'string' ? PATRON_VIEJO[clave(F.patron)] : null;
    if (pv) {   // lo que antes era un dibujo de la tela y aquí es una prenda o un complemento
      if (pv.prenda && F.prenda === undefined && clave(F.cuerpo) !== 'tunica') F.prenda = pv.prenda;
      if (pv.comp) F.complementos = [...(Array.isArray(F.complementos) ? F.complementos : []), pv.comp];
      F.patron = 'liso';
    }
    if (typeof F.talla === 'number') { if (F.talla <= 0.8) { if (F.edad === undefined) F.edad = 'nino'; delete F.talla; } else F.talla = F.talla >= 1.07 ? 'alto' : 'normal'; }
    if (typeof F.ancho === 'number' && F.morfologia === undefined && F.edad !== 'nino') F.morfologia = F.ancho <= 0.86 ? 'flaco' : F.ancho >= 1.22 ? 'huevo' : 'medio';   // el ancho de antes es la forma del cuerpo de ahora
    if (F.pestanas === true && F.genero === undefined) F.genero = 'mujer';
    if (deTubo && F.edad === undefined) {   // aquellas fichas no tenían edad: las canas (en el pelo o en la barba que lleve) son de viejo
      const lleva = (v) => typeof v === 'string' && !NINGUNO.has(clave(v)), cana = (c) => { if (typeof c !== 'string' || !ES_COLOR.test(c)) return false; const [r, g, b] = rgb(c); return Math.max(r, g, b) - Math.min(r, g, b) < 34 && luz(c) > 105; };
      F.edad = ((lleva(F.barba) || lleva(F.bigote)) && cana(F.colorBarba ?? F.colorPelo)) || (lleva(F.pelo) && clave(F.pelo) !== 'calvo' && cana(F.colorPelo)) ? 'viejo' : 'adulto';   // y sin canas, adulto: el dado no hace un niño de quien no lo era
    }
    if (clave(F.cejas) === 'normal') F.cejas = 'normales';
    if (typeof F.pies === 'string' && ES_COLOR.test(F.pies) && F.zapato === undefined && clave(F.pies) !== PALO_VIEJO) F.zapato = F.pies;
    if (clave(F.piernas) === PALO_VIEJO) delete F.piernas;   // las piernas de palo casi negras no son un pantalón: que lo elija el dado
    if (deTubo && clave(F.tinta) === TINTA_VIEJA) delete F.tinta;   // el contorno ciruela era el de aquel estilo: aquí el trazo es el del generador
    if (deTubo && clave(F.piel) === '#ffffff') delete F.piel;   // la cabeza blanca era la de aquel estilo: aquí cada uno tiene su piel
    if (deTubo) for (const k of ['sombrero', 'gafas', 'barba', 'bigote']) if (F[k] === undefined) F[k] = null;   // en aquellas fichas, lo que no se ponía no se llevaba: el dado no le añade sombrero, gafas ni barba
  }
  for (const k in VIEJO) if (typeof F[k] === 'string' && Object.prototype.hasOwnProperty.call(VIEJO[k], clave(F[k]))) F[k] = VIEJO[k][clave(F[k])];
  if (clave(F.pelo) === 'flequillo') { F.pelo = 'corto'; if (F.flequillo === undefined) F.flequillo = true; }
  if (F.pelo === null || F.pelo === false || (typeof F.pelo === 'string' && NINGUNO.has(clave(F.pelo)))) F.pelo = 'calvo';   // «sin pelo» es calvo
  if (clave(F.cuerpo) === 'tunica' && F.prenda === undefined) F.prenda = 'tunica';
  if (typeof F.piernas === 'string' && ES_COLOR.test(F.piernas)) { if (F.pantalon === undefined) F.pantalon = F.piernas; delete F.piernas; }
  if (typeof F.colorBarba === 'string' && F.colorPelo === undefined) F.colorPelo = F.colorBarba;
  if (antigua && clave((r0 && r0.patron) || F0.patron) === 'traje') {   // un traje de los de antes iba entero: pantalón largo de la misma tela y zapatos oscuros, no lo que diga el dado
    if (F.piernas === undefined) F.piernas = 'pantalon';
    if (F.pantalon === undefined && F.conjunto === undefined) F.conjunto = true;
    if (F.calzado === undefined) F.calzado = 'zapato';
    if (F.zapato === undefined) F.zapato = '#2a2326';
  }
  return F;
}

export function generarDibu(semilla, fijos) {
  const F = traduce(fijos && typeof fijos === 'object' ? fijos : {});
  const sem = semilla ?? F.semilla ?? 'dibu', rol0 = F.rol ? ROLES[clave(F.rol)] || null : null;
  const tema = F.vestuario && Object.prototype.hasOwnProperty.call(VESTUARIO, clave(F.vestuario)) ? clave(F.vestuario) : null;
  const rol = rol0 || tema ? { ...(rol0 || {}) } : null;   // lo que fijan el oficio y el tema de vestuario (el oficio manda sobre el tema; la ficha, sobre los dos)
  const d = { estilo: 'dibu', especie: 'humano', semilla: sem };
  if (rol0) d.rol = clave(F.rol);
  if (tema) d.vestuario = tema;
  const f = fichador(sem, F, rol, d);
  const barbudo = [f.dado('barba'), f.dado('bigote')].some((v) => typeof v === 'string' && !NINGUNO.has(clave(v)));   // si la ficha pide barba o bigote y no dice más, es un hombre
  const genero = f.pieza('genero', { hombre: 1, mujer: 1 }, (r) => (barbudo || r.prob(0.5) ? 'hombre' : 'mujer')), mujer = genero === 'mujer';
  const edad = f.pieza('edad', { nino: 1, joven: 1, adulto: 1, viejo: 1 }, (r) => { const e = peso(r, [['nino', 12], ['joven', 28], ['adulto', 42], ['viejo', 18]]); return barbudo && e === 'nino' ? 'adulto' : e; });   // quien lleva barba o bigote no es un niño
  if (tema) { const v = vestir(tema, f.R, mujer); for (const k in v) if (rol[k] === undefined) rol[k] = v[k]; }   // el tema viste: cada pieza con su dado
  f.pieza('morfologia', MORF, (r) => (edad === 'nino' ? peso(r, [['nino', 80], ['cabezon', 20]])
    : peso(r, [['medio', 30], ['flaco', 16], ['alto', 13], ['pera', 11], ['huevo', 9], ['bajo', 9], ['fuerte', mujer ? 4 : 10], ['cabezon', 4]])));
  // la talla tiene su dado: casi todos normales, alguno bajito (cabeza grande sobre un cuerpo pequeño) y alguno alto
  f.pieza('talla', TALLA, (r) => (edad === 'nino' ? 'normal' : peso(r, [['normal', 70], ['bajito', 14], ['alto', 12], ['mini', 2], ['gigante', 2]])));
  f.pieza('cara', CARAS, (r) => peso(r, [['ovalo', 34], ['redonda', 26], ['caja', 12], ['huevo', 20], ['pera', 8]]));
  const piel = f.color('piel', (r) => r.elige(PIELES));
  const pelo = f.pieza('pelo', PELO, (r) => {
    if (!mujer) {
      if (edad === 'nino') return peso(r, [['corto', 30], ['tupe', 20], ['pincho', 20], ['rizado', 15], ['melena', 10], ['cresta', 5]]);
      if (edad === 'joven') return peso(r, [['corto', 22], ['tupe', 22], ['pincho', 12], ['rizado', 14], ['melena', 10], ['cresta', 6], ['coleta', 4], ['calvo', 4], ['entradas', 6]]);
      if (edad === 'adulto') return peso(r, [['corto', 28], ['tupe', 14], ['rizado', 10], ['entradas', 16], ['calvo', 12], ['melena', 6], ['corona', 8], ['pincho', 4], ['coleta', 2]]);
      return peso(r, [['corona', 30], ['calvo', 22], ['entradas', 20], ['corto', 18], ['melena', 5], ['tupe', 5]]);
    }
    if (edad === 'nino') return peso(r, [['coletas', 30], ['coleta', 20], ['melena', 20], ['largo', 15], ['rizado', 10], ['mono', 5]]);
    if (edad === 'joven') return peso(r, [['largo', 26], ['melena', 20], ['coleta', 18], ['mono', 12], ['rizado', 12], ['corto', 6], ['pincho', 3], ['coletas', 3]]);
    if (edad === 'adulto') return peso(r, [['melena', 26], ['largo', 20], ['mono', 18], ['coleta', 14], ['rizado', 12], ['corto', 10]]);
    return peso(r, [['mono', 36], ['melena', 24], ['rizado', 18], ['corto', 16], ['largo', 6]]);
  });
  // canas, solo de adulto en adelante: a un niño o a un joven el dado raro le da, como mucho, el azul
  f.color('colorPelo', (r) => (edad === 'viejo' && r.prob(0.85) ? r.elige(['#8c8f96', '#ebe7df', '#b9bcc2'])
    : colorLibre(r, r.prob(0.9) ? PELOS_C.slice(0, 6) : edad === 'nino' || edad === 'joven' ? [...PELOS_C.slice(0, 6), PELOS_C[8]] : PELOS_C, [piel], 70)));
  f.color('colorBarba', () => d.colorPelo);   // barba y bigote: como el pelo, salvo que la ficha diga otro (un rey moreno de barba cana)
  f.si('flequillo', (r) => ['corto', 'melena', 'largo', 'coleta', 'mono', 'coletas'].includes(pelo) && r.prob(mujer ? 0.42 : 0.18));
  f.pieza('ojos', OJOS, (r) => peso(r, [['grandes', 30], ['medios', 26], ['altos', 12], ['separados', 10], ['saltones', 8], ['punto', 14]]));
  f.pieza('nariz', NARIZ, (r) => peso(r, [['cuna', 18], ['bola', 18], ['chata', 22], ['patata', 16], ['pico', 8], ['gancho', 8], ['ninguna', 10]]));
  f.pieza('cejas', CEJAS, (r) => (mujer ? peso(r, [['finas', 70], ['normales', 30]]) : peso(r, [['normales', 50], ['gruesas', 40], ['finas', 10]])));
  const peludo = !mujer && (edad === 'adulto' || edad === 'viejo');
  const barba = f.pieza('barba', BARBA, (r) => (peludo ? peso(r, [[null, 78], ['completa', 16], ['perilla', 6]]) : null), true);
  f.pieza('bigote', BIGOTE, (r) => (peludo ? (barba === 'completa' ? peso(r, [['cepillo', 50], ['morsa', 30], [null, 20]]) : peso(r, [[null, 76], ['cepillo', 10], ['manillar', 8], ['morsa', 6]])) : null), true);
  f.pieza('gafas', GAFAS, (r) => (r.prob(0.1) ? r.elige(['redondas', 'cuadradas']) : null), true);
  const somb = f.pieza('sombrero', SOMB, (r) => (r.prob(0.14) ? (mujer ? r.elige(['lazo', 'cinta', 'boina', 'gorro', 'ala', 'gorra']) : r.elige(['gorra', 'gorro', 'boina', 'ala', 'gorra'])) : null), true);
  const prenda = f.pieza('prenda', PRENDA, (r) => (mujer
    ? peso(r, [['camiseta', 22], ['vestido', 26], ['camisa', 12], ['jersey', 14], ['sudadera', 10], ['tirantes', 8], ['peto', 8]])
    : peso(r, [['camiseta', 34], ['camisa', 18], ['sudadera', 14], ['jersey', 12], ['traje', 8], ['tirantes', 6], ['peto', 8]])));
  const ropa = f.color('ropa', (r) => colorLibre(r, ROPAS_C, [piel], 120));
  f.color('ropa2', (r) => (luz(ropa) > 165 ? colorLibre(r, ROPAS_C.slice(0, 10), [ropa, piel], 150) : r.prob(0.65) ? CREMA : colorLibre(r, ROPAS_C, [ropa, piel], 170)));
  if (rol) for (const k in rol) if (typeof rol[k] === 'string' && rol[k][0] === '=') rol[k] = d[rol[k].slice(1)];   // «=ropa» de un tema: el color que haya salido
  f.pieza('patron', PATRON, (r) => (prenda === 'camisa' ? peso(r, [['botones', 60], ['liso', 25], ['rayas', 15]]) : LISAS.has(prenda) ? 'liso'
    : prenda === 'pieles' ? peso(r, [['topos', 55], ['liso', 45]]) : prenda === 'polo' ? peso(r, [['liso', 60], ['franja', 20], ['rayas', 20]])
    : peso(r, [['liso', 48], ['franja', 18], ['rayas', 14], ['topos', 6], ['emblema', 10], ['mitad', 4]])));
  const lg = f.dado('largo'), cubre = !PRENDA[prenda].pantalon && (PRENDA[prenda].largoK > 0.4 || (typeof lg === 'string' && LARGO[clave(lg)] > 0.4));
  f.pieza('piernas', PIERNAS, (r) => (cubre ? 'nada' : mujer ? peso(r, [['pantalon', 55], ['falda', 28], ['corto', 17]]) : peso(r, [['pantalon', 80], ['corto', 20]])));
  f.color('pantalon', (r) => (prenda === 'peto' || PRENDA[prenda].conjunto || f.dado('conjunto') === true ? ropa : colorLibre(r, PANTS_C, [ropa], 120)));
  f.pieza('calzado', CALZADO, (r) => (mujer ? peso(r, [['zapatilla', 34], ['fino', 28], ['zapato', 18], ['bota', 20]]) : peso(r, [['zapatilla', 42], ['zapato', 34], ['bota', 24]])));
  f.color('zapato', (r) => colorLibre(r, ZAPAS_C, [d.pantalon], 90));
  f.color('colorSombrero', (r) => (somb ? SOMB_C[somb] || colorLibre(r, ROPAS_C, [d.colorPelo, piel], 110) : ROPAS_C[1]));
  const comp = f.dado('complementos');
  d.complementos = Array.isArray(comp) ? [...new Set(comp.map(clave).map((k) => ALIAS_COMP[k] || k).filter((k) => COMP[k]))]
    : (() => { const r = f.R('complementos'), o = []; if (prenda !== 'vestido' && prenda !== 'peto' && r.prob(0.2)) o.push('cinturon'); if (r.prob(0.06)) o.push('bufanda'); return o; })();
  // las alas son de monstruos (el dueño, 07-12-2026): un humano solo las lleva de disfraz, con los vestuarios 'cielo' o 'terror' o con `disfraz: true` en su ficha
  if (F.disfraz === true) d.disfraz = true;
  if (!d.disfraz && tema !== 'cielo' && tema !== 'terror') d.complementos = d.complementos.filter((k) => k !== 'alas' && k !== 'alas_murcielago');
  for (const k of PRENDA[prenda].lleva || []) if (!d.complementos.includes(k)) d.complementos.push(k);   // lo que la prenda trae puesto (las hombreras de la armadura, el paño de la toga)
  const al = ALTURA[d.morfologia], mf = MORF[d.morfologia], estatura = tramos(mf, d.talla, mf.cab, mf.tor, mf.pna, mf.cue).estatura;   // la talla cambia lo que mide
  d.altura = Math.round(f.R('altura').entre(al[0], al[1]) * (mujer ? 0.96 : 1) * (edad === 'nino' && d.morfologia !== 'nino' ? 0.8 : edad === 'viejo' ? 0.97 : 1) * estatura * 100) / 100;
  for (const k of ['manga', 'largo']) { const v = f.dado(k); if (v !== undefined && v !== null) d[k] = v; }   // también las del oficio y el tema (la reina va hasta los pies)
  for (const k of ['colorComplementos', 'colorGafas']) { const v = f.dado(k); if (typeof v === 'string' && ES_COLOR.test(v)) d[k] = v; }
  for (const k of ['prop', 'giro', 'trazo', 'hervor', 'tamOjos', 'tamNariz', 'boca', 'postura', 'ladeo', 'tinta']) if (F[k] !== undefined) d[k] = F[k];
  if (typeof F.altura === 'number' && F.altura > 0) d.altura = F.altura;
  return d;
}

/**
 * Un monstruo nuevo: un bulto con cara, patas cortas y brazos con garras. Mismos argumentos que `generarDibu`.
 * Rasgos: cuerpo, color, panza, manchas, ojos (1, 2 o 3), tamOjos, pupila, cejas, dientes, cuernos, orejas, cresta, cola, alas, pelaje.
 */
export function generarMonstruo(semilla, fijos) {
  const F = traduce(fijos && typeof fijos === 'object' ? fijos : {});
  const sem = semilla ?? F.semilla ?? 'monstruo';
  const d = { estilo: 'dibu', especie: 'monstruo', semilla: sem };
  const f = fichador(sem, F, null, d);
  f.pieza('cuerpo', CUERPO, (r) => peso(r, [['gordo', 30], ['erguido', 20], ['bola', 18], ['pera', 18], ['ancho', 14]]));
  const color = f.color('color', (r) => r.elige(MONSTRUOS_C));
  f.color('panza', (r) => (r.prob(0.6) ? mezclaColor(color, '#fff6e0', 0.55) : color));
  f.pieza('manchas', MANCHAS, (r) => (r.prob(0.45) ? r.elige(['topos', 'rayas', 'placas']) : null), true);
  f.color('colorManchas', (r) => (r.prob(0.7) ? oscuro(color, 0.78) : colorLibre(r, MONSTRUOS_C, [color], 160)));
  const nOjos = f.dado('ojos'); d.ojos = [1, 2, 3].includes(Number(nOjos)) ? Number(nOjos) : peso(f.R('ojos'), [[2, 60], [1, 26], [3, 14]]);
  f.pieza('tamOjos', TAM_OJO, (r) => (d.ojos === 1 ? peso(r, [['grandes', 60], ['medios', 40]]) : peso(r, [['pequenos', 42], ['medios', 42], ['grandes', 16]])));
  f.pieza('pupila', { redonda: 1, rendija: 1 }, (r) => (r.prob(0.3) ? 'rendija' : 'redonda'));
  f.si('cejas', (r) => r.prob(0.55));
  f.pieza('dientes', DIENTES_T, (r) => peso(r, [['colmillos', 38], ['sierra', 22], ['cuadrados', 16], ['uno', 12], [null, 12]]), true);
  f.pieza('cuernos', CUERNOS, (r) => peso(r, [[null, 30], ['cono', 22], ['curvo', 18], ['toro', 10], ['antena', 12], ['uno', 8]]), true);
  f.color('colorCuernos', (r) => (r.prob(0.75) ? HUESO : oscuro(color, 0.6)));
  f.pieza('orejas', OREJAS_M, (r) => peso(r, [[null, 46], ['punta', 22], ['caida', 12], ['redonda', 12], ['aleta', 8]]), true);
  f.pieza('cresta', CRESTA, (r) => peso(r, [[null, 62], ['pinchos', 22], ['pelo', 16]]), true);
  f.pieza('cola', COLA, (r) => peso(r, [[null, 40], ['punta', 28], ['maza', 12], ['corta', 20]]), true);
  f.pieza('pelaje', { liso: 1, peludo: 1 }, (r) => (r.prob(0.3) ? 'peludo' : 'liso'));
  f.pieza('nariz', { hocico: 1 }, (r) => (r.prob(0.35) ? 'hocico' : null), true);
  // alas de nacimiento (07-12-2026: las alas son cosa de monstruos): de murciélago o de plumas; casi ninguno las tiene. `alas: null` se las quita
  f.pieza('alas', ALAS_M, (r) => peso(r, [[null, 88], ['murcielago', 9], ['plumas', 3]]), true);
  // Ropa y complementos: un monstruo va como vino al mundo salvo que la ficha (o su `vestuario`) le ponga algo. El dado no viste a ninguno.
  const tema = F.vestuario && Object.prototype.hasOwnProperty.call(VESTUARIO, clave(F.vestuario)) ? clave(F.vestuario) : null, ves = tema ? vestir(tema, f.R, false) : null;
  if (tema) d.vestuario = tema;
  const pide = (k) => (F[k] !== undefined ? F[k] : ves ? ves[k] : undefined);
  const nombre = (k, tabla) => { const v = pide(k), q = typeof v === 'string' ? clave(v) : ''; return q && Object.prototype.hasOwnProperty.call(tabla, q) ? q : null; };
  const tono = (k, fn) => { const v = pide(k); return typeof v === 'string' && ES_COLOR.test(v) ? v : fn(); };
  const somb = nombre('sombrero', SOMB);
  if (somb) { d.sombrero = somb; d.colorSombrero = tono('colorSombrero', () => SOMB_C[somb] || colorLibre(f.R('colorSombrero'), ROPAS_C, [color], 110)); }
  const gaf = nombre('gafas', GAFAS); if (gaf) d.gafas = gaf;
  const pren = nombre('prenda', PRENDA);
  if (pren && !PRENDA[pren].piel) {
    d.prenda = pren; d.ropa = tono('ropa', () => colorLibre(f.R('ropa'), ROPAS_C, [color], 130));
    if (typeof d.ropa === 'string' && d.ropa[0] === '=') d.ropa = ROPAS_C[0];
    d.ropa2 = tono('ropa2', () => (luz(d.ropa) > 165 ? colorLibre(f.R('ropa2'), ROPAS_C.slice(0, 10), [d.ropa, color], 150) : CREMA));
    d.patron = nombre('patron', PATRON) || 'liso';
    const mg = pide('manga'); if (typeof mg === 'string' && MANGA[clave(mg)] !== undefined) d.manga = clave(mg);
  }
  const comp = pide('complementos'), lleva = Array.isArray(comp) ? [...new Set(comp.map(clave).map((k) => ALIAS_COMP[k] || k).filter((k) => COMP_M.has(k)))] : [];
  if (lleva.length) d.complementos = lleva;
  for (const k of ['colorComplementos', 'colorGafas']) { const v = pide(k); if (typeof v === 'string' && ES_COLOR.test(v)) d[k] = v; }
  const al = ALTURA_M[d.cuerpo];
  d.altura = Math.round(f.R('altura').entre(al[0], al[1]) * 100) / 100;
  for (const k of ['prop', 'giro', 'trazo', 'hervor', 'boca', 'postura', 'ladeo', 'tinta']) if (F[k] !== undefined) d[k] = F[k];
  if (typeof F.altura === 'number' && F.altura > 0) d.altura = F.altura;
  return d;
}

// ---------------------------------------------------------------------------------------------------------------------
// LOS ANIMALES (el dueño, 13-12-2026: un gato y cien lobos salieron dibujados como monstruos; «eso es exclusivo del sitcom de los
// monstruos»). Un animal NO es un monstruo: es un personaje de dibujos de pie, con cabeza, cuello, tronco, brazos y piernas (el
// esqueleto de un humano, así que tiene todas sus expresiones y poses), cubierto de pelo y con lo suyo: orejas, hocico, bigotes y cola.
// Ficha: { especie: 'gato' } (o { especie: 'animal', animal: 'gato' }), y lo que se quiera fijar: color, panza (el color claro del
// hocico y la barriga), manchas ('rayas' o null), altura, ojos, y, si la historia lo viste, sombrero, gafas, prenda o complementos.
// ---------------------------------------------------------------------------------------------------------------------
const ANIMAL = {
  gato:   { morf: 'cabezon', talla: 'bajito', alt: [0.55, 0.7], cara: 'redonda', ojos: 'grandes', orejas: 'punta', hocico: [0.52, 0, 0], nariz: 0.1, cola: 'larga', bigotes: 1, rendija: 1, rayas: 0.5,
    c: ['#f28c28', '#8d93a6', '#3a3540', '#f1ead8', '#c9a77a', '#e8b96a'] },
  perro:  { morf: 'medio', talla: 'bajito', alt: [0.9, 1.15], cara: 'ovalo', ojos: 'medios', orejas: 'caida', hocico: [0.62, 0.3, 1], nariz: 0.17, cola: 'curva', c: ['#c9955a', '#8a6a4f', '#f1ead8', '#5a4636', '#e2c27a', '#3a3540'] },
  lobo:   { morf: 'medio', talla: 'normal', alt: [1.5, 1.75], cara: 'huevo', ojos: 'medios', orejas: 'punta', orejaK: 1.15, prop: { cabeza: 1.3, hombros: 1.15 }, hocico: [0.72, 0.4, 1], nariz: 0.15, cola: 'peluda', colmillos: 1, c: ['#7d8494', '#6c7184', '#9aa0ad', '#5d6272', '#8a7f78'] },
  zorro:  { morf: 'flaco', talla: 'bajito', alt: [0.9, 1.1], cara: 'huevo', ojos: 'medios', orejas: 'punta', orejaK: 1.25, hocico: [0.56, 0.32, 1], nariz: 0.12, cola: 'peluda', puntaCola: 1, panza: '#fbf3e4', c: ['#e2752e', '#d9682a', '#c9582a'] },
  oso:    { morf: 'huevo', talla: 'normal', alt: [1.9, 2.2], cara: 'redonda', ojos: 'punto', orejas: 'redonda', hocico: [0.56, 0.06, 0], nariz: 0.16, cola: 'pompon', c: ['#8a5a3a', '#6b4a35', '#4a3a36', '#f1ead8', '#a8754a'] },
  conejo: { morf: 'nino', talla: 'bajito', alt: [0.6, 0.8], cara: 'redonda', ojos: 'grandes', orejas: 'larga', hocico: [0.5, 0, 0], nariz: 0.08, cola: 'pompon', bigotes: 1, paletas: 1, c: ['#f1ead8', '#b9bcc2', '#c9a77a', '#8a6a4f', '#e8dccb'] },
  raton:  { morf: 'nino', talla: 'mini', alt: [0.35, 0.45], cara: 'huevo', ojos: 'grandes', orejas: 'grande', hocico: [0.46, 0.16, 0], nariz: 0.09, cola: 'fina', bigotes: 1, c: ['#9a9aa6', '#b08a6a', '#d8d4cc', '#7d6a5c'] },
  cerdo:  { morf: 'huevo', talla: 'bajito', alt: [1.0, 1.25], cara: 'redonda', ojos: 'punto', orejas: 'doblada', hocico: [0.5, 0.1, 2], nariz: 0, cola: 'rizo', c: ['#f2a9b0', '#f4b8a8', '#e89aa6'] },
  leon:   { morf: 'fuerte', talla: 'normal', alt: [1.7, 1.95], cara: 'caja', ojos: 'medios', orejas: 'redonda', hocico: [0.6, 0.04, 0], nariz: 0.16, cola: 'borla', bigotes: 1, melena: 1, c: ['#e2b05a', '#d9a24a', '#e8bd6a'] },
  tigre:  { morf: 'fuerte', talla: 'normal', alt: [1.7, 1.95], cara: 'redonda', ojos: 'medios', orejas: 'redonda', hocico: [0.6, 0.04, 0], nariz: 0.15, cola: 'larga', bigotes: 1, rendija: 1, rayas: 1, panza: '#fbf3e4', c: ['#f08a24', '#e87e1e'] },
};
export const ANIMALES_DIBU = Object.freeze(Object.keys(ANIMAL));
const ALIAS_ANIMAL = { cat: 'gato', dog: 'perro', wolf: 'lobo', fox: 'zorro', bear: 'oso', rabbit: 'conejo', bunny: 'conejo', liebre: 'conejo', mouse: 'raton', rata: 'raton', rat: 'raton', pig: 'cerdo', chancho: 'cerdo', puerco: 'cerdo', lion: 'leon', tiger: 'tigre', gata: 'gato', perra: 'perro', loba: 'lobo', zorra: 'zorro', osa: 'oso', leona: 'leon' };
/** qué animal pide una ficha (o null si no es un animal) */
function animalDe(F) {
  if (!F || typeof F !== 'object') return null;
  for (const v of [F.animal, F.especie]) { let k = clave(v); k = ALIAS_ANIMAL[k] || k; if (Object.prototype.hasOwnProperty.call(ANIMAL, k)) return k; }
  return clave(F.especie) === 'animal' ? 'gato' : null;
}
/** Un animal nuevo. Mismos argumentos que `generarDibu`; `fijos.especie` (o `fijos.animal`) dice cuál. */
export function generarAnimal(semilla, fijos) {
  const F = fijos && typeof fijos === 'object' ? fijos : {}, an = animalDe(F) || 'gato', Q = ANIMAL[an], sem = semilla ?? F.semilla ?? an;
  const R = (k) => azar(semillaDe(sem) ^ semillaDe('an:' + k)), es = (v) => typeof v === 'string' && ES_COLOR.test(v);
  const color = es(F.color) ? F.color : es(F.piel) ? F.piel : R('color').elige(Q.c);
  const hembra = clave(F.genero) === 'mujer', leona = an === 'leon' && hembra;
  const vestido = typeof F.prenda === 'string' && Object.prototype.hasOwnProperty.call(PRENDA, clave(F.prenda)) && !PRENDA[clave(F.prenda)].piel;
  const H0 = { ...F, estilo: 'dibu', especie: undefined, genero: hembra ? 'mujer' : 'hombre', edad: F.edad ?? 'adulto', morfologia: F.morfologia ?? Q.morf, talla: F.talla ?? Q.talla, cara: F.cara ?? Q.cara, piel: color,
    pelo: 'calvo', barba: null, bigote: null, nariz: 'chata', ojos: typeof F.ojos === 'string' ? F.ojos : Q.ojos, cejas: F.cejas ?? 'normales', colorPelo: oscuro(color, luz(color) < 90 ? 1.9 : 0.5),
    gafas: F.gafas ?? null, sombrero: F.sombrero ?? null, complementos: Array.isArray(F.complementos) ? F.complementos : [],
    prenda: vestido ? F.prenda : 'desnudo', piernas: vestido && F.piernas ? F.piernas : 'pantalon', pantalon: vestido && es(F.pantalon) ? F.pantalon : color, calzado: 'descalzo', zapato: color };
  delete H0.especie; delete H0.rol; if (!vestido) delete H0.vestuario;
  H0.prop = { cabeza: 1.22, cabezaAncho: 1.1, piernas: 0.72, brazos: 0.9, cuello: 0.4, ...(Q.prop || {}), ...(F.prop && typeof F.prop === 'object' ? F.prop : {}) };
  const d = generarDibu(sem, H0);
  d.especie = 'animal'; d.animal = an; d.color = color; d.prop = H0.prop;
  d.panza = es(F.panza) ? F.panza : Q.panza || (luz(color) > 200 ? mezclaColor(color, '#ffffff', 0.6) : mezclaColor(color, '#fff6e0', 0.62));
  d.manchas = F.manchas === null || F.manchas === false ? null : clave(F.manchas) === 'rayas' ? 'rayas' : Q.rayas && R('rayas').prob(Q.rayas) ? 'rayas' : null;
  d.melena = !!Q.melena && !leona;
  const pos = clave(F.postura); d.postura = ['humanoide', 'de_pie', 'bipedo', 'persona', 'erguido'].includes(pos) ? 'humanoide' : 'cuadrupedo';
  const al = d.postura === 'cuadrupedo' ? CUAD[an].alt : Q.alt; d.altura = typeof F.altura === 'number' && F.altura > 0 ? F.altura : Math.round(R('altura').entre(al[0], al[1]) * 100) / 100;
  return d;
}
/** lo que un animal tiene de animal, sobre las medidas de un humano: orejas, hocico, nariz, bigotes, cola, barriga y rayas */
function animaliza(A, D, sN) {
  const Q = ANIMAL[D.animal], a = A.a, b = A.b, c = D.color, R = (k) => azar(sN ^ semillaDe('an:' + k)), en = (k, lo, hi) => R(k).entre(lo, hi);
  const claro = D.panza, osc = luz(c) < 70 ? mezclaColor(c, '#ffffff', 0.28) : oscuro(c, 0.62);
  A.vuelta = false; A.labios = false;
  if (Q.rendija) for (const o of A.ojos) o.rendija = true;
  // el hocico: un óvalo claro alrededor de la boca, con la nariz arriba; el largo (perro, lobo, zorro) sale de la cara hacia donde mira
  const [kw, sale, tipo] = Q.hocico, yN = A.nariz ? A.nariz.y : A.ojosY + 0.2 * b, dx = sale * a;
  A.bocaX += dx; A.bocaW = Math.min(A.bocaW, 0.3 * a) * (sale ? 0.95 : 1.05);
  let rx = Math.max(kw * a * 0.62, A.bocaW * 1.35), yTop = yN - 0.02 * b, yBot = Math.min(0.97 * b, A.bocaY + 0.24 * b), cy = (yTop + yBot) / 2, ry = (yBot - yTop) / 2;
  const largo = sale >= 0.25, ns = Q.nariz * a * 1.5;
  if (largo) {
    rx = kw * a * 0.95; ry = 0.27 * b; cy = Math.min(yN + 0.2 * b, 0.68 * b);
    A.bocaX = A.F * 0.7 + dx; A.bocaW = Math.min(A.bocaW, 0.5 * rx); A.bocaY = cy + 0.34 * ry;
    A.nariz = { tipo: 'animal', s: ns, x: A.bocaX + 0.8 * rx, y: cy - 0.5 * ry };
  } else {
    A.bocaY = Math.min(A.bocaY, cy + 0.42 * ry);
    A.nariz = ns > 0 ? { tipo: 'animal', s: ns, x: A.bocaX + 0.12 * rx, y: yTop + 0.2 * ry + 0.02 * b } : null;
  }
  A.animal = { tipo: D.animal, Q, c, claro, osc, hocico: { x: A.bocaX + (largo ? 0.12 * rx : 0), y: cy, rx, ry, largo, disco: tipo === 2 }, bigotes: !!Q.bigotes, colmillos: !!Q.colmillos, paletas: !!Q.paletas,
    orejas: { tipo: Q.orejas, l: en('oreja', 0.92, 1.08) * (Q.orejaK || 1) * b }, cola: { tipo: Q.cola, k: en('cola', 0.9, 1.1), punta: Q.puntaCola ? '#fbf3e4' : null },
    rayas: D.manchas === 'rayas', melena: D.melena ? { c: oscuro(c, 0.55), r: 1.42 } : null };
  const oT = { punta: 0.62, redonda: 0.34, caida: 0.06, larga: 1.5, grande: 0.6, doblada: 0.4 }[Q.orejas] || 0.3;
  A.tope = Math.max(A.tope, oT * A.animal.orejas.l / b, A.animal.melena ? 0.42 : 0);
}

// ---------------------------------------------------------------------------------------------------------------------
// De la ficha a las medidas (el «aspecto» que usa el dibujante). Todo en unidades de diseño.
// ---------------------------------------------------------------------------------------------------------------------
/** punto del contorno de la cabeza (t en radianes: 0 = hacia donde mira, π/2 = barbilla, 3π/2 = coronilla), local a su centro */
function ptoCraneo(C, t) {
  const c = Math.cos(t), s = Math.sin(t), sg = c < 0 ? -1 : 1;
  if (s < 0) { const v = Math.pow(-s, 2 / C.nSup); return [C.a * sg * Math.pow(Math.abs(c), 2 / C.nSup) * (1 - C.cono * v * v), -C.b * v]; }
  const v = Math.pow(s, 2 / C.nInf), q = Math.sin(Math.min(1, v / 0.85) * Math.PI / 2), k = 1 - (1 - C.menton) * q * q;   // se estrecha hasta «menton» y acaba redonda
  return [C.a * sg * Math.pow(Math.abs(c), 2 / C.nInf) * k + C.sesgo * C.a * v * v, C.b * v];
}
/** punto del bulto de un monstruo: lo más ancho a la altura `panza` */
function ptoBulto(C, t) {
  const c = Math.cos(t), s = Math.sin(t), sg = c < 0 ? -1 : 1, hU = C.panza * 2 * C.b, hL = 2 * C.b - hU, y0 = -C.b + hU;
  if (s < 0) { const v = Math.pow(-s, 2 / C.nS); return [C.a * sg * Math.pow(Math.abs(c), 2 / C.nS) * (1 - C.cono * v * v), y0 - hU * v]; }
  const v = Math.pow(s, 2 / C.nI); return [C.a * sg * Math.pow(Math.abs(c), 2 / C.nI), y0 + hL * v];
}
const contorno = (fn, C, n = 64) => { const o = []; for (let i = 0; i < n; i++) o.push(fn(C, (i / n) * TAU)); return o; };
const bordeIzq = (P, y, d) => { const q = xsEn(P, y); return q.length ? q[0] : d; };
const bordeDer = (P, y, d) => { const q = xsEn(P, y); return q.length ? q[q.length - 1] : d; };

// ---------------------------------------------------------------------------------------------------------------------
// Objetos de mano del generador. Los 25 de siempre (personaje.js) siguen valiendo tal cual; estos otros se dibujan con el mismo
// lápiz que el personaje (mismo trazo, hierven con él). Cada uno: cat (categoría), tipo ('plano' va derecho · 'largo' sigue al brazo ·
// 'cuelga' pende de la mano), c / c2 (sus colores), libre (su color lo puede elegir el dado de `generarObjeto`), tiempo (se mueve
// solo), m [izq, der, arriba, abajo] (lo que ocupa alrededor de la mano, para no salirse del lienzo) o, en los largos, pts (puntos
// de su silueta), firme (cuánto sigue al brazo: true = poco, o un factor) y d(P, c, c2): su dibujo, en unidades del lienzo, con la
// mano en (0, 0) y «arriba» en −y. P es el pincel del objeto (ver `pintaObjeto`).
// EL ASA (el dueño, 08-12-2026: «la taza deberían sostenerla del mango»): lo que tiene asa se agarra por el asa, no se lleva posado en el
// puño con el asa suelta al otro lado. Con `asa: true` el origen del dibujo es el CENTRO DEL PUÑO (no la muñeca), el puño tapa el canto
// del asa y por arriba y por abajo de él se ven sus dos brazos entrar en el cuerpo del objeto, que queda del lado de fuera de la mano
// (P.s). `m` va simétrico y medido desde el centro del puño, con su tinta (que es más gruesa abajo y a la derecha): lo que ocupa hacia
// fuera (los dos primeros, iguales: vale para una mano y para la otra), hacia arriba y hacia abajo.
// ---------------------------------------------------------------------------------------------------------------------
const rec = (x0, y0, x1, y1, r = 0) => rpoly([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]]);
const palo = (x0, y0, x1, y1, w, w1 = w) => tuboLinea([[x0, y0], [x1, y1]], [w, w1]);
/** trapecio simétrico: semiancho xa a la altura ya y xb a la altura yb */
const trap = (xa, ya, xb, yb, r = 0) => rpoly([[-xa, ya, r], [xa, ya, r], [xb, yb, r], [-xb, yb, r]]);
/** la parte de arriba (o la de abajo) de una forma, cortada en la horizontal y */
const medio = (P, y, arriba = true) => corta(P, (p) => (arriba ? y - p[1] : p[1] - y));
const clara = (c, k = 0.45) => mezclaColor(c, '#ffffff', k);
const MADERA = '#9a6535', METAL = '#aab4c0', ACERO = '#dfe6ee', NEGRO = '#2f3640', VIDRIO = '#dcecf5', PAPEL = '#fbf7ee', HOJA = '#5c9a4a', FUEGO = '#ffb23c';
const OBJD = {
  // --- comida
  manzana: { cat: 'comida', tipo: 'plano', e: 0.9, c: '#d9534a', m: [50, 50, 110, 14], d(P, c) { P.f(ovo(0, -44, 44, 40, 0, 0.14), c); P.p(ovo(-18, -58, 7, 13, 0.4), clara(c)); P.f(palo(0, -78, 5, -98, 7), '#6b4a2f', P.w * 0.5); P.f(ovo(20, -94, 16, 8, -0.5), HOJA, P.w * 0.6); } },
  platano: { cat: 'comida', tipo: 'plano', c: '#f4d35e', m: [40, 40, 132, 26], d(P, c) { P.f(tubo([[10, 18], [-10, -24], [-10, -76], [14, -120]], [9, 28, 30, 9]), c); P.p(circ(10, 18, 6), '#6b4a2f'); P.p(circ(14, -120, 5), '#6b4a2f'); P.l([[-2, -8], [-12, -48], [0, -96]], 3, mezclaColor(c, '#8a5a2b', 0.4)); } },   // de pie: se coge por abajo (el dueño, 13-12-2026)
  zanahoria: { cat: 'comida', tipo: 'plano', e: 1, c: '#f08a3c', m: [44, 44, 120, 64], d(P, c) { P.g([[ovo(-14, 22, 9, 26, 0.4), HOJA], [ovo(14, 22, 9, 26, -0.4), HOJA], [ovo(0, 30, 9, 30), HOJA]]); P.f(rpoly([[-24, 0, 12], [24, 0, 12], [4, -114, 3], [-4, -114, 3]]), c); for (const y of [-22, -48, -72]) P.l([[-10, y], [4, y - 4]], 3, oscuro(c, 0.8)); } },   // se coge por arriba, junto a las hojas, y se muerde la punta (el dueño, 13-12-2026)
  pizza: { cat: 'comida', tipo: 'plano', c: '#f4c95d', m: [66, 66, 136, 12], d(P, c) { P.g([[rpoly([[-54, -12, 6], [54, -12, 6], [0, -126, 4]]), c], [rec(-60, -18, 60, 6, 11), '#d9a05b']]); for (const q of [[-18, -36, 11], [20, -42, 10], [0, -72, 9]]) P.p(circ(q[0], q[1], q[2]), '#c0392b'); } },   // se coge por el borde y la punta va a la boca (el dueño, 13-12-2026)
  hamburguesa: { cat: 'comida', tipo: 'plano', e: 0.95, c: '#e2a658', m: [72, 72, 118, 14], d(P, c) { P.g([[rec(-56, -34, 56, -10, 10), c], [rec(-62, -54, 62, -30, 9), '#6b3f2a'], [rec(-66, -64, 66, -50, 5), '#7cc47a'], [medio(ovo(0, -60, 60, 46, 0, 0, 2.3), -60), c]]); P.p(rec(-60, -50, 60, -44), '#f4d35e'); for (const q of [[-24, -86], [4, -94], [28, -82]]) P.p(ovo(q[0], q[1], 5, 3, 0.4), PAPEL); } },
  helado: { cat: 'comida', tipo: 'plano', e: 0.95, c: '#f4a6c0', c2: '#fbf3dc', libre: true, m: [46, 46, 180, 36], d(P, c, c2) { P.f(rpoly([[-28, -58, 3], [28, -58, 3], [0, 34, 3]]), '#e2b56b'); P.l([[-14, -40], [8, -14]], 2.5, '#b98a4a'); P.l([[14, -40], [-8, -14]], 2.5, '#b98a4a'); P.g([[circ(0, -82, 36), c], [circ(0, -128, 29), c2]]); P.f(circ(0, -160, 9), '#d9534a', P.w * 0.6); } },
  tarta: { cat: 'comida', tipo: 'plano', c: '#fbf3dc', c2: '#d9534a', m: [86, 86, 118, 14], d(P, c, c2) { P.f(ovo(0, -14, 80, 11), ACERO); P.g([[rec(-62, -66, 62, -16, 8), '#e9c9a0'], [ovo(0, -68, 64, 20), c]]); P.f(circ(0, -88, 11), c2, P.w * 0.6); for (const x of [-40, -14, 14, 40]) P.p(ovo(x, -44, 5, 10), mezclaColor('#e9c9a0', '#8a5a2b', 0.3)); } },
  donut: { cat: 'comida', tipo: 'plano', e: 1, c: '#f48fb1', libre: true, m: [56, 56, 108, 12], d(P, c) { P.a(circ(0, -52, 29), 34, '#e2a658'); P.a(circ(0, -52, 29), 21, c, true); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; P.p(ovo(29 * Math.cos(a), -52 + 29 * Math.sin(a), 5, 2.4, a * 2.3), ['#fbf7ee', '#5b9bd0', '#f4d35e'][i % 3]); } } },
  muslo: { cat: 'comida', tipo: 'plano', e: 1.05, c: '#c9743a', m: [50, 50, 142, 36], d(P, c) { P.g([[palo(0, 20, 0, -50, 13), HUESO], [circ(-8, 24, 10), HUESO], [circ(8, 24, 10), HUESO]]); P.f(ovo(0, -84, 40, 50, 0, 0.22), c); P.p(ovo(-14, -100, 8, 16, 0.4), clara(c, 0.3)); } },
  pescado: { cat: 'comida', tipo: 'plano', c: '#7fb3d5', m: [50, 50, 160, 14], d(P, c) { P.g([[rpoly([[-28, 4, 4], [28, 4, 4], [0, -38, 0]]), c], [ovo(0, -84, 34, 60), c]]); P.p(medio(ovo(0, -84, 34, 60), -112), clara(c, 0.35)); P.f(circ(-12, -118, 7), PAPEL, P.w * 0.5); P.p(circ(-12, -118, 3), P.tinta); P.l([[-22, -98], [0, -90], [22, -98]], 3, oscuro(c, 0.75)); } },
  botella: { cat: 'comida', tipo: 'plano', c: '#4c9a58', libre: true, m: [34, 34, 176, 24], d(P, c) { P.g([[rec(-22, -104, 22, 16, 9), c], [rec(-9, -152, 9, -98, 3), c]]); P.f(rec(-11, -164, 11, -148, 3), '#e9c46a', P.w * 0.6); P.p(rec(-22, -70, 22, -28), PAPEL); P.p(rec(-14, -94, -9, -78, 2), clara(c, 0.5)); } },
  copa: { cat: 'comida', tipo: 'plano', e: 1.05, c: '#a8324a', m: [42, 42, 166, 20], d(P, c) { P.g([[palo(0, 4, 0, -62, 8), VIDRIO], [ovo(0, 8, 24, 6), VIDRIO], [medio(ovo(0, -110, 36, 54), -108, false), VIDRIO]]); P.p(medio(ovo(0, -110, 30, 48), -92, false), c); } },
  jarra: { cat: 'comida', tipo: 'plano', e: 1, c: '#f2b632', asa: true, dentro: true, m: [126, 126, 90, 72], d(P, c) { const s = P.s, en = (pts) => pts.map((p) => [s * (p[0] + 68), p[1] + 50]); P.a(ovo(s * 21, -3, 25, 32), 12, VIDRIO); P.f(en(rec(-34, -100, 34, 2, 7)), c); P.f(en(CR([[-40, -100], [-26, -122], [-4, -112], [14, -126], [34, -112], [42, -98], [20, -88], [0, -94], [-22, -86]])), PAPEL); for (const x of [-14, 10]) P.p(en(rec(x - 3, -70, x + 3, -22, 3)), clara(c)); } },
  vaso: { cat: 'comida', tipo: 'plano', e: 0.9, c: '#d9534a', c2: '#fbf7ee', libre: true, m: [40, 60, 160, 12], d(P, c, c2) { P.f(palo(6, -100, 30, -152, 7), c2, P.w * 0.6); P.f(trap(30, -98, 22, 6, 5), c); P.f(rec(-34, -108, 34, -94, 5), c2); P.p(rec(-27, -62, 27, -34), c2); } },
  cafe: { cat: 'comida', tipo: 'plano', e: 1.07, c: '#fbf7ee', c2: '#8a6a4f', m: [40, 40, 124, 10], d(P, c, c2) { P.f(trap(30, -94, 22, 6, 5), c); P.p(trap(27, -64, 24, -24, 0), c2); P.f(rec(-34, -108, 34, -92, 6), c2); } },
  palomitas: { cat: 'comida', tipo: 'plano', c: '#d9534a', c2: '#fbf7ee', m: [56, 56, 150, 10], d(P, c, c2) { P.f(CR([[-44, -92], [-36, -122], [-12, -134], [14, -128], [36, -132], [46, -104], [30, -84], [-28, -84]]), '#fbf0c4'); const b = trap(42, -92, 30, 6, 4); P.f(b, c2); P.en(b, () => { for (const x of [-30, -6, 18]) P.p([[x * 1.25, -96], [x * 1.25 + 14, -96], [x + 10, 10], [x, 10]], c); }); } },
  piruleta: { cat: 'comida', tipo: 'plano', e: 1.05, c: '#e94f8a', c2: '#fbf7ee', libre: true, m: [48, 48, 150, 30], d(P, c, c2) { P.f(palo(0, 26, 0, -70, 8), PAPEL, P.w * 0.6); P.f(circ(0, -96, 42), c); const e = []; for (let i = 0; i <= 26; i++) { const a = i * 0.5, r = 3 + i * 1.3; e.push([r * Math.cos(a), -96 + r * Math.sin(a)]); } P.l(e, 6, c2); } },
  // --- cocina
  sarten: { cat: 'cocina', tipo: 'largo', e: 1.45, c: '#3a424d', firme: 0.5, pts: [0, -152, 0, 20, -62, -100, 62, -100], d(P, c) { P.g([[palo(0, 18, 0, -50, 16), NEGRO], [ovo(0, -100, 62, 50), c]]); P.p(ovo(0, -100, 50, 39), clara(c, 0.16)); P.p(CR([[-26, -112], [-6, -128], [22, -118], [30, -96], [10, -78], [-18, -82]]), PAPEL); P.p(circ(2, -102, 11), '#f4b63a'); } },
  cuchillo: { cat: 'cocina', tipo: 'largo', c: '#dfe6ee', pts: [0, -130, 0, 34, -12, -60, 16, -60], d(P, c) { P.f(rpoly([[-9, -8, 0], [14, -8, 0], [14, -98, 12], [-5, -128, 2]]), c); P.f(rec(-10, -10, 10, 34, 5), NEGRO); } },
  cucharon: { cat: 'cocina', tipo: 'largo', c: '#dfe6ee', pts: [0, -156, 0, 30, -28, -124, 28, -124], d(P, c) { P.g([[palo(0, 30, 0, -98, 10), c], [ovo(0, -124, 27, 31), c]]); P.p(ovo(0, -122, 17, 21), mezclaColor(c, '#5a6470', 0.3)); } },
  rodillo: { cat: 'cocina', tipo: 'largo', c: '#d9a05b', pts: [0, -166, 0, 40, -22, -76, 22, -76], d(P, c) { P.f(palo(0, 38, 0, -164, 11), '#8a5a2b'); P.f(rec(-20, -136, 20, -22, 10), c); } },
  // --- herramientas
  llave_inglesa: { cat: 'herramientas', tipo: 'largo', c: '#aab4c0', pts: [0, -152, 0, 36, -32, -124, 32, -124], d(P, c) { P.g([[palo(0, 34, 0, -104, 18), c], [rpoly([[-32, -152, 6], [-11, -152, 3], [-11, -122, 3], [11, -122, 3], [11, -152, 3], [32, -152, 6], [32, -106, 14], [-32, -106, 14]]), c]]); P.p(circ(0, 22, 5), mezclaColor(c, P.tinta, 0.5)); } },
  sierra: { cat: 'herramientas', tipo: 'largo', e: 1.4, c: '#dfe6ee', pts: [0, -170, 0, 30, -20, -90, 34, -90], d(P, c) { const h = [[30, -24], [30, -166], [14, -166]]; for (let y = -156; y <= -24; y += 12) h.push([-8, y], [2, y + 6]); P.f(h, c); P.f(rec(-18, -28, 36, 28, 10), MADERA); P.p(rec(2, -12, 20, 12, 7), oscuro(MADERA, 0.6)); } },
  pala: { cat: 'herramientas', tipo: 'largo', e: 1.86, c: '#aab4c0', firme: true, pts: [0, -236, 0, 64, -32, -180, 32, -180], d(P, c) { P.f(palo(0, 62, 0, -156, 13), MADERA); P.f(rpoly([[-30, -150, 5], [30, -150, 5], [30, -198, 14], [0, -236, 10], [-30, -198, 14]]), c); P.l([[0, -160], [0, -206]], 3, mezclaColor(c, P.tinta, 0.4)); } },
  pico: { cat: 'herramientas', tipo: 'largo', e: 1.78, c: '#aab4c0', firme: true, pts: [0, -190, 0, 64, -74, -150, 74, -150], d(P, c) { P.f(palo(0, 62, 0, -176, 13), MADERA); P.f(tubo([[-74, -148], [-38, -172], [0, -180], [38, -172], [74, -148]], [5, 18, 24, 18, 5]), c); } },
  hacha: { cat: 'herramientas', tipo: 'largo', e: 1.45, c: '#dfe6ee', pts: [0, -170, 0, 58, 64, -128, -8, -128], d(P, c) { P.f(palo(0, 56, 0, -168, 13), MADERA); P.f(rpoly([[5, -156, 0], [5, -104, 0], [44, -88, 6], [64, -128, 30], [44, -168, 6]]), c); } },
  escoba: { cat: 'herramientas', tipo: 'largo', e: 1.86, c: '#e2c27a', firme: true, pts: [0, -190, 0, 150, -44, 150, 44, 150], d(P, c) { P.f(palo(0, 70, 0, -188, 11), MADERA); const b = trap(20, 64, 44, 150, 4); P.f(b, c); P.en(b, () => { for (const x of [-22, -8, 8, 22]) P.l([[x * 0.5, 80], [x, 150]], 2.5, oscuro(c, 0.75)); }); P.p(rec(-21, 62, 21, 76, 3), '#c0392b'); } },
  brocha: { cat: 'herramientas', tipo: 'largo', c: '#3d7fd9', libre: true, pts: [0, -100, 0, 44, -18, -60, 18, -60], d(P, c) { P.f(rec(-10, -22, 10, 42, 7), MADERA); P.f(trap(15, -92, 17, -46, 6), c); P.f(rec(-17, -48, 17, -20, 2), METAL); } },
  tijeras: { cat: 'herramientas', tipo: 'plano', e: 0.95, c: '#dfe6ee', c2: '#d9534a', m: [44, 44, 150, 34], d(P, c, c2) { for (const s of [-1, 1]) { P.a(ovo(s * 17, 8, 13, 17, s * 0.3), 8, c2); P.f(rpoly([[s * 12, -8, 2], [s * -4, -16, 2], [s * -16, -132, 2], [s * -6, -128, 2]]), c); } P.p(circ(0, -30, 5), P.tinta); } },
  linterna: { cat: 'herramientas', tipo: 'plano', e: 1.1, c: '#d9534a', libre: true, perp: true, m: [34, 34, 100, 40], d(P, c) { P.g([[rec(-14, -42, 14, 36, 6), c], [trap(27, -80, 14, -40, 3), NEGRO]]); P.f(ovo(0, -82, 27, 8), '#fff3a8'); P.p(rec(-5, -20, 5, 0, 3), NEGRO); } },
  regadera: { cat: 'herramientas', tipo: 'plano', c: '#5b9bd0', libre: true, asa: true, m: [180, 180, 76, 62], d(P, c) { const s = P.s, en = (pts) => pts.map((p) => [s * (p[0] + 64), p[1] + 40]); P.a(ovo(s * 21, -4, 25, 30), 11, c); P.g([[en(palo(26, -18, 86, -84, 14, 9)), c], [en(rec(-36, -78, 36, 2, 10)), c]]); P.f(ovo(s * 154, -50, 9, 16, s * 0.7), c); P.p(en(rec(-36, -66, 36, -58)), clara(c, 0.35)); } },
  desatascador: { cat: 'herramientas', tipo: 'largo', e: 1.3, c: '#c0392b', firme: true, pts: [0, -168, 0, 44, -50, -158, 50, -158], d(P, c) { P.f(palo(0, 42, 0, -122, 11), MADERA); P.g([[medio(ovo(0, -158, 44, 44), -158, false), c], [rec(-50, -166, 50, -150, 6), c]]); } },
  mazo: { cat: 'herramientas', tipo: 'largo', e: 1.56, c: '#b9814f', pts: [-80, -226, 80, -226, 0, 52, -80, -140, 80, -140], d(P, c) { P.f(palo(0, 50, 0, -150, 14), MADERA); const h = rec(-80, -226, 80, -140, 16); P.f(h, c); P.en(h, () => { for (const x of [-80, 56]) P.p(rec(x, -230, x + 24, -136), oscuro(c, 0.78)); }); } },
  // el taladro (lo dibujó el piloto «The Inspection» en su copia del motor, 09-12-2026): pistola de empuñadura bajo la mano, cuerpo y broca hacia fuera (P.s)
  taladro: { cat: 'herramientas', tipo: 'plano', c: '#f2a33a', m: [140, 140, 96, 56], d(P, c) { const s = P.s, en = (pts) => pts.map((p) => [s * p[0], p[1]]); P.f(en(palo(64, -60, 132, -60, 7, 4)), METAL); P.f(en(rec(56, -76, 80, -44, 5)), NEGRO); P.f(en(rec(-12, -36, 14, 34, 7)), NEGRO); P.f(en(rec(-36, -90, 62, -36, 16)), c); P.f(en(rec(-20, 26, 22, 50, 5)), c); P.p(en(rec(-24, -78, -8, -50, 4)), oscuro(c, 0.7)); } },
  matamoscas: { cat: 'herramientas', tipo: 'largo', c: '#7cc47a', libre: true, pts: [0, -200, 0, 40, -36, -150, 36, -150], d(P, c) { P.f(palo(0, 38, 0, -112, 8), NEGRO); const h = rec(-34, -198, 34, -108, 10); P.f(h, c); P.en(h, () => { for (let i = -2; i <= 2; i++) { P.l([[i * 13, -198], [i * 13, -108]], 2, oscuro(c, 0.7)); P.l([[-34, -153 + i * 17], [34, -153 + i * 17]], 2, oscuro(c, 0.7)); } }); } },
  // --- oficina y escuela
  lapiz: { cat: 'oficina', tipo: 'largo', c: '#f2c230', libre: true, pts: [0, -130, 0, 36, -10, -60, 10, -60], d(P, c) { P.g([[rec(-9, -96, 9, 22, 0), c], [[[-9, -96], [9, -96], [0, -128]], '#e9c9a0'], [rec(-9, 20, 9, 36, 5), '#e58fb1']]); P.p([[-3.4, -116], [3.4, -116], [0, -128]], P.tinta); P.p(rec(-9, 14, 9, 22), METAL); } },
  pluma: { cat: 'oficina', tipo: 'largo', c: '#fbf7ee', pts: [18, -150, 0, 30, -22, -80, 30, -80], d(P, c) { P.f(tubo([[0, 6], [2, -40], [10, -100], [18, -150]], [6, 30, 26, 4]), c); P.l([[0, 28], [2, -40], [10, -100], [18, -146]], 3.5, oscuro(c, 0.72)); } },
  papel: { cat: 'oficina', tipo: 'plano', c: '#fbf7ee', m: [62, 62, 166, 16], d(P, c) { P.f(rec(-54, -156, 54, -14, 3), c); if (!P.rot(0, -86, 92, 116)) for (let i = 0; i < 6; i++) P.l([[-38, -136 + i * 20], [i === 5 ? 6 : 38, -136 + i * 20]], 3.5, mezclaColor(c, P.tinta, 0.4)); } },
  sobre: { cat: 'oficina', tipo: 'plano', c: '#fbf7ee', c2: '#d9534a', m: [70, 70, 110, 16], d(P, c, c2) { P.f(rec(-62, -98, 62, -12, 4), c); const g = mezclaColor(c, P.tinta, 0.5); P.l([[-60, -96], [0, -48]], 3.5, g); P.l([[60, -96], [0, -48]], 3.5, g); P.f(corazon(0, -50, 12), c2, P.w * 0.5); } },
  periodico: { cat: 'oficina', tipo: 'plano', c: '#ece7d8', m: [72, 72, 164, 14], d(P, c) { P.f(rec(-64, -154, 64, -10, 3), c); const g = mezclaColor(c, P.tinta, 0.45); if (!P.rot(0, -131, 112, 26)) P.p(rec(-52, -142, 52, -120), P.tinta); P.p(rec(-52, -108, -4, -62), g); for (let i = 0; i < 3; i++) P.l([[8, -104 + i * 18], [52, -104 + i * 18]], 3.5, g); for (let i = 0; i < 3; i++) P.l([[-52, -46 + i * 14], [52, -46 + i * 14]], 3.5, g); } },
  portapapeles: { cat: 'oficina', tipo: 'plano', c: '#8a6a4f', m: [64, 64, 172, 14], d(P, c) { P.f(rec(-56, -156, 56, -8, 8), c); P.p(rec(-46, -140, 46, -18, 2), PAPEL); P.f(rec(-20, -166, 20, -146, 5), METAL, P.w * 0.6); if (!P.rot(0, -78, 80, 100)) for (let i = 0; i < 4; i++) { P.p(rec(-36, -126 + i * 26, -24, -114 + i * 26, 2), i < 2 ? '#4c9a58' : mezclaColor(PAPEL, P.tinta, 0.3)); P.l([[-14, -120 + i * 26], [34, -120 + i * 26]], 3.5, mezclaColor(PAPEL, P.tinta, 0.4)); } } },
  calculadora: { cat: 'oficina', tipo: 'plano', e: 1, c: '#3a424d', m: [50, 50, 150, 14], d(P, c) { P.f(rec(-42, -140, 42, -8, 8), c); P.p(rec(-32, -130, 32, -104, 3), '#cfe3c4'); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) P.p(rec(-32 + i * 23, -94 + j * 27, -14 + i * 23, -74 + j * 27, 4), j === 2 && i === 2 ? '#e07a3f' : '#aab4c0'); } },
  tableta: { cat: 'oficina', tipo: 'plano', c: '#2f3640', c2: '#5b9bd0', m: [70, 70, 170, 16], d(P, c, c2) { P.f(rec(-62, -160, 62, -12, 9), c); P.p(rec(-54, -150, 54, -22, 3), c2); P.rot(0, -86, 96, 110, '#ffffff'); } },
  cartel: { cat: 'oficina', tipo: 'largo', c: '#fbf7ee', firme: 0.12, pts: [-100, -240, 100, -240, 0, 64, -100, -104, 100, -104], d(P, c) { P.f(palo(0, 62, 0, -112, 12), MADERA); P.f(rec(-100, -240, 100, -104, 8), c); P.rot(0, -172, 176, 112); } },
  diploma: { cat: 'oficina', tipo: 'plano', c: '#fbf3dc', c2: '#d9534a', m: [76, 76, 136, 14], d(P, c, c2) { P.f(rec(-68, -126, 68, -14, 4), c); P.a(rec(-58, -116, 58, -24, 2), 3, '#e9c46a', true); if (!P.rot(-8, -80, 86, 56)) for (let i = 0; i < 3; i++) P.l([[-40, -100 + i * 18], [i === 2 ? 0 : 40, -100 + i * 18]], 3.5, mezclaColor(c, P.tinta, 0.4)); P.f(estrella(40, -44, 16, 9, 0.78), c2, P.w * 0.5); } },
  // --- dinero y premios
  fajo: { cat: 'dinero', tipo: 'plano', e: 1, c: '#7cc47a', c2: '#fbf3dc', m: [80, 80, 110, 14], d(P, c, c2) { for (const k of [2, 1, 0]) P.f(rec(-64 + k * 5, -78 - k * 9, 64 + k * 5, -14 - k * 9, 4), k ? oscuro(c, 0.94 - 0.06 * k) : c); P.p(ovo(-8, -46, 15, 19), clara(c)); P.f(rec(24, -80, 46, -12, 2), c2, P.w * 0.5); } },
  tarjeta: { cat: 'dinero', tipo: 'plano', e: 0.85, c: '#3d5a9d', libre: true, m: [66, 66, 104, 14], d(P, c) { P.f(rec(-58, -96, 58, -22, 9), c); P.p(rec(-58, -84, 58, -70), P.tinta); P.p(rec(-46, -58, -24, -42, 3), '#e9c46a'); P.l([[-10, -34], [44, -34]], 4, clara(c, 0.6)); } },
  hucha: { cat: 'dinero', tipo: 'plano', c: '#f4a6c0', m: [86, 86, 136, 14], d(P, c) { const s = P.s, o2 = oscuro(c, 0.82); P.g([[rec(-40, -34, -22, -8, 5), c], [rec(22, -34, 40, -8, 5), c], [[[-s * 30, -104], [-s * 44, -130], [-s * 12, -110]], c], [ovo(0, -64, 66, 48), c], [ovo(s * 62, -62, 16, 20), o2]]); P.p(circ(s * 58, -66, 3), P.tinta); P.p(circ(s * 67, -60, 3), P.tinta); P.p(circ(s * 30, -82, 5), P.tinta); P.p(rec(-18, -110, 14, -104, 3), P.tinta); } },
  gema: { cat: 'dinero', tipo: 'plano', e: 0.9, c: '#6fd0e8', libre: true, m: [56, 56, 116, 12], d(P, c) { P.f([[-46, -76], [-24, -106], [24, -106], [46, -76], [0, -16]], c); P.p([[-24, -106], [24, -106], [12, -76], [-12, -76]], clara(c, 0.5)); P.p([[-12, -76], [12, -76], [0, -16]], clara(c, 0.25)); P.p([[-46, -76], [-24, -106], [-12, -76]], oscuro(c, 0.88)); } },
  lingote: { cat: 'dinero', tipo: 'plano', e: 1.05, c: '#e9c46a', m: [80, 80, 86, 14], d(P, c) { P.g([[[[-70, -14], [70, -14], [54, -62], [-54, -62]], c], [[[-54, -62], [54, -62], [40, -78], [-40, -78]], clara(c, 0.4)]]); P.p(rec(-22, -48, 22, -28, 3), oscuro(c, 0.86)); } },
  trofeo: { cat: 'dinero', tipo: 'plano', c: '#e9c46a', m: [70, 70, 176, 34], d(P, c) { for (const s of [-1, 1]) P.a(ovo(s * 42, -128, 16, 22), 9, c); P.g([[rec(-9, -84, 9, 4, 0), c], [rpoly([[-42, -166, 4], [42, -166, 4], [32, -100, 30], [-32, -100, 30]]), c], [rec(-36, 2, 36, 26, 5), '#6b4a2f']]); P.p(rec(-26, -152, -16, -120, 5), clara(c, 0.5)); } },
  corona: { cat: 'dinero', tipo: 'plano', c: '#e9c46a', c2: '#d9534a', m: [70, 70, 116, 12], d(P, c, c2) { P.f([[-56, -22], [-62, -92], [-30, -62], [0, -104], [30, -62], [62, -92], [56, -22]], c); P.p(rec(-56, -36, 56, -22), oscuro(c, 0.85)); for (const q of [[-62, -92], [0, -104], [62, -92]]) P.f(circ(q[0], q[1], 8), c2, P.w * 0.5); } },
  // --- fantasía, aventura e historia
  varita: { cat: 'fantasia', tipo: 'largo', c: '#2f3640', c2: '#ffe27a', tiempo: true, pts: [0, -154, 0, 32, -26, -128, 26, -128], d(P, c, c2) { P.g([[palo(0, 30, 0, -108, 8), c], [rec(-4.5, -108, 4.5, -84, 0), PAPEL]]); P.f(estrella(0, -128, 21 + 3 * Math.sin(P.t * 9), 5, 0.46, -Math.PI / 2 + 0.25 * Math.sin(P.t * 5)), c2, P.w * 0.6); } },
  baculo: { cat: 'fantasia', tipo: 'largo', e: 1.52, c: '#7fd6e8', libre: true, firme: true, pts: [0, -246, 0, 150, -34, -214, 34, -214], d(P, c) { P.g([[palo(0, 150, 0, -176, 14), MADERA], [tubo([[-5, -172], [-32, -196], [-22, -236]], [13, 11, 5]), MADERA], [tubo([[5, -172], [32, -196], [22, -236]], [13, 11, 5]), MADERA]]); P.f(circ(0, -208, 22), c); P.p(circ(-7, -216, 6), clara(c, 0.6)); } },
  cetro: { cat: 'fantasia', tipo: 'largo', c: '#e9c46a', c2: '#d9534a', firme: 0.5, pts: [0, -184, 0, 68, -24, -140, 24, -140], d(P, c, c2) { P.g([[palo(0, 58, 0, -116, 11), c], [circ(0, 58, 9), c], [rec(-16, -124, 16, -110, 4), c]]); P.f(circ(0, -142, 22), c2); P.p(circ(-7, -150, 6), clara(c2, 0.55)); P.f(estrella(0, -172, 10, 4, 0.5), c, P.w * 0.5); } },
  pocion: { cat: 'fantasia', tipo: 'plano', c: '#9b59d6', libre: true, m: [50, 50, 140, 12], d(P, c) { const b = circ(0, -52, 42); P.g([[rec(-12, -116, 12, -84, 2), VIDRIO], [b, VIDRIO]]); P.en(b, () => P.p(rec(-50, -62, 50, 0), c)); P.p(circ(-10, -44, 5), clara(c, 0.5)); P.p(circ(12, -34, 3.5), clara(c, 0.5)); P.f(rec(-14, -132, 14, -112, 5), '#b98a5a', P.w * 0.6); } },
  bola_cristal: { cat: 'fantasia', tipo: 'plano', c: '#b9a6f0', libre: true, tiempo: true, m: [62, 62, 140, 12], d(P, c) { P.f(trap(30, -30, 44, 2, 6), '#5a3d6b'); const b = circ(0, -78, 52); P.f(b, c); P.en(b, () => { const a = P.t * 1.4; P.l([[-30 * Math.cos(a), -70 - 22 * Math.sin(a)], [0, -86], [30 * Math.cos(a), -70 + 22 * Math.sin(a)]], 9, clara(c, 0.5)); }); P.p(ovo(-20, -100, 9, 15, 0.5), clara(c, 0.7)); } },
  daga: { cat: 'fantasia', tipo: 'largo', c: '#dfe6ee', pts: [0, -112, 0, 40, -26, -14, 26, -14], d(P, c) { P.f(rpoly([[-11, -12, 0], [11, -12, 0], [11, -82, 4], [0, -112, 2], [-11, -82, 4]]), c); P.l([[0, -20], [0, -92]], 3, mezclaColor(c, P.tinta, 0.3)); P.g([[rec(-26, -18, 26, -6, 5), '#e9c46a'], [rec(-7, -8, 7, 28, 4), '#5a3d28'], [circ(0, 32, 8), '#e9c46a']]); } },
  maza: { cat: 'fantasia', tipo: 'largo', e: 1.25, c: '#aab4c0', pts: [0, -200, 0, 44, -48, -152, 48, -152], d(P, c) { P.f(palo(0, 42, 0, -120, 13), MADERA); P.f(estrella(0, -152, 48, 9, 0.7), c); P.p(circ(-10, -162, 9), clara(c)); } },
  garrote: { cat: 'fantasia', tipo: 'largo', e: 1.37, c: '#8a5a2b', pts: [0, -200, 0, 40, -34, -150, 34, -150], d(P, c) { P.f(tubo([[0, 40], [0, -50], [3, -140], [0, -196]], [17, 24, 62, 44]), c); for (const q of [[-10, -150], [12, -118], [6, -176]]) P.p(ovo(q[0], q[1], 6, 4, 0.3), oscuro(c, 0.7)); P.p(rec(-11, 4, 11, 12), oscuro(c, 0.7)); } },
  tridente: { cat: 'fantasia', tipo: 'largo', e: 1.5, c: '#c0392b', libre: true, firme: true, pts: [0, -256, 0, 150, -44, -200, 44, -200], d(P, c) { P.g([[palo(0, 150, 0, -170, 12), c], [rec(-44, -182, 44, -164, 5), c], ...[-1, 0, 1].map((i) => { const x = i * 36, h = i ? 0 : 18; return [rpoly([[x - 8, -170, 0], [x + 8, -170, 0], [x + 8, -214 - h, 3], [x, -236 - h, 1], [x - 8, -214 - h, 3]]), c]; })]); } },
  mapa: { cat: 'fantasia', tipo: 'plano', c: '#f0deb0', c2: '#c0392b', m: [84, 84, 140, 14], d(P, c, c2) { const h = CR([[-76, -128], [-30, -134], [30, -124], [76, -130], [80, -70], [76, -14], [30, -20], [-30, -10], [-76, -16], [-80, -70]]); P.f(h, c); P.en(h, () => { P.p(CR([[-60, -110], [-20, -116], [-8, -86], [-40, -70], [-62, -84]]), mezclaColor(c, '#5c9a4a', 0.4)); for (let i = 0; i < 6; i++) P.p(circ(-30 + i * 13, -52 + 8 * Math.sin(i * 1.3), 3.2), P.tinta); P.l([[40, -62], [58, -40]], 5, c2); P.l([[58, -62], [40, -40]], 5, c2); }); } },
  catalejo: { cat: 'fantasia', tipo: 'plano', c: '#b98a4a', e: 1.6, m: [150, 150, 120, 30], d(P, c) { const s = P.s; P.g([[palo(-s * 14, 10, s * 40, -30, 34), c], [palo(s * 38, -28, s * 86, -64, 27), '#e9c46a'], [palo(s * 84, -62, s * 128, -96, 21), c]]); P.f(palo(s * 124, -93, s * 134, -100, 28), '#e9c46a'); } },
  farol: { cat: 'fantasia', tipo: 'cuelga', c: '#2f3640', tiempo: true, m: [52, 52, 12, 172], d(P, c) { const f = Math.sin(P.t * 11); P.a(ovo(0, 24, 16, 22), 6, c); P.g([[trap(22, 40, 38, 60, 3), c], [rec(-30, 58, 30, 132, 6), '#fff3a8'], [rec(-38, 130, 38, 146, 5), c]]); P.f(ovo(0, 106 - 2 * f, 10, 19 + 3 * f, 0, -0.35), FUEGO, P.w * 0.4); for (const x of [-30, 30]) P.l([[x, 58], [x, 132]], 5, c); } },
  calavera: { cat: 'fantasia', tipo: 'plano', c: '#f3ead0', m: [56, 56, 134, 12], d(P, c) { P.g([[rec(-24, -52, 24, -18, 8), c], [ovo(0, -80, 46, 42, 0, 0, 2.3), c]]); for (const s of [-1, 1]) P.p(ovo(s * 18, -76, 12, 14, s * 0.2), P.tinta); P.p([[0, -62], [7, -48], [-7, -48]], P.tinta); for (const x of [-12, 0, 12]) P.l([[x, -40], [x, -20]], 3, P.tinta); } },
  hueso: { cat: 'fantasia', tipo: 'largo', c: '#f3ead0', pts: [0, -120, 0, 46, -24, -104, 24, -104], d(P, c) { P.g([[palo(0, 26, 0, -96, 16), c], ...[[-10, -102], [10, -102], [-10, 32], [10, 32]].map((q) => [circ(q[0], q[1], 13), c])]); } },
  vela: { cat: 'fantasia', tipo: 'plano', c: '#fbf7ee', tiempo: true, m: [40, 40, 144, 20], d(P, c) { const f = Math.sin(P.t * 12); P.f(ovo(0, 10, 34, 8), '#e9c46a'); P.f(rec(-13, -84, 13, 8, 3), c); P.l([[0, -84], [0, -94]], 3, P.tinta); P.f(ovo(2 * f, -112 - 2 * f, 11, 20 + 2 * f, 0, -0.35), FUEGO, P.w * 0.4); P.p(ovo(0, -106, 5, 9), '#fff3a8'); } },
  tablilla: { cat: 'fantasia', tipo: 'plano', c: '#b9b3a6', m: [62, 62, 166, 14], d(P, c) { P.f(rpoly([[-54, -156, 30], [54, -156, 30], [54, -12, 4], [-54, -12, 4]]), c); if (!P.rot(0, -84, 88, 110, oscuro(c, 0.45), true)) for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) P.p(rec(-36 + j * 20, -126 + i * 22, -24 + j * 20 - ((i + j) % 3) * 3, -118 + i * 22, 2), oscuro(c, 0.6)); } },
  // --- ocio y juguetes
  globo: { cat: 'ocio', tipo: 'plano', c: '#e94f4f', libre: true, m: [58, 58, 270, 10], d(P, c) { P.l([[0, 0], [7, -60], [-3, -134]], 3, P.tinta); P.g([[[[-9, -128], [9, -128], [0, -146]], c], [ovo(-2, -200, 50, 60, 0, 0.12), c]]); P.p(ovo(-22, -222, 9, 17, 0.5), clara(c, 0.55)); } },
  balon: { cat: 'ocio', tipo: 'plano', c: '#fbf7ee', m: [58, 58, 116, 12], d(P, c) { const b = circ(0, -58, 50); P.f(b, c); P.en(b, () => { P.p(estrella(0, -58, 17, 5, 0.81), P.tinta); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; P.p(estrella(52 * Math.cos(a), -58 + 52 * Math.sin(a), 19, 5, 0.81, a), P.tinta); P.l([[17 * Math.cos(a), -58 + 17 * Math.sin(a)], [36 * Math.cos(a), -58 + 36 * Math.sin(a)]], 3, P.tinta); } }); } },
  osito: { cat: 'ocio', tipo: 'plano', c: '#b9814f', c2: '#efd9b4', m: [64, 64, 164, 16], d(P, c, c2) { P.g([[circ(-26, -144, 13), c], [circ(26, -144, 13), c], [ovo(-36, -62, 13, 20, 0.5), c], [ovo(36, -62, 13, 20, -0.5), c], [ovo(-22, -14, 16, 13), c], [ovo(22, -14, 16, 13), c], [ovo(0, -52, 36, 42), c], [circ(0, -116, 35), c]]); P.p(ovo(0, -46, 20, 25), c2); P.p(ovo(0, -106, 15, 12), c2); P.p(circ(-13, -124, 4), P.tinta); P.p(circ(13, -124, 4), P.tinta); P.p(ovo(0, -111, 5, 3.6), P.tinta); } },
  regalo: { cat: 'ocio', tipo: 'plano', c: '#d9534a', c2: '#e9c46a', libre: true, m: [66, 66, 150, 12], d(P, c, c2) { P.g([[ovo(-17, -130, 17, 11, 0.5), c2], [ovo(17, -130, 17, 11, -0.5), c2], [rec(-52, -100, 52, -10, 4), c], [rec(-58, -120, 58, -96, 4), c]]); P.p(rec(-9, -120, 9, -10), c2); P.p(rec(-52, -62, 52, -48), c2); } },
  guitarra: { cat: 'ocio', tipo: 'largo', c: '#c9743a', e: 2.1, libre: true, firme: 0.5, pts: [0, -262, 0, 12, -58, -44, 58, -44], d(P, c) { P.g([[rec(-9, -232, 9, -120, 2), '#5a3d28'], [rec(-15, -262, 15, -228, 5), '#5a3d28'], [ovo(0, -42, 58, 50), c], [ovo(0, -106, 42, 36), c]]); P.p(circ(0, -84, 16), P.tinta); P.p(rec(-18, -40, 18, -30, 2), '#5a3d28'); for (const x of [-4, 0, 4]) P.l([[x, -36], [x, -230]], 1.6, PAPEL); } },
  microfono: { cat: 'ocio', tipo: 'plano', e: 1.07, c: '#aab4c0', m: [34, 34, 110, 40], d(P, c) { P.f(trap(9, -50, 13, 36, 5), NEGRO); const b = circ(0, -72, 27); P.f(b, c); P.en(b, () => { for (let i = -2; i <= 2; i++) { P.l([[i * 12, -100], [i * 12, -44]], 2, oscuro(c, 0.7)); P.l([[-28, -72 + i * 12], [28, -72 + i * 12]], 2, oscuro(c, 0.7)); } }); P.p(rec(-13, -52, 13, -44), oscuro(c, 0.6)); } },
  camara: { cat: 'ocio', tipo: 'plano', c: '#3a424d', m: [68, 68, 116, 14], d(P, c) { P.g([[rec(-30, -108, 4, -90, 4), c], [rec(-58, -96, 58, -18, 9), c]]); P.f(circ(4, -56, 25), METAL); P.p(circ(4, -56, 16), '#26344d'); P.p(circ(-2, -62, 5), '#8fb8de'); P.p(rec(34, -86, 48, -76, 3), '#fff3a8'); } },
  mando: { cat: 'ocio', tipo: 'plano', c: '#5a6470', libre: true, m: [76, 76, 96, 14], d(P, c) { P.f(CR([[-58, -82], [0, -78], [58, -82], [70, -44], [58, -10], [34, -22], [0, -34], [-34, -22], [-58, -10], [-70, -44]]), c); P.p(cruzP(-36, -52, 5), P.tinta); for (const q of [[30, -60, '#d9534a'], [44, -48, '#f2c230'], [30, -36, '#5b9bd0'], [16, -48, '#7cc47a']]) P.p(circ(q[0], q[1], 6), q[2]); } },
  naipes: { cat: 'ocio', tipo: 'plano', c: '#fbf7ee', c2: '#d9534a', m: [84, 84, 134, 14], d(P, c, c2) { [-0.62, -0.21, 0.21, 0.62].forEach((a, i) => { P.f(giraPts(rec(-24, -118, 24, -34, 6), a, 0, 6), c); const q = giraPts([[0, -78]], a, 0, 6)[0]; P.p(i % 2 ? corazon(q[0], q[1], 9) : estrella(q[0], q[1], 10, 4, 0.5), i % 2 ? c2 : P.tinta); }); } },
  flor: { cat: 'ocio', tipo: 'plano', c: '#e94f8a', c2: '#f4d35e', libre: true, m: [44, 44, 150, 34], d(P, c, c2) { P.f(palo(0, 30, 2, -76, 7), HOJA, P.w * 0.6); P.f(ovo(16, -30, 16, 8, -0.6), HOJA, P.w * 0.6); P.g(Array.from({ length: 6 }, (_, i) => [circ(2 + 24 * Math.cos(i * TAU / 6), -100 + 24 * Math.sin(i * TAU / 6), 16), c])); P.f(circ(2, -100, 13), c2, P.w * 0.6); } },
  ramo: { cat: 'ocio', tipo: 'plano', c: '#e94f8a', c2: '#f4d35e', libre: true, m: [64, 64, 160, 36], d(P, c, c2) { P.g([[ovo(-34, -84, 18, 9, 0.6), HOJA], [ovo(34, -84, 18, 9, -0.6), HOJA]]); const t = ['#b47fe0', c, c2, c, '#fbf7ee']; [[-30, -108], [30, -108], [-14, -132], [16, -130], [0, -102]].forEach((q, i) => { P.f(circ(q[0], q[1], 19), t[i], P.w * 0.7); P.p(circ(q[0], q[1], 7), i === 2 ? c : c2); }); P.f(rpoly([[-42, -78, 5], [42, -78, 5], [9, 32, 3], [-9, 32, 3]]), PAPEL); P.f(rec(-14, -18, 14, -6, 3), c, P.w * 0.5); } },
  paraguas: { cat: 'ocio', tipo: 'plano', c: '#d9534a', libre: true, m: [156, 156, 360, 56], d(P, c) { P.f(palo(0, 30, 0, -256, 8), '#5a6470', P.w * 0.6); P.l([[0, 28], [0, 44], [-12, 52], [-22, 40]], 8, NEGRO); const h = []; for (let i = 0; i <= 24; i++) { const a = Math.PI + (i * Math.PI) / 24; h.push([150 * Math.cos(a), -250 + 96 * Math.sin(a)]); } for (let i = 2; i >= 0; i--) h.push(...qb([-150 + (i + 1) * 100, -250], [-100 + i * 100, -280], [-150 + i * 100, -250], 6).slice(1)); P.f(h, c); for (const x of [-50, 50]) P.l([[x, -252], [x * 0.5, -310], [0, -344]], 3, oscuro(c, 0.75)); P.f(circ(0, -348, 6), NEGRO, P.w * 0.4); } },
  bate: { cat: 'ocio', tipo: 'largo', e: 1.95, c: '#d9b25c', pts: [0, -206, 0, 42, -18, -160, 18, -160], d(P, c) { P.f(tubo([[0, 40], [0, -50], [0, -150], [0, -204]], [15, 17, 34, 28]), c); P.p(rec(-8, 8, 8, 34, 3), NEGRO); } },
  patito: { cat: 'ocio', tipo: 'plano', e: 0.9, c: '#f4d35e', m: [74, 74, 124, 12], d(P, c) { const s = P.s; P.g([[[[-s * 44, -62], [-s * 66, -84], [-s * 40, -40]], c], [ovo(0, -44, 48, 34), c], [circ(s * 22, -90, 25), c]]); P.f(ovo(s * 48, -86, 14, 7), '#f08a3c', P.w * 0.6); P.p(circ(s * 28, -96, 4), P.tinta); P.l([[-s * 18, -50], [0, -36], [s * 16, -48]], 3, oscuro(c, 0.75)); } },
  pollo_goma: { cat: 'ocio', tipo: 'cuelga', c: '#f4d35e', m: [50, 50, 14, 220], d(P, c) { P.g([[palo(-7, 0, -9, 40, 7), '#f08a3c'], [palo(7, 0, 9, 40, 7), '#f08a3c'], [ovo(0, 88, 30, 56, 0, 0.25), c], [palo(0, 136, 0, 168, 16), c], [circ(0, 178, 19), c]]); P.f(ovo(0, 200, 7, 12), '#f08a3c', P.w * 0.5); P.f(CR([[-8, 160], [-24, 166], [-22, 184], [-12, 178]]), '#d9534a', P.w * 0.5); P.p(circ(8, 174, 3.5), P.tinta); P.f(ovo(-26, 84, 9, 24, 0.3), oscuro(c, 0.9), P.w * 0.5); } },
  // --- ciencia
  matraz: { cat: 'ciencia', tipo: 'plano', c: '#7cc47a', libre: true, m: [56, 56, 150, 12], d(P, c) { const h = rpoly([[-13, -134, 2], [13, -134, 2], [13, -90, 2], [48, -8, 12], [-48, -8, 12], [-13, -90, 2]]); P.f(h, VIDRIO); P.en(h, () => P.p(rec(-60, -52, 60, 0), c)); P.p(circ(-10, -30, 5), clara(c, 0.55)); P.p(circ(12, -22, 3.5), clara(c, 0.55)); P.f(rec(-17, -142, 17, -130, 4), VIDRIO, P.w * 0.5); } },
  jeringa: { cat: 'ciencia', tipo: 'plano', e: 0.95, c: '#7fd6e8', libre: true, m: [30, 30, 150, 44], d(P, c) { P.l([[0, -100], [0, -146]], 3, P.tinta); P.g([[rec(-4, -6, 4, 34, 0), METAL], [rec(-17, 30, 17, 40, 3), METAL], [rec(-18, -14, 18, -4, 3), VIDRIO], [rec(-12, -102, 12, -8, 3), VIDRIO]]); P.p(rec(-8, -96, 8, -48), c); for (const y of [-80, -62, -44]) P.l([[2, y], [11, y]], 2, P.tinta); } },
  iman: { cat: 'ciencia', tipo: 'plano', c: '#d9534a', m: [60, 60, 136, 12], d(P, c) { const u = tubo([[-36, -124], [-36, -60], [-22, -28], [0, -18], [22, -28], [36, -60], [36, -124]], [26, 26]); P.f(u, c); P.en(u, () => P.p(rec(-60, -130, 60, -98), ACERO)); } },
  bombilla: { cat: 'ciencia', tipo: 'plano', e: 0.85, c: '#ffe27a', m: [86, 86, 186, 14], d(P, c) { for (let i = 0; i < 5; i++) { const a = -Math.PI * (0.08 + 0.21 * i); P.l([[62 * Math.cos(a), -100 + 62 * Math.sin(a)], [82 * Math.cos(a), -100 + 82 * Math.sin(a)]], 6, c); } P.g([[rec(-17, -50, 17, -10, 4), METAL], [trap(22, -70, 16, -46, 0), c], [circ(0, -100, 42), c]]); P.l([[-12, -66], [-7, -96], [0, -84], [7, -96], [12, -66]], 3, '#e07a3f'); for (const y of [-36, -24]) P.l([[-17, y], [17, y + 4]], 2.5, P.tinta); } },
  despertador: { cat: 'ciencia', tipo: 'plano', c: '#d9534a', libre: true, m: [64, 64, 136, 14], d(P, c) { P.g([[ovo(-30, -112, 17, 12, -0.6), c], [ovo(30, -112, 17, 12, 0.6), c], [palo(-26, -22, -36, -8, 9), c], [palo(26, -22, 36, -8, 9), c], [circ(0, -64, 50), c]]); P.p(circ(0, -64, 39), PAPEL); P.l([[0, -64], [0, -92]], 4, P.tinta); P.l([[0, -64], [18, -56]], 4, P.tinta); P.f(rec(-5, -128, 5, -112, 2), NEGRO, P.w * 0.4); } },
  reloj_arena: { cat: 'ciencia', tipo: 'plano', c: '#e2c27a', m: [50, 50, 150, 12], d(P, c) { const v = [[-32, -132], [32, -132], [5, -74], [32, -16], [-32, -16], [-5, -74]]; P.f(v, VIDRIO); P.en(v, () => { P.p(rec(-40, -44, 40, -10), c); P.p([[-22, -112], [22, -112], [0, -74]], c); P.l([[0, -74], [0, -44]], 3, c); }); for (const y of [-142, -18]) P.f(rec(-40, y, 40, y + 12, 4), MADERA); } },
  cohete: { cat: 'ciencia', tipo: 'plano', c: '#fbf7ee', c2: '#d9534a', m: [56, 56, 176, 16], d(P, c, c2) { const b = rpoly([[-26, -14, 4], [26, -14, 4], [26, -118, 0], [0, -170, 10], [-26, -118, 0]]); P.g([[[[-24, -52], [-50, -14], [-24, -18]], c2], [[[24, -52], [50, -14], [24, -18]], c2], [b, c]]); P.en(b, () => { P.p(rec(-30, -176, 30, -128), c2); P.p(rec(-30, -40, 30, -32), c2); }); P.f(circ(0, -92, 13), '#8fb8de', P.w * 0.6); } },
  // --- varios
  bomba: { cat: 'varios', tipo: 'plano', c: '#2f3640', tiempo: true, m: [56, 62, 164, 12], d(P, c) { P.l([[0, -108], [8, -132], [28, -138]], 5, '#c9955a'); P.g([[rec(-13, -114, 13, -96, 3), '#5a6470'], [circ(0, -56, 48), c]]); P.p(ovo(-20, -76, 8, 14, 0.6), clara(c, 0.4)); P.f(estrella(30, -140, 13 + 4 * Math.sin(P.t * 21), 6, 0.45, P.t * 6), '#ffd23c', P.w * 0.4); } },
  dinamita: { cat: 'varios', tipo: 'plano', c: '#d9534a', tiempo: true, m: [50, 50, 174, 14], d(P, c) { P.l([[0, -116], [4, -140], [20, -150]], 4, '#c9955a'); P.g([-1, 1, 0].map((i) => [rec(i * 22 - 13, -116 + (i ? 4 : 0), i * 22 + 13, i ? 4 : 0, 5), i ? oscuro(c, 0.9) : c])); P.p(rec(-36, -74, 36, -52), NEGRO); P.f(estrella(22, -152, 11 + 3 * Math.sin(P.t * 21), 6, 0.45, P.t * 6), '#ffd23c', P.w * 0.4); } },
  caja: { cat: 'varios', tipo: 'plano', e: 1.5, c: '#c9955a', m: [76, 76, 130, 14], d(P, c) { P.f(rec(-64, -116, 64, -10, 4), c); P.p(rec(-64, -116, 64, -96), oscuro(c, 0.88)); P.p(rec(-11, -116, 11, -64), clara(c, 0.35)); P.rot(0, -40, 104, 40, oscuro(c, 0.45), true); } },
  maleta: { cat: 'varios', tipo: 'cuelga', e: 1.6, c: '#3d5a9d', libre: true, m: [84, 84, 16, 168], d(P, c) { P.a(rec(-22, 4, 22, 40, 8), 8, NEGRO); P.f(rec(-72, 30, 72, 150, 12), c); for (const x of [-44, 44]) P.p(rec(x - 7, 30, x + 7, 150), oscuro(c, 0.75)); P.rot(0, 92, 60, 60, '#ffffff'); } },
  toalla: { cat: 'varios', tipo: 'plano', c: '#7fc4d8', m: [70, 70, 30, 150], d(P, c) { P.f(CR([[-46, -18], [0, -28], [46, -18], [52, 60], [48, 134], [0, 126], [-48, 134], [-52, 60]]), c); const g = mezclaColor(c, '#ffffff', 0.55), o = mezclaColor(c, P.tinta, 0.25); P.l([[-48, 92], [0, 85], [48, 92]], 9, g); P.l([[-49, 110], [0, 103], [49, 110]], 5, g); P.l([[-18, -10], [-12, 56], [-20, 104]], 3, o); P.l([[20, -6], [14, 40]], 3, o); } },
  almohada: { cat: 'varios', tipo: 'plano', e: 1.55, c: '#fbf7ee', m: [80, 80, 136, 12], d(P, c) { P.f(CR([[-66, -122], [0, -112], [66, -122], [60, -66], [66, -10], [0, -20], [-66, -10], [-60, -66]]), c); const g = mezclaColor(c, P.tinta, 0.3); P.l([[-30, -86], [0, -78], [30, -86]], 3, g); P.l([[-24, -46], [0, -52], [24, -46]], 3, g); } },
  corazon: { cat: 'varios', tipo: 'plano', c: '#e94f4f', libre: true, m: [60, 60, 130, 12], d(P, c) { P.f(corazon(0, -70, 50), c); P.p(ovo(-22, -90, 8, 13, 0.6), clara(c, 0.5)); } },
  estrella: { cat: 'varios', tipo: 'plano', c: '#f4d35e', m: [64, 64, 140, 12], d(P, c) { P.f(estrella(0, -74, 58, 5, 0.5), c); P.p(estrella(0, -74, 30, 5, 0.5), clara(c)); } },
  maceta: { cat: 'varios', tipo: 'plano', c: '#c9743a', m: [60, 60, 176, 12], d(P, c) { P.g([[ovo(-24, -112, 14, 34, -0.5), HOJA], [ovo(24, -112, 14, 34, 0.5), HOJA], [ovo(0, -128, 14, 40), HOJA]]); P.g([[trap(38, -70, 28, -6, 5), c], [rec(-44, -84, 44, -64, 5), c]]); } },
};
// su tamaño en la mano: como los de siempre, algo mayores que «a escala» para que se lean en un plano medio
for (const k of Object.keys(OBJD)) if (!OBJD[k].e) OBJD[k].e = OBJD[k].tipo === 'largo' ? 1.12 : 1.3;
// Los de siempre que aquí se dibujan de otra manera (siguen en su categoría, 'clasicos', y con su nombre: solo cambia cómo se agarran).
// La taza: la misma taza de café, cogida por el asa en vez de posada en el puño.
const OBJR = {
  taza: { tipo: 'plano', c: '#f4f1ea', e: 1.15, asa: true, dentro: true, m: [122, 122, 66, 56], d(P, c) { const s = P.s, x = s * 69; P.a(ovo(s * 21, -3, 25, 28), 11, c); P.f(rpoly([[x - 37, -46, 3], [x + 37, -46, 3], [x + 30, 34, 15], [x - 30, 34, 15]]), c); P.f(ovo(x, -46, 37, 9.5), '#5a3a22', P.w * 0.8); } },
};
const OBJ = { ...OBJ1, ...OBJD, ...OBJR };
/** lo que mide un objeto largo de la mano a la punta, en sus unidades (la espada de siempre estira su hoja hasta 266) */
const PUNTAS = new Map();
function puntaDe(nombre, O) {
  let v = PUNTAS.get(nombre);
  if (v === undefined) { v = nombre === 'espada' ? 266 : 0; for (let j = 1; j < O.pts.length; j += 2) v = Math.max(v, -O.pts[j]); PUNTAS.set(nombre, v); }
  return v;
}
/** la caja de un objeto largo, en sus unidades: sus cuatro esquinas (simétrica: lo mismo vale en una mano que en la otra), con 6 de holgura: lo que el dibujo se pasa de sus `pts` */
const CAJAS = new Map();
function cajaDe(nombre, O) {
  let v = CAJAS.get(nombre);
  if (!v) {
    let w = 0, y0 = 0, y1 = 0;
    for (let j = 0; j < O.pts.length; j += 2) { w = Math.max(w, Math.abs(O.pts[j])); y0 = Math.min(y0, O.pts[j + 1]); y1 = Math.max(y1, O.pts[j + 1]); }
    w += 6; y0 -= 6; y1 += 6; v = [-w, y0, w, y0, -w, y1, w, y1]; CAJAS.set(nombre, v);
  }
  return v;
}
/** escala de un objeto en la mano de A: la de sus manos, la suya (solo los del generador: los de siempre la aplican al dibujarse) y el `tam` pedido */
const escalaObjeto = (A, O, tam) => A.objK * (O.d ? O.e : 1) * (tam || 1);
/** todos los objetos de mano: los de siempre y los del generador */
export const OBJETOS_DIBU = Object.freeze(Object.keys(OBJ));
/** por categoría: { clasicos: [...], comida: [...], cocina, herramientas, oficina, dinero, fantasia, ocio, ciencia, varios } */
export const CATEGORIAS_OBJETO = Object.freeze((() => { const o = { clasicos: Object.keys(OBJ1) }; for (const k of Object.keys(OBJD)) (o[OBJD[k].cat] = o[OBJD[k].cat] || []).push(k); for (const k of Object.keys(o)) Object.freeze(o[k]); return o; })());
/** los que se mueven solos (una llama, una chispa): quien los dibuje tiene que redibujar con el tiempo */
export const OBJETOS_CON_TIEMPO = Object.freeze(Object.keys(OBJD).filter((k) => OBJD[k].tiempo));
const ALIAS_OBJ = { movil: 'telefono', celular: 'telefono', ordenador: 'portatil', laptop: 'portatil', carta: 'sobre', pancarta: 'cartel', senal: 'cartel', letrero: 'cartel', dinero: 'fajo', billetes: 'fajo', diamante: 'gema', joya: 'gema', pelota: 'balon',
  peluche: 'osito', flores: 'ramo', sombrilla: 'paraguas', cerveza: 'jarra', vino: 'copa', refresco: 'vaso', pollo: 'muslo', pez: 'pescado', frasco: 'pocion', lampara: 'farol', linterna_aceite: 'farol', baston: 'baculo', pincel: 'brocha',
  boligrafo: 'lapiz', documento: 'papel', hoja: 'papel', folio: 'papel', carpeta: 'portapapeles', tablet: 'tableta', premio: 'trofeo', cerdito: 'hucha', alcancia: 'hucha', micro: 'microfono', reloj: 'despertador', idea: 'bombilla', tnt: 'dinamita',
  paquete: 'caja', equipaje: 'maleta', cojin: 'almohada', planta: 'maceta', pato: 'patito', cuchara: 'cucharon', cazo: 'cucharon', ventosa: 'desatascador', porra: 'garrote', oro: 'lingote', diario: 'periodico', pastel: 'tarta', hamburgesa: 'hamburguesa',
  caramelo: 'piruleta', llave_fija: 'llave_inglesa', serrucho: 'sierra', linterna_mano: 'linterna', frasco_laboratorio: 'matraz', vacuna: 'jeringa', foto: 'camara', cartas: 'naipes', baraja: 'naipes' };
// iconos de un rótulo (`icono` en un cartel, un papel, una tableta…): formas [puntos, color, grosor de aro]; los de GLIFO son un signo escrito
const ICONO = {
  corazon: (x, y, r) => [[corazon(x, y, r), '#e94f4f']],
  estrella: (x, y, r) => [[estrella(x, y, r * 1.1, 5, 0.5), '#f2b632']],
  rayo: (x, y, r) => [[RAYO.map((p) => [x + p[0] * r * 0.9, y + p[1] * r]), '#f2b632']],
  cruz: (x, y, r) => [[cruzP(x, y, r / 3), '#d9534a']],
  check: (x, y, r) => [[palo(x - 0.8 * r, y, x - 0.2 * r, y + 0.62 * r, 0.34 * r), '#4c9a58'], [palo(x - 0.32 * r, y + 0.66 * r, x + 0.85 * r, y - 0.7 * r, 0.34 * r), '#4c9a58']],
  equis: (x, y, r) => [[palo(x - 0.75 * r, y - 0.75 * r, x + 0.75 * r, y + 0.75 * r, 0.34 * r), '#d9534a'], [palo(x + 0.75 * r, y - 0.75 * r, x - 0.75 * r, y + 0.75 * r, 0.34 * r), '#d9534a']],
  flecha: (x, y, r) => [[[[x, y - r], [x + 0.8 * r, y - 0.1 * r], [x + 0.3 * r, y - 0.1 * r], [x + 0.3 * r, y + r], [x - 0.3 * r, y + r], [x - 0.3 * r, y - 0.1 * r], [x - 0.8 * r, y - 0.1 * r]], '#4c9a58']],
  baja: (x, y, r) => [[[[x, y + r], [x + 0.8 * r, y + 0.1 * r], [x + 0.3 * r, y + 0.1 * r], [x + 0.3 * r, y - r], [x - 0.3 * r, y - r], [x - 0.3 * r, y + 0.1 * r], [x - 0.8 * r, y + 0.1 * r]], '#d9534a']],
  prohibido: (x, y, r) => [[circ(x, y, 0.84 * r, 28), '#d9534a', 0.26 * r], [palo(x - 0.58 * r, y - 0.58 * r, x + 0.58 * r, y + 0.58 * r, 0.26 * r), '#d9534a']],
  sol: (x, y, r) => [[estrella(x, y, r, 10, 0.72), '#f2b632'], [circ(x, y, 0.5 * r), '#ffe27a']],
  gota: (x, y, r) => [[rpoly([[x, y - r, 0], [x + 0.7 * r, y + 0.3 * r, 0.7 * r], [x, y + r, 0.7 * r], [x - 0.7 * r, y + 0.3 * r, 0.7 * r]], 8), '#5b9bd0']],
  calavera: (x, y, r) => [[ovo(x, y - 0.15 * r, 0.85 * r, 0.75 * r, 0, 0, 2.3), '#f3ead0'], [rec(x - 0.42 * r, y + 0.35 * r, x + 0.42 * r, y + 0.9 * r, 0.14 * r), '#f3ead0'], [ovo(x - 0.34 * r, y - 0.1 * r, 0.22 * r, 0.26 * r), '#2f3640'], [ovo(x + 0.34 * r, y - 0.1 * r, 0.22 * r, 0.26 * r), '#2f3640']],
};
const GLIFO = { pregunta: '?', exclamacion: '!', dolar: '$', euro: '€', porcentaje: '%', mas: '+', menos: '−', numeral: '#' };
export const ICONOS_OBJETO = Object.freeze([...Object.keys(ICONO), ...Object.keys(GLIFO)]);
// LA MARCA DE LOS MONSTRUOS (el dueño, 13-12-2026): en el universo hay una marca que fabrica las cosas a la medida de un monstruo. Con
// `marca: true` el objeto sale a la medida de las manos del monstruo que lo lleva (como poco TAM_MARCA veces el normal) y lleva el logo: una chapa verde con dos cuernos y un ojo. Sin ella, el objeto
// mide lo de siempre (el de los humanos) y a un monstruo le queda pequeño. LOGO_EN: dónde va la chapa en lo que no la lleva en el centro.
const TAM_MARCA = 1.3;   // lo mínimo que crece; en manos de un monstruo, hasta la medida de SUS manos (ver `armar`)
const LOGO_EN = { taza: [69, -4, 1], jarra: [68, -6, 1], cubo: [0, 120, 0], bolsa: [0, 150, 0], megafono: [20, -52, 0], guitarra: [26, -30, 0], maletin: [0, 110, 0], maleta: [0, 150, 0] };
function pintaLogo(L, T, x, y, r, tinta, w) {
  const cuerno = (sx) => [[x + sx * r * 0.45, y - r * 0.75], [x + sx * r * 1.25, y - r * 1.55], [x + sx * r * 0.95, y - r * 0.35]];
  L.forma(T(cuerno(-1)), '#f3e6c8', w * 0.6); L.forma(T(cuerno(1)), '#f3e6c8', w * 0.6);
  L.forma(T(circ(x, y, r)), '#8bd346', w * 0.7);
  L.plano(T(circ(x, y - r * 0.08, r * 0.5)), '#ffffff'); L.plano(T(circ(x, y - r * 0.08, r * 0.24)), tinta);
}
/** el logo de la marca sobre un objeto: en su sitio (LOGO_EN) o en el centro de su caja; kk: escala de las unidades del objeto */
// LA COMIDA NO LLEVA LOGO (el dueño, 13-12-2026): la de los monstruos es más grande, pero el logo va en las cosas, no en lo que se come.
const SIN_LOGO = new Set(['manzana', 'platano', 'zanahoria', 'pizza', 'hamburguesa', 'helado', 'tarta', 'donut', 'muslo', 'pescado', 'palomitas', 'piruleta', 'queso', 'pan', 'huevo', 'hueso']);
function logoDe(L, o, kk, tinta, w) {
  if (SIN_LOGO.has(o.nombre)) return;
  const q = LOGO_EN[o.nombre], [bi, bd, ba, bb] = cajaAgarre(o.nombre, o.O), s = (o.O.dentro ? -1 : 1) * (o.s || 1);
  const x = q ? (q[2] ? s * q[0] : q[0]) : (bd - bi) / 2, y = q ? q[1] : (bb - ba) / 2, r = lim(0.17 * Math.min(bi + bd, ba + bb), 9, 22);
  const co = Math.cos(o.ang) * kk, so = Math.sin(o.ang) * kk;
  pintaLogo(L, (pts) => pts.map((p) => [o.x + p[0] * co - p[1] * so, o.y + p[0] * so + p[1] * co]), x, y, r, tinta, w);
}
/** lo que se pide en `objeto` (un nombre, o { nombre, color, color2, tam, texto, icono, marca }) → su registro limpio, o null */
function objetoDe(v, colorSuelto) {
  if (!v) return null;
  const o = typeof v === 'object' ? v : { nombre: v }, k = clave(o.nombre ?? o.objeto), n = elegir(ALIAS_OBJ[k] || k, OBJ, null);
  if (!n) return null;
  const ic = clave(o.icono), marca = !!(o.marca || o.monstruo);   // de la marca de los monstruos: más grande y con su logo
  return { nombre: n, marca, c: col(o.color, col(colorSuelto, null)), c2: col(o.color2, null), tam: lim(num(o.tam, 1), 0.4, 2.2), tam0: lim(num(o.tam, 1), 0.4, 2.2), texto: o.texto == null || o.texto === '' ? null : String(o.texto).slice(0, 40),
    icono: Object.prototype.hasOwnProperty.call(ICONO, ic) || Object.prototype.hasOwnProperty.call(GLIFO, ic) ? ic : null };
}
// la utilería de cada tema de vestuario (y de algunos oficios): de dónde saca `generarObjeto` lo que alguien así lleva en la mano
const UTILERIA = {
  calle: 'telefono|bolsa|cafe|paraguas|periodico|helado', oficina: 'maletin|portatil|taza|portapapeles|telefono|papel|calculadora|cafe', fiesta: 'copa|regalo|globo|tarta|microfono', deporte: 'balon|trofeo|botella|bate', playa: 'helado|balon|vaso|pescado|cubo',
  invierno: 'taza|pala|cafe', noche: 'almohada|osito|vela|despertador|taza', escuela: 'lapiz|libro|papel|manzana|tableta', cocina: 'sarten|cucharon|cuchillo|rodillo|tarta', hospital: 'jeringa|portapapeles|papel', ciencia: 'matraz|lupa|iman|tableta|portapapeles|pocion',
  obra: 'martillo|llave_inglesa|pala|pico|sierra|brocha|cubo', granja: 'pala|cubo|zanahoria|huevo|saco|regadera|escoba', oeste: 'saco|moneda|botella|naipes|dinamita|jarra', pirata: 'espada|mapa|catalejo|botella|moneda|saco|daga',
  medieval: 'antorcha|cubo|pan|saco|jarra|pergamino|escoba|queso', batalla: 'espada|escudo|lanza|hacha|maza|bandera|arco', vikingos: 'hacha|escudo|jarra|muslo|antorcha|martillo', realeza: 'cetro|corona|copa|pergamino|moneda',
  magia: 'varita|baculo|pocion|bola_cristal|libro|vela|escoba', terror: 'tridente|calavera|vela|farol|hueso', cielo: 'corazon|estrella|pergamino', roma: 'pergamino|copa|espada|escudo|lanza|antorcha|moneda', egipto: 'pergamino|tablilla|cetro|antorcha|moneda',
  prehistoria: 'garrote|hueso|antorcha|muslo|lanza|pescado', selva: 'mapa|catalejo|lupa|antorcha|farol|daga', desierto: 'mapa|farol|saco|moneda', oriente: 'taza|pergamino|farol|flor|espada', militar: 'bandera|megafono|mapa|catalejo|pala',
  espacio: 'bandera|cohete|tableta|llave_inglesa|linterna', superheroe: 'escudo|martillo|estrella', circo: 'globo|tarta|pollo_goma|mazo|flor|megafono|bomba', ladrones: 'saco|linterna|llave|gema|maletin|fajo', detective: 'lupa|linterna|papel|periodico|llave|camara',
  graduacion: 'diploma|libro|trofeo',
};
const VIVOS = ['#d9534a', '#e07a3f', '#f2c230', '#4c9a58', '#3fa58f', '#5b9bd0', '#3d5a9d', '#7b5ea7', '#c94f7c', '#e94f8a'];
/** los temas de los que `generarObjeto` sabe sacar utilería (los de vestuario) y las categorías */
export const TEMAS_OBJETO = Object.freeze([...Object.keys(UTILERIA), ...Object.keys(CATEGORIAS_OBJETO)]);
/**
 * Un objeto de mano para alguien de un tema (los de vestuario: 'pirata', 'cocina'…) o de una categoría ('comida', 'herramientas'…):
 * devuelve lo que se escribe en `objeto` (un nombre, o { nombre, color } si su color es libre). La misma semilla da siempre el mismo;
 * `opciones.evita`: nombres que no deben salir (los que ya llevan los demás).
 */
export function generarObjeto(tema, semilla, opciones) {
  const k = clave(tema), o = opciones && typeof opciones === 'object' ? opciones : {}, evita = new Set((Array.isArray(o.evita) ? o.evita : []).map(clave));
  const lista0 = UTILERIA[k] ? UTILERIA[k].split('|') : CATEGORIAS_OBJETO[k] || OBJETOS_DIBU, lista = lista0.filter((n) => !evita.has(n));
  const r = azar(semillaDe(semilla ?? 'objeto') ^ semillaDe('obj:' + k)), nombre = r.elige(lista.length ? lista : lista0), O = OBJ[nombre];
  return O.libre ? { nombre, color: r.elige(VIVOS) } : nombre;
}
/**
 * Pinta lo que lleva en la mano. Los objetos de siempre los dibuja personaje.js (aquí solo se agrandan a la escala de estas manos);
 * los del generador, el lápiz del personaje. P, el pincel de un objeto (todo en sus unidades, con la mano en el origen):
 * f(puntos, color, tinta) forma con tinta · p(puntos, color) relleno · l(línea, grosor, color) trazo · g([[puntos, color, tinta]…]) formas
 * fundidas en una silueta · a(contorno, grosor, color, sinTinta) aro · en(puntos, fn) recorte · rot(x, y, ancho, alto, color, mono) el
 * rótulo que se le haya pedido (`texto`, `icono`; devuelve false si no hay) · s (lado de la mano), t (tiempo), w (grosor de tinta).
 */
function pintaObjeto(L, ctx, A, o) {
  const k = escalaObjeto(A, o.O, o.tam);
  if (!o.O.d) {
    // La espada de siempre estira su hoja hasta donde quepa, pero mide el sitio sin contar con esta escala ni con el encaje del cuerpo: a
    // quien tiene las manos grandes se le salía la punta del lienzo, y a un monstruo ancho (la mano más allá de donde ella cree que acaba
    // el lienzo) se le quedaba en un muñón. Se le dice que la mano está donde la cuenta le sale bien: a tanto de cada borde como de verdad
    // está, medido en sus unidades (así sus márgenes crecen con ella).
    let vx = o.x, vy = o.y;
    if (o.nombre === 'espada' && (k !== 1 || A.encajeL < 1)) {
      const e = A.encajeL, ux = Math.sin(o.ang), uy = -Math.cos(o.ang);
      if (ux > 0) vx = ANCHO - (CX + (ANCHO - CX) / e - o.x) / k; else if (ux < 0) vx = (o.x - (CX - CX / e)) / k;
      if (uy > 0) vy = SUELO - (SUELO - o.y) / k; else if (uy < 0) vy = (o.y - (SUELO - SUELO / e)) / k;
    }
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(k, k); ctx.translate(-vx, -vy);
    dibujarObjeto(ctx, A.tinta, vx === o.x && vy === o.y ? o : { ...o, x: vx, y: vy });
    ctx.restore();
    if (o.marca) logoDe(L, o, k * (o.O.e || 1), A.tinta, A.G2 * 0.8);
    return;
  }
  const co = Math.cos(o.ang) * k, so = Math.sin(o.ang) * k, w = A.G2 * 0.8, tinta = A.tinta;
  const T = (pts) => pts.map((p) => [o.x + p[0] * co - p[1] * so, o.y + p[0] * so + p[1] * co]);
  const P = {
    s: o.O.dentro ? -o.s : o.s, t: o.t, w, tinta,
    f: (pts, c, g = w, t) => L.forma(T(pts), c, g, t),
    p: (pts, c) => L.plano(T(pts), c),
    l: (C, g, c) => L.trazo(T(C), C.map(() => g * k), c),
    g: (fs) => L.grupo(fs.map((f) => ({ p: T(f[0]), c: f[1], w: f[2] ?? w, t: f[3] }))),
    a: (pts, g, c, sinTinta) => { const q = T(pts); if (!sinTinta) L.aro(q, g * k + 2 * w, tinta); L.aro(q, g * k, c); },
    en: (pts, fn) => L.dentro(T(pts), fn),
    rot(x, y, ancho, alto, color, mono) {
      const ic = o.icono, tx = o.texto; if (!ic && !tx) return false;
      const esp = o.espejo ? (pts) => pts.map((p) => [2 * x - p[0], p[1]]) : (pts) => pts, glifo = ic && GLIFO[ic];
      let yT = y, hT = alto;
      if (ic && tx) { yT = y + alto * 0.3; hT = alto * 0.36; }
      if (ic && !glifo) {
        const r = Math.min(ancho, tx ? alto * 0.56 : alto) * 0.44, yi = tx ? y - alto * 0.2 : y;
        for (const f of ICONO[ic](x, yi, r)) { const q = T(esp(f[0])), c = mono ? color : f[1]; if (f[2]) L.aro(q, f[2] * k, c); else L.plano(q, c); }
      }
      if (!ctx.fillText) return true;   // el lienzo de medir no escribe
      const escribe = (txt, yy, hh, c) => {
        let lineas = String(txt).split('\n').slice(0, 3);
        if (lineas.length === 1 && txt.length > 9 && txt.includes(' ')) { const m = txt.length / 2; let i = -1, mejor = 1e9; for (let j = 0; j < txt.length; j++) if (txt[j] === ' ' && Math.abs(j - m) < mejor) { mejor = Math.abs(j - m); i = j; } lineas = [txt.slice(0, i), txt.slice(i + 1)]; }
        const q = T([[x, yy]])[0], fuente = (px) => { ctx.font = '900 ' + px.toFixed(1) + 'px Nunito, sans-serif'; };
        ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(o.ang); if (o.espejo) ctx.scale(-1, 1);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        let px = Math.min((hh * k) / (lineas.length * 1.06), 130); fuente(px);
        let an = 1; for (const l of lineas) an = Math.max(an, ctx.measureText(l).width);
        if (an > ancho * k) { px *= (ancho * k) / an; fuente(px); }
        ctx.fillStyle = c;
        lineas.forEach((l, i) => ctx.fillText(l, 0, (i - (lineas.length - 1) / 2) * px * 1.04 + px * 0.06));
        ctx.restore();
      };
      if (glifo) escribe(glifo, tx ? y - alto * 0.2 : y, tx ? alto * 0.56 : alto, mono ? color : '#d9534a');
      if (tx) escribe(tx, yT, hT, color || tinta);
      return true;
    },
  };
  o.O.d(P, o.c, o.c2 || o.O.c2 || CREMA);
  if (o.marca) logoDe(L, o, k, tinta, w);
}
function baseAspecto(D0, sN, tipo) {
  const G = 0.0215 * H * lim(num(D0.trazo, 1), 0.5, 1.8);
  return { _dibu: true, tipo, color: D0.color === true, dibujo: clave(D0.dibujo) === 'simple' ? 'simple' : '', tinta: col(D0.tinta, TINTA), semillaN: sN, hervor: D0.hervor === false ? 0 : lim(num(D0.hervor, 1), 0, 2.5), encaje: 1, blando: 0, bote: 9, postura: lim(num(D0.postura, 0), -15, 15), G, G2: G * 0.84, G3: G * 0.6, GM: G * 0.66 };
}
const TOPE_SOMB = { ducha: 0.42, copa: 1.0, mago: 1.5, chef: 0.95, corona: 0.5, vikingo: 0.6, ala: 0.5, gorro: 0.45, casco: 0.3, policia: 0.4, gorra: 0.3, boina: 0.3, lazo: 0.4, panuelo: 0.2, cinta: 0.1,
  vaquero: 0.75, tricornio: 0.62, bombin: 0.5, capucha: 0.22, turbante: 0.5, militar: 0.3, minero: 0.35, explorador: 0.5, birrete: 0.6, paja: 0.65, laurel: 0.16, romano: 0.62, faraon: 0.3, astronauta: 0.34, auriculares: 0.18, orejeras: 0.18,
  diadema: 0.42, flor: 0.2, napoleon: 0.8, bruja: 1.45, enfermera: 0.45, fez: 0.66, mexicano: 0.9, fiesta: 1.05, cuernos: 0.5, aureola: 0.55 };
/**
 * Dónde se apoya un sombrero: la línea del ala (yS), de dónde a dónde va (xl..xr), lo que hay hasta la coronilla (alt), las unidades de
 * ancho y alto con las que se dibuja (ha, hb: media cabeza) y el contorno de la coronilla (pto). En un humano es su cabeza; en un monstruo,
 * la cima del bulto: el sombrero le queda pequeño y encima de los ojos, como a quien se pone el de otro.
 */
function asientoSombrero(A) {
  const a = A.a, b = A.b;
  if (A.tipo !== 'monstruo') {
    const C = A.craneo, yS = lim((A.pelo ? A.pelo.yF : -0.5 * b) + 0.04 * b, -0.7 * b, -0.36 * b), vol = A.pelo && A.pelo.estilo !== 'calvo' ? 0.07 * a : 0;
    return { yS, vol, xl: bordeIzq(A.craneoP, yS, -a) - vol - 5, xr: bordeDer(A.craneoP, yS, a) + 5, tR: 360 - Math.asin(Math.pow(lim(-yS / b), C.nSup / 2)) / RAD, ha: a, hb: b, alt: b + yS, pto: (t) => ptoCraneo(C, t * RAD) };
  }
  const B = A.bulto, medio = (y) => (bordeDer(A.craneoP, y, a) - bordeIzq(A.craneoP, y, -a)) / 2;
  let yOjos = Infinity; for (const o of A.ojos) yOjos = Math.min(yOjos, o.y - o.ry * (A.cejas ? 1.7 : 1.25));
  const wT = lim(0.5 * a, 60, 0.6 * b);
  let lo = -0.995 * b, hi = Math.min(yOjos - 0.03 * b, -0.25 * b);
  if (medio(hi) > wT) for (let i = 0; i < 18; i++) { const y = (lo + hi) / 2; if (medio(y) > wT) hi = y; else lo = y; }   // la altura a la que el bulto mide lo que el sombrero
  const yS = Math.max(hi, -0.97 * b);
  let t0 = 270, t1 = 359.9; for (let i = 0; i < 20; i++) { const t = (t0 + t1) / 2; if (ptoBulto(B, t * RAD)[1] < yS) t0 = t; else t1 = t; }
  const xl = bordeIzq(A.craneoP, yS, -a) - 5, xr = bordeDer(A.craneoP, yS, a) + 5, w = (xr - xl) / 2;
  return { yS, vol: 0, xl, xr, tR: t1, ha: w / 0.9, hb: 1.3 * w, alt: b + yS, pto: (t) => ptoBulto(B, t * RAD) };
}
const TOPE_PELO = { rizado: 0.34, tupe: 0.42, pincho: 0.42, cresta: 0.42, mono: 0.55 };

function aspectoHumano(D, sN, D0) {
  const R = (k) => azar(sN ^ semillaDe('a:' + k)), en = (k, lo, hi) => R(k).entre(lo, hi), j = (k, amp) => 1 + (R(k)() * 2 - 1) * amp;
  const P = D0.prop && typeof D0.prop === 'object' ? D0.prop : {}, p = (k) => lim(num(P[k], 1), 0.4, 2.5);
  const m = MORF[D.morfologia], mujer = D.genero === 'mujer';
  const A = baseAspecto(D0, sN, 'humano');
  A.piel = D.piel; A.mujer = mujer;
  // alturas: la figura llena el lienzo del suelo a la coronilla. La talla encoge o estira el cuerpo y deja la cabeza como está.
  const tr = tramos(m, D.talla, m.cab * j('cab', 0.06) * p('cabeza'), m.tor * j('tor', 0.07) * p('torso'), m.pna * j('pna', 0.07) * p('piernas'), m.cue * p('cuello'));
  const cab = tr.cab, cue = tr.cue, tor = tr.tor, pna = tr.pna, pie = tr.pie, kk = 0.955 / tr.suma;
  // con otra talla el cuerpo ocupa otra parte del lienzo (kL): sus anchos y grosores van con él, pero menos que sus largos (un cuerpo pequeño queda rechoncho; uno enorme, espigado)
  const kL = tr.cuerpo / tr.estatura, kAn = Math.pow(kL, 0.6), kGr = Math.pow(kL, 0.35);
  A.talla = D.talla || 'normal';
  // el grosor de la línea va con lo que pesa la cabeza en la figura (medido en las referencias: 1,4 % de la altura en los personajes de
  // cabeza pequeña, 2,2–3 % en los cabezones): con la línea de un cabezón, una cara pequeña queda emborronada
  { const kG = lim(0.7 + 1.5 * (cab / tr.suma - 0.25), 0.68, 1); A.G *= kG; A.G2 *= kG; A.G3 *= kG; A.GM *= kG; }
  A.pieAlto = pie * kk * H; A.piernaL = pna * kk * H;
  const torsoL = tor * kk * H, cuelloL = cue * kk * H, cabH = cab * kk * H;
  const yCad = SUELO - A.pieAlto - A.piernaL, yH = yCad - torsoL, gr = p('grosor') * kGr, an = p('ancho') * kAn;
  A.yBar = yH - cuelloL;
  A.brazoG0 = m.braG * H * gr; A.brazoG1 = A.brazoG0 * 0.86; A.brazoL = m.bra * H * j('bra', 0.06) * p('brazos') * Math.pow(kL, 0.95);
  A.xHom = (m.hom * H * j('hom', 0.06) * p('hombros') * kAn * (mujer ? 0.94 : 1)) / 2; A.yHom = yH + A.brazoG0 / 2 + 3;
  A.piernaG0 = m.pnaG * H * gr; A.piernaG1 = m.tob * H * gr;
  const pw = (m.pec * H * an) / 2, cw = ((m.cin * H * j('cin', 0.07) * an) / 2) * (mujer ? 0.9 : 1), kw = ((m.cad * H * j('cad', 0.06) * an) / 2) * (mujer ? 1.06 : 1);
  const cabW = cabH * m.cabW * j('cabW', 0.07) * p('cabezaAncho');
  A.a = cabW / 2; A.b = cabH / 2; A.cabX = 0.1 * cabW; A.cabY = 0;
  const cuelloG = lim(0.25 * cabW, 30, 1.5 * A.xHom);
  A.T = { yTop: yH - 0.026 * H, yH, yPecho: yH + 0.32 * torsoL, yCint: yH + 0.68 * torsoL, yCad, yBajo: yCad + 0.034 * H, nw: cuelloG / 2 + 7, hw: A.xHom + A.brazoG0 / 2 + 1, pw: Math.max(pw, A.xHom * 0.9), cw, kw, torsoL, cuelloG, cuelloL };
  A.cintura = [cw + 24 * m.mano * (H / 539), yH + 0.7 * torsoL];   // donde apoya la muñeca con los brazos en jarras
  A.sep = (m.sep * H * j('sep', 0.08) * kAn) / 2; A.cadSep = lim(kw - A.piernaG0 / 2 - 1, A.piernaG0 * 0.3, A.sep * 0.92);
  A.zancada = Math.max(34, 0.42 * A.piernaL); A.alzaPie = Math.max(20, 0.17 * A.piernaL);
  A.pieL = m.pieL * H * p('pies') * Math.pow(kL, 0.55) * (mujer ? 0.9 : 1); A.manoK = m.mano * (H / 539) * p('manos') * Math.pow(kL, 0.4) * (mujer ? 0.92 : 1); A.objKm = lim(0.7 * A.manoK, 1, 1.5); A.objK = 1;   // los objetos miden lo que miden, los lleve quien los lleve (el dueño, 13-12-2026); reparto.js lo corrige con la altura real
  A.ladeo = lim(num(D0.ladeo, en('ladeo', -3, 5)), -20, 20);

  // cabeza
  const cf = CARAS[D.cara];
  A.craneo = { a: A.a, b: A.b, nSup: cf.nSup * j('nSup', 0.05), nInf: cf.nInf * j('nInf', 0.05), menton: cf.menton * j('menton', 0.08), cono: cf.cono, sesgo: 0.1 };
  A.craneoP = contorno(ptoCraneo, A.craneo);
  A.bulto = A.dibujo === 'simple' && (D.morfologia === 'bulto' || D.morfologia === 'zancudo'); A.orejitas = A.dibujo === 'simple' ? clave(D0.orejas) : ''; A.zancudo = A.bulto && D.morfologia === 'zancudo'; A.clasico = A.dibujo === 'simple' && D0.clasico === true; if (A.clasico) A.bulto = false; A.palo = A.dibujo === 'simple' && !A.bulto && !A.clasico; A.costura = D0.costura === true;
  if (A.bulto) A.cabX = 0;

  // ojos: el lejano (hacia donde mira) más pequeño; la cara va corrida hacia ese lado y el ojo lejano puede asomar por el borde
  const conGafas = !!D.gafas && !GAFAS[D.gafas].ojos, oj = conGafas ? OJOS.punto : OJOS[D.ojos], ro = R('ojos'), tam = lim(num(D0.tamOjos, 1), 0.5, 1.8);   // con cristales, ojos de punto
  let rN = (ro.entre(oj.d[0], oj.d[1]) * cabW * tam) / 2;
  const ratio = ro.entre(oj.ratio[0], oj.ratio[1]), sepK = ro.entre(oj.sep[0], oj.sep[1]), alto = ro.entre(oj.alto[0], oj.alto[1]), pup = ro.entre(oj.pup[0], oj.pup[1]);
  const yE = ro.entre(oj.y[0], oj.y[1]) * A.b, dyF = ro.entre(-0.08, 0.04), rotN = ro.entre(-3, 3) * RAD, rotF = ro.entre(-3, 3) * RAD, kO = ro.entre(0.03, 0.1), nO = ro.entre(2.05, 2.4);
  if (!oj.punto) rN = Math.min(rN, (0.31 * tam * A.b) / alto);
  const lente = conGafas ? lim(0.15 * cabW, 20, 50) : 0;
  let F = lim(num(D0.giro, ro.entre(oj.punto ? 0.08 : 0.12, oj.punto ? 0.14 : 0.19)), 0, 0.3) * cabW, rF = rN * ratio;
  const rv = conGafas ? lente : Math.max(rN, 0.18 * A.a);   // radio «de hecho» (los ojos de punto ocupan como uno pequeño)
  const coloca = () => { const dd = conGafas ? lente * 2.2 : (rN + rF) * sepK, x = F - dd / 2 - (conGafas ? 0 : (rN - rF) * 0.25); return [x, x + dd]; };
  let [xN, xF] = coloca();
  // detrás del ojo cercano tiene que caber la oreja, con aire a los dos lados: los ojos van hacia donde mira y, si no caben, encogen
  const kOr = lim(num(P.orejas, 1), 0.5, 2), sitioOreja = 0.6 * A.a + 0.22 * A.b * kOr;
  const rMin = rN * 0.62;
  for (let it = 0; it < 12; it++) {
    const eF = conGafas ? lente : rF, eN2 = conGafas ? lente : oj.punto ? rv : rN;
    const izq = bordeIzq(A.craneoP, yE, -A.a) + sitioOreja, der = bordeDer(A.craneoP, yE, A.a) + (conGafas ? 0.55 : oj.punto ? -0.3 : 0.45) * eF, ancho = xF + eF - (xN - eN2);
    if (ancho > der - izq + 0.5 && !oj.punto && !conGafas && rN > rMin + 0.01) { rN = Math.max(rMin, rN * Math.max(0.85, (der - izq) / ancho)); rF = rN * ratio; [xN, xF] = coloca(); continue; }
    // ya cabe (o no encoge más): si falta sitio para la oreja, la cara se corre hacia donde mira y el ojo lejano asoma por el borde
    const falta = izq - (xN - eN2), sobra = xF + eF - der;
    if (falta > 0) F += falta; else if (sobra > 0) F -= Math.min(sobra, -falta);
    [xN, xF] = coloca(); break;
  }
  A.F = F; A.ojoPunto = !!oj.punto; A.ojosX = (xN + xF) / 2; A.ojosY = yE; A.parpado = D.piel;
  A.ojos = [
    { x: xF, y: yE + dyF * rN, rx: rF, ry: rF * alto, rot: rotF, k: kO, n: nO, lejano: true, pup, rendija: false },
    { x: xN, y: yE, rx: rN, ry: rN * alto, rot: rotN, k: kO, n: nO, lejano: false, pup, rendija: false },
  ];
  A.gafas = D.gafas ? { tipo: D.gafas, r: lente, c: col(D.colorGafas, null) } : null; A.lentes = conGafas;
  const eN = A.ojos[1], claro = luz(D.colorPelo) > 150;
  let cCeja = claro ? oscuro(D.colorPelo, 0.62) : D.colorPelo; if (lejos(cCeja, D.piel) < 100) cCeja = oscuro(cCeja, 0.6);
  A.cejas = { g: Math.max(6, CEJAS[D.cejas] * cabH * j('cejaG', 0.12)), largo: en('cejaL', 0.95, 1.25), arco: en('cejaA', 0.1, 0.3) * (mujer ? 1.5 : 1), hueco: en('cejaH', 0.1, 0.26), base: en('cejaB', -6, 6), color: cCeja, rv };

  // nariz, boca y oreja
  const nz = NARIZ[D.nariz], tn = lim(num(D0.tamNariz, 1), 0.4, 2), bajoOjo = oj.punto ? 0.12 * A.b : 0.8 * eN.ry;
  if (nz) {
    const s = en('nariz', nz.t[0], nz.t[1]) * cabW * tn, redonda = D.nariz === 'bola' || D.nariz === 'chata' || D.nariz === 'patata';
    A.nariz = { tipo: D.nariz, s, x: F - (redonda ? 0.3 : 0.05) * s, y: yE + bajoOjo };
  } else A.nariz = null;
  const yNB = A.nariz ? A.nariz.y + A.nariz.s * nz.alto : yE + bajoOjo + 0.06 * A.b;
  A.bocaY = lim(yNB + (m.libre ? 0.1 : 0.42) * (A.b - yNB), yNB + A.G3 * 1.2, 0.8 * A.b); A.bocaX = F * 0.8; A.bocaW = en('boca', 0.36, 0.56) * A.a * (m.libre ? 0.62 : 1) * lim(num(D0.boca, 1), 0.5, 1.8);
  A.labios = mujer && R('labios').prob(0.5);
  const eTop = yE - 0.15 * (oj.punto ? rv : eN.ry), eBot = lim(Math.max(yNB, eTop + 0.26 * A.b), eTop + 0.26 * A.b, eTop + 0.4 * A.b), ery = (eBot - eTop) / 2, erx = ery * 0.56 * kOr, ecy = (eTop + eBot) / 2;
  // la oreja va ATRÁS, lejos del ojo (el dueño, 07-12-2026: «la oreja está demasiado cerca de los ojos»): a casi dos tercios del camino
  // del ojo a la nuca, nunca a menos de un quinto de media cabeza del ojo, y entera dentro de la cabeza
  const nuca = bordeIzq(A.craneoP, ecy, -A.a), finOjo = xN - (conGafas ? lente : oj.punto ? rv : rN);
  const xOr = Math.max(Math.min(mix(finOjo, nuca, 0.62), finOjo - 0.2 * A.a - erx), nuca + 1.05 * erx);
  A.oreja = { x: xOr, y: ecy, rx: erx, ry: ery };

  // pelo, barba, sombrero
  const yTopOjos = Math.min(A.ojos[0].y - A.ojos[0].ry, eN.y - eN.ry) - (conGafas ? lente : 0);
  A.pelo = { estilo: D.pelo, color: D.colorPelo, flequillo: !!D.flequillo, sien: mujer ? 'cubierta' : 'descubierta', yTopOjos,
    yF: lim(oj.punto ? Math.min(en('frente', -0.66, -0.54) * A.b, yTopOjos - 0.08 * A.b) : Math.min(-0.44 * A.b, yTopOjos - 0.26 * A.b), -0.86 * A.b, -0.3 * A.b), xT: lim(A.oreja.x + 0.35 * erx, -0.8 * A.a, -0.1 * A.a), vol: lim(num(P.pelo, 1), 0.3, 2.5) * j('pelo', 0.12), largo: en('peloL', 0.85, 1.2) };
  A.barba = D.barba || null; A.bigote = D.bigote || null; A.cBarba = D.colorBarba || D.colorPelo; if (lejos(A.cBarba, D.piel) < 130) A.cBarba = oscuro(A.cBarba, 0.8);   // una barba cana sobre piel clara tiene que leerse
  A.sombrero = D.sombrero ? { tipo: D.sombrero, c: D.colorSombrero, c2: luz(D.colorSombrero) > 150 ? oscuro(D.colorSombrero, 0.7) : CREMA } : null;
  A.sombQ = A.sombrero ? asientoSombrero(A) : null;
  const hueco = Math.max(0.15, (A.yBar - 2 * A.b - 26) / A.b), topeS = A.sombrero ? TOPE_SOMB[D.sombrero] || 0.3 : 0;   // lo que cabe por encima de la coronilla, en medias cabezas
  A.achata = topeS > hueco ? hueco / topeS : 1;
  A.tope = Math.max(0.08, Math.min(topeS, hueco), (TOPE_PELO[D.pelo] || 0.1) * (A.sombrero ? 0.3 : 1));

  // ropa
  const pr = PRENDA[D.prenda], kM = clave(D.manga), kLa = clave(D.largo);
  const largoK = D.largo !== undefined && LARGO[kLa] !== undefined ? LARGO[kLa] : pr.largoK;
  const cR = pr.piel ? D.piel : D.ropa, manga = pr.piel ? 0 : D.manga !== undefined && MANGA[kM] !== undefined ? MANGA[kM] : pr.manga;
  A.prenda = { tipo: D.prenda, c: cR, c2: D.ropa2, cManga: pr.mangaC2 ? D.ropa2 : cR, patron: D.patron, manga, cuello: pr.cuello, largoK, vuelo: pr.vuelo, cTop: D.ropa };
  const pn = PIERNAS[D.piernas] || PIERNAS.pantalon;
  A.piernasT = largoK > 0.4 && !pr.pantalon ? 'nada' : pn.t === 'nada' ? 'pantalon' : pn.t; A.piernasK = pn.k || 0.42;
  A.cPantalon = D.pantalon; A.vuelta = R('vuelta').prob(0.3); A.calzado = { tipo: D.calzado, c: D.zapato };
  A.comp = new Set(D.complementos || []); A.cComp = col(D.colorComplementos, null);
  A.cGuante = A.comp.has('guantes') ? A.cComp || (lejos(D.ropa2, D.piel) > 120 && D.ropa2 !== CREMA ? D.ropa2 : '#f4f1ea') : null;
  return A;
}

function aspectoMonstruo(D, sN, D0) {
  const R = (k) => azar(sN ^ semillaDe('a:' + k)), en = (k, lo, hi) => R(k).entre(lo, hi), j = (k, amp) => 1 + (R(k)() * 2 - 1) * amp;
  const P = D0.prop && typeof D0.prop === 'object' ? D0.prop : {}, p = (k) => lim(num(P[k], 1), 0.4, 2.5);
  const cu = CUERPO[D.cuerpo], A = baseAspecto(D0, sN, 'monstruo'), gr = p('grosor');
  A.blando = 1; A.bote = 13; A.piel = D.color; A.parpado = D.color; A.mujer = false;
  A.pieAlto = 0.05 * H; A.piernaL = cu.pna * H * j('pna', 0.1) * p('piernas');
  const yCad = SUELO - A.pieAlto - A.piernaL, bajo = yCad + 0.035 * H, alto = 0.955 * H - (SUELO - bajo), ancho = cu.ratio * alto * 1.06 * j('ancho', 0.08) * p('ancho');
  A.a = ancho / 2; A.b = alto / 2; A.cabX = 0; A.cabY = bajo - A.b; A.yBar = A.cabY;
  A.bulto = { a: A.a, b: A.b, panza: lim(cu.panza * j('panza', 0.08), 0.35, 0.82), nS: cu.nS * j('nS', 0.06), nI: cu.nI * j('nI', 0.06), cono: cu.cono * j('cono', 0.25) };
  A.craneoP = contorno(ptoBulto, A.bulto, 72); A.peludo = D.pelaje === 'peludo';
  const yS = -A.b + cu.hom * 2 * A.b;
  A.brazoG0 = lim(0.05 * ancho, 0.046 * H, 0.066 * H) * gr; A.brazoG1 = A.brazoG0 * 0.92; A.brazoL = cu.bra * H * (0.82 + 0.2 * cu.ratio) * j('bra', 0.08) * p('brazos');
  A.xHom = bordeDer(A.craneoP, yS, A.a) - A.brazoG0 * 0.42; A.yHom = A.cabY + yS;
  A.cintura = [bordeDer(A.craneoP, 0.45 * A.b, A.a) + 8, A.cabY + 0.45 * A.b];
  A.piernaG0 = 0.078 * H * gr; A.piernaG1 = 0.07 * H * gr;
  A.sep = lim(0.32 * A.a, 62, 160); A.cadSep = A.sep * 0.9; A.pieL = 0.165 * H * p('pies'); A.manoK = (H / 539) * 1.22 * p('manos'); A.objKm = lim(0.7 * A.manoK, 1, 1.5); A.objK = 1;   // los objetos miden lo que miden, los lleve quien los lleve (el dueño, 13-12-2026); reparto.js lo corrige con la altura real
  A.zancada = Math.max(30, 0.5 * A.piernaL); A.alzaPie = Math.max(16, 0.3 * A.piernaL);
  A.ladeo = lim(num(D0.ladeo, en('ladeo', -3, 3)), -20, 20);
  A.T = null; A.prenda = null; A.oreja = null; A.pelo = null; A.sombrero = null; A.barba = null; A.bigote = null; A.gafas = null; A.comp = new Set(); A.labios = false;

  // cara: ojos pequeños (o uno solo), casi de frente
  const ro = R('ojos'), F = lim(num(D0.giro, ro.entre(0.04, 0.09)), 0, 0.2) * ancho, n = D.ojos, rr = TAM_OJO[D.tamOjos];
  let r = ro.entre(rr[0], rr[1]) * H * lim(num(D0.tamOjos, 1), 0.5, 1.8) * (n === 1 ? 1.25 : 1), yE = ro.entre(-0.58, -0.32) * A.b;
  const ratio = ro.entre(0.8, 0.95), aparte = ro.prob(0.6), alto2 = ro.entre(1, 1.18), pup = ro.entre(0.42, 0.55), kO = ro.entre(0, 0.06), rend = D.pupila === 'rendija';
  const medio = (y) => bordeDer(A.craneoP, y, A.a) - bordeIzq(A.craneoP, y, -A.a);
  const pide = n === 1 ? 2.6 * r : n === 2 ? 5.4 * r : 7.4 * r;
  for (let it = 0; it < 12 && medio(yE) < pide + 2 * A.G; it++) yE += 0.05 * A.b;       // en un bulto en punta, los ojos bajan hasta caber
  const ojo = (x, y, q, lejano) => ({ x, y, rx: q, ry: q * alto2, rot: 0, k: kO, n: 2.1, lejano, pup, rendija: rend });
  if (n === 1) A.ojos = [ojo(F, yE, r, false)];
  else if (n === 2) { const d = aparte ? r * ro.entre(2.4, 3.2) : r * 1.7; A.ojos = [ojo(F + d * 0.5, yE - 0.06 * r, r * ratio, true), ojo(F - d * 0.5, yE, r, false)]; }
  else A.ojos = [ojo(F + 2 * r, yE + 0.25 * r, r * 0.85, true), ojo(F - 2.1 * r, yE + 0.25 * r, r * 0.95, false), ojo(F, yE - 0.3 * r, r * 1.12, false)];
  A.F = F; A.ojoPunto = false; A.ojosX = F; A.ojosY = yE;
  A.cejas = D.cejas ? { g: Math.max(9, 0.03 * alto), largo: 1.15, arco: 0.12, hueco: en('cejaH', 0.12, 0.24), base: en('cejaB', -4, 8), color: oscuro(D.color, 0.5), rv: r } : null;
  const yOjoBajo = yE + r * alto2 * (n === 3 ? 1.25 : 1);
  A.bocaY = lim(yOjoBajo + en('bocaY', 0.14, 0.26) * A.b, yOjoBajo + A.G, 0.5 * A.b); A.bocaX = F * 0.9;
  A.bocaW = en('boca', 0.46, 0.72) * (medio(A.bocaY) / 2) * lim(num(D0.boca, 1), 0.5, 1.6);
  A.nariz = D.nariz === 'hocico' ? { tipo: 'hocico', s: 0.03 * H, x: F, y: (yOjoBajo + A.bocaY) / 2 } : null;
  A.dientes = D.dientes || null;
  // adornos
  A.cPanza = D.panza && D.panza !== D.color ? D.panza : null; A.manchas = D.manchas || null; A.cManchas = D.colorManchas; A.cCuernos = D.colorCuernos;
  A.cuernos = D.cuernos ? { tipo: D.cuernos, l: en('cuernoL', 0.16, 0.3) * alto, g: en('cuernoG', 0.09, 0.14) * ancho, ang: en('cuernoA', 22, 40) } : null;
  A.orejasM = D.orejas ? { tipo: D.orejas, l: en('orejaL', 0.14, 0.24) * alto } : null;
  A.cresta = D.cresta ? { tipo: D.cresta, n: Math.round(en('crestaN', 3, 6)), l: en('crestaL', 0.07, 0.13) * alto } : null;
  A.cola = D.cola ? { tipo: D.cola, l: Math.min(en('colaL', 0.2, 0.3) * ancho, 0.26 * H), g: en('colaG', 0.075, 0.105) * alto } : null;
  const rm = R('manchas'); A.listaManchas = [];
  for (let i = 0; i < 9; i++) A.listaManchas.push([rm.entre(-0.95, 0.9), rm.entre(-0.95, 0.75), rm.entre(0.05, 0.12)]);
  A.tope = A.cuernos ? (A.cuernos.l / A.b) * (D.cuernos === 'antena' ? 1.25 : 0.95) : A.orejasM ? (A.orejasM.l / A.b) * 0.7 : A.cresta ? A.cresta.l / A.b : 0.05;
  // lo que lleve puesto (solo si su ficha lo pide): sombrero en la cima del bulto, gafas en sus ojos, una prenda de la boca para abajo y complementos
  A.lentes = false; A.achata = 1; A.cComp = col(D.colorComplementos, null);
  if (D.sombrero) { A.sombrero = { tipo: D.sombrero, c: D.colorSombrero, c2: luz(D.colorSombrero) > 150 ? oscuro(D.colorSombrero, 0.7) : CREMA }; A.sombQ = asientoSombrero(A); }
  if (D.gafas) A.gafas = { tipo: D.gafas, r: 0, c: col(D.colorGafas, null) };
  if (D.complementos) A.comp = new Set(D.complementos);
  if (D.alas) A.comp.add(D.alas === 'plumas' ? 'alas' : 'alas_murcielago');   // las suyas se pintan como las de quita y pon
  if (D.prenda) {
    const pr = PRENDA[D.prenda], kM = clave(D.manga), manga = D.manga !== undefined && MANGA[kM] !== undefined ? MANGA[kM] : Math.min(pr.manga, 1);
    A.prenda = { tipo: D.prenda, c: D.ropa, c2: D.ropa2, cManga: pr.mangaC2 ? D.ropa2 : D.ropa, patron: D.patron || 'liso', manga, cuello: 'redondo', largoK: 0, vuelo: 1 };
  }
  // el escote (de una prenda, de una escafandra): por debajo de la boca en el centro y por encima de los hombros a los lados
  A.escote = { yC: Math.min(A.bocaY + Math.max(0.2 * A.b, 0.62 * A.bocaW), 0.62 * A.b), yL: Math.min(yS - 0.5 * A.brazoG0 - 32, A.bocaY + 0.04 * A.b) };
  A.cGuante = A.comp.has('guantes') ? A.cComp || '#f4f1ea' : null;
  return A;
}

/**
 * Rellena lo que falte y calcula las medidas. `def`: lo que se escribe en el reparto ({ estilo: 'dibu', especie, semilla,
 * genero, morfologia, pelo, ropa… }); `nombre`: el del actor, que hace de semilla si la ficha no trae una.
 * La ficha completa (con todo lo que salió del dado) queda en `aspecto.ficha`.
 */
export function crearAspectoDibu(def, nombre) {
  let D0 = def && typeof def === 'object' ? def : {};
  if (D0._dibu) return D0;
  // dibujo simple: cabeza grande, ojos redondos, piel de papel, línea gruesa y temblona; lo que diga la ficha manda
  const fc = clave(D0.dibujo) === 'simple' && FIGURAS_CALCO[clave(D0.calco)] ? FIGURAS_CALCO[clave(D0.calco)] : null;   // figura calcada: la sostiene la figura nuestra que más se le parece (medidas, encuadre)
  if (fc) D0 = { figura: fc.figura, ...D0 };
  /* `clasico: true` (18-12-2026): el monigote del vídeo del ascensor (`lifesaver-elevator-mini`, motor del 14-12), con cabeza, pelo, camiseta de color y piernas de palo, línea lisa y sin grano */
  if (clave(D0.dibujo) === 'simple' && D0.clasico === true) D0 = { morfologia: 'cabezon', ojos: 'bolita', cara: 'redonda', cejas: 'finas', barba: null, bigote: null, gafas: null, sombrero: null, pantalon: '#ffffff', pelo: clave(D0.genero) === 'mujer' ? 'coleta' : clave(D0.genero) === 'hombre' ? 'corto' : undefined, piel: '#ffffff', tinta: '#161616', trazo: 0.85, hervor: 1.7, prenda: 'tirantes', patron: 'liso', piernas: 'nada', calzado: 'descalzo', complementos: [], color: true, linea: 'continua', papel: false, ...D0,
    prop: { cabeza: 1.2, torso: 0.78, ancho: 0.72, grosor: 0.2, manos: 0.62, pies: 0.7, hombros: 0.8, ...(D0.prop && typeof D0.prop === 'object' ? D0.prop : {}) } };
  else if (clave(D0.dibujo) === 'simple') D0 = { ...(clave(D0.figura) === 'palo' || clave(D0.figura) === 'redondo' ? { morfologia: clave(D0.figura) === 'redondo' ? 'redondo' : 'monigote', ojos: 'bolita', cara: 'redonda' } : { morfologia: clave(D0.figura) === 'zancudo' ? 'zancudo' : 'bulto', ojos: 'bultito', cara: clave(D0.figura) === 'zancudo' ? 'tubo' : 'bulto', giro: 0.05 }), cejas: 'finas', barba: null, bigote: null, gafas: null, sombrero: null, pantalon: '#ffffff', pelo: 'calvo', colorPelo: '#1c1c1c', piel: '#ffffff', tinta: '#1c1c1c', trazo: 0.5, hervor: 0.5, ropa: '#ffffff', colorSombrero: '#ffffff', prenda: 'tirantes', patron: 'liso', piernas: 'nada', calzado: 'descalzo', complementos: [], ...D0,
    prop: { cabeza: 1.2, torso: 0.78, ancho: 0.72, grosor: 0.2, manos: 0.62, pies: 0.7, hombros: 0.8, ...(D0.prop && typeof D0.prop === 'object' ? D0.prop : {}) } };   // monigote: tronco pequeño y brazos y piernas de palo
  const sem = D0.semilla ?? nombre ?? 'dibu', mon = clave(D0.especie) === 'monstruo', ani = !mon && animalDe(D0);
  const D = mon ? generarMonstruo(sem, D0) : ani ? generarAnimal(sem, D0) : generarDibu(sem, D0);
  const A = mon ? aspectoMonstruo(D, semillaDe(sem), D0) : aspectoHumano(D, semillaDe(sem), ani ? { ...D0, prop: D.prop } : D0);
  if (ani) animaliza(A, D, semillaDe(sem));
  if (ani && D.postura === 'cuadrupedo') {
    const q = CUAD[D.animal]; A.tipo = 'cuadrupedo'; A.kH = (q.cab * ALTO_CUAD) / (2 * A.b);
    A.cuad = { ...q, pg: Math.max(0.2 * q.g * ALTO_CUAD, 0.03 * H), cabX: A.animal.hocico.largo ? 0.5 : 0.35 };
  }
  // las formas que no dependen del estado se calculan una vez
  if (mon) {
    A.cuerpoP = A.peludo ? peludoP(A) : A.craneoP;
    let ex = extension(A);   // lo que ocupa en reposo, con cola, cuernos y aletas: si no cabe en el lienzo, se pinta reducido
    A.semiancho = Math.max(CX - ex[0], ex[1] - CX, 1);
    A.encaje = Math.min(1, 432 / A.semiancho);
    if (A.sombrero) {   // el sombrero tiene que caber por arriba: si no, se achata (y se vuelve a medir)
      const Q = A.sombQ, libre = A.cabY - A.b - (SUELO - SUELO / A.encaje) - 24, pide = (TOPE_SOMB[A.sombrero.tipo] || 0.3) * Q.hb + Math.max(0, 0.5 * Q.hb - Q.alt);
      if (pide > libre) { A.achata = Math.max(0.25, libre / pide); ex = extension(A); }
    }
    A.tope = Math.max(0.02, (A.cabY - A.b - ex[2]) / A.b);
  } else {
    A.torsoP = torsoLocal(A); A.peloF = peloFormas(A); A.barbaF = barbaForma(A);
    let w = A.a;   // medio ancho de la cabeza con su pelo (las manos levantadas salen por fuera)
    for (const g of [A.peloF.encima, A.peloF.detras, A.peloF.antes]) for (const pl of g) for (const q of pl) if (q[1] < 0.6 * A.b && Math.abs(q[0]) > w) w = Math.abs(q[0]);
    A.anchoCab = w + A.G;
    const ex = extension(A);
    A.semiancho = Math.max(CX - ex[0], ex[1] - CX, 1);
    if (A.tipo === 'cuadrupedo') A.encaje = Math.min(1, 432 / A.semiancho, (SUELO - 20) / Math.max(1, SUELO - ex[2]));   // largo: se pinta reducido para caber, como un monstruo ancho
  }
  A.encajeL = A.encaje; A.encaje *= HOLGURA;   // el margen del lienzo (ver HOLGURA)
  A.calco = fc;
  A.relleno = typeof D0.relleno === 'string' && /^#[0-9a-f]{6}$/i.test(D0.relleno) ? D0.relleno : D0.relleno === false || !fc ? '#ffffff' : (COLOR_FIGURA[clave(D0.calco)] || '#ffffff');   /* el color del cuerpo de la figura (el dueño, 18-12-2026: «dale un color a cada personaje»); `relleno: false` la deja en papel */
  A.linea = clave(D0.linea) === 'continua' ? '' : 'rota';   // por defecto, la dibujada a lápiz (el dueño, 14-12-2026: «mejor que vuelvan al estilo de antes») A.papel = D0.papel === true ? true : D0.papel === false ? false : undefined;
  if (A.dibujo === 'simple' && !D0.tinta && !A.clasico) A.tinta = A.linea === 'rota' ? '#000000' : '#2a2a2a';   // la tinta de la rotoscopia (calco.js)
  A.recortes = fc && Array.isArray(D0.recortes) ? D0.recortes : null;   // recortes de foto pegados encima (ver pintaRecortes)
  A.ficha = D;
  return A;
}
/**
 * Medidas del personaje en reposo, en fracciones de su altura (la `altura` del actor): `cima` (hasta dónde llega la cabeza),
 * `cara` (ancho de la cabeza con su pelo; en un monstruo, lo que ocupan ojos y boca), `cuerpo` (ancho total), `pisada` (ancho de
 * lo que apoya en el suelo), `centro` (cuánto se adelanta el centro de la cabeza respecto al eje del cuerpo, hacia donde mira) y
 * `asiento` (la altura a la que queda sentado: ahí va el banco o la silla) y `baja` (lo que desciende el cuerpo al sentarse, para
 * que la cámara le siga). Con ellas la cámara encuadra cabezas grandes y
 * monstruos anchos, y centra la cara en los planos cerrados.
 */
export function medidasDibu(aspecto) {
  const A = aspecto && aspecto._dibu ? aspecto : crearAspectoDibu(aspecto), mon = A.tipo === 'monstruo';
  if (A.tipo === 'cuadrupedo') {
    const S = armarCuad(A, leerEstado({})), q = A.cuad;
    return { cima: (ALTO_CUAD + Math.min(A.tope, 0.4) * A.b * A.kH) / H, cara: 2.3 * A.a * A.kH / H, cuerpo: 2 * A.semiancho / H, pisada: 0.8 * q.L * ALTO_CUAD / H, centro: (S.cab.x - CX) / H, asiento: 0, baja: 0.5 * q.pata * ALTO_CUAD / H };
  }
  const cima = SUELO - (mon ? A.cabY - A.b : A.yBar - 2 * A.b) + Math.min(A.tope, 0.4) * A.b;
  let cara = Math.min(2 * A.anchoCab, 2.3 * A.a), cuerpo = 2 * A.semiancho;   // unas coletas o una melena ancha pueden quedar cortadas en un primer plano
  if (mon) {
    let w = A.bocaW; for (const o of A.ojos) w = Math.max(w, Math.abs(o.x) + o.rx);
    cara = Math.max(2 * w + 6 * A.G, A.a);
    cuerpo = Math.min(cuerpo, 2.3 * A.a);                                       // la cola puede salirse del cuadro; el bulto y los brazos, no
  }
  const pisada = mon ? Math.max(2 * A.sep + A.pieL, 1.7 * A.a) : 2 * A.sep + 1.2 * A.pieL;
  const S = armar(A, leerEstado({})), centro = (mon ? S.enCab(0, 0)[0] : S.cab.x) - CX;   // la cabeza va adelantada hacia donde mira
  const asiento = Math.max(0, A.pieAlto + 0.5 * A.piernaL - 0.5 * A.piernaG0);   // a qué altura queda el asiento cuando se sienta (`sentado`)
  return { cima: cima / H, cara: cara / H, cuerpo: cuerpo / H, pisada: pisada / H, centro: centro / H, asiento: asiento / H, baja: 0.5 * A.piernaL / H };
}
/**
 * Cuánto se adelanta la cabeza (en fracciones de la altura; positivo hacia donde mira) con el cuerpo como está en `estado` y no en
 * reposo: la expresión echa el tronco adelante o atrás, y al agacharse, sentarse o andar la cabeza se va con él. Es lo que la cámara
 * centra de cerca (`medidasDibu().centro` es este mismo número en reposo). Solo lee lo que se sostiene, { expresion, inclinacion, anda,
 * agachado, sentado, espaldas }: el cabeceo al hablar, el vaivén y los temblores de una cara son vida del personaje y la cámara no los sigue.
 */
const CENTROS = new WeakMap();
export function centroDibu(aspecto, estado) {
  const A = aspecto && aspecto._dibu ? aspecto : crearAspectoDibu(aspecto), e = estado || {}, r = (v, n) => Math.round(num(v, 0) * n) / n;
  const q = { expresion: e.expresion, inclinacion: r(e.inclinacion, 4), anda: r(e.anda, 20), agachado: r(e.agachado, 20), sentado: r(e.sentado === true ? 1 : e.sentado, 20), espaldas: !!e.espaldas };
  const k = `${q.expresion}|${q.inclinacion}|${q.anda}|${q.agachado}|${q.sentado}|${q.espaldas ? 1 : 0}`;
  let m = CENTROS.get(A); if (!m) CENTROS.set(A, (m = new Map()));
  let c = m.get(k);
  if (c === undefined) {
    if (m.size > 600) m.clear();
    const S = A.tipo === 'cuadrupedo' ? armarCuad(A, leerEstado(q)) : armar(A, leerEstado(q));
    c = ((A.tipo === 'monstruo' ? S.enCab(0, 0)[0] : S.cab.x) - CX) / H;
    m.set(k, c);
  }
  return c;
}
/** lo que ocupa un personaje en reposo: [x mínima, x máxima, y mínima] (se pinta en un lienzo que solo toma medidas) */
function extension(A) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, buf = [], rec = 0;
  // solo cuenta lo que de verdad se pinta: ni el contorno de un recorte ni lo que va dentro de él (una raya de la tela se traza de lado a lado
  // del lienzo y se recorta en el cuerpo: si contara, un monstruo con camiseta de rayas «no cabría» y se pintaría reducido)
  const pila = [], nada = () => {}, pto = (x, y) => { if (!rec) buf.push(x, y); };
  const ctx = { closePath: nada, moveTo: pto, lineTo: pto, beginPath() { buf = []; }, save() { pila.push(rec); }, restore() { rec = pila.pop() || 0; }, clip() { buf = []; rec = 1; },
    fill() { for (let i = 0; i < buf.length; i += 2) { const x = buf[i], y = buf[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; } buf = []; } };
  const E = leerEstado(null), S = A.tipo === 'cuadrupedo' ? armarCuad(A, E) : armar(A, E);
  (A.tipo === 'monstruo' ? pintaMonstruo : A.tipo === 'cuadrupedo' ? pintaCuadrupedo : pintaHumano)(crearLapiz(ctx, A.tinta, A.semillaN, 0, 0, A.dibujo === 'simple', A.dibujo === 'simple' && !A.color), A, S, E, ctx);
  return [x0, x1, y0];
}
/** contorno de un monstruo peludo: mechones que caen */
function peludoP(A) {
  const B = A.bulto, N = 46, o = [], dt = TAU / N;
  for (let i = 0; i < N; i++) {
    const t = i * dt, q = ptoBulto(B, t), p = ptoBulto(B, t + dt * (0.5 + 0.3 * (Math.cos(t) > 0 ? 1 : -1)));
    o.push([q[0] * 0.985, q[1] * 0.985], [p[0] * 1.05, p[1] * 1.05]);
  }
  return o;
}

// ---------------------------------------------------------------------------------------------------------------------
// Cuerpo: manos, brazos, piernas y calzado (los comparten humanos y monstruos)
// ---------------------------------------------------------------------------------------------------------------------
const pasa = (M, pts) => pts.map((p) => ap(M, p[0], p[1]));
const CAMISA = '#f4f1ea', CUERO = '#5a3d28', ORO = '#e9c46a';
// El pulgar que cruza por encima del puño (el puño, la mano que agarra, la que señala y la de la «paz») llevaba la línea entera de la mano y
// las esquinas de la base vivas: un rectángulo negro encima de cada puño («todas esas manos con pulgares rectangulares delimitados hazlos
// menos marcados», el dueño, 08-12-2026). Ahora es una pastilla redonda con la línea a menos de la mitad.
const G_PULGAR = 0.42;

/**
 * Formas de una mano en su marco: muñeca en el origen, dedos hacia +x, pulgar hacia -y. Medidas en px de la ficha de estilo
 * (palma ≈ 44 de ancho; se escalan con `manoK`). base = lo que se funde con el brazo; encima = lo que lleva su propia línea.
 */
function manoFormas(nombre, garras) {
  const pt = garras ? 0.45 : 1, dd = (bx, by, ang, len, w, punta = pt) => dedo(bx, by, 90 + ang, len, w, punta);
  const pg = (bx, by, ang, len, w) => dedo(bx, by, 90 + ang, len, w, 1, 0.9);   // el pulgar que cruza por encima del puño: una pastilla redonda
  const palma = rpoly([[-3, -10, 3], [12, -23, 9], [31, -22, 7], [31, 22, 7], [12, 21, 9], [-3, 10, 3]]);
  const puno = rpoly([[-3, -10, 3], [8, -21, 9], [30, -22, 10], [39, -9, 8], [39, 11, 8], [30, 22, 10], [8, 21, 9], [-3, 10, 3]]);
  switch (nombre) {
    case 'abierta': return { base: [palma, dd(13, -21, -52, 22, 14), dd(30, -16, -14, 26, 16), dd(33, 0, 0, 29, 16), dd(30, 16, 14, 26, 16)] };
    case 'puno': return { base: [puno], encima: [pg(11, -17, 24, 24, 13)], lineas: [[[38, -5], [29, -5]], [[38, 6], [29, 6]]] };
    case 'senala': return { base: [puno, dd(32, -12, 0, 38, 15)], encima: [pg(9, -17, -42, 19, 13)] };
    case 'pulgar': return { base: [puno, dd(12, -17, -86, 30, 15, 1)], lineas: [[[38, -5], [29, -5]], [[38, 6], [29, 6]]] };
    case 'paz': return { base: [puno, dd(30, -13, -17, 36, 14), dd(31, 3, 11, 36, 14)], encima: [pg(11, -17, 30, 20, 13)] };
    case 'plana': return { base: [palma, dd(29, -11.6, 0, 30, 10.4), dd(31, 0, 0, 32, 10.4), dd(29, 11.6, 0, 30, 10.4), dd(11, -17, -32, 22, 12)] };
    case 'garra': return { base: [palma, dd(28, -15, -30, 25, 13, 0.4), dd(32, 0, 0, 27, 13, 0.4), dd(28, 15, 30, 25, 13, 0.4), dd(10, -19, -70, 20, 12, 0.4)] };
    case 'agarra': return { base: [puno], encima: [pg(12, -16, 36, 23, 13)] };
    case 'ok': return { base: [palma, dd(30, 4, 8, 30, 14), dd(27, 17, 28, 26, 14)], aro: [34, -13, 10] };
    default: return { base: [rpoly([[-4, 9, 2], [12, 15, 7], [37, 13, 11], [37, -13, 11], [17, -16.5, 1], [22, -24, 5], [14, -31, 5], [0, -18, 4], [-4, -10, 2]])] };
  }
}

/** curva del brazo (del hombro a la muñeca, pasando por el codo), ángulo de la mano y su colocador */
function trazaBrazo(A, b) {
  const ctrl = [2 * b.cx - (b.hx + b.mx) / 2, 2 * b.cy - (b.hy + b.my) / 2];
  const vx = b.mx - ctrl[0], vy = b.my - ctrl[1];
  const ang = Math.abs(vx) + Math.abs(vy) < 1e-6 ? 0 : Math.atan2(vy, vx), k = A.manoK;   // un brazo sin largo no mira a ningún lado: al frente (y no a donde diga el redondeo)
  const wr = [b.mx - Math.cos(ang) * 10 * k, b.my - Math.sin(ang) * 10 * k];
  const am = ang - b.gm * RAD, ca = Math.cos(am), sa = Math.sin(am), m = (b.dorso ? -1 : 1) * (b.lado < 0 ? -1 : 1);   // dorso o palma: el pulgar, siempre hacia el cuerpo
  return { camino: qb([b.hx, b.hy], ctrl, wr, 14), TF: (pts) => pts.map((p) => [wr[0] + k * (p[0] * ca - p[1] * m * sa), wr[1] + k * (p[0] * sa + p[1] * m * ca)]) };
}

/**
 * Un brazo con su mano y su manga. `cuerpoP` (el torso o el bulto, ya en el lienzo): el arranque del brazo se funde con él.
 * `desde` (0..1): pinta solo desde esa fracción del brazo (el antebrazo que pasa por delante de la cara). `sobreBoca` (el contorno de la boca
 * abierta de un monstruo, ya en el lienzo): ese antebrazo pasa por delante de ella (ver `pintaMonstruo`).
 *
 * Va en dos pasadas (el dueño, 08-12-2026: «los antebrazos deben ir delante de los brazos»). La primera pinta el brazo entero, del hombro a
 * la muñeca, con su manga. La segunda repinta ENCIMA el antebrazo —desde un pelo antes del codo— con la mano. Con el brazo estirado o poco
 * doblado la segunda cae justo sobre la primera y no se nota: no trae tinta en el corte ni cambia el grosor del contorno (su tinta es la
 * del brazo entero, recortada al antebrazo: `orla`). Al doblarlo, el antebrazo y la mano pisan al brazo y a su manga con su línea, en vez
 * de quedar la mano debajo de la manga, que era lo que pasaba cuando la manga se pintaba al final.
 */
function pintaBrazo(L, A, b, cuerpoP, desde = 0, sobreBoca = null) {
  const mon = A.tipo === 'monstruo', piel = A.piel, G = A.G * 0.94, GM = A.GM, g0 = A.brazoG0, g1 = A.brazoG1;
  const pr = A.prenda, { camino, TF } = trazaBrazo(A, b), manga = pr ? pr.manga : 0, cm = pr ? pr.cManga : piel, cMano = A.cGuante || piel;   // con guantes, la mano va de su color
  const mano = manoFormas(b.forma, mon), gAt = (u) => mix(g0, g1, u);
  const fin = manga === 1 ? 0.36 : manga ? 0.93 : 0, ex = manga === 1 ? 10 : manga ? 7 : 0, hayManga = manga > 0 && fin > desde + 0.04;   // hasta dónde llega la manga y lo que abulta
  const cam = desde > 0 ? tramo(camino, desde, 1) : camino, Wp = [gAt(desde), g1];                                                       // el brazo…
  const cs = hayManga ? tramo(camino, desde, fin) : null, Wm = [gAt(desde) + ex, gAt(fin) + ex * (manga === 1 ? 1.3 : 0.9)];             // …y su manga
  const tubo1 = manga < 2 ? tuboLinea(cam, Wp) : null, manga1 = hayManga ? tuboLinea(cs, Wm) : null;
  // el hombro; y, en el antebrazo que se repinta por delante de la boca de un monstruo (`sobreBoca`), el redondel del corte: ahí el brazo de
  // debajo ha quedado tapado por la boca y el antebrazo tiene que acabar en redondo y con su línea, no en un tajo
  const circulo = (r, c) => (desde ? (sobreBoca ? { p: circ(cam[0][0], cam[0][1], r - g0 / 2 + gAt(desde) / 2), c, w: G } : null) : { p: circ(b.hx, b.hy, r), c, w: G });
  const munon = () => ({ p: tuboLinea(tramo(camino, 0.86, 1), [g1, g1]), c: cMano, w: GM });                                             // con manga larga, lo que asoma de la muñeca
  const manoG = () => mano.base.map((f) => ({ p: TF(f), c: cMano, w: GM }));
  const extras = () => {   // lo que la mano lleva encima: el puño del guante, el pulgar, los nudillos, el aro del «ok»
    if (A.cGuante && manga < 2 && desde < 0.8) L.forma(tuboLinea(tramo(camino, 0.82, 0.92), [gAt(0.82) + 7, gAt(0.92) + 7]), cMano, GM);
    if (mano.encima) for (const f of mano.encima) L.forma(TF(f), cMano, GM * G_PULGAR);
    if (mano.lineas) for (const l of mano.lineas) L.trazo(TF(l), [GM * 0.55, GM * 0.75, GM * 0.3]);
    if (mano.aro) { const c = TF([[mano.aro[0], mano.aro[1]]])[0], r = mano.aro[2] * A.manoK; L.aro(circ(c[0], c[1], r), 9 * A.manoK * 0.6 + 2 * GM); L.aro(circ(c[0], c[1], r), 9 * A.manoK * 0.6, cMano); }
  };
  const puno = () => {     // el puño de la manga larga
    if (manga !== 2 || !hayManga) return;
    const t = pr.tipo, c = t === 'jersey' ? pr.c2 : t === 'traje' || t === 'bata' || t === 'abrigo' ? CAMISA : t === 'armadura' ? oscuro(pr.c, 0.8) : t === 'kimono' ? pr.c2 : null;
    if (c) L.forma(tuboLinea(tramo(camino, Math.max(desde, 0.84), 0.95), [g1 + ex + 4, g1 + ex + 4]), c, A.G3);
  };
  const funde = () => {
    if (!cuerpoP) return;
    if (desde > 0) {   // el corte del antebrazo se funde con el brazo que ya estaba pintado
      const q = tramo(camino, desde, desde + 0.02)[0], dentroManga = manga && fin > desde;
      // (con redondel, su tinta llega una línea más atrás que la del tajo, y la línea no mide siempre lo mismo: el fundido crece para taparla entera)
      const fundido = () => L.dentro(tuboLinea(camino, [g0 + ex, g1 + ex]), () => L.plano(circ(q[0], q[1], gAt(desde) / 2 + ex / 2 + G + 1 + (sobreBoca ? G + 2 : 0)), dentroManga ? cm : piel));
      if (sobreBoca) L.fuera(sobreBoca, A.G3, fundido); else fundido();   // sobre la boca no se funde: debajo no hay brazo, hay boca
    } else if (manga ? !(pr && pr.cManga !== pr.c) : mon && !pr) L.dentro(cuerpoP, () => L.plano(circ(b.hx, b.hy, (g0 + ex) / 2 + G + 2), cm));   // el arranque se funde con el cuerpo (si es de su mismo color)
  };
  // Dónde empieza la segunda pasada (longitudes medidas sobre `cam`): un pelo antes del codo (la muestra central de la curva). Con manga corta,
  // nunca tan cerca del dobladillo que el relleno del antebrazo se coma su línea; y siempre con sitio para que el antebrazo tape la tinta de
  // la muñeca (con manga larga, para que la manga tape la del muñón). En un brazo muy encogido manda esto último.
  const T0 = largoLinea(camino), T = T0 * (1 - desde), dCodo = largoLinea(camino.slice(0, ((camino.length - 1) >> 1) + 1)) - desde * T0, dobla = (fin - desde) * T0;
  let dC = dCodo - 3;
  if (manga === 1 && hayManga) dC = Math.max(dC, dobla + 1.5 * G + 3);
  dC = Math.min(dC, manga === 2 ? (0.86 - desde) * T0 - (1.5 * GM + 3) : T - (3 * A.manoK + 1.5 * GM + 3));
  // Y nunca debajo de la mano. Con el brazo encogido (a media transición entre dos poses, o apuntando a la cámara) la mano le queda encima al
  // corte, y se vería: media mano pisando la manga y la otra media debajo, o su línea cortada en seco. El corte retrocede hacia el hombro
  // hasta salir de debajo; si no hay sitio, el brazo se pinta de una vez, como siempre (con manga corta se queda en el dobladillo, que la
  // mano tiene que seguir pisando la manga).
  const suelo = manga === 1 && hayManga ? dobla + 1.5 * G + 3 : 4;
  if (dC > suelo) {
    const H = [...mano.base, ...(mano.encima || [])].map((q) => TF(q)), B = (gAt(desde) + ex) / 2 + G + GM + 2;
    if (manga === 2) H.push(munon().p);
    const libre = (d) => { const [x, y, tx, ty] = enLinea(cam, d); return !pisaFranja(H, x, y, tx, ty, -(GM + 2), GM + 4, B); };
    while (dC > suelo && !libre(dC)) dC = Math.max(suelo, dC - 8);
  }
  if (!(dC > 4 || (manga === 1 && hayManga))) {   // no hay brazo que pisar (o es solo el antebrazo): de una vez, como siempre
    L.grupo([manga < 2 ? { p: tubo1, c: piel, w: G } : munon(), manga < 2 ? circulo(g0 / 2, piel) : null, ...manoG()]);
    extras();
    if (hayManga) { L.grupo([{ p: manga1, c: cm, w: G }, circulo((g0 + ex) / 2, cm)]); puno(); }
    funde();
    return;
  }
  // 1) el brazo entero y, encima, su manga
  if (manga < 2) L.grupo([{ p: tubo1, c: piel, w: G }, circulo(g0 / 2, piel)]);
  if (hayManga) L.grupo([{ p: manga1, c: cm, w: G }, circulo((g0 + ex) / 2, cm)]);
  funde();   // antes de la segunda pasada: si la mano vuelve hacia el hombro, el fundido no se la come
  // 2) el antebrazo otra vez, con la mano, por delante. Su tinta: la del brazo entero, dentro del antebrazo ensanchado lo que mide la línea
  //    (2 u más allá del corte, para que ahí no asome). Con manga corta y el brazo tan encogido que el antebrazo arranca en la boca de la
  //    manga, sí lleva línea en el corte: es la del dobladillo.
  if (dC < 0) dC = 0;
  const lejos = 1.6 * G + 3, boca = manga === 1 && hayManga && dC - dobla < 0.75 * G;
  const zp = manga < 2 ? trozoTubo(cam, Wp, dC, boca ? dC - 0.75 * G : dC + 2, G, lejos) : null;
  L.grupo([zp ? { trozo: zp.r, c: piel, w: G, orla: { de: tubo1, en: zp.t } } : munon(), ...manoG()]);
  extras();
  if (manga === 2 && hayManga) {   // la manga larga del antebrazo, por encima de la muñeca
    const zm = trozoTubo(cs, Wm, dC, dC + 2, G, lejos);
    L.grupo([{ trozo: zm.r, c: cm, w: G, orla: { de: manga1, en: zm.t } }]);
    puno();
  }
}

/**
 * ¿Pasa el antebrazo o la mano de b por delante de la boca de un monstruo (`zona`: lo que ocupa, en el lienzo)? Devuelve desde qué fracción
 * del brazo hay que repintarlo encima de ella (un pelo antes del codo), o 0 si no la toca: entonces el brazo entero se queda debajo.
 * Con `fijo` (los brazos que van a la cara se repiten siempre desde ahí) devuelve ese mismo corte.
 * Si la comisura llega justo hasta el corte, este retrocede un poco (como mucho la séptima parte del brazo) para dejarla debajo: sin eso
 * asomaba un pico de boca encima del brazo, pegado al corte, que parecía una arruga.
 */
function antebrazoSobre(A, b, zona, fijo = 0) {
  if (!zona || zona.length < 3) return fijo;
  const { camino, TF } = trazaBrazo(A, b), T0 = largoLinea(camino);
  if (!(T0 > 1)) return fijo;
  const codo = fijo || lim(largoLinea(camino.slice(0, ((camino.length - 1) >> 1) + 1)) / T0 - 0.04, 0.08, 0.8), Z = engorda(zona, A.G + A.G3 + 3);
  const gAt = (f) => mix(A.brazoG0, A.brazoG1, f);
  if (!fijo) {
    const mano = manoFormas(b.forma, A.tipo === 'monstruo');
    let toca = seSolapan(tuboLinea(tramo(camino, codo, 1), [gAt(codo), A.brazoG1]), Z);
    if (!toca) for (const q of [...mano.base, ...(mano.encima || [])]) if (seSolapan(TF(q), Z)) { toca = true; break; }
    if (!toca) return 0;
  }
  let desde = codo;
  for (let k = 0; k < 7 && desde - 0.02 >= 0.08; k++) {
    if (!seSolapan(tuboLinea(tramo(camino, desde - 0.02, desde), [gAt(desde - 0.02), gAt(desde)]), Z)) break;
    desde -= 0.02;
  }
  return desde;
}

/** Solo la mano de un brazo ya pintado, sin la línea de la muñeca: es lo que va por delante de lo que lleva agarrado. */
function pintaMano(L, A, b) {
  const { TF } = trazaBrazo(A, b), mano = manoFormas(b.forma, A.tipo === 'monstruo'), cMano = A.cGuante || A.piel, GM = A.GM;
  L.dentro(TF([[-3, -300], [500, -300], [500, 300], [-3, 300]]), () => {
    L.grupo(mano.base.map((f) => ({ p: TF(f), c: cMano, w: GM })));
    if (mano.encima) for (const f of mano.encima) L.forma(TF(f), cMano, GM * G_PULGAR);
    if (mano.lineas) for (const l of mano.lineas) L.trazo(TF(l), [GM * 0.55, GM * 0.75, GM * 0.3]);
    if (mano.aro) { const c = TF([[mano.aro[0], mano.aro[1]]])[0], r = mano.aro[2] * A.manoK; L.aro(circ(c[0], c[1], r), 9 * A.manoK * 0.6 + 2 * GM); L.aro(circ(c[0], c[1], r), 9 * A.manoK * 0.6, cMano); }
  });
}
/**
 * El arma guardada, en su sitio (`S.arma`, de `armar`). A la espalda va por DETRÁS del cuerpo: de frente asoma el puño por encima del hombro
 * (y lo que sobresalga de la silueta). De espaldas se ve entera y va POR ENCIMA DE TODO —la ropa, los brazos, la cabeza, el pelo, las alas—
 * («las armas, sobre todo en la espalda, en layers», el dueño, 08-12-2026); encima de ella, solo la mano que va a cogerla o a dejarla. Al
 * cinto va sobre la ropa y por debajo de los brazos; de espaldas queda al otro lado del cuerpo y solo asoma lo que cuelga.
 */
// El arco se lleva terciado: «la cuerda por delante del cuerpo y la madera por atrás» (el dueño, 08-12-2026). `parte`: 'madera' | 'cuerda';
// de lo demás, que es de una pieza, 'madera' lo pinta entero y 'cuerda' no pinta nada.
function pintaArma(L, ctx, A, S, donde, parte) {
  const o = S.arma; if (!o || o.donde !== donde) return;
  if (parte && o.nombre !== 'arco') { if (parte === 'cuerda') return; parte = null; }
  pintaObjeto(L, ctx, A, parte ? { ...o, parte } : o);
}
function pintaArmaEncima(L, ctx, A, S) {
  const o = S.arma; if (!o || o.donde !== 'espalda') return;
  pintaObjeto(L, ctx, A, o.nombre === 'arco' ? { ...o, parte: 'madera' } : o);   // de espaldas, la cuerda del arco queda al otro lado del cuerpo
  for (const i of [1, 0]) { const b = S.brazos[i]; if (b.capa === DETRAS && b.wArma > 0.5) pintaBrazo(L, A, b, null, 0.55); }
}
/**
 * Lo que lleva en la mano va por delante de TODO (cuerpo, cabeza, sombrero, el otro brazo), y por delante de ello solo la mano que lo agarra
 * (el dueño, 07-12-2026). Lo que queda escondido tras el cuerpo (`oculto`: a la espalda con la pose 'atras', o en cualquier otro brazo visto
 * de espaldas) se pinta con su brazo. Un escudo (`tapa`) tapa también su mano.
 */
function pintaLoQueLleva(L, ctx, A, S) {
  const o = S.objeto; if (!o || o.oculto) return;
  pintaObjeto(L, ctx, A, o);
  if (o.suelto || o.palma) return;   // suelto en el suelo, o apoyado en la palma (la mano queda debajo)
  if (o.brazoSobre) pintaBrazo(L, A, S.brazos[o.mano], null, 0.34);   // el antebrazo que rasguea, por delante de la guitarra
  if (o.dos) { pintaMano(L, A, S.brazos[0]); pintaMano(L, A, S.brazos[1]); }
  else if (!o.O.tapa) pintaMano(L, A, S.brazos[o.mano]);
}

const caminoPierna = (p, n = 12) => qb(p.cad, [2 * p.rod[0] - (p.cad[0] + p.ax) / 2, 2 * p.rod[1] - (p.cad[1] + p.ay) / 2], [p.ax, p.ay], n);
// calzado, en px de la ficha de estilo: tobillo en el origen, punta hacia +x, suela en y = 35. puntera / suela: cortes de color claro
const ZAPATO = {
  zapatilla: { p: [[20, -14, 4], [-20, -14, 6], [-29, 12, 10], [-27, 35, 8], [56, 35, 10], [68, 19, 13], [54, 3, 12], [26, 2, 5]], puntera: 44, suela: 28 },
  zapato: { p: [[15, -3, 4], [-16, -3, 5], [-28, 12, 10], [-27, 35, 8], [60, 35, 9], [69, 24, 10], [58, 10, 12], [28, 6, 8]], suela: 29 },
  bota: { p: [[18, -46, 5], [-18, -46, 5], [-24, 0, 6], [-29, 14, 9], [-27, 35, 8], [60, 35, 9], [69, 23, 11], [57, 8, 12], [24, 4, 8]], suela: 29 },
  fino: { p: [[12, -2, 3], [-12, -2, 3], [-21, 14, 8], [-19, 35, 7], [58, 35, 5], [70, 30, 4], [50, 17, 9], [22, 10, 7]] },
  descalzo: { p: [[13, -4, 4], [-13, -4, 4], [-24, 12, 10], [-22, 35, 9], [56, 35, 8], [66, 26, 9], [54, 14, 11], [24, 9, 8]] },
  // `piel`: el pie va al aire y el color es el de la suela y las tiras; `tiras`: polígonos en este mismo marco; `cana`: la bota sube por la pierna desde esa fracción
  sandalia: { p: [[13, -4, 4], [-13, -4, 4], [-24, 12, 10], [-22, 35, 9], [56, 35, 8], [66, 26, 9], [54, 14, 11], [24, 9, 8]], piel: true, suela: 28, tiras: [[[-34, 2], [34, -6], [34, 5], [-34, 13]], [[36, -10], [48, -10], [54, 40], [42, 40]]] },
  chancla: { p: [[13, -4, 4], [-13, -4, 4], [-24, 12, 10], [-22, 35, 9], [56, 35, 8], [66, 26, 9], [54, 14, 11], [24, 9, 8]], piel: true, suela: 29, tiras: [[[8, -12], [18, -12], [56, 40], [44, 40]]] },
  bota_alta: { p: [[18, -46, 5], [-18, -46, 5], [-24, 0, 6], [-29, 14, 9], [-27, 35, 8], [60, 35, 9], [69, 23, 11], [57, 8, 12], [24, 4, 8]], suela: 29, cana: 0.5 },
  tacon: { p: [[12, -2, 3], [-12, -2, 3], [-24, 9, 7], [-27, 35, 2], [-15, 35, 2], [-10, 21, 5], [26, 29, 8], [58, 35, 4], [70, 31, 4], [52, 18, 9], [22, 10, 7]] },
  pantufla: { p: [[20, -12, 4], [-20, -12, 6], [-29, 12, 10], [-27, 35, 8], [56, 35, 10], [68, 19, 13], [54, 3, 12], [26, 2, 5]], pompon: [42, 2, 12] },
  aleta: { p: [[14, -4, 4], [-14, -4, 4], [-24, 12, 9], [-22, 35, 8], [128, 35, 4], [138, 25, 4], [64, 11, 10], [26, 8, 7]], tiras: [[[66, -10], [74, -10], [96, 40], [88, 40]], [[92, -10], [100, -10], [122, 40], [114, 40]]], tiraC: 0.8 },
  zapaton: { p: [[15, -3, 4], [-16, -3, 5], [-28, 12, 10], [-27, 35, 8], [88, 35, 14], [106, 16, 20], [86, -6, 18], [42, 4, 8]], suela: 29, puntera: 62 },
  pata: { p: [[22, -8, 4], [-22, -8, 4], [-33, 12, 12], [-31, 35, 10], [62, 35, 8], [74, 22, 12], [58, 4, 14], [28, 0, 8]], unas: [[[60, 36], [84, 33], [64, 27]], [[66, 30], [88, 23], [67, 20]], [[62, 21], [81, 12], [60, 11]]] },
};
/** el calzado de una pierna ya en el lienzo: { cuerpo, T (colocador), z } */
function zapatoEn(A, p, tipo) {
  const z = ZAPATO[tipo] || ZAPATO.zapato, sx = A.pieL / 97, sy = A.pieAlto / 35, c = Math.cos(p.giro), s = Math.sin(p.giro);
  const T = (x, y) => [p.ax + x * sx * c - y * sy * s, p.ay + x * sx * s + y * sy * c];
  return { z, T, cuerpo: rpoly(z.p.map((q) => { const w = T(q[0], q[1]); return [w[0], w[1], q[2] * Math.min(sx, sy)]; })) };
}
function adornaZapato(L, A, zp, c) {
  const { z, T, cuerpo } = zp;
  if (z.puntera || z.suela || z.tiras) L.dentro(cuerpo, () => {
    if (z.puntera) L.plano([T(z.puntera, -60), T(160, -60), T(160, 60), T(z.puntera, 60)], CREMA);
    if (z.tiras) for (const t of z.tiras) L.plano(t.map((q) => T(q[0], q[1])), z.tiraC ? oscuro(c, z.tiraC) : c);
    if (z.suela) L.plano([T(-80, z.suela), T(160, z.suela), T(160, 60), T(-80, 60)], z.piel ? c : CREMA);
  });
  if (z.pompon) { const q = T(z.pompon[0], z.pompon[1]); L.forma(circ(q[0], q[1], (z.pompon[2] * A.pieL) / 97, 14), CREMA, A.GM * 0.8); }
  if (z.unas) for (const u of z.unas) L.forma(u.map((q) => T(q[0], q[1])), HUESO, A.GM * 0.8);
}

/**
 * ¿Van las piernas por delante del torso? Agachado o sentado (y visto de frente), sí: las rodillas quedan a la vista en vez de perderse
 * detrás del cuerpo. Con falda, vestido, túnica, abrigo o delantal no: las tapa la tela (el dueño, 07-12-2026).
 */
const piernasDelante = (A, S) => S.dobla > 0.5 && !S.atras && (A.piernasT === 'pantalon' || A.piernasT === 'corto') && A.prenda.largoK <= 0.12 && !A.comp.has('delantal');
/**
 * piernas y calzado de un humano, con su pantalón (largo, corto, falda o nada si la prenda llega abajo). Se llama dos veces: antes de la
 * prenda de arriba y después (`encima`). Agachado o sentado, antes solo va la pelvis y las piernas se pintan después, por delante del torso.
 */
function pintaPiernas(L, A, S, encima = false) {
  const delante = piernasDelante(A, S);
  if (encima && !delante) return;
  const T = A.T, G = A.G, tipo = A.piernasT, cal = A.calzado, piel = A.piel, cp = A.cPantalon;
  // De espaldas el orden se da la vuelta («y por detrás el pie también», el dueño, 08-12-2026): la que de frente va por delante queda detrás.
  const lejos2 = S.piernas[S.atras ? 0 : 1], cerca = S.piernas[S.atras ? 1 : 0];   // la pierna del lado al que mira queda detrás; la de más atrás, por delante de la otra
  const tub = (p, g0, g1, u0 = 0, u1 = 1) => { const c = caminoPierna(p); return tuboLinea(u0 > 0 || u1 < 1 ? tramo(c, u0, u1) : c, [g0, mix(g0, g1, 0.55), g1]); };
  const zd = ZAPATO[cal.tipo] || ZAPATO.zapato, alAire = cal.tipo === 'descalzo' || !!zd.piel, kP = A.piernasK;
  const calza = (p) => { const zp = zapatoEn(A, p, cal.tipo); L.forma(zp.cuerpo, alAire ? piel : cal.c, G); if (cal.tipo !== 'descalzo') adornaZapato(L, A, zp, cal.c); return zp; };
  const cana = (p, w0, w1) => { if (zd.cana) L.forma(tub(p, mix(w0, w1, 0.55) + 9, w1 + 9, zd.cana, 1), cal.c, G); };   // la caña de una bota alta sigue a la pierna
  const g0 = A.piernaG0, g1 = A.piernaG1, tl = T.torsoL;
  const pelvis = pasa(S.M, rpoly([[CX - T.kw, T.yCad - 0.25 * tl, 4], [CX + T.kw, T.yCad - 0.25 * tl, 4], [CX + T.kw, T.yCad + 0.3 * g0, 8], [CX, T.yCad + 0.72 * g0, 6], [CX - T.kw, T.yCad + 0.3 * g0, 8]]));
  if (delante) {
    if (!encima) { L.forma(pelvis, cp, G); return; }
    for (const p of [lejos2, cerca]) {   // cada pierna entera, con el muslo redondeado en la cadera
      if (tipo === 'pantalon') {
        L.grupo([{ p: tub(p, g0 * 1.04, g1 * 1.08), c: cp, w: G }, { p: circ(p.cad[0], p.cad[1], g0 * 0.52, 16), c: cp, w: G }]);
        if (A.vuelta && !zd.cana) L.forma(tub(p, g1 * 1.2, g1 * 1.2, 0.9, 1), mezclaColor(cp, '#ffffff', 0.4), A.G3);
        cana(p, g0 * 1.04, g1 * 1.08); calza(p);
      } else {
        if (alAire) { const zp = zapatoEn(A, p, cal.tipo); L.grupo([{ p: tub(p, g0 * 0.8, g1 * 0.86), c: piel, w: G }, { p: zp.cuerpo, c: piel, w: G }]); if (cal.tipo !== 'descalzo') adornaZapato(L, A, zp, cal.c); }
        else { L.forma(tub(p, g0 * 0.8, g1 * 0.86), piel, G); cana(p, g0 * 0.8, g1 * 0.86); calza(p); }
        L.grupo([{ p: tub(p, g0 * 1.12, g0 * 1.12, 0, kP), c: cp, w: G }, { p: circ(p.cad[0], p.cad[1], g0 * 0.56, 16), c: cp, w: G }]);
      }
    }
    return;
  }
  if (tipo === 'pantalon') {
    L.grupo([{ p: pelvis, c: cp, w: G }, { p: tub(lejos2, g0 * 1.04, g1 * 1.08), c: cp, w: G }]);
    if (A.vuelta && !zd.cana) L.forma(tub(lejos2, g1 * 1.2, g1 * 1.2, 0.9, 1), mezclaColor(cp, '#ffffff', 0.4), A.G3);
    cana(lejos2, g0 * 1.04, g1 * 1.08); calza(lejos2);
    L.grupo([{ p: tub(cerca, g0 * 1.04, g1 * 1.08), c: cp, w: G }]);
    L.plano(pelvis, cp);
    if (A.vuelta && !zd.cana) L.forma(tub(cerca, g1 * 1.2, g1 * 1.2, 0.9, 1), mezclaColor(cp, '#ffffff', 0.4), A.G3);
    cana(cerca, g0 * 1.04, g1 * 1.08); calza(cerca);
    return;
  }
  for (const p of [lejos2, cerca]) {   // piernas al aire
    if (alAire) {   // y el pie también: pierna y pie son una sola forma de piel
      const zp = zapatoEn(A, p, cal.tipo);
      L.grupo([{ p: tub(p, g0 * 0.8, g1 * 0.86), c: piel, w: G }, { p: zp.cuerpo, c: piel, w: G }]);
      if (cal.tipo !== 'descalzo') adornaZapato(L, A, zp, cal.c);
    } else { L.forma(tub(p, g0 * 0.8, g1 * 0.86), piel, G); cana(p, g0 * 0.8, g1 * 0.86); calza(p); }
  }
  if (tipo === 'corto') L.grupo([{ p: pelvis, c: cp, w: G }, { p: tub(lejos2, g0 * 1.12, g0 * 1.12, 0, kP), c: cp, w: G }, { p: tub(cerca, g0 * 1.12, g0 * 1.12, 0, kP), c: cp, w: G }]);
  else if (tipo === 'falda') {
    const a = ap(S.M, CX - T.kw, T.yCad - 0.2 * tl), b = ap(S.M, CX + T.kw, T.yCad - 0.2 * tl), y = Math.min(SUELO - 30, T.yCad + kP * A.piernaL + S.dy * 0.5), w = Math.max(T.kw + Math.min(0.35 * T.kw, 0.045 * H), A.sep + g0 * 0.8);
    L.forma(rpoly([[a[0], a[1], 0], [b[0], b[1], 0], [CX + w, y, 10], [CX - w, y, 10]]), cp, G);
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Prenda de arriba: torso, faldón, dibujo de la tela, cuello y complementos
// ---------------------------------------------------------------------------------------------------------------------
/** contorno del torso en el marco del cuerpo (se calcula una vez por personaje) */
function torsoLocal(A) {
  const T = A.T, tl = T.yCad - T.yH;
  const d = [[T.nw, T.yTop], [T.hw * 0.9, T.yH - 0.03 * tl], [T.hw, T.yH + 0.16 * tl], [T.pw, T.yPecho], [T.cw, T.yCint], [T.kw, T.yCad - 0.1 * (T.yCad - T.yCint)], [T.kw * 0.985, T.yBajo - 4]];
  const P = [];
  for (const q of d) P.push([CX + q[0], q[1]]);
  P.push([CX + T.kw * 0.72, T.yBajo]); P.push([CX - T.kw * 0.72, T.yBajo]);
  for (let i = d.length - 1; i >= 0; i--) P.push([CX - d[i][0], d[i][1]]);
  return CR(P, true, 6);
}
function faldonEn(A, S) {
  const T = A.T, pr = A.prenda;
  const a = ap(S.M, CX - T.kw * 0.97, T.yCad - 0.14 * T.torsoL), b = ap(S.M, CX + T.kw * 0.97, T.yCad - 0.14 * T.torsoL);
  const y = Math.min(SUELO - 6, T.yCad + pr.largoK * A.piernaL + S.dy * 0.4), w = Math.max(T.kw + (pr.vuelo - 1) * Math.min(T.kw, 0.1 * H) + 6, pr.largoK > 0.8 ? A.sep + A.piernaG1 * 0.5 + 16 : 0), xc = CX + ((a[0] + b[0]) / 2 - CX) * 0.6 + 5 * Math.sin(S.fase) * S.anda;
  if (pr.tipo === 'pieles') {   // el bajo, a picos
    const pts = [[a[0], a[1]], [b[0], b[1]]], n = 5, dy = 0.07 * A.piernaL + 8;
    for (let i = 0; i <= 2 * n; i++) pts.push([xc + w - (w * i) / n, y - (i % 2 ? dy : 0)]);
    return pts;
  }
  return rpoly([[a[0], a[1], 0], [b[0], b[1], 0], [xc + w, y, 12], [xc - w, y, 12]]);
}
/** el cuello (piel): de la base del torso a dentro de la cabeza */
function cuelloEn(A, S) {
  const T = A.T, base = ap(S.M, CX + A.cabX * 0.3, T.yTop + 18), arriba = S.enCab(-0.12 * A.a, 0.55 * A.b);
  return [base, arriba];
}

const RAYO = [[0.18, -1], [-0.55, 0.12], [-0.06, 0.12], [-0.3, 1], [0.55, -0.22], [0.06, -0.22], [0.42, -1]];
/** corazón centrado en (x, y), de medio ancho r */
function corazon(x, y, r, n = 26) {
  const o = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * TAU, s = Math.sin(t); o.push([x + r * s * s * s, y - (r / 16) * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - 0.16 * r]); }
  return o;
}
/**
 * El dibujo de la tela, dentro del recorte que haya puesto quien llama. Q: { m (del cuerpo al lienzo), x0 (eje), yH (hombros), yPecho,
 * yBajo, tl (largo del torso), pw (medio ancho), W (medio ancho de sobra), c, c2, G3, sem, atras }. Vale para un torso, un faldón o un monstruo.
 */
function pintaPatron(L, patron, Q) {
  const { m, x0, yH, tl, pw, W, c, c2 } = Q, ex = Q.ext || pw;   // pw da la escala del dibujo; ext, hasta dónde se reparte (un faldón es más ancho que el torso)
  const franja = (y1, y2, color, caida = 7) => L.plano([...qb(m(x0 - W, y1), m(x0, y1 + caida), m(x0 + W, y1), 8), ...qb(m(x0 + W, y2), m(x0, y2 + caida), m(x0 - W, y2), 8)], color);
  const barra = (x1, x2, color) => L.plano([m(x1, yH - 0.2 * tl - 40), m(x2, yH - 0.2 * tl - 40), m(x2, Q.yBajo + 60), m(x1, Q.yBajo + 60)], color);
  const pecho = () => m(x0, Q.yPecho + 0.12 * tl), rE = Math.min(pw * 0.4, tl * 0.23);
  switch (patron) {
    case 'franja': franja(yH + 0.4 * tl, yH + 0.62 * tl, c2); break;
    case 'rayas': for (let i = 0; i < 4; i++) franja(yH + (0.16 + 0.22 * i) * tl, yH + (0.26 + 0.22 * i) * tl, c2, 5); break;
    case 'mitad': franja(yH + 0.56 * tl, Q.yBajo + 40, c2); break;
    case 'topos': { const r = azar(Q.sem + 77); for (let i = 0; i < 9; i++) { const q = m(x0 + (r() * 2 - 1) * ex * 0.9, yH + (0.1 + 0.85 * r()) * tl); L.plano(circ(q[0], q[1], 0.055 * Q.tl0 + 5, 10), c2); } break; }
    case 'emblema': if (!Q.atras) { const q = pecho(); L.forma(circ(q[0], q[1], Math.min(pw * 0.34, tl * 0.2)), c2, Q.G3 * 0.8); } break;
    case 'rayas_v': { const d = Math.max(13, 0.17 * pw), n = Math.ceil(W / (2 * d)) + 1; for (let i = -n; i <= n; i++) barra(x0 + (2 * i - 0.5) * d, x0 + (2 * i + 0.5) * d, c2); break; }
    case 'cuadros': {   // escocés: rayas a lo ancho y a lo alto de un tono intermedio, y el cruce, del color 2
      const d = Math.max(11, 0.12 * pw), p = 3.4 * d, n = Math.ceil(W / p) + 1, medio = mezclaColor(c, c2, 0.55), ys = [];
      for (let y = yH + 0.14 * tl; y < Q.yBajo + 40; y += p) ys.push(y);
      for (let i = -n; i <= n; i++) barra(x0 + i * p - d / 2, x0 + i * p + d / 2, medio);
      for (const y of ys) franja(y, y + d, medio, 0);
      for (const y of ys) for (let i = -n; i <= n; i++) L.plano([m(x0 + i * p - d / 2, y), m(x0 + i * p + d / 2, y), m(x0 + i * p + d / 2, y + d), m(x0 + i * p - d / 2, y + d)], c2);
      break;
    }
    case 'rombos': { const hw = 0.32 * pw, hh = 0.2 * tl, y = yH + 0.5 * tl; for (let i = -2; i <= 2; i++) { const x = x0 + i * 2 * hw; L.plano([m(x, y - hh), m(x + hw, y), m(x, y + hh), m(x - hw, y)], c2); } break; }
    case 'zigzag': {
      const y = yH + 0.44 * tl, amp = 0.09 * tl, gr = 0.13 * tl, p = Math.max(20, 0.36 * pw), n = Math.ceil(W / p) + 1, sup = [], inf = [];
      for (let i = -2 * n; i <= 2 * n; i++) { const x = x0 + (i * p) / 2, dy = i % 2 ? amp : -amp; sup.push(m(x, y + dy)); inf.push(m(x, y + dy + gr)); }
      L.plano([...sup, ...inf.reverse()], c2); break;
    }
    case 'flores': {
      const r = azar(Q.sem + 91), rr = 0.045 * Q.tl0 + 5;
      for (let i = 0; i < 7; i++) {
        const q = m(x0 + (r() * 2 - 1) * ex * 0.85, yH + (0.12 + 0.8 * r()) * tl), g0 = r() * TAU;
        for (let k = 0; k < 5; k++) L.plano(circ(q[0] + rr * Math.cos(g0 + (k * TAU) / 5), q[1] + rr * Math.sin(g0 + (k * TAU) / 5), rr * 0.62, 8), c2);
        L.plano(circ(q[0], q[1], rr * 0.5, 8), '#f4d35e');
      }
      break;
    }
    case 'camuflaje': {
      const r = azar(Q.sem + 55), t1 = oscuro(c, 0.72), t2 = mezclaColor(c, CREMA, 0.4);
      for (let i = 0; i < 9; i++) { const q = m(x0 + (r() * 2 - 1) * ex, yH + (0.05 + 0.95 * r()) * tl); L.plano(ovo(q[0], q[1], (0.1 + 0.12 * r()) * Q.tl0 + 8, (0.05 + 0.06 * r()) * Q.tl0 + 6, r() * 3, 0.2, 2, 12), i % 2 ? t1 : t2); }
      break;
    }
    case 'estrella': if (!Q.atras) { const q = pecho(); L.forma(estrella(q[0], q[1], rE * 1.1, 5), c2, Q.G3 * 0.8); } break;
    case 'corazon': if (!Q.atras) { const q = pecho(); L.forma(corazon(q[0], q[1], rE), c2, Q.G3 * 0.8); } break;
    case 'rayo': if (!Q.atras) { const q = pecho(); L.forma(RAYO.map((p) => [q[0] + p[0] * rE * 1.15, q[1] + p[1] * rE * 1.15]), c2, Q.G3 * 0.8); } break;
    case 'cruz': if (!Q.atras) { const q = pecho(), u = rE * 0.3; L.forma([[-u, -3 * u], [u, -3 * u], [u, -u], [3 * u, -u], [3 * u, u], [u, u], [u, 3 * u], [-u, 3 * u], [-u, u], [-3 * u, u], [-3 * u, -u], [-u, -u]].map((p) => [q[0] + p[0], q[1] + p[1]]), c2, Q.G3 * 0.8); } break;
    default:
  }
}

function pintaPrenda(L, A, S, torsoC, faldon, atras) {
  const T = A.T, pr = A.prenda, M = S.M, G = A.G, G3 = A.G3, tl = T.torsoL, c = pr.c, c2 = pr.c2, tipo = pr.tipo, peto = tipo === 'peto', cc = A.cComp;
  const cx = CX + A.cabX * 0.3, m = (x, y) => ap(M, x, y), W = Math.max(T.hw, T.pw, T.cw, T.kw) + 30;
  const cuello = cuelloEn(A, S), tuboCuello = () => tubo(cuello, [T.cuelloG, T.cuelloG * 0.92]);
  const alAire = pr.cuello === 'ninguno' || pr.cuello === 'hombro';   // torso (o medio torso) sin ropa: cuello y torso son una sola forma de piel
  const abierto = !atras && (pr.cuello === 'v' || pr.cuello === 'camisa' || pr.cuello === 'u' || pr.cuello === 'traje' || pr.cuello === 'cruzado');
  if (pr.cuello === 'capucha') L.forma(ovo(...m(cx, T.yTop - 6), T.nw * 2.1, 0.05 * H, S.inc), c, G);
  if (!abierto && !alAire) L.forma(tuboCuello(), A.piel, G);
  const cuerpo = [{ p: torsoC, c: alAire ? A.piel : peto ? c2 : c, w: G }];
  if (alAire) cuerpo.unshift({ p: tuboCuello(), c: A.piel, w: G });
  if (faldon) cuerpo.push({ p: faldon, c, w: G });
  L.grupo(cuerpo);
  const franja = (y1, y2, color, caida = 7) => L.plano([...qb(m(CX - W, y1), m(CX, y1 + caida), m(CX + W, y1), 8), ...qb(m(CX + W, y2), m(CX, y2 + caida), m(CX - W, y2), 8)], color);
  // a un solo hombro (pieles): la prenda cruza del hombro lejano a debajo del otro brazo
  const cruza = pr.cuello === 'hombro' ? [m(CX + W, T.yTop - 40), m(CX + W, T.yBajo + 60), m(CX - W, T.yBajo + 60), ...qb(m(CX - W, T.yPecho + 0.24 * tl), m(CX - 0.1 * T.pw, T.yPecho + 0.1 * tl), m(CX + T.hw * 0.36, T.yTop - 40), 10)] : null;
  if (cruza) L.dentro(torsoC, () => L.forma(cruza, c, G3));
  if (tipo === 'desnudo' && A.mujer) L.dentro(torsoC, () => L.forma([...qb(m(CX - W, T.yPecho - 0.14 * tl), m(CX, T.yPecho - 0.1 * tl), m(CX + W, T.yPecho - 0.14 * tl), 8), ...qb(m(CX + W, T.yPecho + 0.2 * tl), m(CX, T.yPecho + 0.25 * tl), m(CX - W, T.yPecho + 0.2 * tl), 8)], pr.cTop, G3));   // ella, con su top
  const tela = (fn) => (cruza ? L.dentro(torsoC, () => L.dentro(cruza, fn)) : L.dentro(torsoC, fn));
  if (pr.patron !== 'liso' && pr.patron !== 'botones' && (!atras || !SOLO_DELANTE.has(pr.patron))) {
    const Q = { m, x0: CX, yH: T.yH, yPecho: T.yPecho, yBajo: T.yBajo, tl, tl0: tl, pw: T.pw, W, c, c2, G3, sem: A.semillaN, atras };
    tela(() => pintaPatron(L, pr.patron, Q));
    if (faldon && POR_TODO.has(pr.patron)) L.dentro(faldon, () => pintaPatron(L, pr.patron, { ...Q, yH: T.yCad - 0.1 * tl, yPecho: T.yCad, tl: Math.max(40, pr.largoK * A.piernaL), ext: T.kw * pr.vuelo + 10, W: W + 0.1 * H, yBajo: SUELO, sem: A.semillaN + 13 }));
  }
  if (tipo === 'jersey') L.dentro(torsoC, () => franja(T.yBajo - 0.04 * H, T.yBajo + 40, c2, 3));
  else if (tipo === 'mono') L.dentro(torsoC, () => franja(T.yBajo - 0.058 * H, T.yBajo - 0.03 * H, oscuro(c, 0.78), 4));   // la cintura del mono
  else if (tipo === 'armadura') L.dentro(torsoC, () => {
    franja(T.yCint - 0.02 * tl, T.yCint + 0.07 * tl, oscuro(c, 0.78), 6);
    if (!atras) {
      L.trazo(qb(m(CX - T.pw * 0.8, T.yPecho + 0.08 * tl), m(CX, T.yPecho + 0.3 * tl), m(CX + T.pw * 0.8, T.yPecho + 0.08 * tl), 8), [G3 * 0.5, G3 * 0.9, G3 * 0.5]);
      const q = m(CX + A.cabX * 0.1, T.yPecho - 0.02 * tl), u = Math.min(0.2 * T.pw, 0.1 * tl) + 5;
      L.forma([[q[0], q[1] - u], [q[0] + u * 0.8, q[1]], [q[0], q[1] + u], [q[0] - u * 0.8, q[1]]], c2, G3 * 0.7);
    }
  });
  else if (tipo === 'kimono') L.dentro(torsoC, () => { franja(T.yCint - 0.04 * tl, T.yCint + 0.2 * tl, c2, 4); L.trazo(qb(m(CX - W, T.yCint + 0.08 * tl), m(CX, T.yCint + 0.08 * tl + 4), m(CX + W, T.yCint + 0.08 * tl), 6), [G3 * 0.45, G3 * 0.45]); });   // la faja
  if (peto) {   // peto: la pechera y los tirantes van sobre la camisa, dentro del contorno del torso
    L.dentro(torsoC, () => {
      const y0 = T.yPecho + 0.02 * tl, w0 = T.pw * 0.58;
      L.forma(pasa(M, rpoly([[CX - w0, y0, 8], [CX + w0, y0, 8], [CX + w0, T.yCint, 0], [CX + W, T.yCint + 0.04 * tl, 0], [CX + W, T.yBajo + 60, 0], [CX - W, T.yBajo + 60, 0], [CX - W, T.yCint + 0.04 * tl, 0], [CX - w0, T.yCint, 0]])), c, G3);
      if (!atras) for (const s of [-1, 1]) L.forma(tubo([m(CX + s * w0 * 0.8, y0 + 8), m(CX + s * T.hw * 0.62, T.yTop - 6)], [0.16 * T.pw + 8, 0.16 * T.pw + 8]), c, G3);
    });
    if (!atras) for (const s of [-1, 1]) { const q = m(CX + s * T.pw * 0.46, T.yPecho + 0.09 * tl); L.plano(circ(q[0], q[1], 6, 10), HUESO); }
  }
  if (tipo === 'chaqueta' && !atras) L.dentro(torsoC, () => {   // abierta: se ve la camiseta de debajo
    const x1 = cx + A.cabX * 0.1, wT = T.nw * 1.7, wB = Math.max(T.nw * 0.95, 0.34 * T.cw);
    L.forma([m(x1 - wT, T.yTop - 40), m(x1 + wT, T.yTop - 40), m(x1 + wB, T.yBajo + 60), m(x1 - wB, T.yBajo + 60)], c2, G3);
  });
  if (tipo === 'poncho') {   // un paño ancho sobre los hombros, en pico por delante, con sus cenefas
    const yb = T.yCint + 0.12 * tl, P = pasa(M, rpoly([[cx - T.nw, T.yTop - 6, 4], [CX - T.hw - 28, T.yH + 0.38 * tl, 14], [CX - T.hw * 0.7, yb, 6], [CX, yb + 0.26 * tl, 10], [CX + T.hw * 0.7, yb, 6], [CX + T.hw + 28, T.yH + 0.38 * tl, 14], [cx + T.nw, T.yTop - 6, 4]]));
    L.forma(P, c, G);
    L.dentro(P, () => { for (const k of [0.1, 0.3]) { const y = yb - k * tl, g = 0.07 * tl; L.plano([m(CX - W, y - 0.3 * tl), m(CX, y + 0.2 * tl), m(CX + W, y - 0.3 * tl), m(CX + W, y - 0.3 * tl + g), m(CX, y + 0.2 * tl + g), m(CX - W, y - 0.3 * tl + g)], k < 0.2 ? c2 : mezclaColor(c, c2, 0.5)); } });
  }
  const mochC = cc || (lejos(c2, c) > 120 && c2 !== CREMA ? c2 : lejos('#c0553a', c) > 110 ? '#c0553a' : '#3d5a9d');
  if (atras) {
    if (A.comp.has('mochila')) {
      const x1 = CX - 0.64 * T.pw, x2 = CX + 0.64 * T.pw, y1 = T.yH + 0.04 * tl, y2 = T.yCint + 0.24 * tl;
      L.forma(pasa(M, rpoly([[x1, y1, 18], [x2, y1, 18], [x2, y2, 14], [x1, y2, 14]])), mochC, G);
      L.forma(pasa(M, rpoly([[x1 + 0.2 * T.pw, mix(y1, y2, 0.5), 6], [x2 - 0.2 * T.pw, mix(y1, y2, 0.5), 6], [x2 - 0.2 * T.pw, y2 - 0.06 * tl, 8], [x1 + 0.2 * T.pw, y2 - 0.06 * tl, 8]])), oscuro(mochC, 0.84), G3 * 0.8);
    }
    if (A.comp.has('cinturon')) { const y = pr.largoK > 0.2 ? T.yCint + 0.06 * tl : T.yBajo - 0.05 * H; L.dentro(torsoC, () => franja(y, y + 0.03 * H, CUERO, 4)); }
    return;
  }
  // cuello de la prenda
  const vd = pr.cuello === 'traje' ? (tipo === 'abrigo' ? 0.36 : tipo === 'chaleco' ? 0.5 : 0.6) * tl : pr.cuello === 'u' ? 0.26 * tl : pr.cuello === 'camisa' ? 0.17 * tl : pr.cuello === 'cruzado' ? 0.36 * tl : 0.22 * tl, punta = m(cx + A.cabX * 0.1, T.yTop + vd);
  const esc = (s) => m(cx + s * T.nw * 0.95, T.yTop - 6);
  const uve = () => rpoly([[...esc(-1), 0], [...esc(1), 0], [...punta, pr.cuello === 'u' ? T.nw * 0.8 : 3]]);
  if (pr.cuello === 'redondo' || pr.cuello === 'capucha' || pr.cuello === 'chaqueta') {
    const k = pr.cuello === 'capucha' ? 1.5 : 1, a = m(cx - T.nw * 1.55, T.yTop + 2), b = m(cx + T.nw * 1.55, T.yTop + 2), q = m(cx, T.yTop + 0.03 * H * k * 2.1);
    L.dentro(torsoC, () => { L.plano([m(cx - T.nw * 1.55, T.yTop - 30), m(cx + T.nw * 1.55, T.yTop - 30), ...qb(b, q, a, 10)], pr.cuello === 'capucha' ? c : pr.cuello === 'chaqueta' ? mezclaColor(c2, A.tinta, 0.14) : c2); L.trazo(qb(a, q, b, 10), [G3 * 0.5, G3 * 0.85, G3 * 0.5]); });
  } else if (pr.cuello === 'alto' || pr.cuello === 'gola') L.forma(tubo([cuello[0], [mix(cuello[0][0], cuello[1][0], 0.5), mix(cuello[0][1], cuello[1][1], 0.5)]], [T.cuelloG + 12, T.cuelloG + 10]), pr.cuello === 'gola' ? oscuro(c, 0.8) : c2, A.G2);
  else if (pr.cuello === 'traje') {
    L.dentro(torsoC, () => L.forma(uve(), tipo === 'traje' ? CAMISA : c2, G3));
    L.forma(tuboCuello(), A.piel, G);
    if (A.comp.has('pajarita')) pajarita(L, A, m(cx, T.yTop + 12));
    else if (tipo === 'traje' || A.comp.has('corbata')) L.forma(pasa(M, rpoly([[cx - 6, T.yTop + 4, 2], [cx + 6, T.yTop + 4, 2], [cx + 12, T.yTop + vd * 0.74, 2], [cx, T.yTop + vd * 0.93, 1], [cx - 12, T.yTop + vd * 0.74, 2]])), tipo === 'traje' ? c2 : cc || '#c0392b', G3 * 0.8);
    L.dentro(torsoC, () => { for (const s of [-1, 1]) { const a = esc(s); L.forma([a, m(cx + s * T.nw * 2.0, T.yTop + vd * 0.42), [mix(a[0], punta[0], 0.74), mix(a[1], punta[1], 0.74)]], c, G3); } });
    if (tipo === 'abrigo') {   // cruzado: la línea del cierre y dos filas de botones
      const x1 = cx + A.cabX * 0.1, linea = [punta, m(x1, Math.min(SUELO - 8, T.yCad + pr.largoK * A.piernaL))];
      L.dentro(torsoC, () => L.trazo(linea, [G3 * 0.6, G3 * 0.6])); if (faldon) L.dentro(faldon, () => L.trazo(linea, [G3 * 0.6, G3 * 0.6]));
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const q = m(x1 + s * 0.2 * T.pw, T.yTop + vd + (0.1 + 0.2 * i) * tl); L.plano(circ(q[0], q[1], 5.5, 10), luz(c) > 150 ? A.tinta : ORO); }
    }
  } else if (alAire) {
    if (pr.cuello === 'ninguno' && !A.animal) { const q = m(CX + A.cabX * 0.2, T.yCint + 0.2 * tl); L.plano(circ(q[0], q[1], 3.5, 8), oscuro(A.piel, 0.62)); }   // el ombligo
  } else {   // v, u, camisa, cruzado: el cuello y el escote son una sola forma de piel
    L.grupo([{ p: tuboCuello(), c: A.piel, w: G }, { p: uve(), c: A.piel, w: G3 }]);
    if (pr.cuello === 'camisa') {
      L.dentro(torsoC, () => L.trazo([punta, m(cx + A.cabX * 0.1, T.yBajo + 10)], [G3 * 0.6, G3 * 0.6]));
      for (const s of [-1, 1]) { const a = esc(s); L.forma([m(cx + s * T.nw * 1.5, T.yTop - 8), [mix(a[0], punta[0], 0.2), mix(a[1], punta[1], 0.2)], m(cx + s * T.nw * 1.25, T.yTop + vd * 0.95)], luz(c) > 200 ? c : mezclaColor(c, '#ffffff', 0.25), G3); }
      if (A.comp.has('pajarita')) pajarita(L, A, m(cx + A.cabX * 0.1, T.yTop + vd + 8));
      else if (A.comp.has('corbata')) L.forma(pasa(M, rpoly([[cx - 6, T.yTop + vd - 4, 2], [cx + 6, T.yTop + vd - 4, 2], [cx + 12, T.yTop + 0.62 * tl, 2], [cx, T.yTop + 0.78 * tl, 1], [cx - 12, T.yTop + 0.62 * tl, 2]])), cc || '#c0392b', G3 * 0.8);
    } else if (pr.cuello === 'cruzado') L.dentro(torsoC, () => {   // el ribete del kimono: un lado monta sobre el otro
      const g = 0.5 * T.nw + 7, a = esc(-1), b = esc(1), fin = m(CX + T.cw * 0.9, T.yCint + 0.02 * tl);
      L.forma(tuboLinea([b, punta], [g, g]), c2, G3 * 0.8);
      L.forma(tuboLinea([a, punta, fin], [g, g, g]), c2, G3 * 0.8);
    });
  }
  if (pr.patron === 'botones' || tipo === 'chaleco') for (let i = 0; i < 3; i++) { const q = m(cx + A.cabX * 0.1 + 9, T.yTop + vd + (0.12 + 0.2 * i) * tl); if (q[1] < m(CX, T.yBajo - 8)[1]) L.plano(circ(q[0], q[1], 5, 10), luz(c) > 150 ? A.tinta : HUESO); }
  if (tipo === 'sudadera') L.dentro(torsoC, () => L.forma(pasa(M, rpoly([[CX - T.cw * 0.5, T.yCint - 0.02 * tl, 8], [CX + T.cw * 0.5, T.yCint - 0.02 * tl, 8], [CX + T.cw * 0.66, T.yCint + 0.26 * tl, 6], [CX - T.cw * 0.66, T.yCint + 0.26 * tl, 6]])), oscuro(c, 0.88), G3 * 0.8));
  // complementos
  const comp = A.comp;
  if (comp.has('tirantes')) L.dentro(torsoC, () => { for (const s of [-1, 1]) L.forma(tubo([m(CX + s * T.hw * 0.56, T.yTop - 24), m(CX + s * T.cw * 0.6, T.yBajo + 24)], [0.1 * T.pw + 6, 0.1 * T.pw + 6]), cc || '#c0392b', G3 * 0.8); });
  if (comp.has('banda')) {   // un paño cruzado del hombro lejano a la cadera de este lado (la banda de un alcalde, el paño de una toga)
    const g = (tipo === 'toga' ? 0.56 : 0.3) * T.pw + 8;
    L.dentro(torsoC, () => L.forma(tuboLinea([m(CX + T.hw * 0.84, T.yTop - 34), m(CX - T.kw - 34, T.yCint + 0.34 * tl)], [g, g * 1.12]), cc || (lejos(c2, c) > 100 ? c2 : '#c0392b'), G3));
  }
  if (comp.has('mochila')) L.dentro(torsoC, () => { const g = 0.1 * T.pw + 7; for (const s of [-1, 1]) L.forma(tubo([m(CX + s * T.hw * 0.6, T.yTop - 24), m(CX + s * T.pw * 0.78, T.yPecho + 0.16 * tl), m(CX + s * T.pw * 1.12, T.yPecho + 0.44 * tl)], [g, g, g]), oscuro(mochC, 0.82), G3 * 0.8); });
  if (comp.has('delantal')) {
    const y1 = T.yCad + 0.3 * A.piernaL;
    L.forma(rpoly([[...m(CX - T.cw * 0.7, T.yPecho + 0.12 * tl), 8], [...m(CX + T.cw * 0.7, T.yPecho + 0.12 * tl), 8], [...m(CX + T.kw * 0.86, y1), 10], [...m(CX - T.kw * 0.86, y1), 10]]), CAMISA, A.G2);
  }
  if (comp.has('cinturon')) {
    const y = pr.largoK > 0.2 ? T.yCint + 0.06 * tl : T.yBajo - 0.05 * H, h = 0.03 * H;
    L.dentro(torsoC, () => franja(y, y + h, CUERO, 4));
    const q = m(CX + A.cabX * 0.15, y + h / 2 + 2); L.forma(rpoly([[q[0] - 13, q[1] - 12, 3], [q[0] + 13, q[1] - 12, 3], [q[0] + 13, q[1] + 12, 3], [q[0] - 13, q[1] + 12, 3]]), ORO, G3 * 0.7);
  }
  if (comp.has('bolso')) {   // en bandolera: la correa cruza el pecho y el bolso cuelga en la cadera de este lado
    const bc = cc || CUERO, q = m(CX - T.kw * 0.92, T.yCad - 0.02 * tl), bw = 0.3 * T.pw + 16, bh = 0.2 * tl + 14;
    L.dentro(torsoC, () => L.forma(tuboLinea([m(CX + T.hw * 0.72, T.yTop - 30), m(CX - T.kw - 12, T.yCad - 0.12 * tl)], [10, 10]), oscuro(bc, 0.8), G3 * 0.7));
    L.forma(rpoly([[q[0] - bw, q[1] - bh, 8], [q[0] + bw, q[1] - bh, 8], [q[0] + bw, q[1] + bh, 12], [q[0] - bw, q[1] + bh, 12]]), bc, A.G2);
    L.trazo([[q[0] - bw, q[1] - bh * 0.25], [q[0] + bw, q[1] - bh * 0.25]], [G3 * 0.55, G3 * 0.55]);
    L.plano(circ(q[0], q[1] - bh * 0.05, 5, 10), ORO);
  }
  if (comp.has('insignia')) { const q = m(CX + T.pw * 0.46, T.yPecho + 0.02 * tl); L.forma(estrella(q[0], q[1], Math.min(T.pw * 0.2, 22) + 6, 5), ORO, G3 * 0.7); }
  if (comp.has('medalla')) {
    const q = m(CX - T.pw * 0.42, T.yPecho + 0.02 * tl);
    L.forma([[q[0] - 9, q[1] - 16], [q[0] + 9, q[1] - 16], [q[0] + 9, q[1] + 6], [q[0], q[1] + 12], [q[0] - 9, q[1] + 6]], cc || '#3d5a9d', G3 * 0.6);
    L.forma(circ(q[0], q[1] + 20, 12, 14), ORO, G3 * 0.7);
  }
  if (comp.has('estetoscopio')) {
    const y0 = T.yTop + 2, un = m(cx + A.cabX * 0.1, T.yTop + 0.5 * tl), fin = m(cx + A.cabX * 0.1 + 0.16 * T.pw, T.yTop + 0.74 * tl), gr = '#3a3f4b';
    for (const s of [-1, 1]) L.plano(tubo([m(cx + s * T.nw * 1.05, y0), m(cx + s * T.nw * 1.35, T.yTop + 0.28 * tl), un], [8, 8, 8]), gr);
    L.plano(tuboLinea([un, fin], [8, 8]), gr);
    L.forma(circ(fin[0], fin[1], 12, 14), '#dfe6ee', G3 * 0.7);
  }
  if (comp.has('perlas') || comp.has('guirnalda')) {   // collar de cuentas o guirnalda de flores, de hombro a hombro
    const gu = comp.has('guirnalda'), n = 9, r = gu ? 0.045 * tl + 8 : 0.022 * tl + 5.5, a = m(cx - T.nw * (gu ? 1.5 : 1.3), T.yTop + 2), b = m(cx + T.nw * (gu ? 1.5 : 1.3), T.yTop + 2), q = m(cx + A.cabX * 0.1, T.yTop + (gu ? 0.62 : 0.44) * tl);
    const tonos = gu ? [cc || '#e58fb1', '#f4d35e', '#f4f1ea'] : [cc || '#fbf7ee'];
    L.grupo(Array.from({ length: n }, (_, i) => { const p = qpt(a, q, b, (i + 0.5) / n); return { p: circ(p[0], p[1], r, 12), c: tonos[i % tonos.length], w: G3 * 0.6 }; }));
  }
  if (comp.has('panuelo_cuello')) L.forma(rpoly([[...m(cx - T.nw * 1.5, T.yTop - 2), 4], [...m(cx + T.nw * 1.5, T.yTop - 2), 4], [...m(cx + A.cabX * 0.1, T.yTop + 0.32 * tl), 5]]), cc || '#c0392b', A.G2);
  if (comp.has('bufanda')) {
    const q = m(cx, T.yTop + 4), bc = cc || c2;
    L.forma(pasa(M, rpoly([[cx - T.nw * 1.1, T.yTop + 8, 4], [cx - T.nw * 0.2, T.yTop + 8, 4], [cx - T.nw * 0.1, T.yTop + 0.5 * tl, 5], [cx - T.nw * 1.2, T.yTop + 0.5 * tl, 5]])), bc, A.G2);
    L.forma(ovo(q[0], q[1], T.nw * 1.5, 0.03 * H, S.inc), bc, A.G2);
  }
}
function pajarita(L, A, q, k = 1) {
  const w = 26 * k, h = 15 * k, c = A.cComp || '#c0392b';
  L.grupo([{ p: [[q[0], q[1]], [q[0] - w, q[1] - h], [q[0] - w, q[1] + h]], c, w: A.G3 * 0.75 }, { p: [[q[0], q[1]], [q[0] + w, q[1] - h], [q[0] + w, q[1] + h]], c, w: A.G3 * 0.75 }]);
  L.forma(circ(q[0], q[1], 6 * k, 10), c, A.G3 * 0.6);
}
/**
 * Alas a la espalda (de plumas o de murciélago), detrás del cuerpo. `en(x, y)` lleva al lienzo; (x0, y0) es el centro de la espalda,
 * w lo que mide medio cuerpo a esa altura y h la unidad de alto.
 */
function pintaAlas(L, A, en, x0, y0, w, h, murcielago, color) {
  const G = A.G * 0.9;
  for (const s of [-1, 1]) {
    const P = (u, v) => en(x0 + s * (0.3 * w + u * w), y0 + v * h);
    if (murcielago) L.forma([P(0, -0.1), P(0.9, -0.95), P(2.15, -0.6), ...qb(P(2.15, -0.6), P(1.75, -0.35), P(1.7, 0.12), 5), ...qb(P(1.7, 0.12), P(1.3, -0.02), P(1.1, 0.38), 5), ...qb(P(1.1, 0.38), P(0.7, 0.18), P(0.4, 0.55), 5), P(0, 0.4)], color, G);
    else L.forma(CR([P(0, -0.12), P(0.85, -0.98), P(1.9, -0.82), P(2.1, -0.4), P(1.72, -0.2), P(1.78, 0.14), P(1.36, 0.14), P(1.3, 0.44), P(0.92, 0.4), P(0.72, 0.62), P(0.3, 0.5), P(0, 0.4)], true, 5), color, G);
  }
}
/**
 * Lo que lleva puesto un monstruo: una prenda de la boca para abajo (recortada en el bulto, con escote por debajo de la boca y por encima
 * de los hombros) y sus complementos. `cuerpo`: el contorno del bulto ya en el lienzo.
 */
function pintaRopaMonstruo(L, A, S, cuerpo, atras) {
  const pr = A.prenda, a = A.a, b = A.b, G3 = A.G3, cc = A.cComp, comp = A.comp, x0 = A.F * 0.5;
  const en = (x, y) => S.enCab(x, y), K = (pts) => pts.map((p) => S.enCab(p[0], p[1]));
  const yCuello = A.escote ? A.escote.yC : Math.min(A.bocaY + Math.max(0.2 * b, 0.62 * A.bocaW), 0.62 * b), u = lim(a / 150, 1, 2.2);
  const banda = (y1, y2, color, caida = 0.03 * b) => L.plano(K([...qb([-a - 40, y1], [x0, y1 + caida], [a + 40, y1], 10), ...qb([a + 40, y2], [x0, y2 + caida], [-a - 40, y2], 10)]), color);
  if (pr) {
    const e = A.escote, linea = atras ? [[-a - 40, e.yL], [a + 40, e.yL]] : qb([-a - 40, e.yL], [x0, 2 * e.yC - e.yL], [a + 40, e.yL], 16);
    // el peto de un monstruo: pantalón hasta media barriga, pechera por debajo de la boca (algo más ancha que ella) y dos tirantes que suben por fuera de la cara
    const peto = pr.tipo === 'peto', bw = lim(A.bocaW * 1.1 + 0.08 * a, 0.3 * a, 0.66 * a), yP = Math.min(e.yC + 0.36 * b, 0.82 * b);
    const reg = K(!peto ? [...linea, [a + 40, b + 60], [-a - 40, b + 60]] : atras ? [[-a - 40, yP], [a + 40, yP], [a + 40, b + 60], [-a - 40, b + 60]]
      : [[-a - 40, yP], [x0 - bw - 0.05 * a, yP], [x0 - bw, e.yC + 0.03 * b], [x0 + bw, e.yC + 0.03 * b], [x0 + bw + 0.05 * a, yP], [a + 40, yP], [a + 40, b + 60], [-a - 40, b + 60]]);
    L.dentro(cuerpo, () => {
      L.forma(reg, pr.c, G3 * 1.1);
      const yH = A.cabY + (atras ? e.yL : e.yC - 0.1 * b), tl = Math.max(60, A.cabY + b - yH), m = (x, y) => S.enCab(x - CX, y - A.cabY);   // del lienzo en reposo al bulto con su gesto
      if (pr.patron !== 'liso' && pr.patron !== 'botones' && (!atras || !SOLO_DELANTE.has(pr.patron)))
        L.dentro(reg, () => pintaPatron(L, pr.patron, { m, x0: CX + x0, yH, yPecho: yH + 0.3 * tl, yBajo: A.cabY + b, tl, tl0: tl, pw: 0.8 * a, W: a + 40, c: pr.c, c2: pr.c2, G3, sem: A.semillaN, atras }));
      if (peto) for (const s of [-1, 1]) {   // por detrás, los tirantes se cruzan
        const xb = atras ? s * 0.3 * a : x0 + s * (bw - 0.06 * a), yb = atras ? yP + 0.02 * b : e.yC + 0.08 * b, w = 0.06 * a + 9;
        L.forma(K(tuboLinea([[xb, yb], [xb + s * 0.34 * a * (atras ? -1.6 : 1), yb - 1.3 * b]], [w, w])), pr.c, G3);
        if (!atras) L.plano(K(circ(xb, yb + 0.02 * b, 5 * u, 10)), ORO);
      }
      const t = pr.tipo, liso = pr.patron === 'liso' || pr.patron === 'botones';
      if (t === 'jersey') banda(0.84 * b, b + 60, pr.c2);
      else if (t === 'armadura') banda(Math.min(e.yC + 0.2 * b, 0.7 * b), Math.min(e.yC + 0.28 * b, 0.78 * b), oscuro(pr.c, 0.78));
      else if (t === 'kimono') banda(Math.min(e.yC + 0.14 * b, 0.62 * b), Math.min(e.yC + 0.3 * b, 0.78 * b), pr.c2);
      if (atras) return;
      const abre = t === 'camisa' || t === 'polo' || t === 'bata' || t === 'abrigo' || t === 'chaqueta' || t === 'chaleco' || t === 'traje' || t === 'mono';
      if (abre) {   // el cierre por delante y las dos palas del cuello
        const pala = t === 'traje' || t === 'bata' ? CAMISA : luz(pr.c) > 200 ? pr.c2 : mezclaColor(pr.c, '#ffffff', 0.28), dx = Math.min(0.22 * a, 70 * u), yl = e.yC - (e.yC - e.yL) * Math.pow(dx / (a + 40), 2);
        L.trazo(K([[x0, e.yC], [x0, b + 40]]), [G3 * 0.6, G3 * 0.6]);
        for (const s of [-1, 1]) L.forma(K([[x0, e.yC + 0.012 * b], [x0 + s * dx, yl - 0.012 * b], [x0 + s * dx * 0.62, e.yC + Math.min(0.13 * b, 46 * u)]]), pala, G3 * 0.8);
        if (t === 'traje' && !comp.has('pajarita') && !comp.has('corbata')) { const k = 7 * u; L.forma(K(rpoly([[x0 - k, e.yC + 0.01 * b, 2], [x0 + k, e.yC + 0.01 * b, 2], [x0 + 2 * k, e.yC + 0.3 * b, 2], [x0, e.yC + 0.4 * b, 1], [x0 - 2 * k, e.yC + 0.3 * b, 2]])), pr.c2 === CREMA ? '#c0392b' : pr.c2, G3 * 0.8); }
      }
      if (pr.patron === 'botones' || (liso && (t === 'camisa' || t === 'bata' || t === 'abrigo' || t === 'chaleco' || t === 'mono'))) for (let i = 0; i < 3; i++) { const y = e.yC + (0.14 + 0.16 * i) * b; if (y < 0.9 * b) L.plano(K(circ(x0 + 9 * u, y, 6 * u, 10)), luz(pr.c) > 150 ? A.tinta : HUESO); }
      if (t === 'sudadera') { const y = Math.min(e.yC + 0.14 * b, 0.56 * b); L.forma(K(rpoly([[x0 - 0.26 * a, y, 8], [x0 + 0.26 * a, y, 8], [x0 + 0.34 * a, y + 0.2 * b, 6], [x0 - 0.34 * a, y + 0.2 * b, 6]])), oscuro(pr.c, 0.88), G3 * 0.8); }
      else if (t === 'armadura') { const y = e.yC + 0.1 * b, d = 13 * u; L.forma(K([[x0, y - d], [x0 + 0.8 * d, y], [x0, y + d], [x0 - 0.8 * d, y]]), pr.c2, G3 * 0.7); }
      else if (t === 'poncho') for (const k of [0.12, 0.3]) L.plano(K([[-a - 40, e.yC + (k - 0.2) * b], [x0, e.yC + (k + 0.16) * b], [a + 40, e.yC + (k - 0.2) * b], [a + 40, e.yC + (k - 0.12) * b], [x0, e.yC + (k + 0.24) * b], [-a - 40, e.yC + (k - 0.12) * b]]), k < 0.2 ? pr.c2 : mezclaColor(pr.c, pr.c2, 0.5));
    });
  }
  if (atras) return;
  if (comp.has('tirantes')) L.dentro(cuerpo, () => {   // por fuera de la boca y de los ojos
    const bw = lim(A.bocaW * 1.1 + 0.1 * a, 0.36 * a, 0.7 * a), w = 0.06 * a + 8;
    for (const s of [-1, 1]) L.forma(K(tuboLinea([[x0 + s * (bw + 0.16 * a), yCuello - 1.3 * b], [x0 + s * bw, yCuello], [x0 + s * (bw - 0.04 * a), b + 40]], [w, w])), cc || '#c0392b', G3 * 0.8);
  });
  if (comp.has('banda')) L.dentro(cuerpo, () => L.forma(K(tuboLinea([[a + 30, yCuello - 0.42 * b], [-a - 30, 0.66 * b]], [0.2 * b, 0.22 * b])), cc || '#c0392b', G3));
  if (comp.has('delantal')) L.dentro(cuerpo, () => L.forma(K(rpoly([[x0 - 0.42 * a, yCuello + 0.03 * b, 8], [x0 + 0.42 * a, yCuello + 0.03 * b, 8], [x0 + 0.52 * a, b + 30, 0], [x0 - 0.52 * a, b + 30, 0]])), CAMISA, A.G2));
  if (comp.has('cinturon')) {
    const y = Math.max(0.62 * b, yCuello + 0.16 * b), h = 0.075 * b;
    L.dentro(cuerpo, () => banda(y, y + h, CUERO));
    const q = en(x0, y + h / 2 + 0.03 * b), d = 13 * u; L.forma(rpoly([[q[0] - d, q[1] - d, 3], [q[0] + d, q[1] - d, 3], [q[0] + d, q[1] + d, 3], [q[0] - d, q[1] + d, 3]]), ORO, G3 * 0.7);
  }
  if (comp.has('bufanda')) {
    const bc = cc || '#c0392b', y = yCuello - 0.05 * b;
    L.dentro(cuerpo, () => { L.forma(K(rpoly([[x0 - 0.3 * a, y + 0.06 * b, 4], [x0 - 0.1 * a, y + 0.06 * b, 4], [x0 - 0.08 * a, y + 0.42 * b, 6], [x0 - 0.32 * a, y + 0.42 * b, 6]])), bc, A.G2); L.forma(K([...qb([-a - 40, y - 0.02 * b], [x0, y + 0.02 * b], [a + 40, y - 0.02 * b], 10), ...qb([a + 40, y + 0.11 * b], [x0, y + 0.15 * b], [-a - 40, y + 0.11 * b], 10)]), bc, A.G2); });
  }
  if (comp.has('insignia')) { const q = en(x0 + 0.42 * a, yCuello + 0.14 * b); L.forma(estrella(q[0], q[1], 20 * u, 5), ORO, G3 * 0.7); }
  if (comp.has('medalla')) {
    const q = en(x0 - 0.38 * a, yCuello + 0.1 * b), d = 9 * u;
    L.forma([[q[0] - d, q[1] - 1.8 * d], [q[0] + d, q[1] - 1.8 * d], [q[0] + d, q[1] + 0.7 * d], [q[0], q[1] + 1.3 * d], [q[0] - d, q[1] + 0.7 * d]], cc || '#3d5a9d', G3 * 0.6);
    L.forma(circ(q[0], q[1] + 2.3 * d, 1.35 * d, 14), ORO, G3 * 0.7);
  }
  if (comp.has('perlas') || comp.has('guirnalda')) {
    const gu = comp.has('guirnalda'), n = gu ? 9 : 9, r = (gu ? 13 : 7.5) * u, p0 = [x0 - 0.5 * a, yCuello - 0.16 * b], p1 = [x0 + 0.5 * a, yCuello - 0.16 * b], pc = [x0, yCuello + (gu ? 0.34 : 0.2) * b];
    const tonos = gu ? [cc || '#e58fb1', '#f4d35e', '#f4f1ea'] : [cc || '#fbf7ee'];
    L.grupo(Array.from({ length: n }, (_, i) => { const p = qpt(p0, pc, p1, (i + 0.5) / n), q = en(p[0], p[1]); return { p: circ(q[0], q[1], r, 12), c: tonos[i % tonos.length], w: G3 * 0.6 }; }));
  }
  if (comp.has('pajarita')) pajarita(L, A, en(x0, yCuello - 0.02 * b), u * 1.15);
  else if (comp.has('corbata')) { const k = 7 * u; L.forma(K(rpoly([[x0 - k, yCuello - 0.04 * b, 2], [x0 + k, yCuello - 0.04 * b, 2], [x0 + 2 * k, yCuello + 0.3 * b, 2], [x0, yCuello + 0.4 * b, 1], [x0 - 2 * k, yCuello + 0.3 * b, 2]])), cc || '#c0392b', G3 * 0.8); }
}
/**
 * Lo que va en los ojos: gafas, gafas de sol, de buceo, monóculo, parche y antifaz, en humanos y monstruos. Se llama dos veces: 'antes'
 * de pintar los ojos (cristales, parche, antifaz) y 'despues' (lo que los tapa: cristales oscuros, el aro del monóculo).
 */
function pintaGafas(L, A, Kf, K, fase) {
  const g = A.gafas; if (!g) return;
  const mon = A.tipo === 'monstruo', G3 = A.G3, t = g.tipo, n = Math.min(2, A.ojos.length), lj = A.ojos[0], cc = A.ojos[n - 1], or = A.oreja;
  const rad = (o) => (g.r ? (o === lj && n > 1 ? g.r * 0.9 : g.r) : Math.max(o.rx, o.ry) * 1.26 + G3), osc = g.c || '#26232b';
  if (t === 'parche') {
    if (fase !== 'antes') return;
    const o = lj, rx = o.rx * 1.12 + 4, ry = o.ry * 1.05 + 4;
    L.dentro(K(A.craneoP), () => L.plano(Kf(tuboLinea([[o.x - 3.2 * rx, o.y - 2.1 * ry], [o.x + 2.2 * rx, o.y + 1.3 * ry]], [G3 * 1.5, G3 * 1.5])), osc));   // la cinta
    L.forma(Kf(ovo(o.x, o.y, rx, ry, 0.1, 0.12, 2.3, 22)), osc, G3);
    return;
  }
  if (t === 'antifaz') {
    if (fase !== 'antes') return;
    let y0 = Infinity, y1 = -Infinity, x1 = -Infinity, x0 = Infinity;
    for (let i = 0; i < n; i++) { const o = A.ojos[i]; y0 = Math.min(y0, o.y - o.ry * 1.3); y1 = Math.max(y1, o.y + o.ry * 1.22); x1 = Math.max(x1, o.x + o.rx); x0 = Math.min(x0, o.x - o.rx); }
    const xi = or ? Math.max(or.x + or.rx * 1.25, x0 - 0.5 * (x1 - x0)) : x0 - 0.45 * (x1 - x0) - 20, xd = x1 + 0.4 * (x1 - x0) + 40, r = 0.35 * (y1 - y0);
    L.dentro(K(A.craneoP), () => {
      if (or) L.plano(Kf(tuboLinea([[xi + 4, (y0 + y1) / 2], [-1.3 * A.a, (y0 + y1) / 2 - 0.06 * A.b]], [G3 * 1.4, G3 * 1.4])), osc);
      L.forma(Kf(rpoly([[xi, y0, r], [xd, y0, r], [xd, y1, r], [xi, y1, r]])), osc, G3);
    });
    return;
  }
  if (t === 'monoculo') {
    if (fase !== 'despues') return;
    const o = cc, r = Math.max(o.rx, o.ry) * 1.14 + G3, aro = Kf(circ(o.x, o.y, r, 26));
    L.plano(aro, 'rgba(225,242,255,0.14)'); L.aro(aro, G3 * 2.4); L.aro(aro, G3 * 0.9, ORO);
    L.trazo(Kf([[o.x - 0.5 * r, o.y + 0.9 * r], [o.x - 0.95 * r, o.y + 2.1 * r], [o.x - 0.6 * r, o.y + 3.1 * r]]), [G3 * 0.5, G3 * 0.5, G3 * 0.4], '#8a6d1f');
    return;
  }
  // gafas con cristales (redondas, cuadradas, de sol, de buceo)
  const sol = t === 'sol', cuad = t === 'cuadradas' || sol, buceo = t === 'buceo';
  if ((sol ? 'despues' : 'antes') !== fase) return;
  const lente = (o, q) => (cuad ? rpoly([[o.x - q, o.y - q * 0.82, q * 0.3], [o.x + q, o.y - q * 0.82, q * 0.3], [o.x + q, o.y + q * 0.82, q * 0.3], [o.x - q, o.y + q * 0.82, q * 0.3]]) : circ(o.x, o.y, q, 24));
  const cristal = sol ? '#22252b' : buceo ? '#cfeeff' : '#f3fbff', rc = rad(cc), rl = rad(lj);
  if (or && !mon) L.trazo(Kf([[cc.x - rc, cc.y - 0.1 * rc], [or.x + or.rx * 0.3, or.y - or.ry * 0.6]]), buceo ? [G3 * 2.2, G3 * 2.2] : [G3, G3 * 0.8], buceo ? g.c || '#e07a3f' : undefined);   // la patilla (o la goma)
  if (buceo) {   // una sola máscara para los dos ojos
    const xa = Math.min(cc.x - rc, lj.x - rl), xb = Math.max(cc.x + rc, lj.x + rl), ya = Math.min(cc.y - rc, lj.y - rl), yb = Math.max(cc.y + rc, lj.y + rl), r = 0.45 * rc;
    L.forma(Kf(rpoly([[xa - 5, ya - 3, r], [xb + 5, ya - 3, r], [xb + 5, yb + 3, r], [xa - 5, yb + 3, r]])), cristal, G3 * 1.7, g.c || '#e07a3f');
    return;
  }
  if (n > 1) L.forma(Kf(lente(lj, rl)), cristal, G3 * 1.2);
  L.forma(Kf(lente(cc, rc)), cristal, G3 * 1.2);
  if (n > 1) L.trazo(Kf([[cc.x + rc, cc.y], [lj.x - rl, lj.y]]), [G3, G3]);
  if (sol) for (const o of n > 1 ? [lj, cc] : [cc]) { const q = rad(o); L.trazo(Kf([[o.x - 0.5 * q, o.y + 0.1 * q], [o.x - 0.05 * q, o.y - 0.45 * q]]), [G3 * 0.5, G3 * 0.5], 'rgba(255,255,255,0.55)'); }
}
/** estrella de n puntas */
function estrella(x, y, r, n = 5, k = 0.46, giro = -Math.PI / 2) { const o = []; for (let i = 0; i < n * 2; i++) { const a = giro + (i * Math.PI) / n, q = i % 2 ? r * k : r; o.push([x + q * Math.cos(a), y + q * Math.sin(a)]); } return o; }

// ---------------------------------------------------------------------------------------------------------------------
// Cara: ojos (con párpados), cejas, boca (gestos y visemas), nariz, bigote. La comparten humanos y monstruos.
// Todo en el marco de la cabeza; Kf lo lleva al lienzo (con el pequeño corrimiento de la mirada).
// ---------------------------------------------------------------------------------------------------------------------
const qpt = (p0, c, p1, t) => { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]; };

function pintaOjos(L, A, S, E, X, Kf) {
  const G3 = A.G3, parp = E.parpadeo, gx = E.camara ? 0 : lim(E.mx + (X.mira ? X.mira[0] : 0), -1, 1), gy = E.camara ? 0 : lim(E.my + (X.mira ? X.mira[1] : 0), -1, 1);   // `cara: 'camara'`: las pupilas al centro aunque la expresión (sospecha, vergüenza…) traiga su mirada
  const parche = !!A.gafas && A.gafas.tipo === 'parche' && A.ojos.length > 1;   // el parche va en el ojo lejano: ese no se pinta
  for (const o of A.ojos) {
    if (parche && o.lejano) continue;
    const punto = A.ojoPunto, ab = X.ab * (1 + 0.1 * E.enfasis), rx = o.rx * ab, ry = o.ry * ab, x = o.x, y = o.y, sg = o.lejano ? -1 : 1;
    const rg = punto ? Math.max(rx * 2.2, A.cejas ? A.cejas.rv * 0.7 : rx * 2.2) : rx;                  // tamaño de los signos (arcos, aspas)
    const signo = X.ojo === 'guino' ? (o.lejano ? 'feliz' : null) : X.ojo;
    const w = [G3 * 0.55, G3 * 1.1, G3 * 1.1, G3 * 0.55];
    if (signo === 'feliz') { L.trazo(Kf(qb([x - 0.78 * rg, y + 0.2 * rg], [x, y - 0.85 * rg], [x + 0.78 * rg, y + 0.2 * rg], 8)), w); continue; }
    if (signo === 'dormido') { L.trazo(Kf(qb([x - 0.78 * rg, y - 0.05 * rg], [x, y + 0.7 * rg], [x + 0.78 * rg, y - 0.05 * rg], 8)), w); continue; }
    if (signo === 'prieto') {
      for (const q of [-1, 1]) L.trazo(Kf([[x - sg * 0.62 * rg, y + q * 0.48 * rg], [x + sg * 0.5 * rg, y]]), [G3 * 0.6, G3 * 1.1]);
      continue;
    }
    if (signo === 'aspa') {   // fuera de combate: una X por ojo
      for (const q of [-1, 1]) L.trazo(Kf([[x - 0.6 * rg, y - q * 0.6 * rg], [x + 0.6 * rg, y + q * 0.6 * rg]]), [G3 * 0.8, G3 * 1.1, G3 * 0.8]);
      continue;
    }
    const P = ovo(x, y, rx, ry, o.rot, o.k, o.n, 30);
    if (signo === 'espiral') {
      if (!punto) L.forma(Kf(P), BLANCO, G3);
      const esp = [], re = punto ? rg * 0.8 : rx * 0.72, g0 = E.t * 4 * sg;
      for (let i = 0; i <= 26; i++) { const q = (i / 26) * 3.1 * Math.PI, r = (re * i) / 26; esp.push([x + r * Math.cos(q + g0), y + r * Math.sin(q + g0)]); }
      L.trazo(Kf(esp), [G3 * 0.75, G3 * 0.75]); continue;
    }
    const ps = Math.max(X.ps, parp >= 0.75 ? 1 : parp * 0.9), pi = X.pi;
    if (punto) {   // ojo de punto: un disco de tinta; el párpado lo corta
      if (ps >= 0.98) { L.trazo(Kf([[x - rx * 1.5, y], [x + rx * 1.5, y]]), [G3 * 0.9, G3 * 0.9]); continue; }
      let D = circ(x, y, rx, 16);
      if (ps > 0.02) { const yl = y - ry + 2 * ry * ps, m = Math.tan(X.pa * RAD) * sg; D = corta(D, (q) => q[1] - yl - m * (q[0] - x)); }
      if (D.length > 2) L.plano(Kf(D), A.tinta);
      continue;
    }
    if (ps >= 0.98) {   // parpadeo: el ojo sigue ahí, con el párpado echado
      L.forma(Kf(P), A.parpado, G3);
      L.trazo(Kf(qb([x - 0.82 * rx, y + 0.22 * ry], [x, y + 0.62 * ry], [x + 0.82 * rx, y + 0.22 * ry], 8)), [G3 * 0.4, G3 * 0.85, G3 * 0.4]);
      continue;
    }
    let V = P;
    if (ps > 0.02 || pi > 0.02) {
      L.forma(Kf(P), A.parpado, G3);
      if (ps > 0.02) { const yl = y - ry + 2 * ry * ps, m = Math.tan(X.pa * RAD) * sg; V = corta(V, (q) => q[1] - yl - m * (q[0] - x)); }
      if (pi > 0.02) { const yb = y + ry - 1.8 * ry * pi; V = corta(V, (q) => yb - q[1]); }
      if (V.length < 3) continue;
      L.forma(Kf(V), BLANCO, G3 * 0.85);
    } else L.forma(Kf(P), BLANCO, G3);
    const rp = Math.min(o.pup * rx * X.pu, 0.8 * Math.min(rx, ry));
    // al ojo lejano lo tapa en parte el cercano: su pupila se centra en lo que se ve de él (si no, los dos ojos miran a sitios distintos)
    const tapa = o.lejano ? Math.max(0, A.ojos[1].x + A.ojos[1].rx * ab - (x - rx)) : 0;
    const px = x + tapa * 0.5 + lim(0.18 + 0.62 * gx, -0.85, 0.85) * (rx - tapa * 0.5 - rp) * 0.92, py = y + lim(0.62 * gy, -0.8, 0.8) * (ry - rp) * 0.92;
    L.dentro(Kf(V), () => {
      L.plano(Kf(o.rendija ? ovo(px, py, rp * 0.36, rp * 1.25, 0, 0, 2, 14) : circ(px, py, rp, 18)), A.tinta);
      if (X.brillo) L.plano(Kf(estrella(px - 0.12 * rp, py - 0.12 * rp, rp * 0.62, 4, 0.32)), BLANCO);
    });
  }
  if (X.lagrimas) for (const o of A.ojos) for (let i = 0; i < 2; i++) {
    if (parche && o.lejano) continue;
    const u = (E.t * 1.3 + i * 0.5 + (o.lejano ? 0.25 : 0)) % 1, x = o.x + (o.lejano ? 0.5 : -0.5) * o.rx, y = o.y + o.ry * 0.5 + u * 0.55 * A.b, r = 7 + 0.05 * o.rx;
    L.forma(Kf(rpoly([[x, y - 2.1 * r, 0], [x + r, y, r], [x, y + r, r], [x - r, y, r]])), LAGRIMA, G3 * 0.55);
  }
  if (X.sudor) {
    const x = -0.78 * A.a, y = -0.5 * A.b + 6 * Math.sin(E.t * 5), r = 9 + 0.03 * A.a;
    L.forma(Kf(rpoly([[x, y - 2.3 * r, 0], [x + r, y, r], [x, y + r, r], [x - r, y, r]])), LAGRIMA, G3 * 0.55);
  }
}

function pintaCejas(L, A, E, X, Kf) {
  const cj = A.cejas; if (!cj) return;
  const gaf = !!A.lentes, pt = A.ojoPunto && !gaf, C = A.craneo, g = pt ? Math.min(cj.g, cj.rv * 0.5) : cj.g;
  for (const o of A.ojos) {
    const ab = X.ab * (1 + 0.1 * E.enfasis), sg = o.lejano ? -1 : 1, rx = gaf ? cj.rv : pt ? cj.rv * 0.66 : o.rx * ab, ry = gaf ? cj.rv : pt ? cj.rv * 0.5 : o.ry * ab;
    const sube = (X.cy + 0.32 * E.enfasis + (o.lejano ? 0.5 : -0.5) * X.cd) * ry * 0.9 - X.ps * ry * 0.35;
    const xc = o.x + sg * 0.06 * rx, half = cj.largo * rx * (o.lejano ? 0.9 : 1) * (gaf ? 0.72 : 1);
    let yc = o.y - ry - cj.hueco * ry - g / 2 - sube;
    if (C) {   // la ceja no se sale de la cabeza por arriba: si no cabe, baja y pisa el ojo
      const u = Math.min(0.97, Math.abs(xc) / C.a), tope = -C.b * Math.pow(1 - Math.pow(u, C.nSup), 1 / C.nSup) + g * 0.5 + A.G * 0.6 + cj.arco * half;
      if (yc < tope) yc = tope;
    }
    const th = (cj.base + X.ca) * RAD, dx = sg * half * Math.cos(th), dy = half * Math.sin(th);
    const dentro = [xc + dx, yc + dy], fuera = [xc - dx, yc - dy], medio = [xc, yc - cj.arco * half];
    L.trazo(Kf([fuera, [mix(fuera[0], medio[0], 0.55), mix(fuera[1], medio[1], 0.8)], medio, [mix(medio[0], dentro[0], 0.5), mix(medio[1], dentro[1], 0.35)], dentro]), [g * 0.3, g * 0.85, g, g * 0.9, g * 0.55], cj.color);
  }
}

/** colorete: dos manchas planas bajo los ojos (vergüenza) */
function pintaRubor(L, A, X, Kf) {
  if (!X.rubor) return;
  const c = mezclaColor(A.piel, '#e8506e', 0.42);
  for (const o of A.ojos) L.plano(Kf(ovo(o.x - 0.1 * o.rx, o.y + (A.ojoPunto ? 0.2 * A.b : 1.3 * o.ry), Math.max(0.8 * o.rx, 0.13 * A.a), 0.075 * A.b, 0, 0, 2, 16)), c);
}

/** nariz de perfil abierto: relleno de piel que tapa lo de debajo y un trazo que se afina en los extremos */
function pintaNariz(L, A, Kf) {
  if (A.dibujo === 'simple') return;   // el monigote va sin nariz
  const n = A.nariz; if (!n) return;
  if (n.tipo === 'animal') {   // la trufa: un triángulo redondeado oscuro con su brillo
    const s = n.s; L.forma(Kf(rpoly([[n.x - 0.62 * s, n.y - 0.3 * s, 0.24 * s], [n.x + 0.62 * s, n.y - 0.3 * s, 0.24 * s], [n.x, n.y + 0.46 * s, 0.2 * s]])), A.animal.tipo === 'conejo' || A.animal.tipo === 'gato' ? '#e58a96' : '#2a2326', A.G3 * 0.5);
    L.plano(Kf(ovo(n.x - 0.2 * s, n.y - 0.14 * s, 0.16 * s, 0.09 * s, -0.3, 0, 2, 10)), 'rgba(255,255,255,0.5)'); return;
  }
  if (n.tipo === 'hocico') { for (const s of [-1, 1]) L.plano(Kf(ovo(n.x + s * n.s * 0.62, n.y, n.s * 0.26, n.s * 0.38, s * 0.3, 0, 2, 12)), oscuro(A.piel, 0.45)); return; }
  const pf = CR(NARIZ[n.tipo].p.map((q) => [n.x + q[0] * n.s, n.y + q[1] * n.s]), false, 5), G = A.G3 * 1.08;
  L.plano(Kf(pf), A.piel);
  L.trazo(Kf(pf.filter((q, i) => i % 2 === 0 || i === pf.length - 1)), [G * 0.15, G * 0.75, G, G, G, G * 0.9, G * 0.6, G * 0.15]);
}

function pintaBigote(L, A, Kf, E, X) {
  if (!A.bigote) return;
  // EL BIGOTE SE MUEVE CON LA BOCA (el dueño, 13-12-2026): al abrirla sube y se ensancha un poco con el labio, y con la sonrisa o la pena
  // sube o cae con las comisuras. Va a saltos, como la boca.
  const vis = E && E.boca > 0.02 ? (VIS[E.visema] || { d: E.boca, w: 0.92 }) : null, abre = vis ? vis.d * (E.visema ? 0.62 + 0.38 * E.boca : 1) : X ? X.bo * 0.6 : 0;
  const curva = X ? (vis ? 0 : X.bc) : 0, ancho = 1 + 0.07 * abre + (vis ? 0.1 * ((vis.w || 0.92) - 0.92) : 0);
  const w = Math.max(A.bocaW * 1.05, 0.2 * A.a) * ancho, h = 0.11 * A.b, x = A.bocaX + 0.03 * A.a, y = A.bocaY - h * 0.35 - abre * h * 0.55 - curva * h * 0.12, c = A.cBarba, G = A.G3;
  const en = (pts) => Kf(pts.map((q) => [x + q[0] * (q[0] > 0 ? 0.86 : 1), y + q[1], q[2]]));
  if (A.bigote === 'manillar') {
    const lado = (s) => tubo([[x, y], [x + s * w * 0.62 * (s > 0 ? 0.86 : 1), y + h * 0.3], [x + s * w * 1.25 * (s > 0 ? 0.86 : 1), y - h * 0.6]], [h * 1.05, h * 0.85, 3]);
    L.grupo([{ p: Kf(lado(-1)), c, w: G }, { p: Kf(lado(1)), c, w: G }]);
  } else if (A.bigote === 'morsa') L.forma(rpoly(en([[-w * 1.1, h * 1.5, h * 0.6], [-w * 0.92, -h * 0.6, h * 0.5], [0, -h * 0.95, 0], [w * 0.92, -h * 0.6, h * 0.5], [w * 1.1, h * 1.5, h * 0.6], [w * 0.45, h * 0.65, h * 0.3], [0, h * 0.8, 0], [-w * 0.45, h * 0.65, h * 0.3]])), c, G);
  else L.forma(rpoly(en([[-w, -h * 0.15, h * 0.5], [-w * 0.62, -h, h * 0.45], [w * 0.62, -h, h * 0.45], [w, -h * 0.15, h * 0.5], [w * 0.92, h * 0.55, h * 0.4], [-w * 0.92, h * 0.55, h * 0.4]])), c, G);
}

/** la boca: un gesto (línea, abierta, «o», dientes, onda) o, si habla, la forma de su visema */
function pintaBoca(L, A, S, E, X, Kf) {
  const G3 = A.G3, mon = A.tipo === 'monstruo';
  // MASTICAR (el dueño, 13-12-2026: «que no se vea como que solo meten las manos en la boca»): con la boca cerrada, la boca se encoge, baja y
  // se va a un lado y al otro, y en el carrillo de ese lado asoma el bulto del bocado. `mastica`: -1..1 (el lado y cuánto), lo pone reparto.js.
  const mas = E.boca > 0.02 ? 0 : E.mastica || 0, am = Math.abs(mas), by = A.bocaY + am * 0.045 * A.b, bx = A.bocaX + mas * 0.08 * A.a;
  let hw = A.bocaW * X.bw * (1 - 0.3 * am), bc = X.bc, bo = X.bo, dt = X.dt, db = X.db, lg = X.lg, forma = X.bf, lenguaAlta = false;
  if (am > 0.01) { forma = 'linea'; bc = 0.12 + 0.2 * am; bo = 0; }
  if (E.boca > 0.02) {   // habla
    const v = VIS[E.visema] || { w: 0.92, d: E.boca, dt: 1, lg: E.boca > 0.6 ? 1 : 0 }, amp = E.visema ? 0.62 + 0.38 * E.boca : 1;
    bc = X.habla === 'f' ? 0.6 : X.habla === 't' ? -0.5 : X.habla === 'e' ? -0.3 : 0.15;
    hw = A.bocaW * v.w * (X.habla === 'f' ? 1.1 : 1) * (1 + 0.12 * E.enfasis); bo = v.d * amp * 0.85 * (1 + 0.35 * E.enfasis); dt = v.dt || 0; db = v.db || 0; lg = v.lg || 0; lenguaAlta = E.visema === 'L';
    forma = bo < 0.06 ? 'linea' : v.o ? 'o' : 'abierta';
  }
  if (X.sd) dt = db = 0;   // el grito, el pánico y el llanto: sin dientes, ni callado ni hablando (ver «LOS DIENTES», arriba)
  // UN MONSTRUO TIENE DIENTES O NO LOS TIENE (el dueño, 09-12-2026: «al hablar les aparecen y desaparecen los dientes. O tienen dientes o no»):
  // los suyos (colmillos, sierra, cuadrados, el diente suelto) se le ven SIEMPRE, los mismos y del mismo tamaño, con la boca cerrada, hablando y
  // gritando; y el que no tiene no enseña ninguno: ni la fila de arriba al hablar ni la boca de dientes apretados (que se le queda en una onda).
  // (11-12-2026: tampoco el que tiene dientes lleva esa boca: le ponía una fila entera de dientes de persona en vez de los suyos)
  if (mon && forma === 'dientes') forma = 'onda';
  // no se sale de la cara: se corre un poco hacia dentro y, si aún no cabe, se estrecha
  const margen = A.G * 0.5 + 8, hw0 = hw, cerrada = forma === 'linea' || forma === 'onda', maxD = Math.max(8, A.b - by - A.G - 6), w4 = [G3 * 0.5, G3, G3, G3 * 0.5];
  let xl = bordeIzq(A.craneoP, by, -A.a) + margen - S.fx, xr = bordeDer(A.craneoP, by, A.a) - margen - S.fx;
  let x0, x1, xm, yc, pN, pF, ctrl, P, cTop, cBot, D, redonda = null;
  if (am > 0.3) {   // el carrillo lleno, del lado hacia el que va la boca
    const sg = mas > 0 ? 1 : -1, cx = bx + sg * (hw * 1.35 + 0.05 * A.a);
    if (cx > xl - margen * 0.4 && cx < xr + margen * 0.4) L.trazo(Kf([[cx, by - 0.07 * A.b], [cx + sg * 0.035 * A.a, by], [cx, by + 0.07 * A.b]]), [G3 * 0.35, G3 * 0.7, G3 * 0.35]);
  }
  const traza = () => {   // la boca entre xl y xr: sus comisuras y, si va abierta, su contorno
    x0 = bx - hw0; x1 = bx + hw0 * 0.82;
    if (x1 > xr) { const d = x1 - xr; x1 = xr; x0 = Math.max(x0 - d * 0.5, xl); }
    if (x0 < xl) x0 = xl;
    hw = (x1 - x0) / 1.82;
    xm = (x0 + x1) / 2 + 0.04 * hw; yc = by - bc * hw * 0.3;
    pN = [x0, yc + X.bs * hw * 0.1]; pF = [x1, yc - X.bs * hw * 0.3];
    P = cTop = cBot = null;
    if (cerrada) { ctrl = [xm, by + bc * hw * 0.58]; return; }
    if (forma === 'o') {
      D = Math.min(bo * hw * 1.7, maxD); const rx = Math.max(hw * 0.62, 7), ry = Math.max(D / 2, 6);
      P = ovo(xm, by + ry * 0.55, rx, ry, 0, 0, 2.2, 22); redonda = [rx, ry];
    } else {
      D = Math.min(Math.max(bo * hw * 1.22, 6), maxD);
      if (bc >= 0) { cTop = [xm, yc + 0.2 * D * bc]; cBot = [xm, yc + 2 * D]; } else { const k = Math.min(1, -bc * 1.2); cTop = [xm, yc - 0.9 * D * k]; cBot = [xm, yc + 1.1 * D + 0.9 * D * (1 - k)]; }
      P = [...qb(pN, cTop, pF, 10), ...qb(pF, cBot, pN, 12).slice(1, -1)];
    }
  };
  traza();
  const dientesM = mon ? A.dientes : null;
  // los dientes de un monstruo, colgados del labio de arriba (los colmillos, del de abajo, hacia arriba): arriba(u) y abajo(u) dan el punto del labio
  const dientesDeMonstruo = (arriba, abajo) => {
    const d = Math.max(12, 0.2 * A.bocaW), GD = G3 * 0.75;   // del tamaño de SU boca, no del de la boca de este instante: no laten al hablar
    const pua = (en, u, s, k = 1) => { const q = en(u); L.forma(Kf([[q[0] - d * 0.42 * k, q[1] - s * 2], [q[0] + d * 0.42 * k, q[1] - s * 2], [q[0], q[1] + s * d * k]]), HUESO, GD); };
    const taco = (en, u, k = 1) => { const q = en(u); L.forma(Kf(rpoly([[q[0] - d * 0.4 * k, q[1] - 2, 0], [q[0] + d * 0.4 * k, q[1] - 2, 0], [q[0] + d * 0.36 * k, q[1] + d * 0.8 * k, 3], [q[0] - d * 0.36 * k, q[1] + d * 0.8 * k, 3]])), HUESO, GD); };
    if (dientesM === 'colmillos') { pua(abajo, 0.22, -1, 1.25); pua(abajo, 0.8, -1, 1.1); }
    else if (dientesM === 'sierra') for (const u of [0.16, 0.33, 0.5, 0.67, 0.84]) pua(arriba, u, 1, 0.8);
    else if (dientesM === 'cuadrados') for (const u of [0.3, 0.5, 0.7]) taco(arriba, u);
    else taco(arriba, 0.56, 1.25);
  };
  if (cerrada) {
    if (A.labios && forma === 'linea') L.forma(Kf([...qb([x0 + hw * 0.28, pN[1]], [xm, yc - hw * 0.26], [x1 - hw * 0.24, pF[1]], 8), ...qb([x1 - hw * 0.24, pF[1]], [xm, ctrl[1] + hw * 0.5], [x0 + hw * 0.28, pN[1]], 8)]), '#c9525c', G3 * 0.55);
    if (forma === 'onda') { const pts = []; for (let i = 0; i <= 6; i++) pts.push([mix(x0, x1, i / 6), mix(pN[1], pF[1], i / 6) + (i % 2 ? -1 : 1) * 0.13 * hw * (i === 0 || i === 6 ? 0.3 : 1)]); L.trazo(Kf(pts), w4); }
    else {
      L.trazo(Kf(qb(pN, ctrl, pF, 10)), w4);
      if (bc > 0.6) { L.trazo(Kf([[x1 - 3, pF[1] - 10], [x1 + 4, pF[1] - 1], [x1, pF[1] + 7]]), [G3 * 0.3, G3 * 0.7, G3 * 0.3]); L.trazo(Kf([[x0 + 3, pN[1] - 10], [x0 - 4, pN[1] - 1], [x0, pN[1] + 7]]), [G3 * 0.3, G3 * 0.7, G3 * 0.3]); }
    }
    if (dientesM) { const en = (u) => qpt(pN, ctrl, pF, u); dientesDeMonstruo(en, en); }
  } else {
    const blanca = forma === 'dientes';
    L.forma(Kf(P), blanca ? DIENTES : BOCA_DENTRO, G3);
    L.dentro(Kf(P), () => {
      if (blanca) { L.trazo(Kf(qb([x0 + 4, (pN[1] + qpt(pF, cBot, pN, 0.5)[1]) / 2 - 0.1 * D], [xm, (qpt(pN, cTop, pF, 0.5)[1] + qpt(pF, cBot, pN, 0.5)[1]) / 2], [x1 - 4, (pF[1] + qpt(pF, cBot, pN, 0.5)[1]) / 2 - 0.1 * D], 8)), [G3 * 0.55, G3 * 0.55]); return; }
      const yBajo = cTop ? qpt(pF, cBot, pN, 0.5)[1] : by + D * 0.8, yAlto = cTop ? qpt(pN, cTop, pF, 0.5)[1] : by - D * 0.2;
      if (lg) L.plano(Kf(ovo(xm + 0.05 * hw, lenguaAlta ? mix(yAlto, yBajo, 0.45) : yBajo - 0.12 * (yBajo - yAlto), hw * 0.5, Math.max(6, 0.42 * (yBajo - yAlto)), 0, 0, 2, 16)), LENGUA);
      if (!cTop) return;
      const th = Math.max(6, 0.27 * (yBajo - yAlto));
      // Una boca abierta no lleva dientes alrededor (ver «LOS DIENTES», arriba). Los colmillos, la sierra o el diente suelto de un monstruo solo
      // asoman con la boca cerrada: abierta, se le ve la lengua y nada más. Y las dos filas a la vez, nunca: ni con la boca apenas abierta
      // (así iban la I y la S al hablar, y se veía una fila arriba y otra abajo; ahora llevan solo la de arriba). Juntas solo van en la boca
      // de dientes apretados ('dientes').
      if (mon) return;   // un monstruo no lleva la fila de dientes de una persona: lleva los suyos (abajo), o ninguno
      if (dt && db) return;
      if (dt) L.plano(Kf([...qb(pN, cTop, pF, 10), ...qb([pF[0], pF[1] + th], [cTop[0], cTop[1] + th], [pN[0], pN[1] + th], 10)]), DIENTES);
      if (db) L.plano(Kf([...qb(pF, cBot, pN, 10), ...qb([pN[0], pN[1] - th * 0.8], [cBot[0], cBot[1] - th * 1.6], [pF[0], pF[1] - th * 0.8], 10)]), DIENTES);
    });
    // los dientes del monstruo, con la boca abierta: los mismos que con la boca cerrada, encima de ella y sin recortar (así no cambian de tamaño
    // según lo que abra), colgados de sus labios
    if (dientesM && forma !== 'dientes') {
      if (redonda) { const cy = by + redonda[1] * 0.55, a = [xm - redonda[0], cy], b = [xm + redonda[0], cy]; dientesDeMonstruo((u) => qpt(a, [xm, cy - 2 * redonda[1]], b, u), (u) => qpt(a, [xm, cy + 2 * redonda[1]], b, u)); }
      else dientesDeMonstruo((u) => qpt(pN, cTop, pF, u), (u) => qpt(pN, cBot, pF, u));
    }
  }
  if (lg === 2) {   // lengua fuera
    const w = Math.max(9, 0.3 * hw), h = Math.max(16, 0.55 * hw), y = (pN[1] + pF[1]) / 2 + 2;
    L.forma(Kf(rpoly([[xm - w, y, 2], [xm + w, y, 2], [xm + w * 0.92, y + h, w * 0.9], [xm - w * 0.92, y + h, w * 0.9]])), LENGUA, G3 * 0.8);
  }
  // por dónde va la boca, ya en el lienzo: `P`, su contorno si va abierta; `zona`, lo que ocupa (abierta, o la franja de la línea con sus dientes)
  if (P) { const q = Kf(P); return { P: q, zona: q }; }
  const hb = G3 + (dientesM ? Math.max(12, 0.2 * A.bocaW) : 0) + (forma === 'onda' ? 0.13 * hw : 0), li = qb(pN, ctrl, pF, 10);
  return { P: null, zona: Kf([...li.map((p) => [p[0], p[1] - hb]), ...li.slice().reverse().map((p) => [p[0], p[1] + hb])]) };
}

// ---------------------------------------------------------------------------------------------------------------------
// Pelo, barba y sombreros (en el marco de la cabeza). El pelo es UNA masa: arriba y en el lado contrario al que mira;
// la frente queda descubierta hasta el borde (o tapada en la sien, en el pelo de mujer); flequillo solo si lo lleva.
// ---------------------------------------------------------------------------------------------------------------------
const CASQUETE = { corto: [0.03, 0.075, 0.07, 0.03, 162], tupe: [0.07, 0.11, 0.08, 0.03, 162], entradas: [0.02, 0.05, 0.06, 0.03, 162], rizado: [0.14, 0.3, 0.28, 0.14, 150], pincho: [0.04, 0.08, 0.07, 0.03, 164],
  melena: [0.04, 0.085, 0.09, 0.05, 150], largo: [0.04, 0.085, 0.09, 0.05, 150], coleta: [0.035, 0.075, 0.08, 0.04, 158], mono: [0.035, 0.075, 0.08, 0.04, 158], coletas: [0.035, 0.08, 0.085, 0.045, 156] };
function peloFormas(A) {
  const o = { detras: [], antes: [], encima: [], nuca: null };
  const P = A.pelo; if (!P || P.estilo === 'calvo') return o;
  const C = A.craneo, a = A.a, b = A.b, est = P.estilo, somb = !!A.sombrero, v = P.vol, mujer = P.sien === 'cubierta', Lg = P.largo;
  const sk = (t, k) => { const q = ptoCraneo(C, t * RAD); return [q[0] * k, q[1] * k]; };
  const suave = (x) => { x = lim(x); return x * x * (3 - 2 * x); };
  const tDe = (y) => 360 - Math.asin(Math.pow(lim(-y / b), C.nSup / 2)) / RAD;     // dónde corta el contorno (lado al que mira) la altura y
  const ery = A.oreja ? A.oreja.ry : 0.12 * b, yOr = A.oreja ? A.oreja.y : 0.05 * b, xT = P.xT, UV = (u, w) => [u * a, w * b];
  /** arco exterior, de t0 (lado al que mira) hacia atrás hasta t1, con el volumen de cada tramo: arranque, coronilla, nuca, final */
  const arco = (t0, t1, v0, vT, vB, v1, mod) => {
    const pts = [], uno = (t) => {
      const k = t >= 270 ? mix(vT, v0, suave((t - 270) / Math.max(1, t0 - 270))) : t >= 200 ? mix(vB, vT, suave((t - 200) / 70)) : mix(v1, vB, suave((t - t1) / Math.max(1, 200 - t1)));
      pts.push([...sk(t, 1 + k * v + (mod ? mod(t) : 0)), 0]);
    };
    for (let t = t0; t > t1 + 2; t -= 5) uno(t);
    uno(t1);
    return pts;
  };
  const casquete = (q) => {
    const frente = q.frente ?? P.yF, fleq = P.flequillo && !q.pico, yTip = Math.min(P.yTopOjos - 0.03 * b, -0.1 * b);
    const yIni = fleq ? yTip - 0.07 * b : mujer ? Math.min(-0.04 * b, A.ojosY) : frente, t0 = tDe(yIni);
    const ext = arco(t0, q.t1, q.v0, somb ? Math.min(q.vT, 0.045) : q.vT, q.vB, q.v1, somb ? null : q.mod);
    const inn = [[...sk(q.t1, 0.94), 3], [xT - 0.1 * a, yOr + 0.6 * ery, 6], [xT, yOr - 0.3 * ery, 5]];
    if (fleq) {   // flequillo: mechones grandes que caen hacia el lado al que mira, hasta justo encima de los ojos
      const xA = xT + 0.02 * a, xB = bordeDer(A.craneoP, yTip, a), n = 3, dx = (xB - xA) / n;
      inn.push([xA, yTip - 0.1 * b, 4]);
      for (let i = 0; i < n; i++) { inn.push([xA + (i + 0.72) * dx, yTip, 3]); if (i < n - 1) inn.push([xA + (i + 1) * dx, yTip - 0.17 * b, 2]); }
      inn.push([xB + 2, yTip - 0.07 * b, 0]);
    } else if (q.pico) {   // entradas, con pico en el centro
      const xr = bordeDer(A.craneoP, frente, a);
      inn.push([xT + 0.02 * a, frente + 0.12 * b, 0.08 * a], [mix(xT, xr, 0.24), frente - 0.05 * b, 0.06 * a], [mix(xT, xr, 0.52), frente + 0.1 * b, 0.05 * a], [mix(xT, xr, 0.8), frente - 0.05 * b, 0.06 * a], [xr + 2, frente + 0.02 * b, 0]);
    } else if (mujer) inn.push([xT + 0.02 * a, frente, 0.14 * a], [0.42 * a, frente - 0.02 * b, 0.12 * a], [...sk(tDe(frente * 0.7 + yIni * 0.3), 0.8), 0.06 * a], [...sk(t0, 0.84), 3]);
    else inn.push([xT + 0.02 * a, frente, 0.1 * a], [bordeDer(A.craneoP, frente, a) + 2, frente + 0.01 * b, 0]);
    return rpoly([...ext, ...inn]);
  };
  const base = CASQUETE[est];
  if (base) {
    const q = { v0: base[0], vT: base[1], vB: base[2], v1: base[3], t1: base[4] };
    if (est === 'rizado') q.mod = (t) => 0.05 * v * Math.abs(Math.sin(((t - 150) / 180) * Math.PI * 5.5));
    if (est === 'pincho') q.mod = (t) => (t > 205 ? 0.2 * v * (1 - Math.abs((((t - 205) / 13) % 2) - 1)) : 0);
    if (est === 'entradas') { q.frente = Math.max(-0.9 * b, P.yF - 0.2 * b); q.pico = true; }
    o.encima.push(casquete(q));
  }
  if (est === 'tupe' && !somb) { const f = (P.flequillo ? Math.min(P.yTopOjos - 0.03 * b, -0.1 * b) - 0.1 * b : P.yF) / b; o.encima.push(CR([UV(-0.1, f - 0.02), UV(0.2, -1.12), UV(0.62, -1.3), UV(1.05, -1.1), UV(1.12, -0.82), UV(0.9, f + 0.02), UV(0.4, f + 0.06)], true, 6)); }
  if (est === 'largo') o.detras.push(CR([UV(-1.0, -0.5), UV(-1.2, 0.25), UV(-1.14, 1.1 * Lg), UV(-0.7, 1.42 * Lg), UV(0.1, 1.4 * Lg), UV(0.72, 1.22 * Lg), UV(0.9, 0.55), UV(0.95, -0.2), UV(0.4, -0.9), UV(-0.5, -1.0)], true, 6));
  if (est === 'melena') o.detras.push(CR([UV(-1.0, -0.5), UV(-1.22, 0.2), UV(-1.18, 0.8 * Lg), UV(-0.82, 1.06 * Lg), UV(-0.2, 0.92), UV(0.55, 1.0 * Lg), UV(0.96, 0.74 * Lg), UV(0.98, -0.1), UV(0.4, -0.9), UV(-0.5, -1.0)], true, 6));
  if (est === 'coleta') o.detras.push(tubo([UV(-0.8, -0.5), UV(-1.3, -0.45), UV(-1.52, 0.15), UV(-1.4, 0.85 * Lg)], [0.34 * a, 0.46 * a, 0.4 * a, 0.1 * a]));
  if (est === 'mono' && !somb) o.antes.push(circ(-0.3 * a, -b * 1.16, 0.3 * a));
  if (est === 'coletas') { o.detras.push(tubo([UV(-0.92, -0.25), UV(-1.38, -0.1), UV(-1.45, 0.6 * Lg)], [0.3 * a, 0.4 * a, 0.1 * a])); o.detras.push(tubo([UV(0.9, -0.3), UV(1.25, -0.15), UV(1.3, 0.5 * Lg)], [0.26 * a, 0.34 * a, 0.08 * a])); }
  if (est === 'corona') {   // calva arriba, pelo en los lados
    o.encima.push(rpoly([...arco(236, 160, 0.02, 0.02, 0.07, 0.03), [...sk(160, 0.94), 3], [xT - 0.1 * a, yOr + 0.6 * ery, 6], [xT, yOr - 0.3 * ery, 5], [xT - 0.02 * a, -0.24 * b, 0.08 * a], [...sk(236, 0.86), 0.05 * a]]));
    o.nuca = [sk(200, 1.06), sk(185, 1.07), sk(170, 1.06), sk(160, 1.04), UV(-0.5, 0.42), UV(0.5, 0.42), sk(20, 1.04), sk(10, 1.06), sk(355, 1.07), sk(340, 1.06), UV(0, -0.05)];
  } else if (est === 'cresta') {
    if (!somb) { const ext = [], inn = []; for (let t = 318, i = 0; t >= 212; t -= 10.6, i++) ext.push(sk(t, i % 2 ? 1.36 : 1.14)); for (let t = 212; t <= 318; t += 8) inn.push(sk(t, 0.985)); o.encima.push([...ext, ...inn]); }
    o.nuca = rpoly([[-0.13 * a, -1.3 * b, 6], [0.13 * a, -1.3 * b, 6], [0.15 * a, 0.3 * b, 6], [-0.15 * a, 0.3 * b, 6]]);
  } else {   // de espaldas el pelo tapa la cabeza hasta la nuca
    const vb = (base ? base[2] : 0.06) * v, n = [];
    for (let t = 380; t >= 160; t -= 6) n.push(sk(t, 1 + vb + (est === 'rizado' && !somb ? 0.05 * v * Math.abs(Math.sin((t / 180) * Math.PI * 5.5)) : 0)));
    n.push(UV(-0.5, 0.42), UV(0.5, 0.42)); o.nuca = n;
  }
  return o;
}

function barbaForma(A) {
  if (!A.barba) return null;
  const C = A.craneo, a = A.a, b = A.b, bx = A.bocaX, by = A.bocaY, hw = A.bocaW;
  const xm = C.sesgo * a * 0.8 + bx * 0.35;   // el centro de la barbilla
  if (A.barba === 'perilla') {
    const yT = Math.min(by + 0.17 * b, 0.9 * b), xL = bx - 1.05 * hw, xR = bx + 0.9 * hw, baja = [];
    for (let t = 20; t <= 160; t += 4) { const q = ptoCraneo(C, t * RAD); if (q[0] >= xL && q[0] <= xR && q[1] > yT) baja.push([q[0], q[1] * 1.04 + 0.03 * b, 0]); }
    if (baja.length < 3) return rpoly([[xm - 0.5 * hw, yT, 6], [xm + 0.5 * hw, yT, 6], [xm + 0.3 * hw, b * 1.07, 7], [xm - 0.3 * hw, b * 1.07, 7]]);
    return rpoly([[baja[baja.length - 1][0], yT, 0.3 * hw], [baja[0][0], yT, 0.3 * hw], ...baja]);
  }
  const ext = [];
  for (let t = 22; t <= 166; t += 6) { const q = ptoCraneo(C, t * RAD), s = Math.sin(t * RAD); ext.push([q[0] * 1.045, q[1] * (1.03 + 0.1 * s * s), 0]); }
  const q0 = ptoCraneo(C, 22 * RAD), ery = A.oreja ? A.oreja.ry : 0.1 * b, yOr = A.oreja ? A.oreja.y : 0, xS = (A.pelo ? A.pelo.xT : -0.55 * a) - 0.05 * a, yS = yOr + 0.2 * ery;
  const yM = Math.min(by - 0.07 * b, q0[1] + 0.3 * (by - q0[1])), xD = Math.min(bx + 0.8 * hw + 0.06 * a, bordeDer(A.craneoP, yM, a) - A.G * 1.4);
  const inn = [[xS, yS, 4], [mix(xS, bx - hw, 0.42), mix(yS, by, 0.74), 0.14 * a], [bx - hw - 0.07 * a, by - 0.07 * b, 0.05 * a], [bx - hw * 0.9, by + 0.13 * b, 0.05 * a], [bx + hw * 0.72, by + 0.13 * b, 0.05 * a],
    [xD, yM, 0.04 * a], [q0[0] * 0.94, q0[1], 3]];
  return rpoly([...ext, ...inn]);
}

/** cruz griega centrada en (x, y), de brazo 3u */
const cruzP = (x, y, u) => [[-u, -3 * u], [u, -3 * u], [u, -u], [3 * u, -u], [3 * u, u], [u, u], [u, 3 * u], [-u, 3 * u], [-u, u], [-3 * u, u], [-3 * u, -u], [-u, -u]].map((p) => [x + p[0], y + p[1]]);

/**
 * El sombrero, en el marco de la cabeza (K lo lleva al lienzo) y apoyado donde dice `A.sombQ`: así lo llevan igual un humano y un monstruo.
 * `fase`: '' (lo normal: encima del pelo y antes de la cara), 'detras' (lo que queda por detrás de la cabeza: el paño de un faraón, el
 * fondo de una escafandra) y 'encima' (lo que va por delante de la cara: el cristal de la escafandra). `atras`: se le ve de espaldas.
 */
function pintaSombrero(L, A, K, fase = '', atras = false) {
  const s = A.sombrero; if (!s) return;
  const Q = A.sombQ, mon = A.tipo === 'monstruo', a = Q.ha, b = Q.hb, G = A.G * 0.92, G3 = A.G3, c = s.c, c2 = s.c2, tipo = s.tipo;
  const yS = Q.yS, vol = Q.vol, xl = Q.xl, xr = Q.xr, xc = (xl + xr) / 2, w = (xr - xl) / 2, tR = Q.tR, tL = 540 - tR, kh = A.achata;
  /** cúpula que sigue la coronilla: k = holgura, alto = estirón hacia arriba */
  const domo = (k, alto = 1) => {
    const p = [];
    for (let t = tR; t > tL - 0.01; t -= 6) {
      const q = Q.pto(t), y = mon ? q[1] - (k - 1) * b * lim((yS - q[1]) / (Q.alt || 1)) : q[1] * k;   // en un bulto la holgura va con el sombrero, no con el cuerpo entero
      p.push([xc + (q[0] - xc) * k - (q[0] < 0 ? vol * 0.6 : 0), yS + (y - yS) * alto]);
    }
    p.push([xl, yS + 0.02 * b], [xr, yS + 0.02 * b]); return p;
  };
  const caja = (x0, y0, x1, y1, r) => rpoly([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]]);
  const visera = () => rpoly([[xr - 0.5 * w, yS - 0.05 * b, 6], [xr + 0.62 * a, yS + 0.02 * b, 10], [xr + 0.6 * a, yS + 0.11 * b, 8], [xr - 0.5 * w, yS + 0.06 * b, 4]]);
  const F = (p, color, g = G) => L.forma(K(p), color, g), cima = yS - Q.alt * 1.08;
  const cinta = (P, y0, y1, color) => L.dentro(K(P), () => L.plano(K(caja(xc - 3 * w, y0, xc + 3 * w, y1, 0)), color));   // una banda, recortada en la copa
  const alza = (k) => Math.max(k * b * kh, Q.alt + 0.05 * b);   // el alto de una copa: el que pide el sombrero, pero que tape la coronilla
  const techo = (P) => { let y = Infinity; for (const q of P) if (q[1] < y) y = q[1]; return y; };
  /** el ángulo del contorno a la altura y (del lado al que mira) */
  const anguloEn = (y) => { let t0 = 270, t1 = 449; for (let i = 0; i < 20; i++) { const t = (t0 + t1) / 2; if (Q.pto(t)[1] < y) t0 = t; else t1 = t; } return t1; };
  const raya = lejos(c, '#3d5a9d') > 110 ? '#3d5a9d' : c2;
  const pano = () => {   // el paño del faraón: cae abierto por detrás de la cabeza, hasta la barbilla
    const P = rpoly([[xc - 1.5 * w, yS - 0.16 * b, 0.4 * w], [xc + 1.42 * w, yS - 0.16 * b, 0.4 * w], [xc + 1.14 * w, yS + 1.42 * b, 8], [xc - 1.24 * w, yS + 1.42 * b, 8]]);
    F(P, c);
    L.dentro(K(P), () => { for (let i = 0; i < 7; i++) L.plano(K(caja(xc - 2 * w, yS + (0.22 * i - 0.1) * b, xc + 2 * w, yS + 0.22 * i * b, 0)), raya); });
  };
  const escafandra = (f) => {   // una burbuja de cristal alrededor de la cabeza, con su aro en el cuello
    const cristal = 'rgba(190,228,255,0.1)', fondo = '#eef2f5', kb = mon ? 0.9 : 1.14, h = [];
    for (let t = 206; t <= 248; t += 6) { const q = Q.pto(t); h.push([q[0] * kb, q[1] * kb]); }
    const brillo = () => L.trazo(K(h), [5, 13, 5], 'rgba(255,255,255,0.7)');
    if (mon) {   // sigue el bulto, de la coronilla al escote
      const e = A.escote, aa = A.a, bb = A.b, x0 = A.F * 0.5;
      const P = A.craneoP.map((p) => [p[0] * 1.08, e.yL + (p[1] - e.yL) * (1 + 0.08 * kh)]);
      const curva = (dy) => (atras ? [[-aa - 60, e.yL + dy], [aa + 60, e.yL + dy]] : qb([-aa - 60, e.yL + dy], [x0, 2 * e.yC - e.yL + dy], [aa + 60, e.yL + dy], 16));
      const arriba = [...curva(0), [aa + 60, -bb - 300], [-aa - 60, -bb - 300]];
      if (f === 'detras') F(corta(P, (q) => e.yL - q[1]), fondo);
      else L.dentro(K(P), () => { L.plano(K(arriba), cristal); brillo(); L.forma(K([...curva(-0.02 * bb), ...curva(0.07 * bb).reverse()]), c, G3); });
      return;
    }
    const cy = (0.05 - 0.15 * kh) * A.b, ry = (1.05 + 0.15 * kh) * A.b, P = ovo(0.04 * A.a, cy, 1.3 * A.a, ry, 0, 0, 2.2, 40);
    if (f === 'detras') F(P, fondo);
    else { L.plano(K(P), cristal); brillo(); F(ovo(0.03 * A.a, cy + ry - 0.05 * A.b, 0.66 * A.a, 0.1 * A.b, 0, 0, 2.4, 24), c, G3); }
  };
  if (fase) {
    if (tipo === 'astronauta') escafandra(fase);
    else if (tipo === 'faraon' && fase === 'detras' && !mon && !atras) pano();
    return;
  }
  switch (tipo) {
    case 'gorra': F(visera(), oscuro(c, 0.8)); F(domo(1.08), c); F(circ(xc, cima - 4, 9, 12), c2, G3); break;
    case 'gorro': F(circ(xc - 0.1 * w, yS - Q.alt * 1.26, 0.2 * w + 8), c2); F(domo(1.1, 1.12), c); F(caja(xl - 6, yS - 0.16 * b, xr + 6, yS + 0.03 * b, 9), c2); break;
    case 'ducha': { F(domo(1.2, 1.08), c); for (let i = 0; i <= 6; i++) F(circ(mix(xl - 4, xr + 4, i / 6), yS - 0.02 * b, 0.17 * w, 12), c2); break; }   // gorro de ducha: globo fofo y la goma fruncida (el dueño, 12-12-2026: el `gorro` parecía de lana)
    case 'copa': { const cil = caja(xc - 0.8 * w, yS - 1.05 * b * kh, xc + 0.8 * w, yS, 6); F(cil, c); L.dentro(K(cil), () => L.plano(K(caja(xc - w, yS - 0.2 * b, xc + w, yS + 10, 0)), c2)); F(ovo(xc, yS, 1.5 * w, 0.07 * b, 0), c); break; }
    case 'corona': { const n = 4, p = [[xl - 4, yS + 0.03 * b]]; for (let i = 0; i <= n; i++) { p.push([mix(xl - 8, xr + 8, i / n), yS - 0.5 * b]); if (i < n) p.push([mix(xl - 8, xr + 8, (i + 0.5) / n), yS - 0.24 * b]); } p.push([xr + 4, yS + 0.03 * b]); F(p, c); for (let i = 0; i < 3; i++) L.plano(K(circ(mix(xl, xr, 0.2 + 0.3 * i), yS - 0.1 * b, 7, 10)), i === 1 ? '#d9534a' : '#5b9bd0'); break; }
    case 'casco': F(caja(xl - 14, yS - 0.03 * b, xr + 30, yS + 0.05 * b, 7), c); F(domo(1.1, 1.05), c); L.dentro(K(domo(1.1, 1.05)), () => L.plano(K(caja(xc - 0.12 * w, yS - 2 * b, xc + 0.12 * w, yS + 10, 0)), c2)); break;
    case 'chef': L.grupo([circ(xc - 0.56 * w, yS - 0.62 * b * kh, 0.5 * w * kh), circ(xc, yS - 0.8 * b * kh, 0.6 * w * kh), circ(xc + 0.56 * w, yS - 0.62 * b * kh, 0.5 * w * kh), caja(xc - w, yS - 0.62 * b * kh, xc + w, yS - 0.2 * b, 4)].map((p) => ({ p: K(p), c, w: G }))); F(caja(xl - 2, yS - 0.36 * b, xr + 2, yS + 0.02 * b, 5), c); break;
    case 'ala': { const copa = rpoly([[xc - 0.7 * w, yS - 0.62 * b, 14], [xc + 0.7 * w, yS - 0.62 * b, 14], [xc + 0.82 * w, yS, 0], [xc - 0.82 * w, yS, 0]]); F(copa, c); L.dentro(K(copa), () => L.plano(K(caja(xc - w, yS - 0.17 * b, xc + w, yS + 10, 0)), c2)); F(ovo(xc + 0.04 * a, yS, 1.75 * w, 0.085 * b, 0.03), c); break; }
    case 'mago': { const cono = rpoly([[xc - 0.36 * w, yS - 1.55 * b * kh, 5], [xc + 0.86 * w, yS, 0], [xc - 0.86 * w, yS, 0]]); F(cono, c); L.dentro(K(cono), () => { L.plano(K(estrella(xc + 0.1 * w, yS - 0.4 * b * kh, 0.16 * w + 6, 5)), c2); L.plano(K(estrella(xc - 0.2 * w, yS - 0.85 * b * kh, 0.1 * w + 5, 5)), c2); }); F(ovo(xc, yS, 1.6 * w, 0.08 * b, 0), c); break; }
    case 'boina': F(tubo([[xc - 0.2 * w, yS - 0.5 * b], [xc - 0.24 * w, yS - 0.66 * b]], [9, 7]), c); F(ovo(xc - 0.15 * w, yS - 0.2 * b, 1.2 * w, 0.3 * b, -0.12), c); break;
    case 'lazo': { const x = xl + 0.5 * w, y = yS - 0.36 * b, lw = 0.42 * a, lh = 0.2 * b; L.grupo([{ p: K([[x, y], [x - lw, y - lh], [x - lw, y + lh]]), c, w: G3 }, { p: K([[x, y], [x + lw, y - lh], [x + lw, y + lh]]), c, w: G3 }]); F(circ(x, y, 0.07 * a + 5, 12), c, G3); break; }
    case 'cinta': F(caja(xl - 5, yS - 0.1 * b, xr + 5, yS + 0.03 * b, 6), c); break;
    case 'panuelo': F(rpoly([[xl + 2, yS - 0.06 * b, 3], [xl - 0.5 * w, yS + 0.1 * b, 5], [xl - 0.3 * w, yS + 0.26 * b, 5]]), c, G3); F(rpoly([[xl + 2, yS - 0.02 * b, 3], [xl - 0.2 * w, yS + 0.3 * b, 5], [xl + 0.05 * w, yS + 0.34 * b, 5]]), c, G3); F(domo(1.06, 0.96), c); break;
    case 'vikingo':
      F(tubo([[xl + 0.12 * w, yS - 0.3 * b], [xl - 0.5 * w, yS - 0.52 * b], [xl - 0.6 * w, yS - (0.52 + 0.5 * kh) * b]], [0.3 * w, 0.22 * w, 3]), HUESO);
      F(tubo([[xr - 0.12 * w, yS - 0.3 * b], [xr + 0.42 * w, yS - 0.5 * b], [xr + 0.5 * w, yS - (0.5 + 0.44 * kh) * b]], [0.26 * w, 0.19 * w, 3]), HUESO);
      F(domo(1.09), c); F(caja(xl - 4, yS - 0.12 * b, xr + 4, yS + 0.03 * b, 5), c2); break;
    case 'policia': F(visera(), '#22252b'); F(rpoly([[xl - 0.12 * w, yS - 0.5 * b, 12], [xr + 0.2 * w, yS - 0.56 * b, 12], [xr + 0.06 * w, yS - 0.12 * b, 4], [xl - 0.02 * w, yS - 0.1 * b, 4]]), c); F(caja(xl - 2, yS - 0.14 * b, xr + 4, yS + 0.02 * b, 4), oscuro(c, 0.7)); F(estrella(xc + 0.35 * w, yS - 0.3 * b, 0.13 * w + 6, 5), ORO, G3 * 0.7); break;
    // ----- los de la segunda hornada -----
    case 'vaquero': {   // copa con hendidura y ala que se levanta a los lados
      const h = alza(0.8), copa = rpoly([[xc - 0.8 * w, yS, 0], [xc - 0.66 * w, yS - 0.9 * h, 0.2 * w], [xc - 0.22 * w, yS - h, 0.12 * w], [xc, yS - 0.84 * h, 0.1 * w], [xc + 0.22 * w, yS - h, 0.12 * w], [xc + 0.66 * w, yS - 0.9 * h, 0.2 * w], [xc + 0.8 * w, yS, 0]]);
      F(copa, c); cinta(copa, yS - 0.17 * b, yS + 10, c2);
      F(CR([[xc - 1.9 * w, yS - 0.2 * b], [xc - 1.05 * w, yS + 0.03 * b], [xc, yS + 0.08 * b], [xc + 1.05 * w, yS + 0.03 * b], [xc + 1.9 * w, yS - 0.2 * b], [xc + 1.15 * w, yS - 0.07 * b], [xc, yS - 0.02 * b], [xc - 1.15 * w, yS - 0.07 * b]], true, 6), c);
      break;
    }
    case 'tricornio': {   // de pirata: tres picos y un ribete
      const h = alza(0.62), P = CR([[xc - 1.55 * w, yS - 0.1 * b], [xc - 0.72 * w, yS - h], [xc - 0.05 * w, yS - 0.8 * h], [xc + 0.62 * w, yS - h], [xc + 1.6 * w, yS - 0.06 * b], [xc + 0.7 * w, yS + 0.05 * b], [xc, yS + 0.09 * b], [xc - 0.7 * w, yS + 0.05 * b]], true, 6);
      F(P, c);
      L.dentro(K(P), () => L.trazo(K([[xc - 1.5 * w, yS - 0.14 * b], [xc - 0.7 * w, yS - 0.04 * b], [xc, yS], [xc + 0.7 * w, yS - 0.04 * b], [xc + 1.55 * w, yS - 0.12 * b]]), [0.06 * b + 5, 0.06 * b + 5], c2));
      break;
    }
    case 'bombin': { const d = domo(1.1, 1 + 0.22 * kh); F(d, c); cinta(d, yS - 0.15 * b, yS + 10, c2); F(ovo(xc + 0.03 * a, yS + 0.01 * b, 1.36 * w, 0.065 * b, 0.02), c); break; }
    case 'capucha': {
      if (mon) { F(domo(1.1, 1.06), c); break; }
      if (atras) { F(A.craneoP.map((p) => [p[0] * 1.1 - (p[0] < 0 ? vol * 0.5 : 0), p[1] * 1.06]), c); break; }
      const d = domo(1.13, 1.05).slice(0, -2), yB = 0.62 * b, xb = bordeIzq(A.craneoP, yB, -a) - 0.1 * w - vol, xin = Math.max(A.oreja.x + A.oreja.rx * 1.6, xb + 0.3 * w), P = [...d];
      for (let i = 0; i <= 5; i++) { const y = mix(yS, yB, i / 5); P.push([bordeIzq(A.craneoP, y, -a) - 0.1 * w - vol, y]); }
      P.push([xin - 0.14 * w, yB + 0.07 * b], [xin, mix(yS, yB, 0.5)], [xin + 0.32 * w, yS + 0.03 * b], [xr, yS + 0.02 * b]);
      F(P, c); break;
    }
    case 'turbante': {
      const h = alza(0.86), P = corta(ovo(xc - 0.02 * w, yS - 0.42 * h, 1.2 * w, 0.6 * h, -0.05, 0.1, 2.3, 30), (q) => yS + 0.035 * b - q[1]);
      F(P, c);
      L.dentro(K(P), () => { for (const k of [0.15, 0.5, 0.85]) L.trazo(K(qb([xc - 1.3 * w, yS - (0.05 + 0.25 * k) * h], [xc, yS - (0.2 + 0.8 * k) * h], [xc + 1.3 * w, yS - (0.5 + 0.4 * k) * h], 8)), [G3 * 0.55, G3 * 0.8, G3 * 0.55]); });
      if (!atras) F(circ(xc + 0.42 * w, yS - 0.3 * h, 0.11 * w + 5, 14), lejos(c, '#3fa58f') > 110 ? '#3fa58f' : c2, G3);
      break;
    }
    case 'militar': { F(ovo(xc + 0.03 * a, yS + 0.01 * b, 1.2 * w, 0.06 * b, 0.02), oscuro(c, 0.8)); F(domo(1.12, 1.08), c); if (!atras) F(estrella(xc + 0.3 * w, yS - 0.5 * Q.alt, 0.12 * w + 6, 5), c2, G3 * 0.7); break; }
    case 'minero': {
      F(caja(xl - 12, yS - 0.03 * b, xr + 26, yS + 0.05 * b, 7), c); F(domo(1.1, 1.06), c);
      if (!atras) { const y = yS - 0.5 * Q.alt; F(caja(xc + 0.3 * w, y - 0.13 * b, xc + 0.74 * w, y + 0.1 * b, 5), '#4a4e57', G3); F(circ(xc + 0.52 * w, y - 0.015 * b, 0.085 * b + 4, 14), '#fff3a8', G3 * 0.8); }
      break;
    }
    case 'explorador': { const d = domo(1.1, 1 + 0.2 * kh); F(ovo(xc + 0.05 * a, yS + 0.02 * b, 1.5 * w, 0.085 * b, 0.05), oscuro(c, 0.86)); F(d, c); cinta(d, yS - 0.13 * b, yS + 10, c2); F(circ(xc, techo(d) - 3, 8, 12), c, G3); break; }
    case 'birrete': {   // el casquete, el tablero en rombo y la borla
      const d = domo(1.07), cy = techo(d) + 0.03 * b; F(d, c);
      F([[xc - 1.5 * w, cy + 0.03 * b], [xc - 0.12 * w, cy - 0.2 * b * kh], [xc + 1.5 * w, cy - 0.04 * b], [xc + 0.12 * w, cy + 0.2 * b * kh]], c);
      const bx = xc + 0.95 * w, by = cy + 0.02 * b;
      L.trazo(K([[xc, cy - 0.01 * b], [bx, by], [bx + 0.04 * w, by + 0.3 * b]]), [G3 * 0.7, G3 * 0.7, G3 * 0.7], ORO);
      F(tuboLinea([[bx + 0.04 * w, by + 0.28 * b], [bx + 0.04 * w, by + 0.44 * b]], [9, 17]), ORO, G3 * 0.6);
      F(circ(xc, cy - 0.01 * b, 6, 10), ORO, G3 * 0.6);
      break;
    }
    case 'paja': {
      const h = alza(0.46), copa = rpoly([[xc - 0.74 * w, yS - h, 0.2 * w], [xc + 0.74 * w, yS - h, 0.2 * w], [xc + 0.82 * w, yS, 0], [xc - 0.82 * w, yS, 0]]);
      F(copa, c); cinta(copa, yS - 0.17 * b, yS + 10, lejos(c, '#c0392b') > 110 ? '#c0392b' : c2); F(ovo(xc + 0.04 * a, yS + 0.01 * b, Math.min(2.1 * w, 400), 0.1 * b, 0.02), c);
      break;
    }
    case 'laurel': {
      for (let i = 0; i < 6; i++) { const u = i / 5, x = mix(xl + 0.12 * w, xr - 0.1 * w, u), y = yS - 0.05 * b - 0.1 * b * Math.sin(u * Math.PI); F(ovo(x, y, 0.2 * w + 4, 0.07 * b + 3, -0.6 + 0.3 * u, 0, 2, 14), c, G3); }
      break;
    }
    case 'romano': {   // casco con cresta de cepillo y carrillera
      const d = domo(1.09, 1.04), cres = [], hc = 0.3 * b * kh;
      for (let t = Math.min(322, tR - 4); t >= Math.max(218, tL + 4); t -= 8) { const q = Q.pto(t); cres.push([xc + (q[0] - xc) * 1.1, yS + ((mon ? q[1] : q[1] * 1.09) - yS) * 1.04 - 0.5 * hc]); }
      if (cres.length > 1) F(tuboLinea(CR(cres, false, 4), [0.5 * hc + 6, hc + 8, 0.5 * hc + 6]), lejos(c, '#c0392b') > 110 ? '#c0392b' : c2);
      F(d, c);
      if (!mon && !atras) F(rpoly([[xl + 0.3 * w, yS - 0.02 * b, 0], [xl + 0.78 * w, yS - 0.02 * b, 0], [xl + 0.72 * w, yS + 0.46 * b, 8], [xl + 0.44 * w, yS + 0.56 * b, 8]]), c, G3);
      F(caja(xl - 4, yS - 0.11 * b, xr + 6, yS + 0.03 * b, 4), oscuro(c, 0.82));
      break;
    }
    case 'faraon': {   // el nemes: a rayas, con su cinta en la frente y la cobra
      if (atras && !mon) pano();
      const d = domo(1.08, 1.04); F(d, c);
      L.dentro(K(d), () => { for (let i = 0; i < 6; i++) L.plano(K(caja(xc - 2 * w, yS - (0.32 + 0.22 * i) * b, xc + 2 * w, yS - (0.22 + 0.22 * i) * b, 0)), raya); });
      F(caja(xl - 5, yS - 0.1 * b, xr + 5, yS + 0.03 * b, 5), c);
      if (!atras) F(tubo([[xr - 0.3 * w, yS - 0.02 * b], [xr - 0.08 * w, yS - 0.2 * b], [xr - 0.2 * w, yS - 0.36 * b]], [9, 9, 13]), c, G3);
      break;
    }
    case 'astronauta': break;   // la escafandra va en sus dos fases
    case 'auriculares': case 'orejeras': {
      const fino = tipo === 'orejeras', gB = (fino ? 0.045 : 0.085) * b + 5, cB = fino ? oscuro(c, 0.55) : c, or = A.oreja;
      const copa = (x, y, r, giro) => { if (fino) F(circ(x, y, r, 20), c); else { F(ovo(x, y, r * 0.7, r, giro, 0, 2.6, 22), c); F(ovo(x + 0.04 * r, y, r * 0.4, r * 0.68, giro, 0, 2.4, 18), c2, G3 * 0.7); } };
      if (mon || atras) {   // de frente (o de espaldas): una a cada lado y el arco por encima
        const yO = mon ? A.ojosY : or.y, rc = mon ? 0.3 * b : Math.max(or.ry * 1.25, 0.2 * b), t1 = anguloEn(yO), arco = [];
        for (let t = t1; t > 540 - t1 - 0.01; t -= 6) { const q = Q.pto(t); arco.push([q[0] * 1.03, q[1] * 1.03 - (mon ? 0 : vol * 0.5)]); }
        F(tuboLinea(arco, [gB, gB]), cB);
        copa(arco[arco.length - 1][0], yO, rc, 0.06); copa(arco[0][0], yO, rc, -0.06);
      } else {   // de tres cuartos: la de este lado sobre la oreja, y el arco que sube hasta la coronilla
        const rc = Math.max(or.ry * 1.25, 0.2 * b), top = Q.pto(263);
        F(tuboLinea(CR([[or.x, or.y - 0.4 * rc], [or.x + 0.05 * a, mix(or.y, top[1], 0.6)], [top[0] * 1.03, top[1] * 1.04 - vol * 0.5]], false, 8), [gB, gB]), cB);
        copa(or.x, or.y, rc, -0.08);
      }
      break;
    }
    case 'diadema': {   // una tiara: picos sobre la frente y una piedra
      const t0 = 270 + 0.15 * (tR - 270), t1 = 270 + 0.95 * (tR - 270), alto = [0.04, 0.15, 0.08, 0.3, 0.08, 0.15, 0.04], base = [], picos = [];
      for (let i = 0; i <= 6; i++) { const q = Q.pto(mix(t1, t0, i / 6)); base.push([q[0] * 1.02, q[1] * 1.02 - (mon ? 0 : vol * 0.3)]); }
      for (let i = 6; i >= 0; i--) { const q = base[i], d = Math.hypot(q[0], q[1]) || 1, h = alto[i] * b * kh + 0.03 * b; picos.push([q[0] + (q[0] / d) * h, q[1] + (q[1] / d) * h]); }
      F([...base, ...picos], c, G3);
      const m = base[3], p = picos[3]; F(circ(mix(m[0], p[0], 0.45), mix(m[1], p[1], 0.45), 0.045 * b + 4, 10), '#d9534a', G3 * 0.6);
      break;
    }
    case 'flor': {
      const x = xl + 0.55 * w, y = yS - 0.3 * b, r = 0.13 * a + 6, g = [];
      for (let i = 0; i < 5; i++) g.push({ p: K(circ(x + r * Math.cos((i * TAU) / 5 - 1.2), y + r * Math.sin((i * TAU) / 5 - 1.2), r * 0.78, 12)), c, w: G3 });
      L.grupo(g); F(circ(x, y, r * 0.55, 12), '#f4d35e', G3 * 0.7);
      break;
    }
    case 'napoleon': {   // el bicornio, de lado a lado, con su galón y su escarapela
      const h = alza(0.78), arriba = [[xc - 1.75 * w, yS + 0.05 * b], [xc - 1.0 * w, yS - 0.62 * h], [xc, yS - h], [xc + 1.0 * w, yS - 0.62 * h], [xc + 1.75 * w, yS + 0.05 * b]];
      const P = CR([...arriba, [xc + 0.9 * w, yS - 0.03 * b], [xc, yS + 0.02 * b], [xc - 0.9 * w, yS - 0.03 * b]], true, 6);
      F(P, c);
      L.dentro(K(P), () => L.trazo(K(arriba), [0.07 * b + 6, 0.07 * b + 6], c2));
      if (!atras) { F(circ(xc + 0.3 * w, yS - 0.42 * h, 0.1 * w + 7, 14), '#d9534a', G3 * 0.7); L.plano(K(circ(xc + 0.3 * w, yS - 0.42 * h, 0.05 * w + 3, 10)), '#f4f1ea'); }
      break;
    }
    case 'bruja': {   // cono torcido, cinta con hebilla y ala ancha
      const h = Math.max(1.45 * b * kh, Q.alt + 0.2 * b), cono = rpoly([[xc - 0.82 * w, yS, 0], [xc - 0.5 * w, yS - 0.5 * h, 0.3 * w], [xc - 0.78 * w, yS - h, 4], [xc, yS - 0.6 * h, 0.3 * w], [xc + 0.82 * w, yS, 0]]);
      F(cono, c); cinta(cono, yS - 0.28 * b, yS - 0.09 * b, c2);
      if (!atras) F(caja(xc - 0.13 * w, yS - 0.3 * b, xc + 0.13 * w, yS - 0.07 * b, 3), ORO, G3 * 0.7);
      F(ovo(xc, yS, Math.min(1.85 * w, 400), 0.09 * b, 0), c);
      break;
    }
    case 'enfermera': {
      const h = Q.alt + 0.3 * b * kh; F(rpoly([[xc - 0.78 * w, yS + 0.02 * b, 5], [xc - w, yS - h, 10], [xc + w, yS - h, 10], [xc + 0.78 * w, yS + 0.02 * b, 5]]), c);
      if (!atras) L.plano(K(cruzP(xc + 0.1 * w, yS - 0.5 * h, 0.05 * b + 3)), '#d9534a');
      break;
    }
    case 'fez': {
      const yB = yS - 0.35 * Q.alt, top = yS - Q.alt - 0.5 * b * kh;
      F(rpoly([[xc - 0.72 * w, yB, 4], [xc - 0.52 * w, top, 8], [xc + 0.52 * w, top, 8], [xc + 0.72 * w, yB, 4]]), c);
      L.trazo(K([[xc, top + 2], [xc - 0.5 * w, top + 0.03 * b], [xc - 0.84 * w, top + 0.2 * b], [xc - 0.86 * w, top + 0.4 * b]]), [G3 * 0.6, G3 * 0.6], '#26232b');
      F(tuboLinea([[xc - 0.86 * w, top + 0.38 * b], [xc - 0.86 * w, top + 0.56 * b]], [8, 16]), ORO, G3 * 0.6);
      break;
    }
    case 'mexicano': {   // copa alta y un ala enorme con su cenefa
      const h = alza(0.9), rB = Math.min(2.2 * w, 400), copa = rpoly([[xc - 0.74 * w, yS, 0], [xc - 0.34 * w, yS - h, 0.26 * w], [xc + 0.34 * w, yS - h, 0.26 * w], [xc + 0.74 * w, yS, 0]]);
      const cen = lejos(c, '#c0392b') > 110 ? '#c0392b' : c2, ala = ovo(xc + 0.03 * a, yS + 0.02 * b, rB, 0.13 * b, 0.02, 0, 2.2, 36);
      F(copa, c); cinta(copa, yS - 0.3 * b, yS - 0.14 * b, cen);
      F(ala, c); L.dentro(K(ala), () => L.aro(K(ovo(xc + 0.03 * a, yS + 0.005 * b, rB * 0.86, 0.075 * b, 0.02, 0, 2.2, 30)), G3 * 1.1, cen));
      break;
    }
    case 'fiesta': {   // el cucurucho de cumpleaños, a rayas y con pompón
      const yB = yS - 0.45 * Q.alt, tip = [xc + 0.12 * w, yS - Q.alt - b * kh], P = [[xc - 0.6 * w, yB + 0.05 * b], tip, [xc + 0.62 * w, yB - 0.03 * b]], paso = (yB - tip[1]) / 3.6;
      F(P, c);
      L.dentro(K(P), () => { for (let i = 0; i < 4; i++) { const y = yB - (0.1 + i) * paso; L.plano(K([[xc - w, y + 0.12 * b], [xc + w, y - 0.12 * b], [xc + w, y - 0.12 * b - 0.45 * paso], [xc - w, y + 0.12 * b - 0.45 * paso]]), c2); } });
      F(circ(tip[0], tip[1], 0.1 * w + 7, 14), c2, G3);
      break;
    }
    case 'cuernos': {   // dos cuernecillos (de diablo, de disfraz)
      for (const sg of [-1, 1]) {
        const q = Q.pto(270 + sg * 0.62 * (tR - 270)), l = 0.5 * b * kh + 0.06 * b, g = 0.2 * w + 8;
        F(tubo([[q[0] - sg * 0.02 * w, q[1] + 0.06 * b], [q[0] + sg * 0.14 * w, q[1] - 0.5 * l], [q[0] + sg * 0.02 * w, q[1] - l]], [g, g * 0.7, 3]), c);
      }
      break;
    }
    case 'aureola': { const P = K(ovo(xc - 0.02 * w, yS - Q.alt - (0.16 + 0.16 * kh) * b, 0.78 * w, 0.11 * b, -0.05, 0, 2, 30)), g = 0.055 * b + 5; L.aro(P, g + 1.4 * G3); L.aro(P, g, c); break; }
    default: F(domo(1.08), c);
  }
}
// ---------------------------------------------------------------------------------------------------------------------
// Lo de un animal: orejas, melena, rayas, hocico, bigotes, cola y barriga (ver ANIMAL)
// ---------------------------------------------------------------------------------------------------------------------
function pintaOrejasAnimal(L, A, K, fase, atras) {
  const AN = A.animal, o = AN.orejas, a = A.a, b = A.b, c = AN.c, G = A.G, l = o.l, C = A.craneo, dentro = atras ? null : mezclaColor(AN.claro, '#e58a96', 0.45);
  const pc = (t) => ptoCraneo(C, t * RAD), encima = o.tipo === 'caida' || o.tipo === 'doblada';
  if (fase === 'detras' && AN.melena && !A.sombrero) {   // la melena: una corona de mechones alrededor de la cabeza
    const P = [], n = 13, r = AN.melena.r;
    for (let i = 0; i < n; i++) { const t0 = (i / n) * TAU, t1 = ((i + 0.5) / n) * TAU; P.push([Math.cos(t0) * a * r, Math.sin(t0) * b * r * 0.96 + 0.06 * b, 0.2 * a], [Math.cos(t1) * a * r * 0.82, Math.sin(t1) * b * r * 0.8 + 0.06 * b, 0.05 * a]); }
    L.forma(K(rpoly(P)), AN.melena.c, G);
  }
  for (const s of [1, -1]) {   // la lejana (hacia donde mira), algo más pequeña
    const k = s > 0 && !atras ? 0.9 : 1;
    if ((fase === 'encima') !== (o.tipo === 'caida' ? atras || s < 0 : encima)) continue;
    if (o.tipo === 'punta') {
      const t = 270 + s * 40, p = pc(t), w = 0.36 * a * k, h = 0.6 * l * k, tx = p[0] + s * 0.1 * a;
      L.forma(K(rpoly([[p[0] - w, p[1] + 0.2 * b, 0], [p[0] + w, p[1] + 0.2 * b, 0], [tx + s * 0.12 * a, p[1] - h, 0.05 * a]])), c, G);
      if (dentro) L.plano(K(rpoly([[p[0] - 0.52 * w, p[1] + 0.08 * b, 0], [p[0] + 0.52 * w, p[1] + 0.08 * b, 0], [tx + s * 0.1 * a, p[1] - 0.66 * h, 0.03 * a]])), dentro);
    } else if (o.tipo === 'redonda') {
      const p = pc(270 + s * 46), r = 0.3 * l * k;
      L.forma(K(circ(p[0] + s * 0.04 * a, p[1] - 0.2 * r, r)), c, G); if (dentro) L.plano(K(circ(p[0] + s * 0.04 * a, p[1] - 0.14 * r, r * 0.55, 14)), dentro);
    } else if (o.tipo === 'grande') {
      const p = pc(270 + s * 52), r = 0.5 * l * k;
      L.forma(K(circ(p[0] + s * 0.22 * a, p[1] - 0.3 * r, r, 24)), c, G); if (dentro) L.plano(K(circ(p[0] + s * 0.22 * a, p[1] - 0.26 * r, r * 0.62, 18)), dentro);
    } else if (o.tipo === 'larga') {
      const p = pc(270 + s * 24), h = 1.25 * l * k, w = 0.2 * a, lad = s * 0.16;
      L.forma(K(ovo(p[0] + s * 0.1 * a, p[1] - 0.42 * h, w, 0.56 * h, lad, 0, 2.2, 26)), c, G);
      if (dentro) L.plano(K(ovo(p[0] + s * 0.1 * a, p[1] - 0.44 * h, w * 0.5, 0.42 * h, lad, 0, 2.2, 20)), dentro);
    } else if (o.tipo === 'caida') {   // cuelga por fuera de la cabeza
      const p = pc(270 + s * 50), w = 0.25 * a * k, h = 1.0 * l * k;
      L.forma(K(ovo(p[0] + s * (s > 0 && !atras ? -0.02 : 0.1) * a, p[1] + 0.4 * h, w, 0.5 * h, s * 0.12, 0.25, 2.3, 22)), AN.osc, G);
    } else if (o.tipo === 'doblada') {   // triángulo que cae hacia delante
      const p = pc(270 + s * 48), w = 0.3 * a * k;
      L.forma(K(rpoly([[p[0] - w, p[1] + 0.02 * b, 0.05 * a], [p[0] + w, p[1] - 0.06 * b, 0.05 * a], [p[0] + s * 0.5 * w, p[1] + 0.34 * l, 0.06 * a]])), oscuro(c, 0.9), A.G2);
    }
  }
}
function pintaRayasAnimal(L, A, K, atras) {
  const AN = A.animal; if (!AN.rayas) return;
  const a = A.a, b = A.b, cr = K(A.craneoP);
  L.dentro(cr, () => {
    for (const dx of [-0.24, 0, 0.24]) L.plano(K(tubo([[A.F * 0.6 + dx * a, -1.05 * b], [A.F * 0.6 + dx * a * 0.8, -0.72 * b + Math.abs(dx) * 0.3 * b]], [0.1 * a, 0.02 * a])), AN.osc);
    for (const s of [-1, 1]) for (const y of [-0.06, 0.2]) { const x0 = s > 0 ? bordeDer(A.craneoP, y * b, a) : bordeIzq(A.craneoP, y * b, -a); L.plano(K(tubo([[x0 + s * 10, y * b], [x0 - s * 0.3 * a, y * b + 0.05 * b]], [0.09 * b, 0.015 * b])), AN.osc); }
    if (atras) for (const y of [-0.3, 0.1, 0.5]) L.plano(K(tubo([[-0.3 * a, y * b], [0.3 * a, y * b]], [0.06 * b, 0.06 * b])), AN.osc);
  });
}
function pintaHocico(L, A, K, Kf) {
  const AN = A.animal, h = AN.hocico, G3 = A.G3;
  if (h.disco) { L.forma(Kf(ovo(h.x, h.y - 0.1 * h.ry, h.rx * 0.9, h.ry * 0.62, 0, 0, 2.3, 26)), oscuro(AN.c, 0.9), A.G2); for (const s of [-1, 1]) L.plano(Kf(ovo(h.x + s * 0.34 * h.rx, h.y - 0.12 * h.ry, 0.12 * h.rx, 0.2 * h.ry, 0, 0, 2, 12)), oscuro(AN.c, 0.5)); return; }
  const P = Kf(ovo(h.x, h.y, h.rx, h.ry, h.largo ? -0.1 : 0, 0, h.largo ? 2.5 : 2.25, 30));
  if (h.largo) L.forma(P, AN.claro, A.G2); else L.dentro(K(A.craneoP), () => L.plano(P, AN.claro));
  if (AN.bigotes) for (const s of [-1, 1]) for (const d of [-0.22, 0, 0.22]) {
    const x0 = h.x + s * 0.62 * h.rx, y0 = h.y + 0.02 * h.ry + d * 0.4 * h.ry, len = (s > 0 ? 0.62 : 0.8) * A.a;
    L.trazo(Kf([[x0, y0], [x0 + s * len, y0 + d * 0.5 * A.b - 0.03 * A.b]]), [G3 * 0.34, G3 * 0.12]);
  }
}
/** colmillos (lobo) o paletas (conejo) que asoman con la boca cerrada o poco abierta */
function pintaDientesAnimal(L, A, E, X, Kf) {
  const AN = A.animal; if (!AN.colmillos && !AN.paletas) return;
  if (E.boca > 0.25 || X.bo > 0.25 || X.sd) return;
  const x = A.bocaX, y = A.bocaY + 0.01 * A.b, w = A.bocaW, G3 = A.G3 * 0.5;
  if (AN.paletas) { L.forma(Kf(rpoly([[x - 0.2 * w, y, 0], [x + 0.2 * w, y, 0], [x + 0.2 * w, y + 0.34 * w, 3], [x - 0.2 * w, y + 0.34 * w, 3]])), DIENTES, G3); L.trazo(Kf([[x, y], [x, y + 0.34 * w]]), [G3 * 0.5, G3 * 0.5]); }
  else { const d = 0.075 * A.a; for (const s of [-1, 1]) L.forma(Kf([[x + s * 0.5 * w - d, y - 2], [x + s * 0.5 * w + d, y - 2], [x + s * 0.5 * w, y + 2.4 * d]]), DIENTES, G3 * 1.4); }
}
function pintaColaAnimal(L, A, S, atras) {
  const T = A.T, tl = T.torsoL, u = Math.max(tl, 0.14 * H);
  colaAnimal(L, A, (x, y) => ap(S.M, x, y), CX - (atras ? 0 : 0.5 * T.kw), T.yCad - 0.12 * tl, u, Math.max(A.piernaG0 * 0.5, 0.026 * H), 0.05 * u * Math.sin(S.fase) * S.anda, atras ? 0 : T.kw * 0.62, 0.06 * tl);
}
/** la cola de un animal desde (x0, y0), hacia atrás: `m` pasa al lienzo, `u` es su unidad de largo, `g` su grosor y `mov` lo que se mueve */
function colaAnimal(L, A, m, x0, y0, u, g, mov, px, py) {
  const AN = A.animal, q = AN.cola, c = AN.c, G = A.G, k = q.k;
  const P = (pts) => pts.map((p) => m(x0 - p[0] * u * k, y0 - p[1] * u * k + (p[2] || 0) * mov));
  if (q.tipo === 'pompon') { const p = m(x0 - px, y0 + py); L.forma(circ(p[0], p[1], 0.17 * u * k + 8, 16), luz(c) > 200 ? c : AN.claro, G); return; }
  if (q.tipo === 'rizo') { const o = [], r = 0.13 * u; for (let i = 0; i <= 16; i++) { const t = (i / 16) * 2.9 * Math.PI; o.push([0.42 + (i / 16) * 0.16 + (r / u) * Math.cos(t) * (1 - i / 34), 0.12 + (r / u) * Math.sin(t) * (1 - i / 34)]); } L.forma(tuboLinea(P([[0, 0], [0.2, 0.02], ...o]), [g * 0.6, g * 0.36]), c, A.G2); return; }
  if (q.tipo === 'fina') { L.forma(tubo(P([[0, 0], [0.5, -0.3], [1.0, -0.36, 1], [1.5, 0.05, 1], [1.9, 0.5, 1]]), [g * 0.5, g * 0.4, g * 0.3, g * 0.2, 4]), mezclaColor(c, '#e58a96', 0.5), A.G2); return; }
  if (q.tipo === 'peluda') {
    const pts = P([[0, 0], [0.45, -0.2], [0.95, -0.1, 1], [1.25, 0.4, 1], [1.2, 0.95, 1]]), W = [g * 1.1, g * 2.1, g * 2.9, g * 2.5, 6], forma = tubo(pts, W);
    L.forma(forma, c, G); if (q.punta) L.dentro(forma, () => L.plano(circ(pts[4][0], pts[4][1], g * 2.6, 16), q.punta)); return;
  }
  if (q.tipo === 'curva') { L.forma(tubo(P([[0, 0], [0.34, 0.1], [0.6, 0.42, 1], [0.52, 0.8, 1]]), [g * 1.0, g * 0.9, g * 0.7, 5]), c, G); return; }
  // larga (gato, tigre) y borla (león)
  const pts = P([[0, 0], [0.45, -0.28], [0.95, -0.3, 1], [1.3, 0.12, 1], [1.2, 0.72, 1], [1.4, 1.0, 1]]), borla = q.tipo === 'borla', W = borla ? [g * 0.7, g * 0.6, g * 0.55, g * 0.5, g * 0.5, g * 0.5] : [g * 0.95, g * 0.9, g * 0.85, g * 0.8, g * 0.72, g * 0.5], forma = tubo(pts, W);
  L.forma(forma, c, G);
  if (AN.rayas) L.dentro(forma, () => { for (const i of [2, 3, 4]) L.plano(circ(pts[i][0], pts[i][1], g * 0.42, 10), AN.osc); L.plano(circ(pts[5][0], pts[5][1], g * 0.7, 10), AN.osc); });
  if (borla) L.forma(ovo(pts[5][0], pts[5][1], g * 1.0, g * 1.5, 0.3, 0, 2, 16), AN.melena ? AN.melena.c : oscuro(c, 0.55), A.G2);
}
/** la barriga clara y, si lleva, las rayas del lomo */
function pintaBarrigaAnimal(L, A, S, torsoC, atras) {
  const AN = A.animal, T = A.T, m = (x, y) => ap(S.M, x, y), tl = T.torsoL, w = Math.max(T.pw, T.cw, T.kw);
  L.dentro(torsoC, () => {
    if (!atras) { const p = m(CX + A.cabX * 0.25, T.yPecho + 0.36 * tl); L.plano(ovo(p[0], p[1], 0.64 * w, 0.52 * tl, S.inc || 0, 0, 2.3, 26), AN.claro); }
    if (AN.rayas) for (const s of atras ? [-1, 1] : [-1, 1]) for (const f of [0.2, 0.48, 0.76]) { const y = T.yH + f * tl, a = m(CX + s * (w + 14), y), b = m(CX + s * (atras ? 0.2 : 0.62) * w, y + 0.06 * tl); L.plano(tubo([a, b], [0.09 * tl, 0.015 * tl]), AN.osc); }
  });
}
// ---------------------------------------------------------------------------------------------------------------------
// EL ANIMAL A CUATRO PATAS (el dueño, 13-12-2026: «animales normales, cuadrúpedos, y con los tamaños normales de los animales»). Es lo
// que sale por defecto con { especie: 'gato' }; el de pie, como una persona, queda para cuando se pida (`postura: 'humanoide'`).
// Se ve de lado, mirando hacia donde mira su tarjeta: cola, las dos patas de lejos, el tronco con el cuello, las dos de cerca y la
// cabeza, que es la misma del animal de pie (mismas caras, misma boca al hablar). Anda (`anda`), se sienta (`sentado`) y se echa
// (`agachado`, o la expresión 'dormido'). No tiene manos: las poses de brazos y los objetos no le hacen nada.
// cab: alto de la cabeza; pata: largo de las patas; g: grueso del tronco; L: largo del tronco (todo en fracciones de su altura, que es
// del suelo a la coronilla); alt: lo que mide de verdad (metros, a la coronilla); cola: largo de la cola
// ---------------------------------------------------------------------------------------------------------------------
const CUAD = {
  gato:   { cab: 0.5, pata: 0.27, g: 0.3, L: 0.95, alt: [0.3, 0.36], cola: 0.5 },
  perro:  { cab: 0.42, pata: 0.4, g: 0.3, L: 1.05, alt: [0.55, 0.7], cola: 0.5 },
  lobo:   { cab: 0.38, pata: 0.44, g: 0.3, L: 1.2, alt: [0.85, 0.95], cola: 0.42 },
  zorro:  { cab: 0.44, pata: 0.34, g: 0.27, L: 1.05, alt: [0.4, 0.46], cola: 0.44 },
  oso:    { cab: 0.4, pata: 0.3, g: 0.46, L: 1.25, alt: [1.05, 1.25], cola: 0.3 },
  conejo: { cab: 0.5, pata: 0.14, g: 0.42, L: 0.78, alt: [0.2, 0.26], cola: 0.3 },
  raton:  { cab: 0.54, pata: 0.1, g: 0.44, L: 0.8, alt: [0.08, 0.1], cola: 0.55 },
  cerdo:  { cab: 0.46, pata: 0.24, g: 0.5, L: 1.15, alt: [0.7, 0.85], cola: 0.34 },
  leon:   { cab: 0.4, pata: 0.4, g: 0.33, L: 1.25, alt: [1.15, 1.3], cola: 0.5 },
  tigre:  { cab: 0.38, pata: 0.4, g: 0.33, L: 1.32, alt: [1.05, 1.2], cola: 0.55 },
};
const ALTO_CUAD = 0.955 * H;
/** el cuerpo de un cuadrúpedo en un instante: lo que necesitan su dibujo, sus anclas y la cámara */
function armarCuad(A, E) {
  let X = EXPR[E.expresion];
  if (E.micro) { X = Object.assign({}, X); for (const k of MICRO_CARA) if (typeof E.micro[k] === 'number') X[k] += E.micro[k]; if (typeof E.micro.ojo === 'string') X.ojo = E.micro.ojo; X.ps = lim(X.ps); X.pi = lim(X.pi); X.ab = Math.max(0.6, X.ab); X.pu = Math.max(0.4, X.pu); }
  const Q = A.cuad, Ht = ALTO_CUAD, kH = A.kH, anda = E.anda, fase = TAU * E.paso, sen = E.sentado, ech = Math.max(E.agachado * (1 - sen), E.expresion === 'dormido' ? 1 - sen : 0);
  const pL0 = Q.pata * Ht, pL = pL0 * (1 - 0.82 * ech), g = Q.g * Ht, Lb = Q.L * Ht, pg = Q.pg;
  const bote = 0.03 * Ht * anda * Math.abs(Math.sin(fase)) + (X.bota ? 5 * X.bota * Math.abs(Math.sin(E.t * 15)) : 0) - (X.respira ? 2 * Math.sin(E.t * 1.7) : 0);
  const xB = CX - 0.16 * Lb, yB = SUELO - pL - 0.38 * g - bote, yB0 = SUELO - pL0 - 0.38 * g;
  // sentado: el tronco gira sobre la cadera de atrás, que baja hasta el suelo
  const th = -sen * 34 * RAD, c = Math.cos(th), s = Math.sin(th), px = xB - 0.34 * Lb, py = yB + 0.1 * g, baja = sen * (pL - 0.12 * g), ade = sen * 0.1 * Lb;
  const m = (x, y) => [px + (x - px) * c - (y - py) * s + ade, py + (x - px) * s + (y - py) * c + baja];
  // cabeza: delante y arriba del tronco; al sentarse sube con él, y echado baja y se adelanta
  const hy0 = SUELO - Ht + kH * A.b - yB0, hx = xB + 0.5 * Lb + Q.cabX * kH * A.a;
  const hc = m(hx - sen * 0.16 * Lb + ech * 0.06 * Lb, yB + hy0 * (1 - 0.28 * ech) + sen * 0.1 * Lb);
  const rot = (A.ladeo + X.ladeo + E.ladeo + 5 * E.cabeceo + X.inc * 0.5 + (X.mareo ? 5 * Math.sin(E.t * 3.1) : 0) + 2 * anda * Math.sin(2 * fase) + 8 * ech) * RAD;
  const cabX = hc[0] + X.cabx * A.a * kH, cabY = hc[1] + 0.03 * A.b * kH * E.cabeceo, cr = Math.cos(rot), sr = Math.sin(rot);
  let abre = 0;
  if (E.boca > 0.02) { const v = VIS[E.visema]; abre = (v ? v.d * (0.62 + 0.38 * E.boca) : E.boca) * 0.85; } else if (X.bf === 'abierta' || X.bf === 'o') abre = X.bo;
  const mand = 0.1 * lim(abre * (1 + 0.3 * E.enfasis), 0, 1.3) + 0.075 * Math.abs(E.mastica || 0), yM = 0.25 * A.b;
  const enCab = (x, y) => { if (mand && y > yM) y += mand * 1.33 * (y - yM); return [cabX + kH * (x * cr - y * sr), cabY + kH * (x * sr + y * cr)]; };
  // patas: [cadera en el tronco, pie en el suelo]; en diagonal van a la vez
  const pata = (del, cerca) => {
    const ph = fase + (del === cerca ? 0 : Math.PI), hip = m(xB + (del ? 0.3 : -0.33) * Lb + (cerca ? 0.035 : -0.045) * Lb, yB + 0.16 * g);
    const va = Math.sin(ph) * 0.15 * Lb * anda, sube = Math.max(0, Math.cos(ph)) * 0.3 * pL * anda;
    let fx2 = hip[0] + va + (del ? ech * 0.2 * Lb + sen * 0.02 * Lb : ech * 0.16 * Lb), fy2 = SUELO - sube - 0.3 * pg;
    const plegada = !del && sen > 0.5;   // sentado, la de atrás va doblada: el muslo junto al cuerpo y el pie adelantado
    if (plegada) fx2 = hip[0] + 0.24 * Lb;
    return { hip, pie: [fx2, fy2], rod: [(hip[0] + fx2) / 2 + (del ? 0.01 : -0.05) * Lb * (1 - sen) * (1 - ech), (hip[1] + fy2) / 2], del, cerca, plegada };
  };
  return { cuad: true, X, enCab, fx: 0.045 * A.a * E.mx, fy: (0.035 * E.my + X.baja) * A.b, fase, anda, cab: { x: cabX, y: cabY }, m, xB, yB, g, Lb, pL, sen, ech, rot,
    patas: [pata(true, false), pata(false, false), pata(false, true), pata(true, true)] };
}
function pintaCuadrupedo(L, A, S, E, ctx) {
  const AN = A.animal, Q = A.cuad, c = AN.c, G = A.G, m = S.m, xB = S.xB, yB = S.yB, g = S.g, Lb = S.Lb, pg = Q.pg, lejos2 = oscuro(c, 0.84), atras = E.espaldas;
  const M = (pts) => pts.map((p) => m(p[0], p[1]));
  const pata = (p) => {
    const col2 = p.cerca ? c : lejos2, pie = ovo(p.pie[0] + 0.3 * pg, p.pie[1] - 0.05 * pg, 0.78 * pg, 0.42 * pg, 0, 0, 2.3, 16);
    if (p.plegada) { L.grupo([{ p: circ(p.hip[0] + 0.05 * Lb, SUELO - 0.3 * g, 0.34 * g, 22), c: col2, w: G }, { p: ovo(p.pie[0], SUELO - 0.36 * pg, 0.95 * pg, 0.42 * pg, 0, 0, 2.3, 16), c: col2, w: G }]); return; }
    L.grupo([{ p: tubo([p.hip, p.rod, [p.pie[0], p.pie[1] - 0.1 * pg]], [pg * 1.2, pg * 1.0, pg * 0.88]), c: col2, w: G }, { p: pie, c: col2, w: G }]);
  };
  // la cola, por detrás de todo
  colaAnimal(L, A, m, xB - 0.47 * Lb, yB - 0.12 * g, Q.cola * ALTO_CUAD, Math.max(0.6 * pg, 0.022 * H), 0.03 * Lb * Math.sin(S.fase) * S.anda, 0.02 * Lb, 0.02 * g);
  pata(S.patas[0]); pata(S.patas[1]);
  // el tronco y el cuello, una sola forma
  const tronco = M(ovo(xB, yB, 0.5 * Lb, 0.5 * g, 0, 0, 2.7, 44)), nb = m(xB + 0.36 * Lb, yB - 0.08 * g), cg = Math.min(0.78 * g, 1.5 * A.kH * A.a);
  const cuello = tubo([nb, [mix(nb[0], S.cab.x, 0.6), mix(nb[1], S.cab.y, 0.55)], [S.cab.x - 0.1 * A.kH * A.a, S.cab.y + 0.2 * A.kH * A.b]], [cg, cg * 0.92, cg * 0.82]);
  L.grupo([{ p: cuello, c, w: G }, { p: tronco, c, w: G }]);
  L.dentro(tronco, () => {
    L.plano(M(ovo(xB + 0.04 * Lb, yB + 0.42 * g, 0.44 * Lb, 0.26 * g, 0, 0, 2.2, 28)), AN.claro);
    if (AN.rayas) for (const f of [-0.3, -0.14, 0.02, 0.18, 0.32]) L.plano(M(tubo([[xB + f * Lb, yB - 0.56 * g], [xB + (f - 0.03) * Lb, yB + 0.02 * g]], [0.045 * Lb, 0.008 * Lb])), AN.osc);
  });
  pata(S.patas[2]); pata(S.patas[3]);
  pintaCabeza(L, A, S, E, atras);
}

// ---------------------------------------------------------------------------------------------------------------------
// El humano entero
// ---------------------------------------------------------------------------------------------------------------------
// las orejas del bulto: dos picos, dos bolas o dos orejas largas pegadas al borde de arriba; `fuera` lleva tinta, `dentro` tapa la unión
function orejasBulto(A) {
  const a = A.a, b = A.b, t = A.orejitas, o = [];
  for (const s of [-1, 1]) {
    if (t === 'redonda') { o.push({ fuera: ovo(s * 0.62 * a, -0.92 * b, 0.3 * a, 0.3 * a, 0, 0, 2, 18), dentro: ovo(s * 0.6 * a, -0.86 * b, 0.22 * a, 0.22 * a, 0, 0, 2, 14) }); continue; }
    const Z = A.zancudo && t !== 'larga';   // medido en el alto del canal: orejas en las esquinas, de medio ancho y 0,42 del alto del cuerpo
    const h = t === 'larga' ? 0.55 : Z ? 0.42 : 0.26, x0 = s * (Z ? 0.97 : 0.88) * a, x1 = s * (Z ? 0.45 : 0.3) * a, xp = s * (t === 'larga' ? 0.62 : Z ? 0.86 : 0.8) * a, yb = -0.74 * b, yp = -(1 + h) * b;
    o.push({ fuera: [[x0, yb], [xp, yp], [x1, -0.9 * b], [x1, yb]], dentro: [[x0 - s * 0.1 * a, yb + 0.02 * b], [xp - s * 0.04 * a, yp + 0.12 * b], [x1 + s * 0.08 * a, -0.86 * b], [x1, yb + 0.06 * b]] });
  }
  return o;
}
function pintaCabeza(L, A, S, E, atras) {
  const X = S.X, K = (pts) => pts.map((p) => S.enCab(p[0], p[1])), Kf = (pts) => pts.map((p) => S.enCab(p[0] + S.fx, p[1] + S.fy));
  const G = A.G, GP = G * 0.92, pf = A.peloF, cp = A.pelo.color, or = A.oreja;
  // BAJO EL SOMBRERO NO ASOMA PELO (el dueño, 13-12-2026: «había un poco de pelo donde no debía»): con un sombrero que tapa la coronilla, el
  // pelo (rizos, moño, tupé) se pinta solo de su borde para abajo; lo de arriba lo lleva dentro. Los que no la tapan (lazo, cinta, flor…) no.
  const Q = A.sombrero && !SOMB_ABIERTO.has(A.sombrero.tipo) ? A.sombQ : null;
  const pelo = Q ? (fn) => L.dentro(K([[-9 * A.a, Q.yS - 0.02 * A.b], [9 * A.a, Q.yS - 0.02 * A.b], [9 * A.a, 9 * A.b], [-9 * A.a, 9 * A.b]]), fn) : (fn) => fn();
  const AN = A.animal;
  const UNA = A.bulto;   // el bulto ya viene pintado de una sola línea (`pintaBultoLinea`): aquí solo va lo de dentro
  if (atras) {
    if (!UNA) pintaSombrero(L, A, K, 'detras', true);
    if (AN) { pintaOrejasAnimal(L, A, K, 'detras', true); }
    else if (!UNA) for (const s of [-1, 1]) L.forma(K(ovo(s * (bordeDer(A.craneoP, or.y, A.a) + or.rx * 0.25), or.y, or.rx * 0.7, or.ry, 0, 0, 2, 16)), A.piel, A.G2);
    if (!UNA) L.forma(K(A.craneoP), A.piel, G);
    if (AN) { pintaRayasAnimal(L, A, K, true); pintaOrejasAnimal(L, A, K, 'encima', true); }
    const g = []; if (pf.nuca) g.push({ p: K(pf.nuca), c: cp, w: GP }); for (const p of pf.detras) g.push({ p: K(p), c: cp, w: GP });
    if (g.length) pelo(() => L.grupo(g));
    pintaSombrero(L, A, K, '', true);
    pintaSombrero(L, A, K, 'encima', true);
    return;
  }
  if (!UNA) pintaSombrero(L, A, K, 'detras');
  pelo(() => { for (const p of pf.antes) L.forma(K(p), cp, GP); });
  if (AN) pintaOrejasAnimal(L, A, K, 'detras', false);
  if (!UNA) L.grupo([{ p: K(A.craneoP), c: A.piel, w: G }, ...(A.orejitas ? orejasBulto(A).map((o) => ({ p: K(o.fuera), c: A.piel, w: G })) : [])]);   // la cabeza con sus orejas, una sola línea
  if (AN) { pintaRayasAnimal(L, A, K, false); pintaHocico(L, A, K, Kf); pintaOrejasAnimal(L, A, K, 'encima', false); }
  if (A.barbaF) L.forma(K(A.barbaF), A.cBarba, A.G2);
  if (pf.encima.length) pelo(() => L.grupo(pf.encima.map((p) => ({ p: K(p), c: cp, w: GP }))));
  if (!AN && A.dibujo !== 'simple') L.forma(K(ovo(or.x, or.y, or.rx, or.ry, -0.14, 0.08, 2, 20)), A.piel, A.G3 * 1.2);   // el monigote va sin orejas
  pintaSombrero(L, A, K);
  if (A.dibujo !== 'simple') pintaRubor(L, A, X, Kf);
  pintaBoca(L, A, S, E, X, Kf);
  if (AN) pintaDientesAnimal(L, A, E, X, Kf);
  pintaBigote(L, A, Kf, E, X);
  pintaGafas(L, A, Kf, K, 'antes');
  pintaOjos(L, A, S, E, X, Kf);
  pintaGafas(L, A, Kf, K, 'despues');
  pintaNariz(L, A, Kf);
  pintaCejas(L, A, E, X, Kf);
  pintaSombrero(L, A, K, 'encima');
}

/**
 * El collar: cadena dorada y colgante con la piedra del color pedido sobre el pecho, como en personaje.js (`collar: '#color'`, con
 * `brilloCollar` 0..1 y `collarRajado`). `en(x, y)` pasa del cuerpo al lienzo; (cx, y0) es el cuello a la altura de los hombros,
 * `sep` la media anchura de la cadena arriba, `caida` lo que baja y `u` el tamaño del colgante.
 */
function pintaCollar(L, A, E, ctx, en, cx, y0, sep, caida, u) {
  const oro = '#e8c25a', yc = y0 + caida, C = [];
  for (let i = 0; i <= 12; i++) { const s = i / 6 - 1; C.push(en(cx + s * sep, yc - caida * s * s)); }   // de hombro a hombro
  L.plano(tuboLinea(C, [7 * u + 2 * A.G3]), A.tinta); L.plano(tuboLinea(C, [7 * u]), oro);
  const rx = 25 * u, ry = 32 * u, q = en(cx, yc), p = en(cx, yc + ry + 2 * u);
  if (E.brilloCollar > 0 && typeof ctx.createRadialGradient === 'function') {
    const g = ctx.createRadialGradient(p[0], p[1], 6 * u, p[0], p[1], 90 * u);
    g.addColorStop(0, 'rgba(255,70,50,' + (0.75 * E.brilloCollar).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,70,50,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], 90 * u, 0, TAU); ctx.fill();
  }
  L.forma(circ(q[0], q[1], 8 * u, 12), oro, A.G3 * 0.7);                                             // la anilla
  L.forma(ovo(p[0], p[1], rx, ry, 0, 0, 2, 28), E.collar, A.G3);                                     // la piedra
  L.plano(ovo(p[0] - 9 * u, p[1] - 10 * u, 6 * u, 11 * u, -0.4, 0, 2, 14), 'rgba(255,255,255,0.55)');   // su brillo
  if (E.collarRajado) L.plano(tuboLinea([[p[0] + 5 * u, p[1] - ry + 3 * u], [p[0] - 6 * u, p[1] - 9 * u], [p[0] + 7 * u, p[1] + 3 * u], [p[0] - 5 * u, p[1] + 17 * u], [p[0] + 3 * u, p[1] + ry - 2 * u]], [5 * u]), E.brilloCollar > 0 ? '#ff5a3c' : '#f4ecd8');
}

/**
 * El bulto, de UNA SOLA LÍNEA (el dueño, 14-12-2026: «sus personajes son de una sola línea… las patas son parte del torso, una línea
 * continua, y los brazos también»): cuerpo, orejas, patas y brazos son una misma silueta, sin rayas donde se juntan. Los brazos acaban
 * redondos, sin dedos. El brazo cuya mano cae DENTRO del cuerpo no puede ser parte del contorno: va dibujado encima, con su línea.
 */
function pintaBultoLinea(L, A, S, E, ctx) {
  const atras = E.espaldas, G = A.G, c = A.piel, K = (pts) => pts.map((p) => S.enCab(p[0], p[1])), cuerpo = A.palo ? pasa(S.M, A.torsoP) : K(A.craneoP);
  const pg0 = A.zancudo ? 0.46 * A.a : A.piernaG0 * 0.8, pg1 = A.zancudo ? 0.46 * A.a : A.piernaG1 * 0.86;   // el zancudo (medido): patas finas, el 23 % del ancho del cuerpo cada una…
  const pc = (S.piernas[0].cad[0] + S.piernas[1].cad[0]) / 2, pk = A.zancudo ? (0.77 * A.a) / Math.max(1, A.sep) : 1, abre = (q, p) => [p.ax + (p.ax > pc ? 1 : -1) * (0.77 * A.a - A.sep) + (q[0] - p.ax) * 0.35, q[1]];   // …y en los bordes: entre las dos queda un arco ancho
  const tubo = (cam, w0, w1) => { const f = cam[cam.length - 1]; return [{ p: tuboLinea(cam, [w0, w1]), c, w: G }, { p: circ(f[0], f[1], w1 / 2, 14), c, w: G }]; };
  const brazo = (b) => tubo(trazaBrazo(A, b).camino, A.brazoG0, A.brazoG1);
  const pataZ = (p) => {   // del rincón de abajo del cuerpo (que se inclina con él) al pie: sin escalón en la cadera
    const s = p.ax > pc ? 1 : -1, yF = Math.min(p.ay, SUELO - pg1 / 2 - 1.6 * G), pie = [abre([p.ax, 0], p)[0], yF], arr = S.enCab(s * 0.77 * A.a, 0.55 * A.b);
    const rod = [(arr[0] + pie[0]) / 2 + 0.35 * (p.rod[0] - (p.cad[0] + p.ax) / 2), (arr[1] + pie[1]) / 2];
    return qb(arr, [2 * rod[0] - (arr[0] + pie[0]) / 2, rod[1]], pie, 12);
  };
  if (!A.palo) pintaSombrero(L, A, K, 'detras', atras);
  const formas = [{ p: cuerpo, c, w: G }], encima = [];
  if (A.orejitas) for (const o of orejasBulto(A)) formas.push({ p: K(o.fuera), c, w: G });
  for (const p of S.piernas) formas.push({ p: tuboLinea(A.zancudo ? pataZ(p) : caminoPierna(p), [pg0, pg1]), c, w: G }, A.zancudo ? { p: circ(abre([p.ax, 0], p)[0] + 0.12 * pg1 * (p.ax > pc ? 1 : -1), Math.min(p.ay + 0.1 * pg1, SUELO - pg1 / 2 - 1.6 * G), pg1 / 2, 14), c, w: G } : { p: zapatoEn(A, p, 'descalzo').cuerpo, c, w: G });
  // el brazo que cuelga pegado al costado sale un poco hacia fuera: así es un bulto del contorno y no una raya cerrada dentro del cuerpo
  const alCostado = (b) => {
    if (A.palo || !dentroDe(cuerpo, b.mx, b.my)) return b;
    const xs = xsEn(cuerpo, b.my); if (!xs || xs.length < 2) return b;
    const x0 = Math.min(...xs), x1 = Math.max(...xs), medio = (x1 - x0) / 2, borde = b.mx > (x0 + x1) / 2 ? x1 : x0, s = borde === x1 ? 1 : -1;
    if (Math.abs(borde - b.mx) > 0.42 * medio) return b;   // la mano va a la panza o al pecho: ese brazo sí cruza por delante
    const dx = borde + s * 1.5 * A.brazoG1 - b.mx; return { ...b, mx: b.mx + dx, cx: b.cx + 0.6 * dx };
  };
  for (const b0 of S.brazos) { const b = alCostado(b0); if (!atras && dentroDe(cuerpo, b.mx, b.my)) encima.push(b); else formas.push(...brazo(b)); }
  L.grupo(formas);
  if (A.palo && A.costura && !atras) {   // la costura del pecho (`costura: true`): una raya de arriba abajo con puntadas cruzadas
    const T = A.T, y0 = T.yH + 0.12 * T.torsoL, y1 = T.yCad - 0.02 * T.torsoL, w = 0.3 * T.hw, g = A.G * 0.5;
    L.trazo([ap(S.M, CX, y0), ap(S.M, CX, y1)], [g, g]);
    for (let i = 0; i < 4; i++) { const y = y0 + (y1 - y0) * (0.12 + 0.25 * i); L.trazo([ap(S.M, CX - w, y), ap(S.M, CX + w, y)], [g, g]); }
  }
  if (A.palo) for (const b of encima) L.grupo(brazo(b));   // cabeza y cuerpo: la cabeza va encima de todo, también del brazo que sube
  pintaCabeza(L, A, S, E, atras);
  if (!A.palo) for (const b of encima) L.grupo(brazo(b));
  pintaLoQueLleva(L, ctx, A, S);
}

function pintaHumano(L, A, S, E, ctx) {
  if (A.bulto || A.palo) { pintaBultoLinea(L, A, S, E, ctx); return; }
  const atras = E.espaldas, T = A.T, torsoC = pasa(S.M, A.torsoP), faldon = A.prenda.largoK > 0.02 ? faldonEn(A, S) : null, pf = A.peloF;
  const K = (pts) => pts.map((p) => S.enCab(p[0], p[1]));
  const brazos = (capa, desde = 0) => {
    const o = S.objeto, toca = o && o.oculto && o.capa === capa && (capa !== CARA || desde > 0 || atras);   // con su brazo va solo lo que queda escondido tras el cuerpo
    if (toca && !o.O.tapa) pintaObjeto(L, ctx, A, o);
    for (const i of [1, 0]) if (S.brazos[i].capa === capa) pintaBrazo(L, A, S.brazos[i], capa === DETRAS ? null : torsoC, desde);
    if (toca && o.O.tapa) pintaObjeto(L, ctx, A, o);
  };
  const capa = () => {
    if (!A.comp.has('capa')) return;
    const y1 = Math.min(SUELO - 40, T.yCad + 0.55 * A.piernaL), w = T.hw + 10, sw = 6 * Math.sin(S.fase) * S.anda;
    L.forma(rpoly([[...ap(S.M, CX - w, T.yH + 6), 10], [...ap(S.M, CX + w, T.yH + 6), 10], [CX + w * 1.5 + sw, y1, 14], [CX - w * 1.5 + sw, y1, 14]]), A.cComp || (A.prenda.c2 === CREMA ? '#a8322d' : A.prenda.c2), A.G);
  };
  const alas = () => {
    const m = A.comp.has('alas_murcielago'); if (!m && !A.comp.has('alas')) return;
    pintaAlas(L, A, (x, y) => ap(S.M, x, y), CX, T.yH + 0.3 * T.torsoL, T.hw, 0.8 * T.torsoL + 0.04 * H, m, A.cComp || (m ? '#3b3340' : '#f4f1ea'));
  };
  const hombreras = () => {   // sobre el hombro, por delante del brazo: las de una armadura, redondas; las de un uniforme, doradas
    if (!A.comp.has('hombreras')) return;
    const arm = A.prenda.tipo === 'armadura', c = A.cComp || (arm ? oscuro(A.prenda.c, 0.82) : ORO), g = A.brazoG0, k = arm ? 1.2 : 1;
    for (const i of [1, 0]) { const b = S.brazos[i]; if (b.capa === DETRAS && !atras) continue; L.forma(ovo(b.hx + b.lado * 0.08 * g, b.hy - 0.36 * g, (0.66 * g + 12) * k, (0.4 * g + 9) * k, b.lado * 0.3 + S.inc, 0, 2.4, 20), c, A.G3); }
  };
  if (atras) {
    // De espaldas todo va al revés («los brazos, de último, atrás del cuerpo. Desde esta perspectiva», el dueño, 08-12-2026): los brazos quedan
    // al otro lado del cuerpo y se pintan los primeros, también los que cuelgan a los lados; por encima del cuerpo solo van los que se llevan
    // a la espalda (`atras`, o la mano que va a por el arma).
    brazos(CARA); brazos(FRENTE); brazos(LADO);
    pintaArma(L, ctx, A, S, 'cinto');
    pintaPiernas(L, A, S);
    pintaPrenda(L, A, S, torsoC, faldon, true);
    if (A.animal) { if (A.prenda.tipo === 'desnudo') pintaBarrigaAnimal(L, A, S, torsoC, true); pintaColaAnimal(L, A, S, true); }
    capa();
    brazos(DETRAS);
    hombreras();
    pintaCabeza(L, A, S, E, true);
    pintaLoQueLleva(L, ctx, A, S);
    alas();                             // de espaldas, las alas van por encima de todo…
    pintaArmaEncima(L, ctx, A, S);      // …menos del arma que lleva a la espalda
    return;
  }
  alas();
  if (A.animal) pintaColaAnimal(L, A, S, false);
  if (pf.detras.length) L.grupo(pf.detras.map((p) => ({ p: K(p), c: A.pelo.color, w: A.G * 0.92 })));
  pintaArma(L, ctx, A, S, 'espalda', 'madera');
  capa();
  brazos(DETRAS);
  pintaPiernas(L, A, S);
  pintaPrenda(L, A, S, torsoC, faldon, false);
  if (A.animal && A.prenda.tipo === 'desnudo') pintaBarrigaAnimal(L, A, S, torsoC, false);
  pintaArma(L, ctx, A, S, 'espalda', 'cuerda');   // la cuerda del arco terciado, por delante del cuerpo
  pintaPiernas(L, A, S, true);        // agachado o sentado: las rodillas, por delante del torso
  if (E.collar) { const caida = 0.3 * T.torsoL; pintaCollar(L, A, E, ctx, (x, y) => ap(S.M, x, y), CX, T.yH + 4, 0.55 * T.hw, caida, lim(caida / 80, 0.6, 1.3)); }
  pintaArma(L, ctx, A, S, 'cinto');
  brazos(LADO); brazos(FRENTE);
  hombreras();
  brazos(CARA);                       // los brazos que van a la cara: enteros antes de la cabeza…
  pintaCabeza(L, A, S, E, false);
  brazos(CARA, 0.42);                 // …y el antebrazo otra vez, por delante de ella
  // cualquier otra mano que llegue a la cabeza (probar algo con el dedo, una articulación) va también por encima de la cabeza y la cara
  // (el dueño, 12-12-2026: Loretta probaba la tarta y su mano se veía por detrás de la cabeza). No el brazo lejano al andar (DETRAS).
  for (const i of [1, 0]) {
    const m = S.brazos[i]; if (m.capa === DETRAS || m.capa === CARA) continue;
    if (A.bulto) { pintaBrazo(L, A, m, torsoC, 0); continue; }   // el bulto es todo «cabeza»: sus brazos salen de los costados y van por delante de él
    if (A.dibujo === 'simple' && m.my < S.cab.y + 0.25 * A.b) continue;   // el monigote tiene la cabeza enorme: el brazo levantado pasa por detrás de ella (el dueño, 14-12-2026)
    const dx = (m.mx - S.cab.x) / (A.a + 70 * A.manoK), dy = (m.my - S.cab.y) / (A.b + 70 * A.manoK);
    if (dx * dx + dy * dy < 1) pintaBrazo(L, A, m, torsoC, 0.42);
  }
  pintaLoQueLleva(L, ctx, A, S);
}

// ---------------------------------------------------------------------------------------------------------------------
// El monstruo entero: cola, cuernos, orejas y cresta por detrás; patas; el bulto con su panza y sus manchas; brazos; cara
// ---------------------------------------------------------------------------------------------------------------------
function pintaMonstruo(L, A, S, E, ctx) {
  const X = S.X, K = (pts) => pts.map((p) => S.enCab(p[0], p[1])), Kf = (pts) => pts.map((p) => S.enCab(p[0] + S.fx, p[1] + S.fy));
  const G = A.G, G2 = A.G2, a = A.a, b = A.b, c = A.piel, atras = E.espaldas, B = A.bulto, cuerpo = K(A.cuerpoP);
  const pb = (t) => ptoBulto(B, t * RAD), fuera = (t) => { const p = pb(t - 2), q = pb(t + 2), dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1; return [dy / d, -dx / d]; };   // normal hacia fuera
  const brazos = (capa, desde = 0, boca = null) => {   // `boca`: { P, zona } de pintaBoca, cuando el antebrazo se repite por encima de ella
    const o = S.objeto, toca = o && o.oculto && o.capa === capa && (capa !== CARA || desde > 0 || atras);   // con su brazo va solo lo que queda escondido tras el cuerpo
    if (toca && !o.O.tapa) pintaObjeto(L, ctx, A, o);
    for (const i of [1, 0]) if (S.brazos[i].capa === capa) pintaBrazo(L, A, S.brazos[i], capa === DETRAS ? null : cuerpo, boca ? antebrazoSobre(A, S.brazos[i], boca.zona, desde) : desde, boca ? boca.P : null);
    if (toca && o.O.tapa) pintaObjeto(L, ctx, A, o);
  };
  const cola = () => {
    const q = A.cola; if (!q) return;
    const mov = 8 * Math.sin(S.fase) * S.anda, xB = bordeIzq(A.craneoP, 0.6 * b, -a), p = [[xB + 0.2 * a, 0.6 * b], [xB - 0.5 * q.l, 0.8 * b], [xB - 0.95 * q.l, 0.5 * b + mov * 0.5], [xB - 0.72 * q.l, 0.14 * b + mov]];
    if (q.tipo === 'corta') { L.forma(K(tubo([[xB + 0.2 * a, 0.6 * b], [xB - 0.34 * q.l, 0.56 * b + mov]], [q.g * 1.5, q.g * 0.5])), c, G); return; }
    const fin = p[3], g = [{ p: K(tubo(p, [q.g * 1.5, q.g * 1.15, q.g * 0.8, q.tipo === 'maza' ? q.g * 0.6 : 4])), c, w: G }];
    if (q.tipo === 'maza') g.push({ p: K(circ(fin[0], fin[1], q.g * 0.95)), c, w: G });
    L.grupo(g);
    if (q.tipo === 'maza') for (const an of [180, 235, 290]) { const u = [Math.cos(an * RAD), Math.sin(an * RAD)], o = [fin[0] + u[0] * q.g * 0.9, fin[1] + u[1] * q.g * 0.9]; L.forma(K([[o[0] - u[1] * 9, o[1] + u[0] * 9], [o[0] + u[1] * 9, o[1] - u[0] * 9], [o[0] + u[0] * q.g * 0.7, o[1] + u[1] * q.g * 0.7]]), HUESO, A.G3); }
  };
  const adornos = () => {   // lo que nace del bulto y queda detrás de su línea
    const cu = A.cuernos, or = A.orejasM, cr = A.cresta;
    const punta = (t, l, g, color, gt = G2) => { const o = pb(t), n = fuera(t), tx = -n[1], ty = n[0]; L.forma(K(rpoly([[o[0] - tx * g / 2 - n[0] * 8, o[1] - ty * g / 2 - n[1] * 8, 0], [o[0] + tx * g / 2 - n[0] * 8, o[1] + ty * g / 2 - n[1] * 8, 0], [o[0] + n[0] * l, o[1] + n[1] * l, 4]])), color, gt); };
    if (cr && cr.tipo === 'pinchos') for (let i = 0; i < cr.n; i++) punta(250 - (i * 62) / Math.max(1, cr.n - 1), cr.l * (1 - 0.1 * i), cr.l * 0.85, A.cCuernos);
    if (cr && cr.tipo === 'pelo' && !A.sombrero) for (const [t, k] of [[252, 0.8], [266, 1.25], [280, 0.9]]) punta(t, cr.l * 1.4 * k, cr.l * 0.7, oscuro(c, 0.62));   // el penacho no asoma por un sombrero
    if (or) for (const s of [-1, 1]) {
      const t = 270 + s * (or.tipo === 'caida' || or.tipo === 'aleta' ? 68 : 46), o = pb(t), n = fuera(t), l = or.l * (s > 0 ? 0.9 : 1);
      if (or.tipo === 'punta') punta(t, l, l * 0.8, c, G);
      else if (or.tipo === 'redonda') L.forma(K(circ(o[0] + n[0] * l * 0.3, o[1] + n[1] * l * 0.3, l * 0.52)), c, G);
      else if (or.tipo === 'caida') L.forma(K(ovo(o[0] + n[0] * l * 0.2, o[1] + l * 0.45, l * 0.3, l * 0.62, s * 0.25, 0, 2, 18)), c, G);
      else L.forma(K([[o[0] - n[0] * 10, o[1] - l * 0.5], [o[0] + n[0] * l, o[1] - l * 0.62], [o[0] + n[0] * l * 0.6, o[1] - l * 0.2], [o[0] + n[0] * l * 1.1, o[1] + l * 0.05], [o[0] + n[0] * l * 0.6, o[1] + l * 0.28], [o[0] + n[0] * l * 0.9, o[1] + l * 0.6], [o[0] - n[0] * 10, o[1] + l * 0.5]]), c, G);
    }
    if (cu) {
      const curva = (t, l, g, s, k) => { const o = pb(t), n = fuera(t); return tubo([[o[0] - n[0] * 10, o[1] - n[1] * 10], [o[0] + n[0] * l * 0.5 + s * k * l * 0.2, o[1] + n[1] * l * 0.5], [o[0] + n[0] * l * 0.75 - s * k * l * 0.05, o[1] + n[1] * l * 0.75 - k * l * 0.4]], [g, g * 0.72, 3]); };
      if (cu.tipo === 'uno') punta(272, cu.l * 1.15, cu.g * 1.2, A.cCuernos, G);
      else if (cu.tipo === 'antena') for (const s of [-1, 1]) { const t = 270 + s * cu.ang * 0.7, o = pb(t), n = fuera(t), e = [o[0] + n[0] * cu.l * 1.2 + s * 8, o[1] + n[1] * cu.l * 1.2]; L.grupo([{ p: K(tubo([[o[0] - n[0] * 8, o[1] - n[1] * 8], e], [13, 10])), c, w: G2 }, { p: K(circ(e[0], e[1], cu.g * 0.42 + 6)), c: A.cCuernos, w: G2 }]); }
      else for (const s of [-1, 1]) {
        const k = s > 0 ? 0.9 : 1;
        if (cu.tipo === 'cono') punta(270 + s * cu.ang, cu.l * k, cu.g * k, A.cCuernos, G);
        else if (cu.tipo === 'curvo') L.forma(K(curva(270 + s * cu.ang, cu.l * 1.1 * k, cu.g * k, s, 1)), A.cCuernos, G);
        else L.forma(K(curva(270 + s * 64, cu.l * 1.15 * k, cu.g * 1.1 * k, s, 1.6)), A.cCuernos, G);
      }
    }
  };
  const patas = () => {
    for (const p of (S.atras ? [S.piernas[0], S.piernas[1]] : [S.piernas[1], S.piernas[0]])) {   // de espaldas, al revés
      const zp = zapatoEn(A, p, 'pata'), cam = caminoPierna(p);
      L.grupo([{ p: tuboLinea(cam, [A.piernaG0, A.piernaG1]), c, w: G }, { p: zp.cuerpo, c, w: G }]);
      adornaZapato(L, A, zp);
    }
  };
  const piel = () => {
    L.forma(cuerpo, c, G);
    L.dentro(cuerpo, () => {
      if (A.cPanza && !atras) L.plano(K(ovo(A.F * 0.5, 0.44 * b, 0.62 * a, 0.54 * b, 0, -0.1, 2.3, 28)), A.cPanza);
      if (A.manchas === 'topos') for (const m of A.listaManchas) { if (!atras && Math.abs(m[0] - A.F / a) < 0.5 && m[1] > -0.75 && m[1] < 0.2) continue; L.plano(K(circ(m[0] * a, m[1] * b, m[2] * a + 6, 12)), A.cManchas); }
      else if (A.manchas === 'rayas') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = (-0.5 + 0.3 * i) * b, x0 = bordeDer(A.craneoP, y, a) * s; L.plano(K(tubo([[x0 + s * 10, y - 0.02 * b], [x0 - s * 0.3 * a, y + 0.04 * b]], [0.11 * b, 0.02 * b])), A.cManchas); }
      else if (A.manchas === 'placas') for (let i = 0; i < 3; i++) { const y = (-0.76 + 0.25 * i) * b; L.forma(K(ovo(bordeIzq(A.craneoP, y, -a) + 0.13 * a, y, 0.17 * a, 0.115 * b, 0.1, 0, 2.4, 18)), A.cManchas, A.G3); }
    });
  };
  // lo que lleve puesto (solo si su ficha lo pide)
  const ropa = () => { if (A.prenda || A.comp.size) pintaRopaMonstruo(L, A, S, cuerpo, atras); };
  const capa = () => {
    if (!A.comp.has('capa')) return;
    const y0 = A.yHom - A.cabY - 0.4 * A.brazoG0, sw = 6 * Math.sin(S.fase) * S.anda;
    L.forma(K(rpoly([[-0.86 * a, y0, 14], [0.86 * a, y0, 14], [1.14 * a + sw, 0.92 * b, 16], [-1.14 * a + sw, 0.92 * b, 16]])), A.cComp || '#a8322d', G);
  };
  const alas = () => {
    const m = A.comp.has('alas_murcielago'); if (!m && !A.comp.has('alas')) return;
    pintaAlas(L, A, (x, y) => S.enCab(x, y), 0, A.yHom - A.cabY + 0.05 * b, 0.56 * a, 0.5 * b, m, A.cComp || (m ? oscuro(c, 0.6) : '#f4f1ea'));
  };
  if (atras) {
    // de espaldas, los brazos van los primeros, por detrás del cuerpo (también los que cuelgan); encima de él, solo los que se llevan a la espalda
    brazos(CARA); brazos(FRENTE); brazos(LADO); adornos(); pintaSombrero(L, A, K, 'detras', true); pintaArma(L, ctx, A, S, 'cinto'); patas(); piel(); ropa(); cola(); capa();
    pintaSombrero(L, A, K, '', true); pintaSombrero(L, A, K, 'encima', true);
    brazos(DETRAS);
    pintaLoQueLleva(L, ctx, A, S);
    alas();                             // de espaldas, las alas van por encima de todo…
    pintaArmaEncima(L, ctx, A, S);      // …menos del arma que lleva a la espalda
    return;
  }
  cola(); alas(); capa(); adornos(); pintaSombrero(L, A, K, 'detras'); pintaArma(L, ctx, A, S, 'espalda', 'madera'); brazos(DETRAS); patas(); piel(); ropa(); pintaArma(L, ctx, A, S, 'espalda', 'cuerda'); pintaArma(L, ctx, A, S, 'cinto');
  if (E.collar) pintaCollar(L, A, E, ctx, (x, y) => S.enCab(x, y), A.F * 0.5, 0.46 * b, 0.5 * a, 0.16 * b, lim(b / 320, 0.55, 1));   // sin cuello: cuelga bajo la boca
  pintaSombrero(L, A, K);
  // La boca de un monstruo va en la piel de su bulto y tiene tres cosas alrededor, en este orden (el dueño, 08-12-2026):
  //   · los HOMBROS, por debajo de ella: «pon la boca en layers delante de los hombros; no deben verse sobre la boca». El brazo entero se pinta
  //     antes que la boca, y del hombro al codo se queda ahí: una boca ancha (la carcajada de un monstruo estrecho, que tiene los hombros a su
  //     altura) le pasa por encima, entera, en vez de quedar mordida por el arranque del brazo o cruzada por su línea;
  //   · el ANTEBRAZO y la MANO, por encima: «cuando hablan y un brazo, mano u objeto pasa encima de la boca, debe tapar la boca». Si pasan por
  //     delante de ella se repintan después (del codo a la mano; los que van a la cara ya se repetían más abajo, desde 0,42);
  //   · lo que lleva en la mano, por delante de todo, como siempre (`pintaLoQueLleva`).
  // Los ojos, la nariz y las cejas siguen por encima de los brazos, como estaban. (Unas horas la boca fue por detrás del brazo entero y se
  // estrechaba para no meterse debajo del hombro: se veían los hombros encima de la boca y la boca, más corta.)
  pintaRubor(L, A, X, Kf);
  brazos(LADO); brazos(FRENTE); brazos(CARA);
  const boca = pintaBoca(L, A, S, E, X, Kf);
  for (const capa of [LADO, FRENTE]) for (const i of [1, 0]) {
    const b = S.brazos[i], d = b.capa === capa ? antebrazoSobre(A, b, boca.zona) : 0;
    if (d > 0) pintaBrazo(L, A, b, cuerpo, d, boca.P);
  }
  pintaGafas(L, A, Kf, K, 'antes');
  pintaOjos(L, A, S, E, X, Kf);
  pintaGafas(L, A, Kf, K, 'despues');
  pintaNariz(L, A, Kf);
  pintaCejas(L, A, E, X, Kf);
  pintaSombrero(L, A, K, 'encima');
  brazos(CARA, 0.42, boca);
  pintaLoQueLleva(L, ctx, A, S);
}

// ---------------------------------------------------------------------------------------------------------------------
// Lo que usa el motor
// ---------------------------------------------------------------------------------------------------------------------
/**
 * Pinta el personaje en el lienzo base de 900 x 1100 (quien llama ya ha hecho setTransform y clearRect). PURA: mismo
 * aspecto y mismo estado dan siempre el mismo dibujo.
 */
/**
 * LA CAÍDA (el dueño, 13-12-2026: «pensaba más como un ragdoll», y luego «más natural: cuando la gente se cae trata de poner los brazos en
 * el piso o en su cara, se protegen la cabeza y se encogen un poco»). Lo que hacen brazos y piernas de quien se cae:
 *  · en el aire (0,38 s) se defiende: el brazo del lado del suelo va a buscarlo para parar el golpe, el otro sube a taparse la cara o la
 *    cabeza, y las rodillas se doblan;
 *  · al dar en el suelo todo rebota y se sacude un momento, suelto, cada miembro a su ritmo (el muñeco de trapo), y el cuerpo bota;
 *  · y se queda encogido: las piernas recogidas, un brazo doblado junto a la cabeza y el otro apoyado en el suelo. Luego afloja un poco.
 * `x`: segundos desde que empieza a caer; `atras`: cae de espaldas; `r`: cuatro números 0..1 del personaje (cada uno cae a su manera);
 * `k`: 1, o lo que le queda mientras se levanta. Devuelve las cuatro articulaciones y `bote` (cuánto bota el cuerpo, 0..1).
 */
export function trapoDibu(x, atras, r = [0.3, 0.6, 0.2, 0.8], k = 1) {
  const T = 0.38, i = x - T, aire = i < 0 ? Math.sin((Math.PI / 2) * Math.max(0, x) / T) : Math.exp(-6 * i), u = (i < 0 ? 0 : 1 - Math.exp(-6 * i)) * k;
  const osc = (f, a, fase) => (i < 0 ? 0 : Math.exp(-a * i) * Math.cos(f * i + fase));
  const afloja = i > 0.9 ? 1 - Math.exp(-1.6 * (i - 0.9)) : 0, mez = Math.min(1, 4 * x / T) * k;
  const art = (A, R, n, amp) => {   // A: en el aire; R: en el suelo [encogido, aflojado]; cada valor [primera, segunda] articulación
    const v = (j) => k * (A[j] * aire * (1 - u) + (R[0][j] + (R[1][j] - R[0][j]) * afloja) * u + amp[j] * osc(11 + 5 * r[(n + j) % 4], 3.4, n * 1.9 + j));
    return [v(0), v(1)];
  };
  // el brazo del lado del suelo (va a pararlo: se tiende hacia él y acaba doblado, la mano junto a la cabeza) y el del lado del cielo (a la cara)
  const bs = art([54 + 10 * r[0], 14], [[15 + 6 * r[2], 30], [9 + 6 * r[2], 18]], 0, [8, 14]);
  const bc = art([128 + 14 * r[1], 58], [[150 + 10 * r[1], 104], [158 + 10 * r[1], 78]], 1, [26, 30]);
  const suelo = { hombro: Math.max(-30, Math.min(i < 0 ? 64 - 40 * (x / T) * (x / T) : 24, bs[0])), codo: bs[1], mezcla: mez }, cielo = { hombro: bc[0], codo: bc[1], mezcla: mez };
  // las piernas: se doblan en el aire y quedan recogidas (boca arriba, las rodillas hacia el pecho; boca abajo, las pantorrillas en alto)
  const P = atras ? [art([38, 62], [[62 + 12 * r[3], 104], [50 + 12 * r[3], 92]], 2, [20, 24]), art([18, 40], [[34 + 10 * r[2], 76], [14 + 10 * r[2], 40]], 3, [18, 20])]
    : [art([-14, 50], [[-6, 78 + 20 * r[3]], [-4, 56 + 20 * r[3]]], 2, [10, 26]), art([10, 30], [[10 + 6 * r[1], 44 + 14 * r[2]], [8 + 6 * r[1], 18 + 12 * r[2]]], 3, [10, 18])];
  const pierna = (p) => ({ cadera: p[0], rodilla: Math.max(0, p[1]), mezcla: mez }), cruza = r[0] > 0.5;
  return { brazoIzq: atras ? suelo : cielo, brazoDer: atras ? cielo : suelo, piernaIzq: pierna(P[cruza ? 1 : 0]), piernaDer: pierna(P[cruza ? 0 : 1]),
    bote: i < 0 ? 0 : Math.abs(Math.sin(i * 11)) * Math.exp(-5.5 * i) * k };
}

export function dibujarDibu(ctx, aspecto, estado) {
  const A = aspecto && aspecto._dibu ? aspecto : crearAspectoDibu(aspecto), E = leerEstado(estado), S = A.tipo === 'cuadrupedo' ? armarCuad(A, E) : armar(A, E);
  const L = crearLapiz(ctx, A.tinta, A.semillaN, E.hervor, A.hervor, A.dibujo === 'simple', A.dibujo === 'simple' && !A.color);
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = 1;
  if (A.encaje !== 1) { ctx.translate(CX, SUELO); ctx.scale(A.encaje, A.encaje); ctx.translate(-CX, -SUELO); }
  if (A.calco) pintaCalco(ctx, A, E, S); else if (A.tipo === 'monstruo') pintaMonstruo(L, A, S, E, ctx); else if (A.tipo === 'cuadrupedo') pintaCuadrupedo(L, A, S, E, ctx); else pintaHumano(L, A, S, E, ctx);
  ctx.restore();
  if (A.dibujo === 'simple' && (A.linea === 'rota' ? A.papel !== false : A.papel === true) && (A.relleno === '#ffffff' || A.papel === true)) granoPapel(ctx, A.relleno);   /* con cuerpo de color, sin grano: la línea queda negra */   // la línea continua va sin grano, como la rotoscopia
}

// ---------------------------------------------------------------------------------------------------------------------
// Recortes de foto (14-12-2026): en el estilo simple, una foto real recortada (PNG con fondo transparente) pegada sobre el dibujo: el
// pelo, la ropa, algo que lleva. Es lo único con color del cuadro y va a propósito mal encajada. Las fotos se cargan ANTES de crear
// el corto: `await cargarRecortes({ pelo: './recortes/pelo.png' })` en historia.js; en la ficha del personaje,
// `recortes: [{ imagen: 'pelo', en: 'cabeza', dy: -0.6, ancho: 2.4 }]`.
// ---------------------------------------------------------------------------------------------------------------------
const RECORTES = new Map();
/** La foto recortada ya cargada con ese nombre (o undefined): la usa el efecto `calco` para ponerle a la silueta el accesorio del personaje. */
export function recorteCargado(nombre) { return RECORTES.get(nombre); }
/** Carga las fotos recortadas ({ nombre: url }) y espera a que estén listas para pintarse. Devuelve los nombres que no cargaron. */
export async function cargarRecortes(mapa) {
  const fallos = [];
  await Promise.all(Object.entries(mapa || {}).map(async ([nombre, url]) => {
    const im = new Image(); im.src = url;
    try {
      await im.decode(); RECORTES.set(nombre, im);
      // la caja de lo que de verdad hay dibujado (sin el margen transparente): es con lo que se coloca y se mide
      try { const W = im.naturalWidth, H = im.naturalHeight, n = Math.min(1, 256 / Math.max(W, H)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * n)); c.height = Math.max(1, Math.round(H * n)); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height); const p = g.getImageData(0, 0, c.width, c.height).data; let a = c.width, b = -1, d = c.height, e = -1; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (p[(y * c.width + x) * 4 + 3] > 24) { if (x < a) a = x; if (x > b) b = x; if (y < d) d = y; if (y > e) e = y; } if (b >= a) im._caja = [a / n, d / n, (b - a + 1) / n, (e - d + 1) / n]; } catch (e) { /* sin permiso para leerla: se usa entera */ }
    } catch (e) { fallos.push(nombre); console.warn(`[motor] el recorte «${nombre}» (${url}) no carga`); }
  }));
  return fallos;
}
// MANOS DE FOTO (el dueño, 18-12-2026): una mano real recortada, a color, que el monigote saca hacia la cámara para gesticular. La figura
// se pone DE FRENTE, el brazo de esa mano apunta a la cámara (pose `al_frente`: un muñón en el hombro) y la foto va encima, así que no
// se ve brazo dibujado detrás. Son fotos de manos DERECHAS, sin antebrazo: van tal cual en el brazo derecho del personaje (`mano: 'izq'` del motor, a la izquierda del cuadro) y en espejo en el otro.
// `pulgar`: de qué lado de la foto cae el pulgar (-1 izquierda, 1 derecha) · `alto`: su tamaño, en alturas de la figura.
export const MANOS_FOTO = { apunta: { lado: 1, alto: 0.36, giro: 0 }, alto: { lado: -1, alto: 0.62, giro: 6, fuera: 0.1, sube: 0.13 }, dedo: { lado: -1, alto: 0.58, giro: 4, fuera: 0.1 } /* lado: el brazo donde la foto va TAL CUAL (-1 el de la izquierda del cuadro, 1 el de la derecha); en el otro, en espejo */ };
/** Carga las manos de foto del kit (`motor/kit/recortes/manos/`). `base`: dónde está el motor visto desde la página (en un corto, './motor/'). */
export async function cargarManosFoto(base = './motor/', cuales = Object.keys(MANOS_FOTO)) { return cargarRecortes(Object.fromEntries(cuales.map((n) => ['mano:' + n, base + 'kit/recortes/manos/' + n + '.png']))); }
function pintaManoFoto(ctx, E, C, x0, y0, k) {
  const M = E.manoFoto, p = C._foto; if (!M || !p) return;
  const D = MANOS_FOTO[M.imagen] || {}, im = RECORTES.get('mano:' + M.imagen) || RECORTES.get(M.imagen); if (!im) return;
  const caja = im._caja || [0, 0, im.naturalWidth, im.naturalHeight], t = E.t, dt = Math.max(0, t - E.tMano), u = Math.min(1, dt / 0.14);
  const entra = 0.55 + 0.45 * u + 0.16 * Math.sin(u * Math.PI);                  // sale de golpe: crece y se pasa un pelo
  const h = C.h * k * (D.alto || 0.42) * (M.escala || 1) * entra, w = h * caja[2] / caja[3], sg = E.mano ? 1 : -1, mu = M.quieta ? 0 : 1;
  const giro = (sg * (D.giro || 0) + (M.giro || 0)) * Math.PI / 180 + mu * 0.07 * Math.sin(t * 9);   // y se mueve un poco al gesticular
  const x = x0 + p[0] * k + ((M.dx || 0) + sg * (D.fuera ?? 0.34)) * w + mu * 0.03 * w * Math.sin(t * 7 + 1), y = y0 + p[1] * k + (M.dy || 0) * w + (0.02 - (D.sube || 0)) * h + mu * 0.035 * h * Math.sin(t * 9);
  ctx.save(); ctx.translate(x, y); ctx.rotate(giro); if (sg !== (D.lado || -1)) ctx.scale(-1, 1); /* cada foto va tal cual en su brazo (`lado`) y en espejo en el otro; antes: las fotos son de mano DERECHA (el dueño, 18-12-2026): tal cual en el brazo derecho del personaje y en espejo en el izquierdo */ ctx.drawImage(im, caja[0], caja[1], caja[2], caja[3], -w / 2, -h / 2, w, h); ctx.restore();
}
// dónde cae la cabeza (o el cuerpo) de una pose: la caja de los puntos de su franja de alto
function zonaCalco(C, f0, f1) {
  let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
  for (const l of [...(C.l || []), ...(C.cuerpos || [])]) for (let i = 0; i < l.length; i += 2) { const y = l[i + 1] / C.h; if (y >= f0 && y <= f1) { a = Math.min(a, l[i]); b = Math.max(b, l[i]); c = Math.min(c, l[i + 1]); d = Math.max(d, l[i + 1]); } }
  return a === Infinity ? [C.w / 2, C.h * (f0 + f1) / 2, C.w / 2] : [(a + b) / 2, (c + d) / 2, (b - a) / 2];
}
// Los puntos de una pose donde se cuelgan los accesorios (solo las figuras nuestras, que tienen ojos, nariz y brazos sueltos): se sacan
// del propio dibujo, así que siguen a la figura cuando cambia de pose. Todo en las unidades del dibujo.
function anclasCalco(C) {
  if (C._anc !== undefined) return C._anc;
  C._anc = null; if (!C.cuerpos || !C.tinta || C.tinta.length < 2) return null;
  const centro = (l) => { let x = 0, y = 0; for (let i = 0; i < l.length; i += 2) { x += l[i]; y += l[i + 1]; } return [x / (l.length / 2), y / (l.length / 2)]; };
  const o1 = centro(C.tinta[0]), o2 = centro(C.tinta[1]), ojos = [(o1[0] + o2[0]) / 2, (o1[1] + o2[1]) / 2], de = Math.hypot(o2[0] - o1[0], o2[1] - o1[1]), giro = Math.atan2(o2[1] - o1[1], o2[0] - o1[0]);
  const B = C.cuerpos[0], m = B.length / 2;
  // la cabeza: lo que el cuerpo tiene desde arriba hasta algo por debajo de los ojos
  let a = Infinity, b = -Infinity, ya = Infinity, yb = -Infinity, bx = 0, by = 0;
  for (let i = 0; i < m; i++) { const x = B[i * 2], y = B[i * 2 + 1]; bx += x / m; by += y / m; ya = Math.min(ya, y); yb = Math.max(yb, y); if (y <= ojos[1] + 1.2 * de) { a = Math.min(a, x); b = Math.max(b, x); } }
  if (a === Infinity) { a = ojos[0] - de; b = ojos[0] + de; }
  const cx = (a + b) / 2 * 0.6 + ojos[0] * 0.4;
  // la coronilla: el borde de arriba del cuerpo en esa vertical
  let cima = Infinity; for (let i = 0; i < m; i++) { const x1 = B[i * 2], y1 = B[i * 2 + 1], x2 = B[((i + 1) % m) * 2], y2 = B[((i + 1) % m) * 2 + 1]; if ((x1 - cx) * (x2 - cx) <= 0 && x1 !== x2) cima = Math.min(cima, y1 + (y2 - y1) * (cx - x1) / (x2 - x1)); }
  if (cima === Infinity) cima = ya;
  const nariz = C.tinta[2] ? centro(C.tinta[2]) : null;
  let bt = Infinity, bb = -Infinity, bmx = 0, bn = 0; for (const l of [...(C.lineas || []), ...(C.huecos || [])]) for (let i = 0; i < l.length; i += 2) { bt = Math.min(bt, l[i + 1]); bb = Math.max(bb, l[i + 1]); bmx += l[i]; bn++; }
  const boca = bn ? [bmx / bn, bt, bb] : [ojos[0], ojos[1] + de, ojos[1] + de * 1.3];
  // la mano de delante: la punta del último brazo (el que queda hacia donde mira la figura)
  const br = C.cuerpos[C.cuerpos.length - 1]; let mano = null, dm = -1; if (C.cuerpos.length > 1) for (let i = 0; i < br.length; i += 2) { const d = Math.hypot(br[i] - bx, (br[i + 1] - by) * 0.6); if (d > dm) { dm = d; mano = [br[i], br[i + 1]]; } }
  // el tronco: el cuerpo por debajo de la boca y por encima de las patas
  let ta = Infinity, tb = -Infinity; const ty0 = boca[2] + 0.02 * C.h, ty1 = ty0 + (yb - ty0) * 0.55; for (let i = 0; i < m; i++) { const x = B[i * 2], y = B[i * 2 + 1]; if (y >= ty0 - 0.08 * C.h && y <= ty1 + 0.05 * C.h) { ta = Math.min(ta, x); tb = Math.max(tb, x); } }
  if (ta === Infinity) { ta = a; tb = b; }
  return (C._anc = { ojos, de, giro, cab: [cx, cima, b - a], nariz, boca, mano, tronco: [(ta + tb) / 2, ty0, tb - ta, ty1 - ty0], alto: yb - ya });
}
// Cómo se cuelga cada clase de accesorio (`pon`): tamaño en anchos de cabeza (o en distancias entre ojos) y cuánto se hunde. Cada figura
// puede corregirlo en su `acc` (la rana tiene la cabeza de todo el cuerpo y los ojos muy separados).
const PON = { sombrero: 1.05, corona: 0.72, gorro: 0.62, gafas: 3.0, bigote: 1.55, mano: 0.36 };   // sin ropa de torso (camisetas, camisas): el dueño no la quiere (14-12-2026)
function pintaRecortes(ctx, A, C, F, x0, y0, k, detras) {
  for (const r of A.recortes || []) {
    if (!!r.detras !== detras) continue;
    const im = RECORTES.get(r.imagen); if (!im) continue;
    const caja = im._caja || [0, 0, im.naturalWidth, im.naturalHeight], prop = caja[3] / caja[2], an = r.pon ? anclasCalco(C) : null;
    let w, h, x, y, giro = (r.giro || 0) * Math.PI / 180;
    if (an && PON[r.pon]) {   // colocado solo, según la figura y la pose; `escala`, `dx`, `dy` (en anchos del propio accesorio) y `giro` lo retocan
      const f = ((F.acc || {})[r.pon] || PON[r.pon]) * (r.escala || 1);
      if (r.pon === 'sombrero' || r.pon === 'corona' || r.pon === 'gorro') { w = an.cab[2] * f; h = w * prop; x = an.cab[0]; y = an.cab[1] - h / 2 + h * (r.pon === 'corona' ? 0.1 : 0.16) + (C.g || 7) * 0.5; if (r.giro === undefined) giro = -0.07; }
      else if (r.pon === 'gafas') { w = an.de * f; h = w * prop; x = an.ojos[0]; y = an.ojos[1] + h * 0.04; giro += an.giro; }
      else if (r.pon === 'bigote') { w = an.de * f; h = w * prop; x = an.nariz ? an.nariz[0] : an.boca[0]; y = an.nariz ? an.nariz[1] + (an.boca[1] - an.nariz[1]) * 0.55 + h * 0.12 : an.boca[1] - h * 0.45; giro += an.giro; }
      else if (r.pon === 'mano') { if (!an.mano) continue; h = an.alto * f; w = h / prop; x = an.mano[0] + w * 0.15; y = an.mano[1] - h * 0.22; if (r.giro === undefined) giro = 0.16; }
      else continue;
      x += (r.dx || 0) * w; y += (r.dy || 0) * w;
    } else {                  // a mano: en una zona de la pose (cabeza, cuerpo o pies), con dx, dy y ancho en medios anchos de esa zona
      const cab = F.cab || [0, 0.35], z = r.en === 'cuerpo' ? zonaCalco(C, cab[1], 1) : r.en === 'pies' ? zonaCalco(C, 0.9, 1) : zonaCalco(C, cab[0], cab[1]);
      w = (r.ancho || 2) * z[2]; h = w * prop; x = z[0] + (r.dx || 0) * z[2]; y = z[1] + (r.dy || 0) * z[2];
    }
    ctx.save(); ctx.translate(x0 + x * k, y0 + y * k); ctx.rotate(giro); ctx.drawImage(im, caja[0], caja[1], caja[2], caja[3], -w * k / 2, -h * k / 2, w * k, h * k); ctx.restore();
  }
}

/**
 * Una figura CALCADA (`calco: 'alto' | 'chico' | 'redondo'` en un personaje de dibujo simple): se pinta el dibujo calcado tal cual, de pie
 * en el suelo y del alto de la figura que lo sostiene. Como en el canal de referencia, no se anima por piezas: callado es UN dibujo y
 * mientras habla se turnan sus otras poses (cambia con `hervor`, cuatro veces por segundo), con un leve bote.
 */
/**
 * Una figura NUESTRA con vida (el dueño, 14-12-2026: «están muy tiesos… el mismo mapeo de movimientos del sitcom, o una variación»): en vez
 * de turnarse tres dibujos, el dibujo de reposo se mueve por piezas con el MISMO esqueleto y el mismo estado que el resto del reparto
 * (`armar`): los brazos hacen las poses de siempre (jarras, señalar, arriba, pensar, saludar…), el cuerpo se inclina, bota, se estira
 * y cabecea, la boca se abre con la voz, los ojos miran, parpadean y cambian con la expresión, las orejas y la cola se menean y las
 * patas dan pasos. Devuelve una pose nueva (mismas claves que las de CALCOS) más `brazos`, que se pintan encima.
 */
function figuraViva(C0, F, A, E, S, k) {
  if (E.manoFoto && C0._dF) C0 = C0._frente || (C0._frente = (() => { const sh = (l) => l.map((v, i) => (i % 2 ? v : v - C0._dF)), o = { ...C0, _anc: undefined, _frente: null }; for (const q of ['tinta', 'lineas', 'huecos']) if (C0[q]) o[q] = C0[q].map(sh); return o; })());   // DE FRENTE: la cara vuelve al centro
  const V = F.vivo, X = S.X, n0 = C0.cuerpos.length, B0 = C0.cuerpos[0], m = B0.length / 2, t = E.t;
  let x1 = Infinity, x2 = -Infinity, yTop = Infinity, yPie = -Infinity; for (let i = 0; i < m; i++) { x1 = Math.min(x1, B0[i * 2]); x2 = Math.max(x2, B0[i * 2]); yTop = Math.min(yTop, B0[i * 2 + 1]); yPie = Math.max(yPie, B0[i * 2 + 1]); }
  const cx = (x1 + x2) / 2, alto = yPie - yTop, an0 = anclasCalco(C0), yN = Math.min(yPie - 0.25 * alto, an0.boca[2] + 0.06 * alto), abre = Math.min(1.2, S.abre || 0);
  // el cuerpo entero: se estira y se encoge, se inclina desde los pies, dobla la cabeza, bota y tiembla
  const sy = 1 + 1.6 * X.est + /* sin estirarse con la voz (18-12-2026) */ /* sin respiración: quieto entre pose y pose, como el canal de referencia (18-12-2026) */ 0.03 * E.enfasis, sx = 1 - 0.7 * (sy - 1);
  const inc = (S.inc || 0) * 0.5, ci = Math.cos(inc), si = Math.sin(inc), dobla = ((E.ladeo + X.ladeo) * RAD /* sin balanceo (18-12-2026) */) * (yN - yTop), asiente = 5 * E.cabeceo + 60 * X.cabx * 0.1;
  const bote = -((S.dy || 0) + (X.bota ? 5 * X.bota * Math.abs(Math.sin(E.t * 15)) : 0)) / k * 0.7, tiem = 0;   /* no rebotan al hablar (el dueño, 18-12-2026): fuera el bote de la voz (antes + 2.2 * abre) y el de las caras alegres (X.bota) */   // los monigotes no tiemblan con los nervios ni con el miedo (el dueño, 14-12-2026); antes: 1.6 * X.tiem * Math.sin(t * 41)
  const fase = S.fase || 0, anda = E.anda, yPata = yPie - 0.24 * alto;
  const T = (x, y) => {
    // las patas: al andar, cada lado sube y avanza a su turno
    if (anda > 0.02 && y > yPata) { const w = Math.min(1, (y - yPata) / (0.12 * alto)), sgn = x < cx ? 1 : -1, s = Math.sin(fase) * sgn; y -= w * anda * Math.max(0, s) * 0.07 * alto; x += w * anda * Math.cos(fase) * sgn * 0.05 * alto; }
    let u = (yN - y) / (yN - yTop); u = u < 0 ? 0 : u > 1.6 ? 1.6 : u;
    x += u * Math.sqrt(u) * dobla + tiem; y += u * asiente * 0.25;
    const dx = (x - cx) * sx, dy = (y - yPie) * sy;
    return [cx + dx * ci - dy * si, yPie + dx * si + dy * ci - bote];
  };
  const pasa = (l) => { const o = new Array(l.length); for (let i = 0; i < l.length; i += 2) { const p = T(l[i], l[i + 1]); o[i] = p[0]; o[i + 1] = p[1]; } return o; };
  // orejas y cola: giran un poco sobre su raíz (la oreja se queda atrás cuando la cabeza se mueve; la cola se menea de contento)
  const gira = (l, a) => { let bx = 0, by = -Infinity, n = 0; for (let i = 0; i < l.length; i += 2) by = Math.max(by, l[i + 1]); for (let i = 0; i < l.length; i += 2) if (l[i + 1] > by - 14) { bx += l[i]; n++; } bx /= n; const c = Math.cos(a), s = Math.sin(a), o = []; for (let i = 0; i < l.length; i += 2) { const dx = l[i] - bx, dy = l[i + 1] - by; o.push(bx + dx * c - dy * s, by + dx * s + dy * c); } return o; };
  const cuerpos = [pasa(B0)];
  for (let i = 1; i < n0 - 2; i++) {
    let l = C0.cuerpos[i];
    if ((V.orejas || []).includes(i)) l = gira(l, 0.12 * E.enfasis * Math.sin(t * 17 + i) - 0.5 * (E.ladeo + X.ladeo) * RAD + (X.hom < -0.02 ? (l[0] < cx ? -0.22 : 0.22) : 0));
    else if (V.cola === i) l = gira(l, (X.bc > 0.5 ? 0.3 : 0.07) * Math.sin(t * (X.bc > 0.5 ? 13 : 3) + 1));
    cuerpos.push(pasa(l));
  }
  // la cara
  const centro = (l) => { let x = 0, y = 0; for (let i = 0; i < l.length; i += 2) { x += l[i]; y += l[i + 1]; } return [x / (l.length / 2), y / (l.length / 2)]; };
  const tinta = [], lineas = [], huecos = [], ancla = [];
  const cierra = Math.max(E.parpadeo, Math.min(0.8, X.ps * 1.3)), grande = X.ab > 1.05 ? 1.4 : 1, feliz = X.ojo === 'feliz' || X.ojo === 'prieto';
  for (let i = 0; i < 2; i++) {
    const o = C0.tinta[i], c = centro(o); let r = 0; for (let j = 0; j < o.length; j += 2) r = Math.max(r, Math.hypot(o[j] - c[0], o[j + 1] - c[1]));
    const gx = (E.manoFoto ? 0 : E.mx) * r * (V.mira || 0.8), gy = (E.manoFoto ? 0 : E.my) * r * (V.mira || 0.8) * 0.75, ojo = o.map((v, j) => (j % 2 ? c[1] + gy + (v - c[1]) * grande * (1 - 0.88 * cierra) : c[0] + gx + (v - c[0]) * grande));
    ancla.push(pasa(o));
    if (feliz) lineas.push(pasa([c[0] - 1.5 * r, c[1] + 0.6 * r, c[0], c[1] - 0.9 * r, c[0] + 1.5 * r, c[1] + 0.6 * r])); else tinta.push(pasa(ojo));
    if (Math.abs(X.ca) >= 10) { const sg = (i ? -1 : 1) * (X.ca > 0 ? 1 : -1), d = 0.75 * r * Math.min(1.4, Math.abs(X.ca) / 22), yy = c[1] - (V.ceja || 2.3) * r * grande, lc = (V.ceja ? 1.2 : 1.6) * r; lineas.push(pasa([c[0] - lc, yy - sg * d, c[0] + lc, yy + sg * d])); }
  }
  for (let i = 2; i < C0.tinta.length; i++) { tinta.push(pasa(C0.tinta[i])); ancla.push(pasa(C0.tinta[i])); }
  // la boca: la raya de reposo, una mueca si está de malas, o un hueco que se abre con la voz
  const nCejas = lineas.length; let ancho = 0, boca0 = null; const fijas = [];
  for (const l of C0.lineas || []) { let a = Infinity, b = -Infinity; for (let i = 0; i < l.length; i += 2) { a = Math.min(a, l[i]); b = Math.max(b, l[i]); } if (b - a > ancho) { if (boca0) fijas.push(boca0); ancho = b - a; boca0 = l; } else fijas.push(l); }
  const bx = boca0 ? centro(boca0)[0] : an0.boca[0], byy = an0.boca[1] + (boca0 ? 0 : 0), w0 = Math.max(8, ancho / 2 || an0.de * 0.5);
  for (const l of fijas) if (abre < 0.1 || l !== fijas[fijas.length - 1] || fijas.length === 1) lineas.push(pasa(l));
  if (abre >= 0.1) {
    const rx = w0 * (0.5 + 0.3 * Math.min(1, abre)) * Math.sqrt(X.bw || 1), ry = 2.5 + abre * (V.boca || 15), cy = (boca0 ? centro(boca0)[1] : byy) + ry * 0.75, o = [];
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; o.push(bx + rx * Math.cos(a) * (Math.sin(a) < 0 ? 1.12 : 0.92), cy + ry * Math.sin(a)); }
    huecos.push(pasa(o));
  } else if (X.bc < -0.25 && boca0) { const y0 = centro(boca0)[1], d = 0.3 * w0 * Math.min(1, -X.bc); lineas.push(pasa([bx - w0, y0 + d, bx - w0 * 0.45, y0 - d * 0.5, bx, y0 - d, bx + w0 * 0.45, y0 - d * 0.5, bx + w0, y0 + d])); }
  else { if (boca0) lineas.push(pasa(boca0)); for (const h of C0.huecos || []) huecos.push(pasa(h)); }
  // los brazos: del hombro a la mano que pide el esqueleto, como un tubo blando que se pinta encima del cuerpo
  const brazos = [], La = (V.brazo || 60), gb = V.gb || 10, Le = A.brazoL || 100; let puntaFoto = null;
  for (let i = 0; i < 2; i++) {
    const R = C0.cuerpos[n0 - 2 + i], b = S.brazos && S.brazos[i]; if (!b) continue;
    let hx = R[0], hy = R[1]; hx += (cx - hx) * 0.16;
    const lim1 = (x, y) => { const d = Math.hypot(x, y); return d > 1.3 ? [x * 1.3 / d, y * 1.3 / d] : [x, y]; };
    const sg = i ? 1 : -1, abr = V.abre || 0, e0 = [(b.cx - b.hx) / Le, (b.cy - b.hy) / Le], q0 = [(b.mx - b.hx) / Le, (b.my - b.hy) / Le];
    // los brazos caídos se abren un poco: en un cuerpo que se ensancha hacia abajo, rectos quedarían por dentro de la barriga
    let e = lim1(e0[0] + sg * abr * 0.6 * Math.max(0, e0[1]), e0[1]), q = lim1(q0[0] + sg * abr * Math.max(0, q0[1]) * (Math.abs(q0[0]) < 0.4 ? 1 : 0.3), q0[1]);
    // PENSAR en una figura de una sola línea (el dueño, 14-12-2026: «no se ve bien el de pensar»): con los brazos fundidos en la silueta, el
    // puño en la barbilla quedaba tragado por el cuerpo y el otro brazo, doblado sobre la barriga, dejaba un triángulo suelto. Aquí el brazo
    // del lado al que mira sale por fuera, con el codo abierto, y la mano sube a la mejilla; el otro cuelga.
    if (E.pose === 'pensar' && !(E.poseDe && E.poseK < 0.5)) {
      const kp = E.poseDe ? Math.min(1, Math.max(0, E.poseK)) : 1, mz = (v, w) => [v[0] + (w[0] - v[0]) * kp, v[1] + (w[1] - v[1]) * kp];
      const yb = ((boca0 ? centro(boca0)[1] : byy) - R[1]) / La;      // la altura de la boca, medida desde el hombro
      if (i === 1) { const vp = V.pensar || {}, dx = vp.dx || 0, dy = vp.dy || 0; e = mz(e, [0.4 + dx, 0.12 + yb * 0.25 + dy * 0.6]); q = mz(q, [0.3 + dx, yb + 0.05 + dy]); }      // vivo.pensar: { dx, dy } corre la mano (p. ej. por debajo de una oreja que cuelga)
      if (i === 1) { } else { e = mz(e, [-0.22 - abr * 0.3, 0.5]); q = mz(q, [-0.3 - abr * 0.5, 0.98]); }
    }
    const h = T(hx, hy), c = T(hx + e[0] * La, hy + e[1] * La), f = T(hx + q[0] * La, hy + q[1] * La); if (i === E.mano) puntaFoto = [(h[0] + f[0]) / 2, (h[1] + f[1]) / 2]; const _nada = 0, izq = [], der = [], fund = V.fundido !== false, N = fund ? 6 : 14;
    // el codo de verdad queda en la curva: se usa como punto de paso, no como control
    const pc = [2 * c[0] - (h[0] + f[0]) / 2, 2 * c[1] - (h[1] + f[1]) / 2];
    for (let j = 0; j <= N; j++) { const u = j / N, v = 1 - u, x = v * v * h[0] + 2 * v * u * pc[0] + u * u * f[0], y = v * v * h[1] + 2 * v * u * pc[1] + u * u * f[1], tx = 2 * v * (pc[0] - h[0]) + 2 * u * (f[0] - pc[0]), ty = 2 * v * (pc[1] - h[1]) + 2 * u * (f[1] - pc[1]), d = Math.hypot(tx, ty) || 1, g = gb * (1 + 0.12 * u); izq.push([x - ty / d * g, y + tx / d * g]); der.push([x + ty / d * g, y - tx / d * g]); }
    // la punta: media vuelta de la orilla izquierda a la derecha
    const punta = izq[N], otra = der[N], mx = (punta[0] + otra[0]) / 2, my = (punta[1] + otra[1]) / 2, r = Math.hypot(punta[0] - mx, punta[1] - my), a0 = Math.atan2(punta[1] - my, punta[0] - mx), dir = Math.sign((f[0] - c[0]) * (punta[1] - my) - (f[1] - c[1]) * (punta[0] - mx)) || 1, cap = [];
    const nc = fund ? 4 : 7; for (let q2 = 1; q2 < nc; q2++) { const a = a0 - dir * q2 / nc * Math.PI; cap.push([mx + Math.cos(a) * r, my + Math.sin(a) * r]); }
    const borde = [...izq, ...cap, ...der.reverse()], plano = []; for (const p of borde) plano.push(p[0], p[1]);
    brazos.push({ borde, plano });
  }
  // FUNDIDOS (el dueño, 14-12-2026: «que no se distinga como piezas aparte, sino que siga la silueta»): los brazos entran en la silueta
  // como una forma más, igual que en un calco de persona: donde se pegan al cuerpo desaparecen y el contorno sigue de largo
  const fundidos = V.fundido !== false, todos = [...cuerpos, ...brazos.map((b) => b.plano)];
  return { w: C0.w, h: C0.h, g: C0.g, cuerpos: fundidos ? todos : cuerpos, tinta, lineas, huecos, brazos: fundidos ? [] : brazos, _foto: puntaFoto, _ancla: { w: C0.w, h: C0.h, g: C0.g, cuerpos: todos, tinta: ancla, lineas: lineas.slice(nCejas), huecos } };
}
function pintaCalco(ctx, A, E, S) {
  const F = A.calco, viva = !!(F.vivo && S && CALCOS[F.quieto] && CALCOS[F.quieto].cuerpos), habla = !viva && (E.hablando || E.boca > 0.12), n = F.gesto.length;
  const nombre = habla && n ? (E.hervor % (n + 1) === n ? F.quieto : F.gesto[E.hervor % (n + 1)]) : F.quieto; let C = CALCOS[nombre]; if (!C) return;
  const alto = (SUELO - (A.yBar - 2 * A.b)) * F.k, hC = C.h - (C.corte || 0) - 12, k = alto / hC, x0 = CX - (C.w / 2) * k, y0 = SUELO - (C.h - (C.corte || 0) - 6) * k - (habla ? 4 * (E.hervor % 2) : 0) - (C.cuerpos ? 1.6 * (C.g || 7) * k : 0);   // las nuestras llevan la línea por fuera: se suben para que el lienzo no les corte los pies
  const camino = (l) => { const m = l.length / 2, P = (i) => [x0 + l[(i % m) * 2] * k, y0 + l[(i % m) * 2 + 1] * k]; let a = P(0), b = P(1); ctx.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); for (let i = 1; i <= m; i++) { const p = P(i), q = P(i + 1); ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } ctx.closePath(); };
  if (viva) C = figuraViva(C, F, A, E, S, k);
  const CA = C._ancla || C;   // de dónde se cuelgan los accesorios: en una figura viva, de la pose de este cuadro
  pintaRecortes(ctx, A, CA, F, x0, y0, k, true);
  if (C.cuerpos) {   // figura nuestra, dibujada con pocos puntos: todo el cuerpo de una sola silueta y con LA MISMA LÍNEA de los calcos (el dueño, 14-12-2026): gorda, de grosor desigual y con el borde roto, como un lápiz blando
    const tiembla = (l, f) => l.map((v, i) => v + 1.6 * Math.sin(i * 2.7 + f + l.length) + 0.9 * Math.sin(i * 1.3 + f * 2.1)), g = A.linea === 'rota' ? (C.g || 7) * k : 9.5, fase = A.semillaN % 7;   // continua: el grosor de la rotoscopia (10/960 de la altura de una persona), igual en todos
    const azar = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
    // la curva, en puntos cada ~2,5 px (cerrada o abierta)
    const puntos = (l, cerrada) => {
      const m = l.length / 2, P = (i) => [x0 + l[((i % m) + m) % m * 2] * k, y0 + l[((i % m) + m) % m * 2 + 1] * k], out = [];
      const tramo = (a, c, b) => { const n = Math.max(2, Math.ceil((Math.hypot(c[0] - a[0], c[1] - a[1]) + Math.hypot(b[0] - c[0], b[1] - c[1])) / 2.5)); for (let j = 0; j < n; j++) { const u = j / n, v = 1 - u; out.push([v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]]); } };
      if (cerrada) for (let i = 0; i < m; i++) { const a = P(i), c = P(i + 1), b = P(i + 2); tramo([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], c, [(c[0] + b[0]) / 2, (c[1] + b[1]) / 2]); }
      else for (let i = 0; i < m - 1; i++) { const a = P(i), b = P(i + 1); tramo(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b); }
      return out;
    };
    // el trazo: una fila de motas de tamaño desigual y algo corridas (el borde roto), con mellas
    // UNA SOLA LÍNEA para personajes y rotoscopia (el dueño, 14-12-2026): la DIBUJADA, motas de grosor desigual con el papel comiéndose el
    // borde; `pintarCalco` (calco.js) traza igual. `linea: 'continua'` en la ficha da la lisa de un grosor, sin grano (se probó y no gustó).
    const rota = A.linea === 'rota';
    const trazo = rota ? (pts, radio, s) => { ctx.beginPath(); pts.forEach((p, i) => { const r = radio * (0.8 + 0.22 * Math.sin(i * 0.043 + s * 3) + 0.2 * azar(i, s)) * (azar(i, s + 9) < 0.012 ? 0.55 : 1), d = radio * 0.3; const x = p[0] + (azar(i, s + 1) - 0.5) * d, y = p[1] + (azar(i, s + 2) - 0.5) * d; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.2832); }); ctx.fill(); }
      : (pts, radio, s, abierta) => { if (!pts.length) return; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); if (!abierta) ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = radio * 2; ctx.strokeStyle = ctx.fillStyle; ctx.stroke(); };
    const relleno = (pts, s, d0) => { const d = rota ? d0 : 0; ctx.beginPath(); pts.forEach((p, i) => { const x = p[0] + (azar(i, s + 4) - 0.5) * d, y = p[1] + (azar(i, s + 5) - 0.5) * d; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill(); };
    const cerr = C.cuerpos.map((l, n) => puntos(tiembla(l, fase), true));
    ctx.save();
    ctx.fillStyle = A.tinta; cerr.forEach((pts, n) => trazo(pts, g, fase + n));                    // la tinta, al doble: la mitad de dentro la tapa el papel…
    ctx.fillStyle = A.relleno; cerr.forEach((pts, n) => relleno(pts, fase + n, g * 0.45));       // …y así donde se juntan dos formas no queda raya
    (C.huecos || []).forEach((l, n) => { const pts = puntos(tiembla(l, fase), true); ctx.fillStyle = '#ffffff'; relleno(pts, 40 + n, 0); ctx.fillStyle = A.tinta; trazo(pts, g * 0.5, 40 + n); });
    ctx.fillStyle = A.tinta;
    (C.lineas || []).forEach((l, n) => trazo(puntos(tiembla(l, fase), false), g * 0.5, 60 + n, true));
    (C.tinta || []).forEach((l, n) => { const pts = puntos(l, true); relleno(pts, 80 + n, 0); trazo(pts, g * 0.22, 80 + n); });
    // los brazos de una figura viva, encima de todo: la línea solo por los lados y la punta (la raíz queda abierta dentro del cuerpo)
    (C.brazos || []).forEach((b, n) => { const fino = []; for (let i = 0; i < b.borde.length - 1; i++) { const p = b.borde[i], q = b.borde[i + 1], d = Math.hypot(q[0] - p[0], q[1] - p[1]) * k, m2 = Math.max(1, Math.ceil(d / 2.5)); for (let j = 0; j < m2; j++) fino.push([x0 + (p[0] + (q[0] - p[0]) * j / m2) * k, y0 + (p[1] + (q[1] - p[1]) * j / m2) * k]); } ctx.fillStyle = A.tinta; trazo(fino, g, 100 + n, true); ctx.fillStyle = A.relleno; relleno(fino, 100 + n, g * 0.3); });
    ctx.fillStyle = A.tinta;
    ctx.restore(); pintaRecortes(ctx, E.objetoFoto ? { recortes: [...(A.recortes || []), { pon: 'mano', ...E.objetoFoto }] } : A, CA, F, x0, y0, k, false); pintaManoFoto(ctx, E, C, x0, y0, k); return;
  }
  ctx.save();
  if (C.corte) { ctx.beginPath(); ctx.rect(-4000, -4000, 9000, 4000 + SUELO); ctx.clip(); }
  ctx.fillStyle = '#ffffff'; for (const l of C.l) { ctx.beginPath(); camino(l); ctx.fill(); }   // el papel de dentro: todo lo que encierra cada trazo
  ctx.fillStyle = A.tinta; ctx.beginPath(); for (const l of C.l) camino(l); ctx.fill('evenodd');
  ctx.restore();
  pintaRecortes(ctx, A, C, F, x0, y0, k, false);
}

// el monigote parece dibujado a lápiz sobre papel (el dueño, 14-12-2026): motas de papel que se comen la línea, siempre las mismas
let _grano = null;
const _granos = {};
function granoPapel(ctx, color) {
  color = color || '#ffffff'; _grano = _granos[color] || null;   /* el grano come la línea con el color de dentro: sobre un cuerpo de color no deja motas blancas */
  if (typeof document === 'undefined' || !ctx.canvas || !ctx.createPattern) return;
  if (!_grano) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = azar(4242);
    g.fillStyle = color;
    // lápiz NEGRO (el dueño, 14-12-2026: «parece lápiz grafito, pero tiene que ser negro; ahora parece gris»): sin velo blanco y con menos motas
    for (let i = 0; i < 5200; i++) { const s = r.entre(0.4, 1.2); g.globalAlpha = r.entre(0.15, 0.6); g.fillRect(r.entre(0, 256), r.entre(0, 256), s, s); }
    for (let i = 0; i < 140; i++) { g.globalAlpha = r.entre(0.1, 0.28); g.fillRect(r.entre(0, 256), r.entre(0, 256), r.entre(5, 16), r.entre(0.5, 1)); }   // la veta del papel
    _grano = _granos[color] = c;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = 1;
  ctx.fillStyle = ctx.createPattern(_grano, 'repeat'); ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();
}

/**
 * Puntos de enganche en unidades de diseño: { coronilla, cabeza, ojos, boca, pecho, manoIzq, manoDer, pies, tope }.
 * `tope` es lo más alto, contando pelo, sombrero o cuernos.
 */
export function anclasDibu(aspecto, estado) {
  const A = aspecto && aspecto._dibu ? aspecto : crearAspectoDibu(aspecto), E = leerEstado(estado), cuad = A.tipo === 'cuadrupedo', S = cuad ? armarCuad(A, E) : armar(A, E), e = A.encaje;
  const en = (p) => [CX + (p[0] - CX) * e, SUELO + (p[1] - SUELO) * e], mon = A.tipo === 'monstruo';
  if (cuad) return { coronilla: en(S.enCab(0, -A.b)), cabeza: en([S.cab.x, S.cab.y]), ojos: en(S.enCab(A.ojosX + S.fx, A.ojosY + S.fy)), boca: en(S.enCab(A.bocaX + S.fx, A.bocaY + S.fy)),
    pecho: en(S.m(S.xB + 0.3 * S.Lb, S.yB)), manoIzq: en(S.patas[0].pie), manoDer: en(S.patas[3].pie), pies: [CX, SUELO], tope: en(S.enCab(0, -A.b * (1 + A.tope))) };
  return {
    coronilla: en(S.enCab(0, -A.b)),
    cabeza: en(mon ? S.enCab(0, -0.35 * A.b) : [S.cab.x, S.cab.y]),
    ojos: en(S.enCab(A.ojosX + S.fx, A.ojosY + S.fy)),
    boca: en(S.enCab(A.bocaX + S.fx, A.bocaY + S.fy)),
    pecho: en(mon ? S.enCab(0, 0.35 * A.b) : ap(S.M, CX, A.T.yH + 0.4 * A.T.torsoL)),
    manoIzq: en([S.brazos[0].mx, S.brazos[0].my]),
    manoDer: en([S.brazos[1].mx, S.brazos[1].my]),
    codoIzq: en([S.brazos[0].cx, S.brazos[0].cy]), codoDer: en([S.brazos[1].cx, S.brazos[1].cy]),   // (Padel Family) los codos
    pies: [CX, SUELO],
    tope: en(S.enCab(0, -A.b * (1 + A.tope))),
  };
}

/**
 * Un retrato: la cabeza y los hombros de un personaje del generador dentro del cuadrado de lado `lado` centrado en (x, y) de un lienzo
 * cualquiera (el cuadro de una pared, un billete, un cartel de «se busca»). `def`: una ficha ({ semilla, genero, sombrero… }) o un
 * aspecto ya creado; `estado`: el de siempre (expresion, mira…). No recorta: quien llama pone su `clip` si lo quiere. Devuelve el aspecto.
 */
export function retratoDibu(ctx, def, x, y, lado, estado = {}) {
  const A = def && def._dibu ? def : crearAspectoDibu({ hervor: false, ...(def || {}) });
  const an = anclasDibu(A, estado), s = lado / (Math.max(A.a, A.b) * (A.kH || 1) * A.encaje * 2 * (A.tipo === 'monstruo' ? 1.45 : 1.75));
  ctx.save();
  ctx.translate(x - an.cabeza[0] * s, y - (an.cabeza[1] - 0.12 * A.b * (A.kH || 1) * A.encaje) * s); ctx.scale(s, s);
  dibujarDibu(ctx, A, estado);
  ctx.restore();
  return A;
}
