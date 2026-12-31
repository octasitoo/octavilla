// Informe de las partidas propias: en qué se pierden opciones, comparado con los rivales de esas mismas partidas.
// Solo usa el análisis ya guardado (game.wins, game.best, game.errors); no llama al motor. Sin pantalla.
import { Chess } from '../vendor/chess.js';
import { positions, epd, phase, es } from './games.js';

const V = 1, HARD = 15, SLIP = 10, CAP = 40;
export const MIN_GAMES = 5, MIN_RIVALS = 20, MIN_MOVES = 60;
export const ready = g => !!(g.errors && g.wins && g.best && g.sans.length >= 10);
export const accuracy = l => Math.min(100, Math.max(0, 103.1668 * Math.exp(-.04354 * l) - 3.1669));
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };

// ¿La mejor jugada era captura o jaque?
function forcing(m, u) {
  try { const x = new Chess(m.before).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return !!x.captured || !!x.promotion || /[+#]/.test(x.san); } catch { return false; }
}

// Resumen de una partida. c: por clase, [mis jugadas, lo que pierdo, las del rival, lo que pierde]
export function digest(g) {
  const pos = positions(g), c = {}, slips = [], rep = [], acc = [0, 0, 0, 0], clocks = g.base > 30 && g.clocks?.length === pos.length ? g.clocks : null;
  const add = (k, me, l) => { const x = c[k] ??= [0, 0, 0, 0]; x[me ? 0 : 2]++; x[me ? 1 : 3] += l; };
  const spent = i => Math.max(0, (i > 1 ? clocks[i - 2] : g.base) - clocks[i]);
  const usual = clocks ? median(pos.map((m, i) => m.color === g.color && i > 7 ? spent(i) : null).filter(x => x !== null)) : 0;
  const t = { hn: 0, he: 0, n: 0, e: 0 };
  let first = -1; // primera jugada del final
  pos.forEach((m, i) => {
    const me = m.color === g.color, v = x => me ? g.wins[x] : 100 - g.wins[x], ph = phase(m.before, i);
    if (ph === 'final' && first < 0) first = i;
    const loss = m.san.includes('#') ? 0 : Math.max(0, v(i) - v(i + 1));
    acc[me ? 0 : 2]++; acc[me ? 1 : 3] += accuracy(loss);
    if (v(i) < 10) return; // ya estaba perdida
    const l = Math.min(CAP, loss), tac = g.best[i] ? forcing(m, g.best[i]) : false;
    add('todo', me, l); add(ph, me, l); add(v(i) >= 65 ? 'ventaja' : v(i) <= 35 ? 'apuros' : 'igualada', me, l); add(tac ? 'tactica' : 'tranquila', me, l);
    if (!me) return;
    const low = clocks && (i > 1 ? clocks[i - 2] : g.base) <= Math.max(10, g.base * .1);
    if (clocks) { t[low ? 'hn' : 'n']++; if (loss >= SLIP) t[low ? 'he' : 'e']++; }
    if (i < 30 && loss >= 5) rep.push([i, epd(m.before), m.san, Math.round(loss)]);
    if (loss >= SLIP) slips.push({ i, l: Math.round(loss * 10) / 10, ph, st: v(i) >= 65 ? 'ventaja' : v(i) <= 35 ? 'apuros' : 'igualada', tac, low: !!low, rush: !!(clocks && !low && i > 7 && usual && spent(i) <= usual / 2 && spent(i) <= 10) });
  });
  const mine = pos.map((m, i) => m.color === g.color ? i : -1).filter(i => i >= 0), drop = i => g.wins[i] - g.wins[i + 1];
  const worst = from => mine.filter(i => i >= from).sort((a, b) => drop(b) - drop(a))[0];
  const pat = {}, won = g.wins.findIndex((w, i) => i >= 20 && w >= 85), known = g.result !== 'unknown';
  const mark = (k, from) => { const i = worst(from); if (i !== undefined && drop(i) >= 3) pat[k] = { i, l: Math.round(drop(i) * 10) / 10 }; };
  if (known && won >= 0 && g.result !== 'win') mark('ventaja', won);
  if (g.result === 'loss' && first > 0 && g.wins[first] >= 35 && g.wins[first] <= 65) mark('igualado', first);
  if (g.result === 'loss' && pos.length > 40 && g.wins[20] >= 40 && !mine.some(i => drop(i) >= HARD) && g.wins.at(-1) < 35) mark('deriva', 20);
  return { v: V, c, slips, rep, t, pat, acc: [acc[1] / acc[0] || 0, acc[3] / acc[2] || 0], out: g.wins[Math.min(20, g.wins.length - 1)] };
}
export const fresh = g => g.dig?.v === V;

// Generador con semilla fija: el mismo informe da siempre el mismo resultado
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const erfc = z => { const t = 1 / (1 + .3275911 * z); return ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-z * z); };

export const CLASSES = {
  apertura: ['En la apertura', 'Las primeras diez jugadas'], 'medio juego': ['En el medio juego', 'Desde la jugada once hasta que quedan pocas piezas'], final: ['En el final', 'Con seis piezas o menos, sin contar peones ni reyes'],
  ventaja: ['Cuando vas ganando', 'Con más de un 65 % de opciones'], igualada: ['Con la partida igualada', 'Entre un 35 % y un 65 % de opciones'], apuros: ['Cuando vas perdiendo', 'Con menos de un 35 % de opciones'],
  tactica: ['Cuando hay táctica', 'La mejor jugada era una captura o un jaque'], tranquila: ['En jugadas tranquilas', 'La mejor jugada no era captura ni jaque'],
};
// Diferencia de puntos perdidos cada diez jugadas entre el usuario y sus rivales. Positivo: pierde más él.
// El margen sale de repetir la cuenta con partidas elegidas al azar (bootstrap) y la nota corrige que se miran varias clases a la vez
export function rivals(games) {
  const ds = games.map(g => g.dig.c), keys = Object.keys(CLASSES), rows = {}, tot = (k, pick) => { const s = [0, 0, 0, 0]; for (const d of pick) { const x = d[k]; if (x) for (let j = 0; j < 4; j++) s[j] += x[j]; } return s; };
  const gap = s => 10 * (s[1] / s[0] - s[3] / s[2]);
  for (const k of ['todo', ...keys]) { const s = tot(k, ds), n = ds.filter(d => d[k]?.[0] && d[k]?.[2]).length; rows[k] = { k, s, n, ok: ds.length >= MIN_RIVALS && n >= 10 && s[0] >= MIN_MOVES && s[2] >= MIN_MOVES, me: 10 * s[1] / s[0], foe: 10 * s[3] / s[2], gap: gap(s) }; }
  const r = rng(7), use = ['todo', ...keys].filter(k => rows[k].ok), acc = Object.fromEntries(use.map(k => [k, []]));
  if (use.length) for (let b = 0; b < 400; b++) {
    const pick = ds.map(() => ds[Math.floor(r() * ds.length)]);
    for (const k of use) { const s = tot(k, pick); if (s[0] && s[2]) acc[k].push(gap(s)); }
  }
  for (const k of use) { const a = acc[k], m = a.reduce((x, y) => x + y, 0) / a.length, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length) || 1e-6; Object.assign(rows[k], { sd, lo: rows[k].gap - 1.96 * sd, hi: rows[k].gap + 1.96 * sd, z: Math.abs(rows[k].gap) / sd }); rows[k].p = erfc(rows[k].z / Math.SQRT2); }
  // Benjamini-Hochberg: de lo que se dé por claro, como mucho uno de cada diez debería ser casualidad
  const sorted = use.filter(k => k !== 'todo').sort((a, b) => rows[a].p - rows[b].p); let cut = -1;
  sorted.forEach((k, i) => { if (rows[k].p <= .1 * (i + 1) / sorted.length) cut = i; });
  sorted.forEach((k, i) => { rows[k].grade = i <= cut ? 'claro' : rows[k].z >= 1.28 ? 'posible' : 'igual'; });
  if (rows.todo.ok) rows.todo.grade = rows.todo.p <= .05 ? 'claro' : rows.todo.z >= 1.28 ? 'posible' : 'igual';
  return rows;
}

