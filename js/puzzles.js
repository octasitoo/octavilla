// Problemas de Lichess con dificultad progresiva
import { getKV, setKV, today } from './store.js';

export const THEMES = {
  fork: 'Doble ataque', pin: 'Clavada', skewer: 'Enfilada', discoveredAttack: 'Ataque a la descubierta', hangingPiece: 'Pieza sin defensa',
  trappedPiece: 'Pieza atrapada', deflection: 'Desviación', attraction: 'Atracción', backRankMate: 'Mate del pasillo', sacrifice: 'Sacrificio',
  mateIn1: 'Mate en 1', mateIn2: 'Mate en 2', mateIn3: 'Mate en 3', doubleCheck: 'Jaque doble', intermezzo: 'Jugada intermedia',
  advancedPawn: 'Peón avanzado', promotion: 'Promoción', defensiveMove: 'Defensa', quietMove: 'Jugada tranquila', pawnEndgame: 'Final de peones',
  rookEndgame: 'Final de torres', exposedKing: 'Rey expuesto',
};
// Camino de táctica: temas agrupados, de lo más frecuente a lo más fino
export const UNITS = [
  ['Ganar material', {
    hangingPiece: 'Hay una pieza que nadie protege. Antes de calcular nada, mira qué está suelto.',
    fork: 'Una sola pieza ataca dos objetivos y el rival solo puede salvar uno.',
    pin: 'Una pieza no puede moverse porque dejaría al descubierto otra más valiosa.',
    skewer: 'Atacas una pieza valiosa y, cuando se aparta, capturas la que tenía detrás.',
    trappedPiece: 'Una pieza rival se ha quedado sin casillas de huida. Atácala.',
  }],
  ['Abrir líneas y forzar', {
    discoveredAttack: 'Al mover una pieza, la que estaba detrás pasa a atacar. Son dos amenazas en una jugada.',
    doubleCheck: 'Dos piezas dan jaque a la vez: el rey está obligado a moverse.',
    deflection: 'Obligas a un defensor a abandonar lo que protegía.',
    attraction: 'Atraes una pieza rival, a menudo el rey, a una casilla donde la puedes castigar.',
    sacrifice: 'Entregas material a cambio de algo mayor: un mate o una ganancia posterior.',
    intermezzo: 'Antes de recapturar, intercalas una amenaza que el rival tiene que atender.',
  }],
  ['Dar mate', {
    mateIn1: 'Repasa todos los jaques: uno de ellos termina la partida.',
    backRankMate: 'El rey está encerrado tras sus propios peones y una torre o la dama entra por la última fila.',
    mateIn2: 'Busca la jugada que deja al rey sin salida, responda lo que responda.',
    exposedKing: 'El rey ha perdido su refugio. Acércale tus piezas con jaques.',
    mateIn3: 'Calcula primero los jaques y cuenta las casillas de huida del rey.',
  }],
  ['Defensa y finales', {
    defensiveMove: 'Estás bajo amenaza. Encuentra la jugada que lo sostiene todo.',
    advancedPawn: 'Un peón muy avanzado obliga al rival a estar pendiente de él.',
    promotion: 'Lleva el peón a la última fila, aunque cueste material.',
    pawnEndgame: 'Solo quedan reyes y peones: cada tiempo cuenta y el rey es una pieza más.',
    rookEndgame: 'El final más frecuente. Busca torres activas y peones pasados.',
    quietMove: 'La jugada clave no es jaque ni captura, sino una amenaza imparable.',
  }],
];
export const DEF = Object.assign({}, ...UNITS.map(u => u[1]));
export const BANDS = [['Fácil', 0, 1000], ['Medio', 1000, 1400], ['Difícil', 1400, 1800], ['Muy difícil', 1800, 9999]];
export const NEED = 5; // aciertos a la primera para superar un nivel
const inBand = (theme, b) => list.filter(p => p.themes.includes(theme) && p.rating >= BANDS[b][1] && p.rating < BANDS[b][2]);
const bandCache = {};
export const levels = theme => bandCache[theme] ??= [0, 1, 2, 3].filter(b => inBand(theme, b).length >= 8);
export function pathOf(theme) {
  const s = P.path[theme] || { guided: false, c: {} }, ls = levels(theme);
  return { guided: s.guided, c: s.c, levels: ls, passed: ls.filter(b => (s.c[b] || 0) >= NEED).length, now: ls.find(b => (s.c[b] || 0) < NEED) ?? ls.at(-1) };
}
const exCache = {};
export const examples = theme => exCache[theme] ??= list.filter(p => p.themes.includes(theme)).sort((a, b) => (a.moves.length > 4) - (b.moves.length > 4) || a.rating - b.rating).slice(0, 2);
export function pickTheme(theme, skip) {
  const pool = inBand(theme, pathOf(theme).now), out = new Set([...P.done, ...skip, ...examples(theme).map(p => p.id)]);
  let from = pool.filter(p => !out.has(p.id));
  if (!from.length) from = pool.filter(p => !skip.includes(p.id));
  if (!from.length) from = pool;
  return from[Math.floor(Math.random() * from.length)];
}
export async function themeResult(p, theme, outcome) {
  const s = P.path[theme] ??= { guided: true, c: {} }, band = pathOf(theme).now, before = s.c[band] || 0;
  if (outcome === 'ok') s.c[band] = Math.min(NEED, before + 1);
  count(p, outcome); await save();
  return { band, n: s.c[band] || 0, passed: before < NEED && s.c[band] >= NEED };
}
export async function guidedDone(theme) { (P.path[theme] ??= { c: {} }).guided = true; await save(); }
function count(p, outcome) {
  if (!P.done.includes(p.id)) P.done.push(p.id);
  for (const t of p.themes) { const x = P.themes[t] ??= [0, 0]; x[1]++; if (outcome === 'ok') x[0]++; }
}
const MIN = 600, MAX = 2350;
let list = [], byPid = {};
export let P = null;
const fresh = () => ({ level: 1000, best: 1000, n: 0, ok: 0, done: [], themes: {}, hist: [], path: {}, day: { d: 0, n: 0 } });

