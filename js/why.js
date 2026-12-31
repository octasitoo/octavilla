// Explica una jugada con hechos comprobables en el tablero: capturas, amenazas, clavadas, defensas, desarrollo.
// No usa el motor ni opina sobre si la jugada es buena.
import { Chess } from '../vendor/chess.js';
import { es } from './games.js';

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const NAME = { p: 'el peón', n: 'el caballo', b: 'el alfil', r: 'la torre', q: 'la dama', k: 'el rey' };
const MANY = { p: 'peones', n: 'caballos', b: 'alfiles', r: 'torres', q: 'damas' };
const other = c => c === 'w' ? 'b' : 'w';
const cap = s => s[0].toUpperCase() + s.slice(1);
const at = (g, sq) => { const p = g.get(sq); return p && `${NAME[p.type]}${p.type === 'q' || p.type === 'k' ? '' : ' de ' + sq}`; };
const list = a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' y ' + a.at(-1);
const pieces = g => g.board().flat().filter(Boolean);
const king = (g, c) => pieces(g).find(p => p.type === 'k' && p.color === c).square;

// La misma posición, pero le toca a `color`. null si no es legal (el otro está en jaque)
function turnTo(fen, color) {
  const p = fen.split(' ');
  if (p[1] !== color) { p[1] = color; p[3] = '-'; }
  try { const g = new Chess(p.join(' ')); return g.isAttacked(king(g, other(color)), color) ? null : g; } catch { return null; }
}
// Material que gana quien mueve si empieza a capturar en una casilla
function gain(g, sq) {
  const ms = g.moves({ verbose: true }).filter(m => m.to === sq && m.captured);
  if (!ms.length) return 0;
  const m = ms.sort((a, b) => VAL[a.piece] - VAL[b.piece])[0];
  g.move(m); const v = VAL[m.captured] - gain(g, sq); g.undo();
  return Math.max(0, v);
}
// Piezas que quien mueve puede capturar ganando material: casilla -> ganancia
function loose(g) {
  const out = new Map();
  if (g) for (const sq of new Set(g.moves({ verbose: true }).filter(m => m.captured && !m.flags.includes('e')).map(m => m.to))) { const v = gain(g, sq); if (v > 0) out.set(sq, v); }
  return out;
}
const mateNow = g => g?.moves().find(s => s.endsWith('#'));

// Pieza rival clavada (o enfilada) por la pieza que acaba de mover
function ray(g, from, type, me) {
  const dirs = [...(type !== 'b' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : []), ...(type !== 'r' ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [])];
  for (const [dx, dy] of dirs) {
    const hit = [];
    for (let x = from.charCodeAt(0) + dx, y = +from[1] + dy; x >= 97 && x <= 104 && y >= 1 && y <= 8 && hit.length < 2; x += dx, y += dy) {
      const sq = String.fromCharCode(x) + y, p = g.get(sq); if (p) hit.push({ ...p, sq });
    }
    const [a, b] = hit;
    if (!b || a.color === me || b.color === me || a.type === 'p') continue;
    if (b.type === 'k' || (b.type === 'q' && VAL[a.type] < 9 && VAL[type] < 9)) return `clava ${at(g, a.sq)} contra ${NAME[b.type]}`;
    if (a.type === 'k' && b.type !== 'p' && (VAL[b.type] > VAL[type] || !g.attackers(b.sq, b.color).some(s => s !== a.sq))) return `enfila el rey y, detrás, ${at(g, b.sq)}`;
  }
}

const memo = new Map();
// m: jugada detallada de chess.js; prev: la jugada anterior, para reconocer las recapturas
export function explain(m, prev) {
  const key = m.before + m.lan + (prev?.captured ? prev.to : '');
  if (!memo.has(key)) { let t = ''; try { t = build(m, prev); } catch (e) { console.warn('explain', e); } memo.set(key, t); }
  return memo.get(key);
}

