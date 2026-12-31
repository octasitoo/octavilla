// Importar partidas y detectar errores
import { Chess } from '../vendor/chess.js';
import { search, winPct } from './engine.js';

export const es = san => san.replace(/[KQRBN]/g, c => ({ K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' })[c]);
export const epd = fen => fen.split(' ').slice(0, 4).join(' ');
const START = new Chess().fen();
const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
const tick = () => new Promise(r => setTimeout(r));

function parse(pgn) {
  const c = new Chess();
  c.loadPgn(pgn);
  const h = c.getHeaders(), hist = c.history({ verbose: true });
  if (!hist.length || epd(hist[0].before) !== epd(START)) return null;
  const clocks = [...pgn.matchAll(/\[%clk (\d+):(\d+):([\d.]+)\]/g)].map(m => +m[1] * 3600 + +m[2] * 60 + +m[3]);
  return { h, sans: hist.map(m => m.san), clocks: clocks.length === hist.length ? clocks : [] };
}

const OPEN_ES = { 'Ruy Lopez': 'Española', 'Italian Game': 'Italiana', 'Giuoco Piano': 'Italiana', 'Two Knights Defense': 'Italiana (dos caballos)', 'Scotch Game': 'Escocesa', 'Sicilian Defense': 'Siciliana', 'French Defense': 'Francesa', 'Caro Kann Defense': 'Caro-Kann', 'Scandinavian Defense': 'Escandinava', 'Petrovs Defense': 'Petrov', 'Philidor Defense': 'Philidor', 'Four Knights Game': 'Cuatro caballos', 'Three Knights Opening': 'Tres caballos', 'Vienna Game': 'Vienesa', 'Kings Gambit': 'Gambito de rey', 'Bishops Opening': 'Apertura de alfil', 'Queens Gambit': 'Gambito de dama', 'Queens Pawn Opening': 'Peón de dama', 'Kings Pawn Opening': 'Peón de rey', 'London System': 'Londres', 'English Opening': 'Inglesa', 'Pirc Defense': 'Pirc', 'Modern Defense': 'Moderna', 'Alekhines Defense': 'Alekhine', 'Reti Opening': 'Réti', 'Center Game': 'Apertura del centro', 'Ponziani Opening': 'Ponziani', 'Kings Indian Defense': 'India de rey', 'Kings Indian Attack': 'Ataque indio de rey', 'Queens Indian Defense': 'India de dama', 'Old Indian Defense': 'India antigua', 'Nimzo Indian Defense': 'Nimzoindia', 'Bogo Indian Defense': 'Bogoindia', 'Indian Game': 'Defensas indias', 'Grunfeld Defense': 'Grünfeld', 'Dutch Defense': 'Holandesa', 'Slav Defense': 'Eslava', 'Semi Slav Defense': 'Semieslava', 'Benoni Defense': 'Benoni', 'Benko Gambit': 'Gambito Benko', 'Budapest Gambit': 'Gambito Budapest', 'Englund Gambit': 'Gambito Englund', 'Blackmar Diemer Gambit': 'Gambito Blackmar-Diemer', 'Catalan Opening': 'Catalana', 'Trompowsky Attack': 'Trompowsky', 'Danish Gambit': 'Gambito danés', 'Latvian Gambit': 'Gambito letón', 'Elephant Gambit': 'Gambito elefante', 'Hungarian Opening': 'Húngara', 'Nimzowitsch Larsen Attack': 'Larsen', 'Nimzowitsch Defense': 'Nimzowitsch', 'Owens Defense': 'Owen', 'Polish Opening': 'Polaca', 'Birds Opening': 'Bird', 'Bird Opening': 'Bird', 'Grob Opening': 'Grob', 'Van t Kruijs Opening': 'Van ’t Kruijs', 'Mieses Opening': 'Mieses', 'Van Geet Opening': 'Van Geet' };
// Nombre en español de una apertura de chess.com; si ya lo está o no se conoce, se queda igual
export const openingEs = s => OPEN_ES[Object.keys(OPEN_ES).find(k => s.startsWith(k))] || (/Sicilian/.test(s) ? 'Siciliana' : s);
function openingName(url) {
  if (!url) return 'Sin clasificar';
  const s = decodeURIComponent(url.split('/openings/')[1] || '').replace(/-/g, ' ').replace(/ ?\d+\..*$/, '').trim();
  const known = openingEs(s); if (known !== s) return known;
  return (s.match(/^.*?(Opening|Defense|Game|Gambit|Attack|System)/) || [s])[0] || 'Sin clasificar';
}

export async function importChessCom(user, types, known, onProgress) {
  const base = 'https://api.chess.com/pub/player/' + encodeURIComponent(user.toLowerCase());
  const get = async u => {
    const r = await fetch(u);
    if (r.status === 404) throw new Error('No encuentro ese usuario en chess.com.');
    if (!r.ok) throw new Error('chess.com ha respondido con un error (' + r.status + '). Prueba en unos minutos.');
    return r.json();
  };
  const { archives } = await get(base + '/games/archives');
  const out = [];
  for (const a of archives.slice(-3)) {
    onProgress('Descargando ' + a.split('/').slice(-2).reverse().join('/') + '…');
    const { games } = await get(a);
    const fresh = games.filter(g => g.rules === 'chess' && types.includes(g.time_class) && !known.has(g.url) && g.pgn);
    for (let i = 0; i < fresh.length; i++) {
      const g = fresh[i];
      if (i % 10 === 0) { onProgress(`Leyendo partidas: ${out.length}`); await tick(); }
      let p; try { p = parse(g.pgn); } catch { continue; }
      if (!p) continue;
      const color = g.white.username.toLowerCase() === user.toLowerCase() ? 'w' : 'b';
      const res = (color === 'w' ? g.white : g.black).result;
      out.push({
        id: g.url, src: 'chess.com', color, white: g.white.username, black: g.black.username,
        result: res === 'win' ? 'win' : DRAWS.includes(res) ? 'draw' : 'loss',
        tclass: g.time_class, base: parseInt(g.time_control) || 0, end: g.end_time * 1000,
        opening: openingName(g.eco), sans: p.sans, clocks: p.clocks, errors: null,
      });
    }
  }
  return out;
}

export function importPgn(text, color) {
  const parts = text.replace(/[\r\uFEFF]/g, '').split(/\n(?=\[Event )/).map(s => s.trim()).filter(Boolean);
  const out = []; let bad = 0;
  for (const pgn of parts) {
    let p; try { p = parse(pgn); } catch { p = null; }
    if (!p) { bad++; continue; }
    const r = p.h.Result, d = Date.parse((p.h.Date || '').replace(/\./g, '-'));
    out.push({
      id: 'pgn:' + color + ':' + p.sans.join(' '), src: 'PGN', color,
      white: p.h.White && p.h.White !== '?' ? p.h.White : 'Blancas', black: p.h.Black && p.h.Black !== '?' ? p.h.Black : 'Negras',
      result: r === '1/2-1/2' ? 'draw' : r === '1-0' ? (color === 'w' ? 'win' : 'loss') : r === '0-1' ? (color === 'b' ? 'win' : 'loss') : 'unknown',
      tclass: 'torneo', base: 0, end: d || Date.now(), opening: openingName(p.h.ECOUrl), sans: p.sans, clocks: p.clocks, errors: null,
    });
  }
  return { out, bad };
}

// Reproducir una partida entera es lento: se recuerdan las últimas. n: basta con las primeras n jugadas
const recent = new Map();
export function positions(game, n) {
  const old = recent.get(game.sans); if (old) return n ? old.slice(0, n) : old;
  const c = new Chess(), out = (n ? game.sans.slice(0, n) : game.sans).map(s => c.move(s));
  if (!n) { recent.set(game.sans, out); if (recent.size > 16) recent.delete(recent.keys().next().value); }
  return out;
}

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export function balance(fen, color) {
  let t = 0;
  for (const ch of fen.split(' ')[0]) if (/[a-z]/i.test(ch)) t += VAL[ch.toLowerCase()] * ((ch < 'a') === (color === 'w') ? 1 : -1);
  return t;
}
function play(fen, ucis) {
  const c = new Chess(fen), sans = [];
  for (const u of ucis) {
    try { sans.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; }
  }
  return { fen: c.fen(), sans };
}
// Material que queda ganado al final de una línea que acaba con jugada propia, contando con que el rival pueda capturar la última pieza movida
function gain(fen, sans, color) {
  const c = new Chess(fen), now = balance(fen, color); let m = null;
  for (const s of sans) { try { m = c.move(s); } catch { break; } }
  if (!m) return 0;
  if (m.san.includes('#')) return m.color === color ? 99 : -99;
  const b = balance(c.fen(), color) - now; if (m.color !== color) return b;
  const mine = VAL[m.promotion || m.piece];
  return Math.min(b, ...c.moves({ verbose: true }).filter(x => x.to === m.to).map(x => {
    const back = new Chess(x.after).moves({ verbose: true }).some(y => y.to === m.to);
    return b - mine + (back ? VAL[x.promotion || x.piece] : 0);
  }));
}
// ¿Amenazaba ya el rival con esa jugada antes de la tuya? Se mira pasando el turno
function threatened(fen, san) {
  try {
    if (new Chess(fen).inCheck()) return true;
    const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-';
    new Chess(p.join(' ')).move(san); return true;
  } catch { return false; }
}
// ¿Sirve un error como ejercicio? Solo si la solución cambia de verdad la partida: un mate corto, ganar material o parar una amenaza real.
// Si bastaba con no equivocarse, o la mejora es de posición, es una jugada fina: se guarda para cuando suba el nivel
export const CLEAR = 2; // súbelo si cambia el criterio
export const FINE = 1900; // nivel de problemas desde el que se proponen las jugadas finas
export function isClear(e, game) {
  const me = game?.color || e.color, near = v => typeof v === 'string' && Math.abs(parseInt(v.slice(1))) <= 3;
  if (e.mateIn && e.mateIn <= 3) return true;
  if (e.drop < 20 || e.kind === 'posicion') return false;
  const all = gain(e.fen, e.bestLine, me), soon = gain(e.fen, e.bestLine.slice(0, 3), me);
  if (e.win - e.drop < 75 && all >= 2 && (soon >= 2 || /[x+=]/.test(e.bestLine[0]))) return true; // se gana en dos jugadas o empieza con captura, jaque o coronación
  const hurt = (e.kind === 'recibe' && near(game?.ev?.[e.ply + 1])) || e.refut.some(s => s.includes('#')) || gain(e.fen, [e.playedSan, ...e.refut], me) <= -2;
  return hurt && !!e.refut[0] && threatened(e.fen, e.refut[0]);
}
export function phase(fen, ply) {
  const n = (fen.split(' ')[0].match(/[nbrq]/gi) || []).length;
  return n <= 6 ? 'final' : ply < 20 ? 'apertura' : 'medio juego';
}

export const KINDS = {
  mate: 'Mate no visto', recibe: 'Permites mate', cuelga: 'Pierdes material',
  gana: 'Material no ganado', posicion: 'Empeoras la posición',
};
const QUICK = 60000, DEEP = 400000, DROP = 15;

// Analiza una partida: errores = jugadas que bajan ≥15 puntos la probabilidad de ganar
export async function analyze(game, onPly, stopped) {
  const pos = positions(game), wins = [], ev = [], bestMoves = [];
  const show = (s, i) => { const white = i % 2 === 0 ? 1 : -1; return s.mate === undefined ? s.cp * white : 'M' + (s.mate * white || (white > 0 ? '-0' : '0')); };
  const evalAt = async i => {
    const fen = i < pos.length ? pos[i].before : pos[i - 1].after;
    const s = await search(fen, QUICK);
    // Evaluación desde el lado de las blancas: centipeones, o texto si hay mate
    ev[i] = show(s, i);
    if (i < pos.length) bestMoves.push(s.pv[0] || '');
    return winPct(s);
  };
  for (let i = 0; i <= pos.length; i++) {
    if (stopped()) return null;
    wins.push(await evalAt(i));
    onPly(i / (pos.length + 1));
  }
  const errors = [];
  for (let i = 0; i < pos.length; i++) {
    const m = pos[i];
    if (m.color !== game.color) continue;
    // Se ignoran las posiciones ya perdidas
    if (wins[i] < 25 || wins[i] - (100 - wins[i + 1]) < DROP) continue;
    if (stopped()) return null;
    const best = await search(m.before, DEEP), after = await search(m.after, DEEP);
    const w = winPct(best), pw = 100 - winPct(after);
    wins[i] = w; wins[i + 1] = 100 - pw; ev[i] = show(best, i); ev[i + 1] = show(after, i + 1); bestMoves[i] = best.pv[0] || bestMoves[i];
    if (w - pw < DROP || best.pv[0] === m.lan || !best.pv.length) continue;
    const bestLine = play(m.before, best.pv.slice(0, 5)), refut = play(m.after, after.pv.slice(0, 4));
    const now = balance(m.before, game.color);
    let kind = 'posicion';
    if (best.mate > 0) kind = 'mate';
    else if (after.mate > 0) kind = 'recibe';
    else if (balance(refut.fen, game.color) <= now - 2) kind = 'cuelga';
    else if (gain(m.before, bestLine.sans, game.color) >= 2) kind = 'gana';
    const clock = game.clocks[i] ?? null;
    errors.push({
      ply: i, fen: m.before, played: m.lan, playedSan: m.san, best: best.pv[0], bestLine: bestLine.sans, refut: refut.sans,
      win: w, drop: w - pw, mateIn: best.mate > 0 ? best.mate : null, kind, phase: phase(m.before, i), clock,
      hurry: clock !== null && clock < Math.max(10, game.base * .1),
    });
  }
  return { errors, wins: wins.map((w, i) => Math.round(10 * (((i % 2 === 0) === (game.color === 'w')) ? w : 100 - w)) / 10), ev, best: bestMoves };
}

export const QUALITY = {
  libro: ['Teoría', '=', 'es una jugada conocida de apertura'], mejor: ['Mejor', '★', 'es la mejor jugada'], excelente: ['Excelente', '✓', 'es excelente'],
  buena: ['Buena', '·', 'es una buena jugada'], imprecision: ['Imprecisión', '?!', 'es una imprecisión'], oportunidad: ['Ocasión perdida', '×', 'deja escapar el fallo del rival'],
  error: ['Error', '?', 'es un error'], grave: ['Error grave', '??', 'es un error grave'],
};
// Clasifica cada jugada según cuánta probabilidad de ganar pierde quien mueve
export function review(game, pos, inBook) {
  const sides = { w: { acc: 0, n: 0, count: {} }, b: { acc: 0, n: 0, count: {} } };
  let book = true, prev = 0;
  const moves = pos.map((m, i) => {
    const mine = m.color === game.color, v = x => mine ? game.wins[x] : 100 - game.wins[x];
    const loss = m.san.includes('#') ? 0 : Math.max(0, v(i) - v(i + 1));
    book = book && inBook(m.after);
    let q = book && loss <= 10 ? 'libro' : m.lan === game.best?.[i] || m.san.includes('#') ? 'mejor' : loss <= 2 ? 'excelente' : loss <= 5 ? 'buena' : loss <= 10 ? 'imprecision' : loss <= 20 ? 'error' : 'grave';
    if (loss > 10 && prev > 10 && q !== 'mejor' && v(i + 1) >= 40) q = 'oportunidad';
    prev = loss;
    const s = sides[m.color];
    s.n++; s.acc += Math.min(100, Math.max(0, 103.1668 * Math.exp(-.04354 * loss) - 3.1669)); s.count[q] = (s.count[q] || 0) + 1;
    return { q, loss };
  });
  for (const s of Object.values(sides)) s.acc = s.n ? s.acc / s.n : 0;
  return { moves, sides };
}

// Convierte los errores en tarjetas de ejercicio (sin contar los de apuro de tiempo). clear: false son las jugadas finas
export function errorCards(game, existing) {
  return (game.errors || []).filter(e => !e.hurry).map(e => ({
    id: 'e:' + epd(e.fen), type: 'error', clear: isClear(e, game), cv: CLEAR, box: 0, due: 0, seen: 0, game: game.id, vs: game.color === 'w' ? game.black : game.white,
    color: game.color, date: game.end, tclass: game.tclass, ...e,
  })).filter(c => !existing.has(c.id));
}
