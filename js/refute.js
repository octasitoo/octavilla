// Por qué no funciona una jugada: la mejor respuesta del rival según Stockfish y lo que cuesta
import { Chess } from '../vendor/chess.js';
import { search, winPct } from './engine.js';
import { es } from './games.js';
import { explain } from './why.js';

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const ONE = { p: 'un peón', n: 'un caballo', b: 'un alfil', r: 'una torre', q: 'la dama' };
const MANY = { p: 'peones', n: 'caballos', b: 'alfiles', r: 'torres', q: 'damas' };
const NUM = ['', '', 'dos', 'tres', 'cuatro', 'cinco'];
const worth = o => Object.entries(o).reduce((s, [k, n]) => s + VAL[k] * n, 0);
const say = o => {
  const a = Object.entries(o).filter(([, n]) => n > 0).sort((x, y) => VAL[y[0]] - VAL[x[0]]).map(([k, n]) => n === 1 ? ONE[k] : `${NUM[n] || n} ${MANY[k]}`);
  return a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' y ' + a.at(-1);
};

// Piezas que ha perdido cada lado en una serie de jugadas, quitando los cambios iguales
function balance(moves, me) {
  const lost = {}, won = {};
  for (const m of moves) if (m.captured) { const o = m.color === me ? won : lost; o[m.captured] = (o[m.captured] || 0) + 1; }
  const cancel = (a, b) => { const n = Math.min(lost[a] || 0, won[b] || 0); if (n) { lost[a] -= n; won[b] -= n; } };
  for (const k of 'pnbrq') cancel(k, k);
  cancel('n', 'b'); cancel('b', 'n');
  return { lost, won, net: worth(lost) - worth(won) };
}

// m: la jugada fallada; prev: la anterior del rival. Devuelve { text, reply, line } (reply y line pueden faltar)
export async function whyNot(m, prev) {
  const g = new Chess(m.after), me = m.color;
  if (g.isStalemate()) return { text: 'El rival se queda sin jugadas legales: es ahogado y son tablas.', line: [] };
  if (g.isInsufficientMaterial()) return { text: 'No queda material para dar mate: son tablas.', line: [] };
  const s = await search(m.after, 150000, true), mine = 100 - winPct(s);
  const line = [];
  for (const u of s.pv.slice(0, 9)) { try { line.push(g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })); } catch { break; } }
  const reply = line[0]; if (!reply) return { text: '', line: [] };
  const answer = `El rival contesta <b>${es(reply.san)}</b>`, first = explain(reply, m).split('. ')[0].replace(/\.$/, '');
  // Las frases que no aclaran nada se omiten
  const how = /^(Jugada tranquila|Recoloca |Da jaque$|Cambia |Acerca el rey|Gana espacio|Ocupa |Desarrolla|Presiona |Saca el rey|Tapa el jaque)/.test(first) ? '' : ': ' + first[0].toLowerCase() + first.slice(1);
  const out = (text, n = 1) => ({ text, reply, line: line.slice(0, n) });
  const mate = () => out(s.mate === 1 ? `${answer} y es mate.` : `${answer} y te da mate en ${s.mate} jugadas.`, 2 * s.mate - 1);
  if (s.mate > 0 && s.mate <= 3) return mate();
  if (mine >= 75) return { text: 'Sigues con ventaja, pero hay una jugada bastante mejor.', line: [] };

  // Primer momento tranquilo (sin capturas a continuación) en el que falta material y ya no se recupera
  const quiet = line.map((_, i) => i + 1).filter(n => line[n] ? !line[n].captured : n < 9 && !line[n - 1].captured);
  const at = quiet.map(n => ({ n, ...balance([m, ...line.slice(0, n)], me), crown: line.slice(0, n).find(x => x.color !== me && x.promotion) }));
  const i = at.findIndex((x, j) => (x.net >= 2 || (x.net === 1 && x.n <= 3)) && at.slice(j).every(y => y.net > 0)), hit = at[i];
  if (hit) {
    const got = say(hit.won);
    return out(`${answer}${reply.captured ? ' y' : how ? how + '. Así' : ' y en pocas jugadas'} pierdes ${say(hit.lost)}${got ? ` a cambio de ${got}` : ''}.`, hit.n);
  }
  if (s.mate > 0) return mate();
  const crown = at.find(x => x.crown);
  if (crown) return out(`${answer} y acaba coronando un peón.`, crown.n);
  // Nada que perder a la vista: o no se recupera lo que acaban de capturar, o se escapa la ocasión
  const owed = prev?.captured && at.length && at.every(x => balance([prev, m, ...line.slice(0, x.n)], me).net >= Math.max(1, VAL[prev.captured] - 1));
  return out(`${answer}${how}. ${owed ? `No recuperas ${{ p: 'el peón', n: 'el caballo', b: 'el alfil', r: 'la torre', q: 'la dama' }[prev.captured]} que te acaba de capturar.` : mine < 35 ? 'No pierdes material enseguida, pero te quedas peor.' : 'No pierdes material, pero se te escapa la ocasión.'}`);
}