function build(m, prev) {
  const g = new Chess(m.after), g0 = new Chess(m.before), me = m.color, foe = other(me), type = m.promotion || m.piece;
  const out = [], n = +m.before.split(' ')[5], check = g.inCheck();
  if (g.isCheckmate()) return 'Da jaque mate: el rey no puede escapar, ni se puede tapar ni capturar la pieza que da jaque.';
  if (g.isStalemate()) return 'Deja al rival sin jugadas legales: es ahogado y la partida acaba en tablas.';

  const back = gain(g, m.to), canTake = g.moves({ verbose: true }).some(x => x.to === m.to);
  if (m.flags.includes('e')) out.push('captura el peón al paso');
  else if (m.captured) {
    const what = at(g0, m.to), v = VAL[m.captured] - back;
    if (prev?.captured && prev.to === m.to) out.push(`recupera material: captura ${what}`);
    else if (!canTake) out.push(`captura ${what}, ${g0.attackers(m.to, foe).length ? 'y no se puede recapturar' : 'que estaba sin defensa'}`);
    else if (v > 0) out.push(`captura ${what}${v > 1 ? ' y gana material aunque recapturen' : ''}`);
    else if (v === 0) out.push(m.piece === m.captured ? `cambia ${MANY[m.piece]}` : `cambia ${NAME[m.piece]} por ${NAME[m.captured]}`);
    else out.push(`entrega ${NAME[m.piece]} a cambio ${('de ' + NAME[m.captured]).replace('de el ', 'del ')}`);
  }
  if (m.promotion) out.push(`corona y consigue ${NAME[m.promotion].replace('la ', 'una ').replace('el ', 'un ')}`);
  if (/[kq]/.test(m.flags)) out.push('enroca: pone el rey más seguro y activa la torre');

  // Lo que ataca la pieza movida
  const hits = pieces(g).filter(p => p.color === foe && p.type !== 'k' && g.attackers(p.square, me).includes(m.to));
  if (check) {
    const by = g.attackers(king(g, foe), me);
    const also = hits.filter(p => VAL[p.type] > VAL[type] || (!g.attackers(p.square, foe).length)).filter(p => p.type !== 'p');
    const kind = by.length > 1 ? 'da jaque doble' : by.includes(m.to) ? 'da jaque' : 'da jaque a la descubierta';
    out.push(kind + (also.length ? ` y a la vez ataca ${list(also.map(p => at(g, p.square)))}` : ''));
    // Qué puede contestar el rival
    const answers = g.moves();
    const forced = answers.length <= 4 && answers.every(s => { g.move(s); const x = mateNow(g); g.undo(); return x; });
    if (forced) out.push(answers.length === 1 ? `tras ${es(answers[0])}, la única respuesta, hay mate en la jugada siguiente` : 'responda lo que responda, hay mate en la jugada siguiente');
    else if (answers.length === 1) out.push(`el rival solo puede responder ${es(answers[0])}`);
  } else {
    const mine = turnTo(m.after, me), now = loose(mine), had = loose(g0);
    const mate = mateNow(mine);
    if (mate && !mateNow(g0)) out.push(`amenaza mate con ${es(mate)}`);
    const fresh = [...now].filter(([sq]) => !had.has(sq)).sort((a, b) => b[1] - a[1]).map(([sq]) => sq);
    const direct = fresh.filter(sq => hits.some(p => p.square === sq)), hidden = fresh.filter(sq => !direct.includes(sq));
    if (direct.length > 1) out.push(`ataca a la vez ${list(direct.slice(0, 3).map(s => at(g, s)))}`);
    else if (direct.length) out.push(`ataca ${at(g, direct[0])}${g.attackers(direct[0], foe).length ? '' : ', que está sin defensa'}`);
    else if (hidden.length) out.push(`amenaza capturar ${at(g, hidden[0])}`);
  }
  if ('brq'.includes(type)) { const r = ray(g, m.to, type, me); if (r) out.push(r); }

  // Lo que evita
  if (!check) {
    const threat = turnTo(m.before, foe), mate = mateNow(threat);
    if (mate && !mateNow(g)) out.push(`evita ${es(mate)}`);
    const risk = loose(threat), still = loose(g);
    if (risk.has(m.from) && !m.captured && !still.has(m.to)) out.push(`pone a salvo ${NAME[m.piece]}, que estaba en peligro`);
    else if (!m.captured) {
      const saved = [...risk].filter(([sq]) => sq !== m.from && !still.has(sq) && g.get(sq)?.color === me).sort((a, b) => b[1] - a[1])[0];
      if (saved) out.push(`protege ${at(g, saved[0])}, que estaba en peligro`);
    }
  }
  if (!m.captured && back > 1) out.push(`deja ${NAME[m.piece]} donde se puede capturar`);

  if (out.length < 2 && (!check || (n <= 14 && 'nb'.includes(m.piece)))) out.push(...plan(m, g, g0, me, foe, n, hits, out.length));
  // Si solo se ha dicho qué hace la jugada, se añade para qué sirve
  if (out.every(s => VAGUE.test(s))) out.push(...purpose(m, g, g0, me, foe, check).slice(0, 2));
  return out.length ? out.slice(0, 3).map(cap).join('. ') + '.' : m.piece === 'p' ? 'Jugada tranquila, sin amenaza directa.' : `Recoloca ${NAME[m.piece]}, sin amenaza directa.`;
}

