// Catálogo de aperturas de Lichess: qué posiciones son teoría y cómo se llaman
import { epd } from './games.js';
import { Chess } from '../vendor/chess.js';

let data = null;
export async function loadOpenings() {
  try { data ??= await (await fetch('data/aperturas.json')).json(); } catch { /* sin catálogo, se usa solo el repertorio */ }
}
export const isTheory = fen => data?.pos[epd(fen)] !== undefined;
// Continuaciones con nombre o conocidas desde una posición. more: cuántas siguen a cada una, que indica lo habitual que es
export function nextMoves(chess) {
  if (!data) return [];
  return chess.moves({ verbose: true }).map(m => ({ m, k: data.pos[epd(m.after)] })).filter(x => x.k !== undefined)
    .map(x => ({ m: x.m, name: x.k ? data.names[x.k - 1] : '', more: new Chess(x.m.after).moves({ verbose: true }).filter(y => data.pos[epd(y.after)] !== undefined).length }));
}
// Nombre más preciso alcanzado en las primeras n jugadas
export function openingAt(pos, n = pos.length) {
  for (let i = Math.min(n, pos.length, 40) - 1; i >= 0; i--) {
    const k = data?.pos[epd(pos[i].after)];
    if (k) return data.names[k - 1];
  }
  return '';
}