const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const KIND = {
  cuelga: ['Pierdes material', 'el rival podía ganarte material en pocas jugadas', 'Antes de soltar la pieza, mira qué capturas y jaques tiene el rival después de tu jugada.'],
  gana: ['Dejas pasar material', 'podías ganar material y jugaste otra cosa', 'En cada turno, mira primero todos los jaques y todas las capturas, aunque parezcan malas.'],
  mate: ['Se te escapan mates', 'tenías un mate y no lo jugaste', 'Cuando el rey rival tenga pocas casillas, calcula los jaques uno por uno antes de hacer nada más.'],
  recibe: ['Permites mate', 'tu jugada dejaba que te dieran mate', 'Si hay piezas rivales cerca de tu rey, pregúntate qué jaque te haría daño.'],
};
// Problemas detectados, del que más cuesta al que menos. cost: puntos perdidos por partida analizada
export function findings(games) {
  const N = games.length, out = [];
  const make = (id, title, text, tip, ev, more = {}) => {
    const n = new Set(ev.map(e => e.g)).size; ev.sort((a, b) => b.l - a.l);
    if (ev.length < (more.min || 3) || n < (more.min || 3)) return;
    out.push({ id, title, text: typeof text === 'function' ? text(ev.length, n) : text, tip, ev, games: n, cost: ev.reduce((s, e) => s + Math.min(CAP, e.l), 0) / N, act: 'errors', ...more });
  };
  const slips = f => games.flatMap(g => g.dig.slips.filter(f).map(s => ({ g: g.id, i: s.i, l: s.l }))), pat = k => games.filter(g => g.dig.pat[k]).map(g => ({ g: g.id, ...g.dig.pat[k] }));
  const errs = f => games.flatMap(g => g.errors.filter(e => !e.hurry && f(e)).map(e => ({ g: g.id, i: e.ply, l: e.drop })));
  const inGames = (a, b) => `${plural(a, 'vez', 'veces')} en ${plural(b, 'partida', 'partidas')}`;
  for (const [k, [t, what, tip]] of Object.entries(KIND)) make('k:' + k, t, (a, b) => `${inGames(a, b)}, ${what}.`, tip, errs(e => e.kind === k), { rel: 'tactica' });
  make('plan', 'Empeoras la posición sin que haya táctica', (a, b) => `${inGames(a, b)}, una jugada de medio juego te costó mucho sin perder material.`, 'Suele faltar un plan. Busca tu peor pieza y pregúntate qué quiere hacer el rival.', errs(e => e.kind === 'posicion' && e.phase === 'medio juego'), { act: 'plans', rel: 'medio juego' });
  make('deriva', 'Pierdes partidas poco a poco', (a, b) => `${plural(b, 'derrota', 'derrotas')} sin ningún error grave: tus opciones se fueron en varias jugadas flojas.`, 'Son las partidas que se ganan con planes. Practicar cómo encontrarlos es lo que más las mejora.', pat('deriva'), { act: 'plans', rel: 'tranquila', scale: 1 });
  make('final', 'Fallas en los finales', (a, b) => `${inGames(a, b)}, un error grave con pocas piezas.`, 'Activa el rey y cuenta los tiempos antes de mover un peón. Los finales básicos se aprenden una vez y sirven siempre.', errs(e => e.phase === 'final'), { act: 'endings', rel: 'final' });
  make('igualado', 'Pierdes finales igualados', (a, b) => `${plural(b, 'partida', 'partidas')} que llegaron igualadas al final y perdiste.`, 'Con pocas piezas cada jugada pesa más. Guarda tiempo de reloj para esta parte.', pat('igualado'), { act: 'endings', rel: 'final' });
  make('ventaja', 'No rematas partidas ganadas', (a, b) => { const all = games.filter(g => g.result !== 'unknown' && g.wins.some((w, i) => i >= 20 && w >= 85)).length; return `Llegaste a un 85 % de opciones en ${plural(all, 'partida', 'partidas')} y en ${b} no ganaste.`; }, 'Con ventaja, cambia piezas, no peones, y antes de cada jugada busca la única amenaza que le queda al rival.', pat('ventaja'), { rel: 'ventaja' });
  const t = games.reduce((s, g) => { for (const k in s) s[k] += g.dig.t[k]; return s; }, { hn: 0, he: 0, n: 0, e: 0 });
  if (t.hn >= 30 && t.n && t.e && t.he / t.hn >= 1.5 * t.e / t.n) make('apuro', 'El reloj te hace fallar', `Con poco tiempo fallas ${Math.round(100 * t.he / t.hn)} de cada 100 jugadas; con tiempo, ${Math.round(100 * t.e / t.n)}.`, 'Gasta menos tiempo en la apertura y juega ritmos con incremento.', slips(s => s.low), { act: null });
  const all = slips(() => true).length, rush = slips(s => s.rush);
  if (rush.length >= all / 4) make('prisa', 'Juegas deprisa cuando no hace falta', `${rush.length} de tus ${all} errores los jugaste en menos de la mitad de tu tiempo habitual, con reloj de sobra.`, 'Si la posición acaba de cambiar (una captura, un jaque, un peón que avanza), párate diez segundos.', rush);
  // La misma jugada mala en la misma posición de la apertura
  const same = new Map(); for (const g of games) for (const [i, k, san, l] of g.dig.rep) { const x = k + san; if (!same.has(x)) same.set(x, { san, i, ev: [] }); same.get(x).ev.push({ g: g.id, i, l }); }
  for (const [k, x] of same) make('r:' + k, `Repites una jugada floja: ${Math.floor(x.i / 2) + 1}${x.i % 2 ? '...' : '.'}${es(x.san)}`, a => `La has jugado ${a} veces en la misma posición y siempre te cuesta.`, 'Es fácil de arreglar: apréndete la jugada buena y no volverá a pasar.', x.ev, { min: 2, act: null, san: x.san, i: x.i });
  const op = {}; for (const g of games) if (!/^Sin clas/.test(g.opening)) (op[g.opening + '|' + g.color] ??= []).push(g);
  for (const [k, l] of Object.entries(op)) { const out20 = l.reduce((s, g) => s + g.dig.out, 0) / l.length; if (l.length >= 5 && out20 <= 42) { const [name, c] = k.split('|'); make('o:' + k, `Sales mal de la apertura: ${name}`, `Con ${c === 'w' ? 'blancas' : 'negras'}, en ${l.length} partidas llegas a la jugada once con un ${Math.round(out20)} % de opciones de media.`, 'Repasa las ideas de esta apertura antes de cambiarla por otra.', l.flatMap(g => g.dig.slips.filter(s => s.i < 20).map(s => ({ g: g.id, i: s.i, l: s.l }))), { act: 'opening', opening: name, color: c }); } }
  return out.sort((a, b) => b.cost - a.cost);
}
// Las tres que más cuestan, sin repetir las que se apoyan casi en las mismas jugadas
export function priorities(list) {
  const used = new Set(), out = [];
  for (const f of list) {
    const ks = f.ev.map(e => e.g + e.i); if (ks.filter(k => used.has(k)).length > ks.length / 2) continue;
    out.push(f); ks.forEach(k => used.add(k)); if (out.length === 3) break;
  }
  return out;
}
// Precisión media por grupos de partidas, de la más antigua a la más reciente
export function trend(games) {
  const l = [...games].sort((a, b) => a.end - b.end), size = Math.max(5, Math.ceil(l.length / 8)), out = [];
  for (let i = l.length; i > 0; i -= size) { const x = l.slice(Math.max(0, i - size), i); if (x.length < size && out.length) break; out.unshift({ n: x.length, me: x.reduce((s, g) => s + g.dig.acc[0], 0) / x.length, foe: x.reduce((s, g) => s + g.dig.acc[1], 0) / x.length, from: x[0].end, to: x.at(-1).end }); }
  return out;
}