const VAGUE = /^(da jaque( a la descubierta)?$|el rival solo puede|cambia |gana espacio$|presiona |defiende |saca el rey del jaque|tapa el jaque|quita la casilla|ocupa la columna|desarrolla (el|la) \w+$)/;
const total = (g, c) => pieces(g).reduce((s, p) => s + (p.color === c && p.type !== 'k' ? VAL[p.type] : 0), 0);
const near = (a, b) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(a[1] - b[1])) === 1;
// Número de jugadas de cada pieza de quien mueve
const reachOf = g => { const o = {}; for (const x of g.moves({ verbose: true })) o[x.from] = (o[x.from] || 0) + 1; return o; };

// Para qué sirve la jugada: consecuencias comprobables, de más a menos concretas
function purpose(m, g, g0, me, foe, check) {
  const out = [], fk = king(g, foe), wood = total(g, 'w') + total(g, 'b'), rights = c => m.after.split(' ')[2].match(c === 'w' ? /[KQ]/ : /[kq]/);
  if (check) {
    const answers = g.moves({ verbose: true });
    if (answers.every(a => a.piece === 'k')) out.push(rights(foe) ? 'obliga al rey a moverse, y ya no podrá enrocar' : 'obliga al rey a moverse');
    else if (answers.every(a => a.to === m.to)) out.push('obliga a capturar la pieza que da jaque');
    if (!out.length && answers.length > 1 && answers.length < 4) out.push(`el rival solo tiene ${answers.length} respuestas: ${list(answers.map(a => es(a.san)))}`);
    return out;
  }
  if (g0.inCheck()) return g0.moves().length === 1 ? ['es la única jugada legal'] : out;
  const file = m.to[0];
  // Una columna solo se abre si no queda ningún peón: los del rival tendrían que irse al capturar en sq
  const heavy = pieces(g).some(p => p.color === me && 'rq'.includes(p.type));
  const opens = (f, sq) => heavy && pieces(g).every(p => p.type !== 'p' || p.square[0] !== f || p.square === m.to || (p.color === foe && g.attackers(sq, foe).includes(p.square)));
  // Peón propio a un paso de coronar en una casilla que el rival no controla
  const seventh = me === 'w' ? '7' : '2', last = me === 'w' ? '8' : '1';
  const runner = pieces(g).find(p => p.type === 'p' && p.color === me && p.square[1] === seventh && !g.get(p.square[0] + last) && !g.attackers(p.square[0] + last, foe).length);
  if (runner) out.push(`amenaza coronar en ${runner.square[0] + last}`);
  if (m.captured && m.piece === 'p' && opens(m.from[0], m.to)) out.push(`abre la columna ${m.from[0]} para las torres`);
  if (m.captured) {
    const takes = g.moves({ verbose: true }).filter(x => x.to === m.to), lead = total(g0, me) - total(g0, foe);
    if (takes.length && takes.every(x => x.piece === 'k') && rights(foe)) out.push('si el rey recaptura, ya no podrá enrocar');
    const pawns = pieces(g).filter(p => p.type === 'p' && p.color === foe && p.square[0] === m.to[0]);
    if (takes.length && takes.every(x => x.piece === 'p') && pawns.length) out.push(`si recapturan, quedan con peones doblados en la columna ${m.to[0]}`);
    if (m.piece === 'n' && m.captured === 'b' && pieces(g0).filter(p => p.type === 'b' && p.color === foe).length === 2) out.push('el rival pierde la pareja de alfiles');
    if (takes.length && lead >= 2 && m.piece !== 'p') out.push('con más material, los cambios acercan un final ganado');
    if (!out.length && takes.length && m.captured === 'q') out.push('sin damas hay menos peligro para los dos reyes');
    return out;
  }
  if (m.piece === 'p') {
    const rival = pieces(g).find(p => p.type === 'p' && p.color === foe && g.attackers(p.square, me).includes(m.to) && !g0.attackers(p.square, me).some(s => g0.get(s).type === 'p'));
    if (rival && opens(file, rival.square)) out.push(`si se cambian los peones, se abre la columna ${file}`);
    const rank = me === 'w' ? +m.to[1] : 9 - m.to[1];
    if (wood >= 30 && rank >= 4 && 'abcfgh'.includes(file) && 'abcfgh'.includes(fk[0]) && fk[1] === last && Math.abs(file.charCodeAt(0) - fk.charCodeAt(0)) <= 1) out.push('avanza hacia el rey rival, para abrir líneas contra él');
  }
  const mine = turnTo(m.after, me); if (!mine) return out;
  const was = reachOf(g0), now = reachOf(mine), mk = king(g, me), fwd = me === 'w' ? 1 : -1;
  if (['k', 'q'].some(f => mine.moves({ verbose: true }).some(x => x.flags.includes(f)) && !g0.moves({ verbose: true }).some(x => x.flags.includes(f))) && m.piece !== 'k') out.push('deja todo listo para enrocar');
  if (m.piece === 'p' && near(m.from, mk) && mk[1] === (me === 'w' ? '1' : '8') && !was[mk] && now[mk]) out.push('abre una salida al rey y evita sustos en la última fila');
  if (m.piece === 'n') {
    const rank = me === 'w' ? +m.to[1] : 9 - m.to[1], held = g.attackers(m.to, me).some(s => g.get(s).type === 'p');
    const chased = pieces(g).some(p => p.type === 'p' && p.color === foe && Math.abs(p.square.charCodeAt(0) - m.to.charCodeAt(0)) === 1 && (p.square[1] - m.to[1]) * fwd > 0);
    if (rank >= 4 && rank <= 6 && held && !chased) out.push('deja el caballo en una casilla de la que ningún peón puede echarlo');
  }
  if ('rq'.includes(m.piece) && m.from[0] !== m.to[0]) {
    const mate = pieces(g).find(p => p.color === me && 'rq'.includes(p.type) && p.square !== m.to && p.square[0] === m.to[0] && g.attackers(p.square, me).includes(m.to));
    if (mate) out.push(`suma fuerza con ${at(g, mate.square)} en la columna ${m.to[0]}`);
  }
  // Línea que se abre para otra pieza
  const freed = pieces(g).filter(p => p.color === me && 'brq'.includes(p.type) && p.square !== m.to && (now[p.square] || 0) - (was[p.square] || 0) >= 3).sort((a, b) => (now[b.square] - (was[b.square] || 0)) - (now[a.square] - (was[a.square] || 0)))[0];
  if (freed) out.push(`abre paso a ${at(g, freed.square)}`.replace('a el ', 'al '));
  if ('nbrq'.includes(m.piece)) {
    // Con pocas piezas ya no hay ataque al rey
    const zone = [];
    if (wood >= 30)
    for (let f = -1; f <= 1; f++) for (let r = -1; r <= 1; r++) { const sq = String.fromCharCode(fk.charCodeAt(0) + f) + (+fk[1] + r); if (/^[a-h][1-8]$/.test(sq) && sq !== fk) zone.push(sq); }
    const seen = zone.filter(s => g.attackers(s, me).includes(m.to));
    if (seen.length > 1) out.push(`apunta a ${list(seen.slice(0, 3))}, junto al rey rival`);
    const a = was[m.from] || 0, b = now[m.to] || 0;
    if (b - a >= 3) out.push(`da más juego ${('a ' + NAME[m.piece]).replace('a el ', 'al ')}: pasa de ${a} a ${b} jugadas posibles`);
  }
  return out;
}