// force: volver a leer lo guardado (al cargar una copia)
export async function loadPuzzles(force) {
  if (!P || force) P = { ...fresh(), ...(await getKV('puzzles', {})) };
  if (list.length) return;
  const rows = await (await fetch('data/problemas.json')).json();
  list = rows.map(([id, fen, moves, rating, th]) => ({ id, fen, moves: moves.split(' '), rating, themes: th ? th.split(' ') : [] }));
  byPid = Object.fromEntries(list.map(p => [p.id, p]));
}
export const puzzle = id => byPid[id];
const save = () => setKV('puzzles', P);
export const solvedToday = () => P.day.d === today() ? P.day.n : 0;
export async function shift(d) { P.level = Math.min(MAX, Math.max(MIN, P.level + d)); await save(); }
export const totals = () => { const m = {}; list.forEach(p => p.themes.forEach(t => m[t] = (m[t] || 0) + 1)); return m; };

function weakest() {
  const t = Object.entries(P.themes).filter(([, [ok, n]]) => n >= 5 && ok / n < .7).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0];
  return t?.[0];
}
// Elige un problema sin hacer, cercano al nivel. Uno de cada tres insiste en el tema más flojo.
export function pick(theme, skip = []) {
  const out = new Set([...P.done, ...skip]);
  if (!theme && Math.random() < .33) {
    theme = weakest();
    if (theme && !list.some(p => !out.has(p.id) && p.themes.includes(theme) && Math.abs(p.rating - P.level) <= 150)) theme = null; // nada de ese tema a su nivel
  }
  let pool = list.filter(p => !out.has(p.id) && (!theme || p.themes.includes(theme)));
  if (!pool.length) pool = list.filter(p => !skip.includes(p.id) && (!theme || p.themes.includes(theme)));
  pool.sort((a, b) => Math.abs(a.rating - P.level) - Math.abs(b.rating - P.level));
  const near = pool.filter(p => Math.abs(p.rating - P.level) <= 40);
  const from = near.length >= 5 ? near : pool.slice(0, 5);
  return from[Math.floor(Math.random() * from.length)];
}
export const card = p => ({ id: 'p:' + p.id, type: 'puzzle', pid: p.id, box: 0, due: 0, seen: 0 });

// outcome: 'ok', 'hint' (no cambia el nivel) o 'bad'. Devuelve el cambio de nivel.
export async function result(p, outcome) {
  const k = P.n < 15 ? 2 : 1, old = P.level, d = today();
  const delta = outcome === 'ok' ? 15 * k : outcome === 'bad' ? -25 * k : 0;
  P.level = Math.min(MAX, Math.max(MIN, old + delta));
  P.best = Math.max(P.best, P.level);
  P.n++; if (outcome === 'ok') P.ok++;
  count(p, outcome);
  if (P.day.d !== d) P.day = { d, n: 0 };
  P.day.n++;
  if (P.hist.at(-1)?.[0] === d) P.hist.at(-1)[1] = P.level; else P.hist.push([d, P.level]);
  await save();
  return P.level - old;
}
