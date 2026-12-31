// Partidas de maestros con el análisis de Stockfish ya hecho (data/maestras.json)
// Cada una: { id, w, b, ev, res, src, ref?, s: 'SAN…', e: [evaluaciones], best: 'jugadas UCI…' }
import { Chess } from '../vendor/chess.js';
import { epd } from './games.js';
import { winPct } from './engine.js';
import { LINES } from './repertoire.js';
import { GAMES, SOURCES } from './studies.js';

// Familias de apertura: se reconocen por la posición, así que da igual el orden de jugadas
const FAM = {
  'Italiana': 'e4 e5 Nf3 Nc6 Bc4', 'Italiana (dos caballos)': 'e4 e5 Nf3 Nc6 Bc4 Nf6', 'Gambito Evans': 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4',
  'Española': 'e4 e5 Nf3 Nc6 Bb5', 'Escocesa': 'e4 e5 Nf3 Nc6 d4', 'Cuatro caballos': 'e4 e5 Nf3 Nc6 Nc3 Nf6', 'Tres caballos': 'e4 e5 Nf3 Nc6 Nc3', 'Ponziani': 'e4 e5 Nf3 Nc6 c3',
  'Petrov': 'e4 e5 Nf3 Nf6', 'Philidor': 'e4 e5 Nf3 d6', 'Gambito de rey': 'e4 e5 f4', 'Vienesa': 'e4 e5 Nc3', 'Apertura de alfil': 'e4 e5 Bc4', 'Apertura del centro': 'e4 e5 d4',
  'Siciliana': 'e4 c5', 'Francesa': 'e4 e6', 'Caro-Kann': 'e4 c6', 'Escandinava': 'e4 d5', 'Otras contra 1.e4': 'e4',
  'Gambito de dama': 'd4 d5 c4', 'Gambito de dama ': 'd4 d5 Nf3 e6 c4', 'Gambito de dama  ': 'd4 d5 Nf3 Nf6 c4', 'Gambito de dama   ': 'd4 d5 Nf3 c5 c4', 'Londres': 'd4 d5 Bf4', 'Londres ': 'd4 d5 Nf3 Nf6 Bf4', 'Londres  ': 'd4 d5 Nf3 c5 c3 e6 Bf4',
  'Holandesa': 'd4 f5', 'Otras con 1.d4': 'd4', 'Inglesa': 'c4',
};
const run = s => { const c = new Chess(); return s.map(x => c.move(x)); };
const KEY = new Map(Object.entries(FAM).map(([k, s]) => [epd(run(s.split(' ')).at(-1).after), k.trim()]));
export function family(sans) {
  let f = 'Otras aperturas';
  for (const m of run(sans.slice(0, 10))) f = KEY.get(epd(m.after)) || f;
  return f;
}
export const lineFamily = Object.fromEntries(LINES.map(l => [l.id, family(l.moves.map(m => m.san))]));
const WHITE = new Set(LINES.filter(l => l.color === 'w').map(l => lineFamily[l.id])), MINE = new Set(Object.values(lineFamily));
export const mine = m => MINE.has(m.fam);

let list = null;
export async function loadMasters() {
  if (list) return list;
  const raw = await (await fetch('data/maestras.json')).json();
  for (const m of raw) { m.sans = m.s.split(' '); m.fam = family(m.sans); m.moves = Math.ceil(m.sans.length / 2); }
  // Primero las comentadas; después, de más cortas a más largas
  return list = raw.sort((a, b) => b.id.startsWith('m-') - a.id.startsWith('m-') || a.sans.length - b.sans.length);
}
export const masters = () => list || [];

const link = (s, ref) => `<a href="${s.url}" target="_blank" rel="noopener">${s.title}</a>${ref ? ', ' + ref : ''}`;
// La convierte en una partida para el analizador, vista desde el color que juegas en esa apertura
export function toGame(m) {
  const color = MINE.has(m.fam) && !WHITE.has(m.fam) ? 'b' : 'w', g = m.id.startsWith('m-') ? GAMES[m.id.slice(2)] : null;
  const white = m.e.map(v => typeof v === 'string' ? (v[1] === '-' ? 0 : 100) : winPct({ cp: v }));
  // Abandonos raros, límite de tiempo o tablas pactadas: el resultado no se entiende mirando el tablero
  const last = white.at(-1), odd = m.res === '1-0' ? last < 57 : m.res === '0-1' ? last > 43 : Math.abs(last - 50) > 21;
  return {
    id: 'maestros:' + m.id, master: true, color, white: m.w, black: m.b, res: m.res.replaceAll('1/2', '½'), sans: m.sans, ev: m.e, best: m.best.split(' '),
    wins: color === 'w' ? white : white.map(x => 100 - x), notes: g?.moves.map(x => x.note),
    intro: `<p>${g ? g.idea : `${m.fam}, ${m.moves} jugadas.`}</p><p class="soft small">${m.ev ? m.ev + '. ' : ''}Fuente: ${link(SOURCES[m.src], m.ref || g?.ref)}. Análisis hecho con Stockfish.${odd ? ' El resultado no corresponde a la posición final, y la fuente no explica por qué.' : ''}</p>`,
  };
}