// Ideas generales, solo cuando no hay algo más concreto que contar
function plan(m, g, g0, me, foe, n, hits, some) {
  const out = [], rank = me === 'w' ? +m.to[1] : 9 - m.to[1], home = me === 'w' ? '1' : '8', file = m.to[0];
  const guards = sq => g.attackers(sq, me).includes(m.to), centre = ['d4', 'e4', 'd5', 'e5'];
  const f7 = me === 'w' ? 'f7' : 'f2', opening = n <= 14;
  if (opening && 'nb'.includes(m.piece) && m.from[1] === home) {
    const held = centre.filter(guards);
    out.push(`desarrolla ${NAME[m.piece]}${held.length ? ` y controla ${list(held)}, en el centro` : ''}`);
    if (m.piece === 'b' && guards(f7) && 'eg'.includes(king(g, foe)[0]) && g.get(f7)?.type === 'p') out.push(`apunta a ${f7}, el punto más débil junto al rey`);
  } else if (m.piece === 'p') {
    const up = Math.abs(m.to[1] - m.from[1]), fwd = me === 'w' ? 1 : -1;
    const ahead = pieces(g).some(p => p.type === 'p' && p.color === foe && Math.abs(p.square.charCodeAt(0) - file.charCodeAt(0)) < 2 && (p.square[1] - m.to[1]) * fwd > 0);
    if (!ahead && rank > 4) out.push(`avanza el peón pasado: está a ${8 - rank} ${8 - rank === 1 ? 'paso' : 'pasos'} de coronar`);
    else if (opening && centre.includes(m.to) && !m.captured) out.push(`gana espacio en el centro${'de'.includes(file) && m.from[1] === (me === 'w' ? '2' : '7') ? ' y abre paso a las piezas' : ''}`);
    else if (opening && 'de'.includes(file) && !m.captured && rank === 3) out.push('refuerza el centro y da salida a un alfil');
    else if (opening && 'bg'.includes(file) && rank === 3 && !m.captured) out.push('prepara el alfil en la diagonal larga');
    else if (opening && file === 'c' && rank === 3 && !m.captured) out.push([2, 3].some(r => { const p = g.get('d' + (me === 'w' ? r : 9 - r)); return p?.type === 'p' && p.color === me; }) ? `prepara el avance d${me === 'w' ? 4 : 5}` : 'refuerza el centro');
    else if (!some && 'ah'.includes(file) && rank === 3 && !m.captured && !g.get((file === 'h' ? 'g' : 'b') + (me === 'w' ? 4 : 5))) out.push(`quita la casilla ${(file === 'h' ? 'g' : 'b') + (me === 'w' ? 4 : 5)} a las piezas rivales`);
    const touch = hits.find(p => p.type === 'p' || VAL[p.type] > 1);
    if (touch && !some) out.push(`presiona ${at(g, touch.square)}`);
    if (up && !out.length && rank > 3 && !m.captured) out.push('gana espacio');
  } else if (m.piece === 'r') {
    const pawns = pieces(g).filter(p => p.type === 'p' && p.square[0] === file);
    if (file !== m.from[0] && !pawns.length) out.push(`ocupa la columna ${file}, que está abierta`);
    else if (file !== m.from[0] && !pawns.some(p => p.color === me)) out.push(`presiona por la columna ${file}`);
    else if (rank === 7 && m.to[1] !== m.from[1]) out.push('entra en la séptima fila, junto a los peones rivales');
  } else if (m.piece === 'k' && !some) {
    if (pieces(g).filter(p => 'nbrq'.includes(p.type)).length <= 4) out.push('acerca el rey al juego, que en el final es una pieza fuerte');
    else if (g0.inCheck()) out.push('saca el rey del jaque');
  } else if (g0.inCheck() && !m.captured) out.push('tapa el jaque');
  if (!some && out.length < 2) {
    const own = pieces(g).find(p => p.color === me && p.type !== 'k' && p.square !== m.to && guards(p.square) && !g0.attackers(p.square, me).includes(m.from) && g.attackers(p.square, foe).length);
    if (own) out.push(`defiende ${at(g, own.square)}`);
    else if (!out.length) { const h = hits.sort((a, b) => VAL[b.type] - VAL[a.type])[0]; if (h) out.push(`presiona ${at(g, h.square)}`); }
  }
  return out;
}
