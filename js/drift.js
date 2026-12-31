// Planes sacados de las partidas propias: momentos de medio juego en los que se pierde ventaja poco a poco, sin un error grave
import { Chess } from '../vendor/chess.js';
import { search, winPct } from './engine.js';
import { es, epd, positions, balance } from './games.js';
import { explain } from './why.js';
import { METHOD } from './plans.js';

const SPAN = 8, FALL = 12, STEP = 4; // jugadas de los dos bandos, puntos perdidos en total y en la primera
const uci = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const quiet = m => !m.captured && !m.promotion && !/[+#]/.test(m.san);
const officers = fen => (fen.split(' ')[0].match(/[nbrq]/gi) || []).length;

// Candidatos con el análisis ya guardado, sin volver a usar el motor. Los más claros primero y sin solaparse
export function drifts(game, pos) {
  const w = game.wins, out = [];
  if (!w || !game.best) return out;
  for (let i = 14; i + SPAN < w.length && i + SPAN <= pos.length; i++) {
    const m = pos[i], j = i + SPAN;
    if (m.color !== game.color || w[i] < 35 || w[i] > 90 || w[i] - w[j] < FALL || w[i] - w[i + 1] < STEP - 1) continue;
    if (!game.best[i] || game.best[i] === m.lan || !quiet(m) || new Chess(m.before).inCheck() || officers(m.before) <= 6) continue;
    const clock = game.clocks?.[i + SPAN - 2]; if (clock != null && clock < Math.max(10, game.base * .1)) continue;
    let max = 0, some = 0;
    for (let k = i; k < j; k += 2) { const l = w[k] - w[k + 1]; max = Math.max(max, l); if (l >= 2) some++; }
    // Un solo error grave ya es otro ejercicio, y si cambia el material no es una cuestión de planes
    if (max >= 15 || some < 2 || Math.abs(balance(m.before, game.color) - balance(pos[j - 1].after, game.color)) > 1) continue;
    out.push({ i, j, drop: w[i] - w[j] });
  }
  const pick = [];
  for (const c of out.sort((a, b) => b.drop - a.drop)) if (pick.every(p => Math.abs(p.i - c.i) >= SPAN)) pick.push(c);
  return pick;
}

const THE = { n: 'el caballo', b: 'el alfil', r: 'la torre', q: 'la dama', k: 'el rey' };
// Resume en palabras las primeras jugadas propias de una línea
export function describe(moves) {
  const parts = [], used = new Set();
  moves.forEach((m, i) => {
    if (used.has(i) || parts.length === 2) return;
    if (/[kq]/.test(m.flags)) return parts.push(m.flags.includes('k') ? 'enrocar corto' : 'enrocar largo');
    if (m.captured) return parts.push(`capturar en ${m.to} con ${m.piece === 'p' ? 'el peón' : THE[m.piece]}`);
    if (m.piece === 'p') return parts.push(`avanzar el peón a ${m.to}`);
    // Si la misma pieza sigue moviéndose, cuenta el viaje entero
    let to = m.to; const via = [];
    moves.forEach((x, k) => { if (k > i && x.from === to && !x.captured) { via.push(to); to = x.to; used.add(k); } });
    if (to === m.from) { to = m.to; via.length = 0; }
    parts.push(`llevar ${THE[m.piece]} de ${m.from} a ${to}${via.length ? ` por ${via.join(' y ')}` : ''}`);
  });
  const s = parts.join(' y ').replace(/^avanzar el peón a (\w\d) y avanzar el peón a (\w\d)$/, (_, a, b) => a[0] === b[0] ? `avanzar el peón hasta ${b}` : `avanzar los peones a ${a} y ${b}`);
  return s && s[0].toUpperCase() + s.slice(1);
}

// Qué pregunta del método lleva a la jugada, según lo que se sabe de ella
const clue = (m, s) => /evita|a salvo|protege|quita la casilla/i.test(s) ? 0 : /[kq]/.test(m.flags) || /rey rival|clava/i.test(s) ? 1 : m.piece === 'p' && /columna|centro|prepara|el peón de/i.test(s) ? 2 : /ataca|presiona|amenaza/i.test(s) ? 3 : 4;

function follow(fen, pv, n) {
  const g = new Chess(fen), out = [];
  for (const u of pv.slice(0, n)) { try { out.push(g.move(uci(u))); } catch { break; } }
  return out;
}
const mineOf = (ms, color) => ms.filter(m => m.color === color);
const pct = x => Math.round(x) + ' %';

// Prepara el ejercicio con una búsqueda más profunda. null si al mirarlo mejor no se sostiene
async function build(game, pos, { i, j }) {
  const m = pos[i], me = game.color, fen = m.before;
  const top = await search(fen, 500000), best = follow(fen, top.pv, 7), w = winPct(top);
  if (top.mate !== undefined || best.length < 5 || !quiet(best[0]) || best[0].lan === m.lan) return null;
  const after = await search(m.after, 300000), now = 100 - winPct(after), end = 100 - winPct(await search(pos[j - 1].before, 300000)), last = pos[j - 1].color === me ? 100 - end : end;
  if (w - now < STEP || w - last < FALL - 2) return null;

  const ok = describe(mineOf(best, me).slice(0, 3)), yours = describe(mineOf(pos.slice(i, j), me).slice(0, 3));
  // Tercera opción: una jugada tranquila y natural que también pierde ventaja
  const others = new Chess(fen).moves({ verbose: true }).filter(x => quiet(x) && x.lan !== m.lan && x.lan !== best[0].lan && x.piece !== 'k');
  const rated = [];
  for (const x of others) rated.push({ x, loss: w - 100 + winPct(await search(x.after, 6000)) });
  let third = null;
  for (const { x } of rated.filter(r => r.loss >= 7 && r.loss <= 25).sort((a, b) => (a.x.piece === m.piece) - (b.x.piece === m.piece) || a.loss - b.loss).slice(0, 4)) {
    const s = await search(x.after, 200000), then = 100 - winPct(s), line = [x, ...follow(x.after, s.pv, 4)], text = describe(mineOf(line, me).slice(0, 2));
    if (s.mate === undefined && w - then >= 7 && line[1] && !line[1].captured && text !== ok && text !== yours) { third = [text, `Tus opciones bajan del ${pct(w)} al ${pct(then)}. ${answer(line[1], x)}`]; break; }
  }
  if (!third || !ok || !yours || ok === yours) return null;

  const reply = follow(m.after, after.pv, 1)[0], about = explain(best[0], pos[i - 1]);
  // Si la mejor jugada no se puede explicar, o la tuya falla por táctica, no enseña nada sobre planes
  if (/sin amenaza directa/.test(about) || !reply || reply.captured) return null;
  return {
    fen, side: me, before: pos[i - 1].before, prev: pos[i - 1].san, ok, t: `Se empieza con ${es(best[0].san)}. ${about} La pregunta que te lleva ahí es «${METHOD[clue(best[0], about)][0]}»`,
    no: [[yours, `Es lo que jugaste. En cuatro jugadas pasaste del ${pct(w)} al ${pct(last)} de opciones, sin ningún error grave. ${answer(reply, m)}`], third],
    line: best.map(x => x.san), game: pos.slice(i, j).map(x => x.san),
  };
}
const answer = (m, prev) => `Lo mejor para el rival es ${es(m.san)}. ${explain(m, prev)}`;

// Tarjetas de planes de una partida analizada; como mucho dos
export async function ownPlans(game, stopped = () => false) {
  const pos = positions(game), cards = [];
  for (const c of drifts(game, pos).slice(0, 4)) {
    if (stopped()) return null;
    const own = await build(game, pos, c);
    if (own) cards.push({ id: 'pl:mio:' + epd(own.fen), type: 'plan', box: 0, due: 0, seen: 0, gid: game.id, ply: c.i, date: game.end, vs: game.color === 'w' ? game.black : game.white, own });
    if (cards.length === 2) break;
  }
  return cards;
}

// La tarjeta con el mismo formato que los planes de los estudios
export function ownPlan({ own }) {
  const line = follow2(own.fen, own.line), first = new Chess(own.before).move(own.prev);
  return { moves: [first], ok: own.ok, no: own.no, t: own.t, line: line.map((m, k) => Object.assign(m, { note: explain(m, line[k - 1] || first) })), game: own.game };
}
function follow2(fen, sans) { const g = new Chess(fen); return sans.map(s => g.move(s)); }
