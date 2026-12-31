// Ejercicios sin pista: una táctica (problemas de Lichess a tu nivel), un peligro que parar o una posición tranquila.
// data/sinpista.json: [{ k: 'p' peligro | 'n' nada, f: posición antes de la jugada rival, p: esa jugada, a: buenas (pierden 5 puntos o menos), c: aceptables (hasta 10),
//   b: mejor línea, th: lo que amenazaba el rival, m: partida, i: jugada }]. Salen de las partidas de maestros y las ha juzgado Stockfish
import { getKV, setKV } from './store.js';
import { pick } from './puzzles.js';

let list = null;
export async function loadMixed() { return list ??= (await (await fetch('data/sinpista.json')).json()).map(x => ({ ...x, id: `${x.m}:${x.i}` })); }
export const KIND = {
  t: ['Táctica', 'Aquí había táctica.'], p: ['Peligro', 'Aquí había peligro.'], n: ['Nada especial', 'Aquí no había nada que resolver.'],
};
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const fresh = () => ({ t: [0, 0], p: [0, 0], n: [0, 0], done: [] });
// Diez posiciones: cuatro con táctica, tres con peligro y tres tranquilas. Primero las que no se han visto
export async function round() {
  const all = await loadMixed(), s = (await getKV('read', {})).sp || fresh(), out = [];
  for (const k of ['p', 'n']) { const own = shuffle(all.filter(x => x.k === k)), left = own.filter(x => !s.done.includes(x.id)); out.push(...[...left, ...own.filter(x => !left.includes(x))].slice(0, 3)); }
  const seen = [];
  for (let i = 0; i < 4; i++) { const p = pick(null, seen); seen.push(p.id); out.push({ k: 't', id: p.id, puzzle: p }); }
  return shuffle(out);
}
export async function note(x, ok) {
  const read = await getKV('read', {}), s = read.sp ??= fresh();
  s[x.k][1]++; if (ok) s[x.k][0]++;
  if (x.k !== 't' && !s.done.includes(x.id)) s.done.push(x.id);
  await setKV('read', read);
}
