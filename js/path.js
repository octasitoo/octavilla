// Recorrido de una apertura: fichas de ideas, estado de cada línea y qué conviene hacer después
import { Chess } from '../vendor/chess.js';
import { STUDIES, EXAMS } from './studies.js';
import { byId } from './repertoire.js';
import { today } from './store.js';

// ---------- Fichas: cada frase con lo que se puede dibujar en el tablero ----------
export function cards(id) {
  const st = STUDIES[id];
  return [['Qué buscas tú', st.own], ['Qué busca el rival', st.foe], ...st.guide].map(([title, text]) => {
    const steps = /^1\) /.test(text);
    return { title, steps, points: steps ? text.split(/\s*\d\) /).filter(Boolean) : text.split(/(?<=[.?!])\s+(?=[A-ZÁÉÍÓÚÑ¿¡«]|\.\.\.[a-hRDTAC])/) };
  });
}

const TYPE = { caballo: 'n', alfil: 'b', torre: 'r', dama: 'q', rey: 'k', C: 'n', A: 'b', T: 'r', D: 'q', R: 'k' };
const xy = s => [s.charCodeAt(0) - 97, s[1] - 1], sqAt = (x, y) => String.fromCharCode(97 + x) + (y + 1);
// ¿Puede ir la pieza de a hasta b? men: casilla -> { type, color }
function goes(men, type, a, b) {
  const [x1, y1] = xy(a), [x2, y2] = xy(b), dx = x2 - x1, dy = y2 - y1, ax = Math.abs(dx), ay = Math.abs(dy);
  if (!ax && !ay) return false;
  if (type === 'n') return ax * ay === 2;
  if (type === 'k') return Math.max(ax, ay) === 1;
  if (!(ax === ay ? type !== 'r' : (!ax || !ay) && type !== 'b')) return false;
  for (let i = 1; i < Math.max(ax, ay); i++) if (men[sqAt(x1 + Math.sign(dx) * i, y1 + Math.sign(dy) * i)]) return false;
  return true;
}
const TOKEN = /(caballo|alfil|torre|dama|rey) de ([a-h][1-8])((?:,? (?:por|a|y|o|hasta) [a-h][1-8]|, [a-h][1-8])+)|(\.\.\.)?([RDTAC])([a-h]?)x?([a-h][1-8])|(\.\.\.)([a-h][1-8])|\bcolumna ([a-h])\b|\b([a-h][1-8])\b/gi;
// Palabras tras las que d4 es una casilla y no un avance de peón
const PLACE = /(?:^|[\s(])(?:en|de|a|al|desde|hacia|por|sobre|casillas?|contra|entre|mirando a|punto|defiende|defiendes|defender|proteges?|sostienes?|ataca|atacas|perder|controla[ns]?|controlar|quitar|camino|toma|tomar|gana|ganar)\s$|-$|\d\.$/i;

// Flechas y casillas de una frase en una posición. Si una jugada no es posible ahí, solo se marca su casilla
// done: jugadas ya hechas en la línea, que no se vuelven a dibujar
export function draw(text, fen, side, done = []) {
  const men = {}; for (const p of new Chess(fen).board().flat()) if (p) men[p.square] = { type: p.type, color: p.color };
  const arrows = [], spots = new Set(), cls = c => c === side ? '' : 'foe';
  const add = (a, b, c) => { if (!arrows.some(x => x.from === a && x.to === b)) arrows.push({ from: a, to: b, cls: cls(c) }); if (men[a]) { men[b] = men[a]; delete men[a]; } };
  let pawnCtx = false, prior = null;
  const old = new Set(done.map(m => m.color + m.piece + m.to));
  const html = text.replace(TOKEN, (all, piece, from, route, dots, letter, hint, to, pdots, pto, file, sq, off) => {
    if (piece) {
      let a = from.toLowerCase(), prev = a; const color = men[a]?.color || side, type = TYPE[piece.toLowerCase()];
      for (const [, how, b] of route.matchAll(/(por|a|y|o|hasta|,) ([a-h][1-8])/g)) {
        const start = how === 'o' ? prev : a; if (!goes({}, type, start, b)) { spots.add(b); continue; }
        add(start, b, color); prev = start; a = b;
      }
    } else if (letter) {
      if (!/[RDTAC]/.test(letter)) return all; // la búsqueda no distingue mayúsculas
      const color = dots ? 'b' : 'w', type = TYPE[letter]; pawnCtx = true;
      if (/\d\.$/.test(text.slice(0, off)) || (old.has(color + type + to) && men[to]?.type !== type && !hint)) { spots.add(to); return `<b>${all}</b>`; }
      // «Ae3 o Ag5»: las dos salen de la misma casilla
      if (prior?.type === type && / o $/.test(text.slice(0, off)) && men[prior.to]) { men[prior.from] = men[prior.to]; delete men[prior.to]; }
      const can = Object.keys(men).filter(s => men[s].type === type && men[s].color === color && men[to]?.color !== color && (!hint || s[0] === hint) && goes(men, type, s, to));
      prior = can.length === 1 ? { type, from: can[0], to } : null;
      can.length === 1 ? add(can[0], to, color) : spots.add(to);
    } else if (file) for (let r = 1; r < 9; r++) spots.add(file + r);
    else {
      const b = pto || sq, before = text.slice(0, off), color = pdots ? 'b' : 'w', d = color === 'w' ? 1 : -1, [x, y] = xy(b);
      pawnCtx = pdots ? true : /[a-h][1-8](?: y | o |, )$/.test(before) ? pawnCtx : !PLACE.test(before);
      const pawn = s => men[s]?.type === 'p' && men[s].color === color, one = sqAt(x, y - d), two = sqAt(x, y - 2 * d);
      const start = !men[b] && (pdots || pawnCtx) ? pawn(one) ? one : y === (color === 'w' ? 3 : 4) && !men[one] && pawn(two) ? two : null : null;
      start ? add(start, b, color) : spots.add(b);
    }
    return `<b>${all}</b>`;
  });
  return { html, arrows, spots: [...spots].filter(s => !arrows.some(a => a.to === s)), any: arrows.length + spots.size > 0 };
}

// ---------- Estado de cada línea ----------
const GAP = [2, 5, 12, 30]; // días hasta el siguiente repaso, según las veces que ha salido bien
export const STATE = { new: 'Nueva', seen: 'Vista', ok: 'De memoria', due: 'Toca repasar' };
export function stateOf(id, i, read) {
  const k = `${id}:v${i}`;
  if (STUDIES[id].vars[i].warn) return read[k] ? 'ok' : 'new'; // solo para mirar: enseña lo que no hay que jugar
  if (!read[k + ':ok']) return read[k] ? 'seen' : 'new'; // fallada en un examen sin haberla visto: sigue siendo nueva
  const n = read[k + ':n'], d = read[k + ':d'];
  return n && today() - d >= GAP[Math.min(n, GAP.length) - 1] ? 'due' : 'ok';
}
// Anota un intento de memoria. Acertar antes de tiempo no aleja el repaso
export function noteTry(id, i, clean, read) {
  const k = `${id}:v${i}`, was = stateOf(id, i, read);
  if (!clean) { read[k + ':ok'] = 0; read[k + ':n'] = 0; read[k + ':d'] = today(); } else if (was !== 'ok' || !read[k + ':n']) { read[k + ':ok'] = 1; read[k + ':n'] = (read[k + ':n'] || 0) + 1; read[k + ':d'] = today(); }
}
// Variantes para la sesión diaria: las que toca repasar y las falladas en días anteriores, primero las más antiguas
export function repeats(read) {
  const out = [];
  for (const [id, st] of Object.entries(STUDIES)) st.vars.forEach((v, i) => {
    const k = `${id}:v${i}`, d = read[k + ':d'] || 0;
    if (!v.warn && (stateOf(id, i, read) === 'due' || (read[k] && read[k + ':ok'] === 0 && d < today()))) out.push({ id: 'v:' + k, type: 'var', line: id, i, d });
  });
  return out.sort((a, b) => a.d - b.d);
}
export const listOf = (id, trap) => STUDIES[id].vars.map((v, i) => i).filter(i => !!STUDIES[id].vars[i].trap === trap);
// Las que hay que practicar, por orden: repasos, las habituales y después las menos frecuentes
export function pending(id, trap, read) {
  const rank = i => ({ due: 0, seen: 1, new: 2 }[stateOf(id, i, read)]) + (STUDIES[id].vars[i].deep ? 2 : 0);
  return listOf(id, trap).filter(i => !STUDIES[id].vars[i].warn && stateOf(id, i, read) !== 'ok').sort((a, b) => rank(a) - rank(b));
}
// Agrupa las variantes según la jugada en la que dejan la línea principal
export function branches(id, trap) {
  const st = STUDIES[id], len = byId[id].moves.length, by = new Map();
  for (const i of listOf(id, trap)) { const f = Math.min(st.vars[i].from, len); by.set(f, [...(by.get(f) || []), i]); }
  return [...by].sort((a, b) => a[0] - b[0]).map(([from, ids]) => ({ from, after: from >= len, ids }));
}

// ---------- Etapas ----------
export function steps(id, read, card) {
  const st = STUDIES[id], on = (n, f) => Array.from({ length: n }, (_, i) => f(i) ? 'ok' : 'new'), done = s => s.filter(x => x === 'ok' || x === 'due').length;
  const vars = trap => listOf(id, trap).map(i => stateOf(id, i, read)), box = card.seen ? Math.max(1, card.box) : 0;
  const S = (k, title, text, segs, right) => ({ k, title, text, segs, right: right ?? `${done(segs)}/${segs.length}`, full: segs.every(x => x === 'ok') });
  const out = [
    ['Entiende la apertura', [
      S('ideas', 'Las ideas', 'Qué busca cada bando, dibujado en el tablero', on(st.guide.length + 2, i => read[`${id}:l${i}`])),
      S('line', 'La línea principal', `${Math.ceil(byId[id].moves.length / 2)} jugadas para saberte de memoria`, on(4, i => i < box), !card.seen ? 'Nueva' : card.box >= 4 ? 'Dominada' : card.due <= today() ? 'Repasar' : 'En curso'),
    ]],
    ['Responde al rival', [
      S('vars', 'Si cambia de camino', 'Las otras jugadas que te vas a encontrar', vars(false)),
      ...(listOf(id, true).length ? [S('traps', 'Trampas y errores típicos', 'Qué castigar y en qué no caer', vars(true))] : []),
    ]],
    ['Juega el medio juego', [
      S('plans', 'Encontrar el plan', 'Elígelo y llévalo a cabo contra Stockfish', st.plans.map((_, i) => !read[`${id}:p${i}:ok`] ? 'new' : read[`${id}:p${i}:j`] ? 'ok' : 'half'), `${st.plans.filter((_, i) => read[`${id}:p${i}:ok`]).length}/${st.plans.length}`),
      S('keys', 'Posiciones clave', 'Una posición, una jugada', on(st.keys.length, i => read[`${id}:k${i}:ok`])),
    ]],
    ['Compruébalo', [S('exam', 'Examen', 'Aprobado en tres días distintos', on(EXAMS, i => i < (read[id + ':x']?.n || 0)))]],
  ];
  return out;
}
// Lo siguiente: primero entender, luego lo que más sale, después lo menos frecuente
export function next(id, read, card) {
  const st = STUDIES[id], all = Object.fromEntries(steps(id, read, card).flatMap(s => s[1]).map(s => [s.k, s])), n = s => s.segs.filter(x => x === 'new').length;
  const vs = pending(id, false, read), ts = pending(id, true, read), basic = vs.filter(i => !st.vars[i].deep), due = [...vs, ...ts].filter(i => stateOf(id, i, read) === 'due');
  const v = (ids, why) => ({ k: 'vars', view: ['drill', { ids: ids.slice(0, 5) }], title: st.vars[ids[0]].n, why });
  if (n(all.ideas)) return { k: 'ideas', view: ['ideas'], title: 'Las ideas', why: n(all.ideas) === all.ideas.segs.length ? 'Empieza por entender qué quiere cada bando. Son fichas cortas.' : `Te ${n(all.ideas) === 1 ? 'queda una ficha' : `quedan ${n(all.ideas)} fichas`}.` };
  if (!card.seen) return { k: 'line', view: ['line'], title: 'La línea principal', why: 'Las jugadas de base. Primero con ayuda y después de memoria.' };
  if (due.length) return { ...v(due, due.length === 1 ? 'Toca repasar esta variante.' : `Toca repasar ${due.length} variantes.`), k: st.vars[due[0]].trap ? 'traps' : 'vars' };
  if (card.due <= today()) return { k: 'line', view: ['line'], title: 'La línea principal', why: 'Hoy toca repasarla.' };
  if (basic.length) return v(basic, 'Una respuesta del rival que te vas a encontrar.');
  if (n(all.plans)) return { k: 'plans', view: ['planrun', {}], title: 'Encontrar el plan', why: 'Ya conoces las jugadas. Ahora, qué hacer después.' };
  if (ts.length) return { ...v(ts, 'Un error típico y cómo castigarlo.'), k: 'traps' };
  if (n(all.keys)) return { k: 'keys', view: ['keyrun', {}], title: 'Posiciones clave', why: 'Encuentra la jugada en momentos decisivos.' };
  if (vs.length) return v(vs, 'Una variante menos frecuente, para profundizar.');
  if (!all.plans.full) return { k: 'plans', view: ['playrun'], title: 'Jugar el plan', why: 'Llévalo a cabo contra Stockfish.' };
  if (!all.exam.full) return { k: 'exam', view: ['exam'], title: 'Examen', why: read[id + ':x']?.d === today() ? 'Hoy ya lo has aprobado. Repítelo otro día para que cuente.' : 'Seis variantes seguidas, sin ayuda.' };
  return null;
}
