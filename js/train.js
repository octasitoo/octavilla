// Pantalla de entrenamiento: ejercicios de errores, líneas de apertura y visor de partidas
import { Board } from './board.js';
import { Chess } from '../vendor/chess.js';
import { search, winPct } from './engine.js';
import { es, epd, positions, KINDS, QUALITY, review } from './games.js';
import { explain } from './why.js';
import { whyNot } from './refute.js';
import { byId, inBook, bookMove } from './repertoire.js';
import { grade, put, today, getKV, setKV } from './store.js';
import { STUDIES, SOURCES, GAMES, EXAMS, mastery } from './studies.js';
import { METHOD } from './plans.js';
import { ownPlan } from './drift.js';
import { cards, draw, steps, next, stateOf, STATE, noteTry, listOf, pending, branches } from './path.js';
import { isTheory, openingAt, nextMoves } from './openings.js';
import { ENDINGS, GOAL } from './endings.js';
import { round, note as noteMixed, KIND } from './mixed.js';
import { P, THEMES, DEF, BANDS, NEED, puzzle, pick, card as puzzleCard, result, pathOf, examples, pickTheme, themeResult, guidedDone } from './puzzles.js';

const root = document.getElementById('train');
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Fundido corto al cambiar de pantalla
export const fade = el => { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const mv = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const arrow = (u, cls) => ({ from: u.slice(0, 2), to: u.slice(2, 4), cls });
let board, panel, token = 0, onClose, keyNav = null, closing = false;
// Pantallas apiladas del estudio de una apertura; cada una es un paso en el historial
let views = [], showView = null;

// Numera una secuencia a partir de una posición
function numbered(fen, sans) {
  let [, turn, , , , n] = fen.split(' '); n = +n;
  return sans.map((s, i) => {
    const pre = turn === 'w' ? n + '.' : i === 0 ? n + '...' : '';
    if (turn === 'b') n++;
    turn = turn === 'w' ? 'b' : 'w';
    return pre + es(s);
  }).join(' ');
}

function open(close) {
  token++; onClose = close; keyNav = null; closing = false; views = []; showView = null;
  root.hidden = false;
  document.body.style.overflow = 'hidden';
  root.innerHTML = `<div class="thead"><button class="icon" data-x aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="bar"><i style="width:0"></i></div><span class="small soft num" data-n></span></div>
    <div class="tbody"><div class="bwrap"><div></div></div><div class="panel" aria-live="polite"></div></div>`;
  panel = root.querySelector('.panel'); fade(root.querySelector('.tbody'));
  root.querySelector('[data-x]').onclick = shut;
  if (!history.state?.train) history.pushState({ train: 1 }, ''); // tras recargar puede quedar la entrada anterior
}
// closing: un doble toque en la X no debe retroceder dos veces y salir de la app
function shut() { if (closing || root.hidden) return; closing = true; if (history.state?.train) history.go(-Math.max(1, views.length)); else hide(); }
function hide() {
  if (root.hidden) return;
  token++; keyNav = null;
  root.hidden = true; root.innerHTML = ''; document.body.style.overflow = '';
  onClose?.();
}
addEventListener('popstate', () => { if (closing || views.length < 2) return hide(); views.pop(); token++; showView(); });
addEventListener('keydown', e => { if (!root.hidden) e.key === 'Escape' ? (views.length > 1 ? history.back() : shut()) : e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON' ? panel.querySelector('.dock .main')?.click() : keyNav?.(e.key); });

function progress(i, n) {
  root.querySelector('.bar i').style.width = 100 * i / n + '%';
  root.querySelector('[data-n]').textContent = `${Math.min(i + 1, n)}/${n}`;
}
function newBoard(onMove) {
  const w = root.querySelector('.bwrap');
  w.innerHTML = '<div></div>';
  board = new Board(w.firstChild, onMove);
}
// Barra de ventaja junto al tablero actual; el lado de quien juega queda abajo
function evalBar(side) {
  const line = document.createElement('div'); line.className = 'bline';
  board.el.replaceWith(line);
  line.innerHTML = '<div class="evalbar" role="img" aria-label="Ventaja"><i style="height:50%"></i></div>'; line.append(board.el);
  const el = line.firstChild; let id = 0;
  const bar = {
    side(s) { el.classList.toggle('flip', s === 'b'); },
    // s: evaluación de quien mueve (turn)
    show(s, turn) { const p = winPct(s), w = turn === 'w' ? p : 100 - p; el.firstChild.style.height = w + '%'; el.setAttribute('aria-label', `Ventaja: blancas ${Math.round(w)} %`); },
    ask(fen) { const n = ++id; search(fen, 60000, true, 20, () => n === id && el.isConnected).then(s => { if (s && n === id && el.isConnected) bar.show(s, fen.split(' ')[1]); }).catch(() => {}); },
  };
  bar.side(side);
  return bar;
}
const ICO = {
  rival: '<path d="M4 4.500v5h5M4.600 9.500A8 8 0 1 1 4 13.500"/>',
  hint: '<path d="M9 18h6M10 21h4M8.500 14.500a6 6 0 1 1 7 0c-.6.5-1 1.300-1 2.500h-5c0-1.200-.4-2-1-2.500z"/>', sol: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  play: '<path d="M7 4.500v15l12-7.500z"/>', pause: '<path d="M8 5v14M16 5v14"/>',
  0: '<path d="M18 6l-6 6 6 6M11 6l-6 6 6 6"/>', p: '<path d="M15 5l-7 7 7 7"/>', n: '<path d="M9 5l7 7-7 7"/>', e: '<path d="M12 4l9 16H3zM12 10v4.500M12 17.300v.2"/>', f: '<path d="M7 4v15M4 16l3 3 3-3M17 20V5M14 8l3-3 3 3"/>',
};
const king = c => `<span class="sw"><svg viewBox="2 2 36 36" aria-hidden="true"><use href="#${c}k"/></svg></span>`;
const turnHead = c => `<h1 class="turn">${king(c)}Juegan ${c === 'w' ? 'blancas' : 'negras'}</h1>`;

// Barra de jugador: nombre, piezas capturadas, ventaja de material y reloj
const FULL = { p: 8, n: 2, b: 2, r: 2, q: 1 }, WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9 };
function playerBar(name, color, fen, clock) {
  const cnt = c => { const o = { p: 0, n: 0, b: 0, r: 0, q: 0 }; for (const ch of fen.split(' ')[0]) { const l = ch.toLowerCase(); if (l in o && (ch === l) === (c === 'b')) o[l]++; } return o; };
  const foe = color === 'w' ? 'b' : 'w', mine = cnt(color), his = cnt(foe);
  const diff = Object.keys(WORTH).reduce((s, k) => s + WORTH[k] * (mine[k] - his[k]), 0);
  const took = Object.keys(FULL).map(k => { const n = Math.max(0, FULL[k] - his[k]); return n ? `<span class="took">${`<svg viewBox="2 2 36 36"><use href="#${foe}${k}"/></svg>`.repeat(n)}</span>` : ''; }).join('');
  const time = clock == null ? '' : `<time class="num ${fen.split(' ')[1] === color ? 'on' : ''}">${Math.floor(clock / 60)}:${String(Math.floor(clock % 60)).padStart(2, '0')}</time>`;
  return `${king(color)}<b>${name}</b><span class="grow taken">${took}${diff > 0 ? `<span class="small soft num">+${diff}</span>` : ''}</span>${time}`;
}
// Por qué se ha hecho una jugada; note: explicación escrita en el repertorio, si la hay
const why = (m, prev, note) => m ? `<p class="why"><b>${es(m.san)}</b> ${note || explain(m, prev)}</p>` : '';
// Jugada del rival que lleva a la posición: qué ha movido y qué ha capturado
const TAKEN = { p: 'tu peón', n: 'tu caballo', b: 'tu alfil', r: 'tu torre', q: 'tu dama' };
const rivalLine = m => `<p>El rival ha jugado <b>${es(m.san)}</b>${m.captured ? ` y ha capturado ${TAKEN[m.captured]}` : ''}.</p>`;
// La enseña en el tablero, más despacio de lo normal
async function playRival(m, side, live, after) {
  const b = board;
  b.set(m.before, { side });
  await wait(650); if (!live()) return;
  b.ms = 420; after();
  setTimeout(() => { b.ms = 170; }, 450);
}
// Tras una jugada fallada: busca por qué no funciona y hace la respuesta del rival en el tablero
async function refute(m, prev, side, t) {
  const b = board, late = new Promise(r => setTimeout(r, 8000));
  const [r] = await Promise.all([Promise.race([whyNot(m, prev).catch(() => null), late]), wait(650)]);
  if (t === token && b === board && r?.reply) {
    b.ms = 420; b.set(r.reply.after, { side, last: [r.reply.from, r.reply.to] });
    setTimeout(() => { b.ms = 170; }, 450);
  }
  return { text: r?.text || '', sans: r?.line.map(x => x.san) || [] };
}
const failBox = (title, text) => `<div class="fb bad"><p><b>${title}</b> ${text}</p></div>`;
// Muestra el panel y espera a que se pulse un botón
function buttons(list) {
  return `<div class="dock">${list.map(([k, t, main, off]) => `<button class="${main ? 'main' : ''}" data-k="${k}" ${off ? 'disabled' : ''}>${ICO[k] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>` : ''}<span>${t}</span></button>`).join('')}</div>`;
}
const pressed = () => new Promise(ok => { panel.querySelectorAll('[data-k]').forEach(b => b.onclick = () => ok(b.dataset.k)); });

export async function session(cards, close) {
  open(close);
  const t = token, queue = cards.map(c => ({ c })), done = { ok: 0, bad: 0 };
  for (let i = 0; i < queue.length; i++) {
    progress(i, queue.length);
    const { c, again } = queue[i];
    const isNew = c.type === 'puzzle' && !c.seen && !again;
    // Se guarda en cuanto se sabe el resultado, por si se cierra sin pulsar Continuar
    const save = async ok => {
      if (again) return;
      ok ? done.ok++ : done.bad++;
      if (!ok) queue.push({ c, again: true }); // los fallos vuelven al final de la sesión
      if (c.type === 'var') c.solved = true; // las variantes se guardan en read
      else if (isNew && ok) c.solved = true; else if (!ok || !c.seen || c.due <= today()) await put('cards', grade(c, ok)); // un problema nuevo solo se guarda si se falla; acertar antes de tiempo no adelanta el repaso
    };
    await (c.type === 'error' ? runError(c, t, save) : c.type === 'puzzle' ? runPuzzle(c, t, { scored: isNew && byLevel, save }) : c.type === 'pos' ? runPos(c, t, save) : c.type === 'plan' ? runPlanCard(c, t, save) : c.type === 'var' ? runVar(c, t, save, again) : runLine(c, t, save));
    if (t !== token) return;
  }
  progress(queue.length, queue.length);
  root.querySelector('.bwrap').innerHTML = '';
  panel.innerHTML = `<h1>Sesión terminada</h1><p>${done.ok} de ${done.ok + done.bad} a la primera.</p>
    <p class="soft">${done.bad ? 'Lo que has fallado vuelve mañana. El resto, dentro de unos días.' : 'Todo volverá dentro de unos días, cada vez más espaciado.'}</p>${buttons([['x', 'Volver', true]])}`;
  await pressed(); if (t === token) shut();
}

// Fuera de la sesión diaria solo se guardan los problemas fallados
const keepFailed = c => ok => ok ? null : put('cards', grade(c, false));
async function byLevel(p, outcome) {
  const d = await result(p, outcome);
  const n = root.querySelector('[data-n]'); if (n?.textContent.startsWith('Nivel')) n.textContent = `Nivel ${P.level}`;
  return `<p>Nivel <b class="num">${P.level}</b> ${d ? `<span class="num ${d > 0 ? 't-ok' : 't-bad'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>` : ''}</p>`;
}

// Lección de un tema: dos ejemplos guiados y después niveles de dificultad
export async function lesson(theme, close) {
  open(close);
  const t = token, seen = [], label = root.querySelector('[data-n]'), bar = root.querySelector('.bar i');
  if (!pathOf(theme).guided) {
    for (const [i, p] of examples(theme).entries()) {
      label.textContent = `Ejemplo ${i + 1} de 2`;
      await runPuzzle(puzzleCard(p), t, { guide: theme });
      if (t !== token) return;
    }
    await guidedDone(theme);
  }
  for (;;) {
    const s = pathOf(theme), n = s.c[s.now] || 0;
    label.textContent = `Nivel ${BANDS[s.now][0].toLowerCase()}`; bar.style.width = 100 * n / NEED + '%';
    const p = pickTheme(theme, seen), c = puzzleCard(p);
    seen.push(p.id); if (seen.length > 7) seen.shift();
    await runPuzzle(c, t, { save: keepFailed(c), scored: async (q, outcome) => {
      const r = await themeResult(q, theme, outcome); bar.style.width = 100 * r.n / NEED + '%';
      return r.passed ? `<div class="fb ok"><p><b>Nivel ${BANDS[r.band][0].toLowerCase()} superado.</b></p></div>` : `<p>${r.n} de ${NEED} aciertos en este nivel.</p>`;
    } });
    if (t !== token) return;
  }
}

// Una sola posición de apertura que se falló antes
function runPos(card, t, save) {
  const line = byId[card.line], m = line.moves[card.ply], prev = line.moves[card.ply - 1];
  return new Promise(finish => {
    let ok = true, over = false;
    const head = `<h1>${line.name}</h1><p class="soft">Aquí fallaste la jugada ${Math.floor(card.ply / 2) + 1}. ¿Cuál era?</p>`;
    const place = () => board.set(m.before, { side: line.color, last: prev && [prev.from, prev.to], can: true });
    const fail = () => { ok = false; place(); board.arrows([arrow(m.lan)]); panel.innerHTML = head + `<p class="t-bad"><b>Es ${es(m.san)}.</b> Hazla en el tablero.</p>`; };
    newBoard(async g => {
      if (over) return;
      if (g.lan !== m.lan) return fail();
      over = true; save(ok); board.set(m.after, { side: line.color, last: [m.from, m.to] }); board.mark(m.to, 'good');
      panel.innerHTML = `<h1 class="${ok ? 't-ok' : ''}">${ok ? 'Correcto' : 'Volverá mañana'}</h1><p><b>${es(m.san)}</b> ${m.note || explain(m, prev)}</p><p class="soft"><b>Plan:</b> ${line.plan}</p>` + buttons([['next', 'Siguiente', true]]);
      await pressed(); if (t === token) finish(ok);
    });
    place(); panel.innerHTML = head + buttons([['show', 'No la sé']]);
    panel.querySelector('[data-k=show]').onclick = () => { if (!over) fail(); };
  });
}

// Problemas sin fin, siempre al nivel actual
export async function practice(close) {
  open(close);
  const t = token, seen = [];
  root.querySelector('.bar').style.visibility = 'hidden';
  for (;;) {
    root.querySelector('[data-n]').textContent = `Nivel ${P.level}`;
    const p = pick(null, seen), c = puzzleCard(p);
    seen.push(p.id); if (seen.length > 30) seen.shift();
    await runPuzzle(c, t, { scored: byLevel, save: keepFailed(c) });
    if (t !== token) return;
  }
}

// El consejo de mover las piezas solo sale las primeras veces
function tip() {
  const n = +localStorage.getItem('tip') || 0; if (n >= 6) return '';
  localStorage.setItem('tip', n + 1);
  return '<p class="soft small">Puedes mover las piezas para probar otras jugadas.</p>';
}

// Repaso de una solución: se recorre en el tablero y se puede mover libremente, con Stockfish
// lines: [{ label, sans, wrong, notes }]; path: jugadas ya hechas desde fen; from: dónde empieza la repetición; auto: reproducir al abrir
// long: líneas largas (partidas), con la explicación antes que la lista de jugadas
function study({ fen, side, lines, path = [], body, tail, t, from = 0, auto = false, long = false, done = 'Continuar' }) {
  return new Promise(finish => {
    let cur = lines[0], ticket = 0, playing = 0, runs = 0;
    path = [...path];
    const on = l => path.every((s, i) => s === l.sans[i]);
    const at = () => { const g = new Chess(fen); path.forEach(s => g.move(s)); return g; };
    const chips = (l, li) => {
      let [, turn, , , , n] = fen.split(' '); n = +n;
      return `<p class="line"><b>${l.label}</b> ${l.sans.map((s, i) => {
        const pre = turn === 'w' ? n + '.' : i ? '' : n + '...';
        if (turn === 'b') n++;
        turn = turn === 'w' ? 'b' : 'w';
        return `<button data-l="${li}" data-i="${i + 1}" class="${l === cur && on(l) && path.length === i + 1 ? 'cur' : ''}">${pre}${es(s)}</button>`;
      }).join(' ')}</p>`;
    };
    const parts = ['<div class="lines"></div>', '<div class="reason"></div>', '<div class="eng"></div>'];
    panel.innerHTML = `${body}${(long ? [parts[1], parts[2], '<div class="lines long"></div>'] : parts).join('')}${tail}${tip()}` + buttons([['p', 'Atrás'], ['play', 'Ver'], ['n', 'Adelante'], ['next', done, true]]);
    const $ = s => panel.querySelector(s), bar = evalBar(side);
    const draw = () => {
      if (!on(cur)) cur = lines.find(on) || cur;
      const g = at(), hist = g.history({ verbose: true }), last = hist.at(-1), free = !lines.some(on), f = g.fen(), id = ++ticket, turn = g.turn();
      board.set(f, { side, last: last && [last.from, last.to], can: true });
      const next = lines.filter(l => on(l) && l.sans[path.length]).map(l => { const m = new Chess(f).move(l.sans[path.length]); return arrow(m.lan, l.wrong ? 'wrong' : ''); });
      if (next.length && !playing) board.arrows(next);
      $('.lines').innerHTML = lines.map(chips).join('') + (free ? `<p class="line"><b>Tu prueba:</b> ${numbered(fen, path)} <button data-back>Deshacer la prueba</button></p>` : '');
      $('.reason').innerHTML = why(last, hist.at(-2), on(cur) && cur.notes?.[path.length - 1]);
      if (long) { const c = $('.lines .cur'), box = $('.lines'); if (c) box.scrollTop = c.offsetTop - box.offsetTop - 40; }
      $('[data-k=p]').disabled = !path.length; $('[data-k=n]').disabled = !on(cur) || path.length >= cur.sans.length;
      if (g.isGameOver()) { bar.show(g.isCheckmate() ? { mate: 0 } : { cp: 0 }, turn); $('.eng').innerHTML = `<p><b>${g.isCheckmate() ? 'Jaque mate' : 'Tablas'}</b></p>`; return; }
      $('.eng').innerHTML = '<p class="soft">Stockfish está pensando…</p>';
      // Se espera un momento para no analizar posiciones por las que solo se pasa
      wait(180).then(() => id === ticket && t === token ? search(f, 250000, true, 20, () => id === ticket && t === token) : null).then(s => {
        if (!s || id !== ticket || t !== token) return;
        bar.show(s, turn);
        const k = turn === 'w' ? 1 : -1, sans = [], c = new Chess(f);
        for (const u of s.pv.slice(0, 5)) { try { sans.push(c.move(mv(u)).san); } catch { break; } }
        const v = s.mate === undefined ? evText(s.cp * k) : `Mate en ${Math.abs(s.mate)} de las ${(s.mate > 0) === (turn === 'w') ? 'blancas' : 'negras'}`;
        $('.eng').innerHTML = `<p><b class="num">${v}</b> <span class="soft">Lo mejor:</span> ${numbered(f, sans)}</p>`;
        if (free && s.pv[0] && !board.drag && !board.sel) board.arrows([arrow(s.pv[0])]);
      }).catch(() => { if (id === ticket && t === token) $('.eng').innerHTML = '<p class="soft">No se ha podido analizar esta posición.</p>'; });
    };
    const go = k => {
      if (k === 'p' && path.length) path.pop();
      else if (k === 'n' && on(cur) && path.length < cur.sans.length) path.push(cur.sans[path.length]);
      else return;
      draw();
    };
    // Reproduce la línea sola, jugada a jugada
    const label = () => { const b = $('[data-k=play]'); if (b) b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[playing ? 'pause' : 'play']}</svg><span>${playing ? 'Parar' : 'Ver'}</span>`; };
    const stop = () => { if (!playing) return; playing = 0; board.ms = 170; label(); };
    const play = async () => {
      const id = playing = ++runs, live = () => id === playing && t === token;
      if (!on(cur) || path.length >= cur.sans.length) path = cur.sans.slice(0, from);
      board.ms = 380; label(); draw();
      await wait(700);
      while (live() && path.length < cur.sans.length) { path.push(cur.sans[path.length]); draw(); await wait(2300); }
      if (live()) { stop(); draw(); }
    };
    board.el.addEventListener('pointerdown', stop, true);
    board.onMove = m => { stop(); path.push(m.san); draw(); };
    keyNav = k => { stop(); go({ ArrowLeft: 'p', ArrowRight: 'n' }[k]); };
    panel.onclick = ev => {
      const b = ev.target.closest('button'); if (!panel.contains(b)) return; // el toque que abrió el repaso también llega aquí
      const was = playing; stop();
      if (b.dataset.k === 'play') return was ? draw() : play();
      if (b.dataset.k === 'next' || b.dataset.k === 'drill') { ticket++; panel.onclick = keyNav = null; return finish(b.dataset.k); }
      if (b.dataset.l) { cur = lines[b.dataset.l]; path = cur.sans.slice(0, +b.dataset.i); return draw(); }
      if ('back' in b.dataset) { while (!lines.some(on)) path.pop(); return draw(); }
      go(b.dataset.k);
    };
    label();
    if (auto) play(); else draw();
  });
}

// scored: ajusta el nivel y devuelve qué mostrar; save: guarda el resultado; guide: tema del ejemplo guiado
function runPuzzle(card, t, { scored, save, guide } = {}) {
  const p = puzzle(card.pid), start = new Chess(p.fen), side = start.turn() === 'w' ? 'b' : 'w';
  const uci = (c, u) => c.move(mv(u));
  return new Promise(finish => {
    let outcome = 'ok', step = 1, tries = 0, over = false, ended = false, game = start, last = null, rival = null, slip = null;
    const head = turnHead(side), idle = guide ? '' : buttons([['rival', 'Ver su jugada', false, true], ['hint', 'Pista', false, true], ['sol', 'Ver solución', false, true]]);
    const show = (msg = '<p class="soft">Encuentra la mejor jugada.</p>') => {
      const again = () => { if (!over && board.can) playRival(rival, side, () => t === token && !over, () => { place(true); if (guide) board.arrows([arrow(p.moves[step])]); }); };
      if (guide) {
        board.arrows([arrow(p.moves[step])]);
        panel.innerHTML = `<h1>${THEMES[guide]}</h1><p>${DEF[guide]}</p>${rivalLine(rival)}<p>Sigue la flecha: <b>${es(uci(new Chess(game.fen()), p.moves[step]).san)}</b>.</p>` + buttons([['rival', 'Ver su jugada']]);
        panel.querySelector('[data-k=rival]').onclick = again;
        return;
      }
      panel.innerHTML = head + rivalLine(rival) + msg + buttons([['rival', 'Ver su jugada'], ['hint', 'Pista'], ['sol', 'Ver solución']]);
      panel.querySelector('[data-k=rival]').onclick = again;
      panel.querySelector('[data-k=hint]').onclick = () => { if (over || !board.can) return; if (outcome === 'ok') outcome = 'hint'; board.mark(p.moves[step].slice(0, 2), 'hint'); };
      panel.querySelector('[data-k=sol]').onclick = () => { if (over) return; outcome = 'bad'; end(true); };
    };
    const place = can => board.set(game.fen(), { side, last, can, pre: !can && !over && !guide });
    const end = async reveal => {
      if (ended) return;
      over = ended = true; save?.(outcome === 'ok');
      const c = new Chess(p.fen), sans = p.moves.map(u => uci(c, u).san), path = game.history();
      const extra = scored ? await scored(p, outcome) : '';
      if (t !== token) return;
      const names = p.themes.map(x => THEMES[x]).filter(Boolean);
      const body = `<h1 class="${outcome === 'bad' ? '' : 't-ok'}">${guide ? 'Esa es la idea' : outcome === 'ok' ? 'Resuelto' : outcome === 'hint' ? 'Resuelto con pista' : 'Este volverá mañana'}</h1>`
        + (slip?.text && reveal ? failBox(`Tu jugada, ${es(slip.sans[slip.at])}, no funciona.`, slip.text) : '') + extra, tail = `<p class="soft small">Dificultad ${p.rating}${names.length ? '. ' + names.join(', ') : ''}</p>`;
      await study({ fen: p.fen, side, lines: [{ label: 'Solución:', sans }, ...(slip?.sans.length > slip?.at + 1 ? [{ label: 'Tu intento:', sans: slip.sans, wrong: true }] : [])], path, body, tail, t, from: 1, auto: reveal }); if (t === token) finish(outcome === 'ok');
    };
    newBoard(async m => {
      if (over) return;
      const good = m.lan === p.moves[step] || m.san.includes('#'); // cualquier mate vale
      if (!good) {
        board.set(m.after, { side, last: [m.from, m.to] }); board.mark(m.to, 'wrong');
        outcome = 'bad'; tries++;
        if (guide) { await wait(650); if (t !== token || over) return; place(true); return show(); }
        panel.innerHTML = head + `<p class="t-bad"><b>${es(m.san)} no funciona.</b></p><p class="soft">Mirando por qué…</p>` + idle;
        const past = game.history(), r = await refute(m, rival, side, t); if (t !== token || over) return;
        slip = { text: r.text, at: past.length, sans: [...past, m.san, ...r.sans] };
        if (tries >= 2) return end(true);
        panel.innerHTML = head + failBox(`${es(m.san)} no funciona.`, r.text) + buttons([['sol', 'Ver solución'], ['again', 'Probar otra vez', true]]);
        const k = await pressed(); if (t !== token || over) return;
        if (k === 'sol') return end(true);
        place(true); return show();
      }
      game.move(m.san); last = [m.from, m.to]; step++; over = step >= p.moves.length || game.isCheckmate(); place(false); board.mark(m.to, 'good');
      if (over) { await wait(300); if (t === token) { step = Math.min(step, p.moves.length); end(false); } return; }
      panel.innerHTML = head + '<p class="t-ok"><b>Bien.</b> Sigue.</p>' + idle;
      await wait(600); if (t !== token) return;
      const r = rival = uci(game, p.moves[step]); last = [r.from, r.to]; step++; tries = 0; place(true);
      show('<p class="t-ok"><b>Bien.</b> Sigue.</p>');
    });
    place(false);
    panel.innerHTML = head + `<p class="soft">Juega el rival…${guide ? '' : ' Puedes adelantar tu jugada.'}</p>` + idle;
    wait(600).then(() => {
      if (t !== token) return;
      const r = rival = uci(game, p.moves[0]); last = [r.from, r.to]; board.ms = 420; place(true); show();
      const b = board; setTimeout(() => { b.ms = 170; }, 450);
    });
  });
}

// Continuación de Stockfish escrita con jugadas normales
function follow(fen, pv) { const g = new Chess(fen), out = []; for (const u of pv) { try { out.push(g.move(mv(u)).san); } catch { break; } } return out; }
function runError(card, t, save) {
  return new Promise(finish => {
    let failed = false, over = false, tries = 0, slip = null, mine = null; // mine: tu jugada, si es buena sin ser la mejor
    const prev = card.prev, base = { side: card.color, can: true, last: prev && [prev.from, prev.to] };
    const ask = card.mateIn ? `Hay mate en ${card.mateIn}` : { gana: 'Puedes ganar material', cuelga: 'Evita perder material', recibe: 'Evita el mate' }[card.kind] || 'Jugada fina: mejora tu posición';
    const room = ['cuelga', 'recibe'].includes(card.kind) ? Math.min(10, card.drop / 2) : 5; // al defenderse valen todas las jugadas que evitan el problema
    const head = `<h1 class="turn">${king(card.color)}${ask}</h1><p class="soft small">Partida contra ${esc(card.vs)}, jugada ${Math.floor(card.ply / 2) + 1}.</p>${prev ? rivalLine(prev) : ''}`;
    const show = (msg = '') => {
      panel.innerHTML = head + msg + buttons([...(prev ? [['rival', 'Ver su jugada']] : []), ['hint', 'Pista'], ['sol', 'Ver solución']]);
      if (prev) panel.querySelector('[data-k=rival]').onclick = () => { if (!over && board.can) playRival(prev, card.color, () => t === token && !over, () => board.set(card.fen, base)); };
      panel.querySelector('[data-k=hint]').onclick = () => { if (over || !board.can) return; failed = true; board.mark(card.best.slice(0, 2), 'hint'); };
      panel.querySelector('[data-k=sol]').onclick = () => { failed = true; solved('<div class="fb"><p><b>Solución</b></p></div>'); };
    };
    const solved = async (msg, path = []) => {
      over = true; save(!failed);
      const body = head + msg, tail = `<p class="small soft">En la partida jugaste ${es(card.playedSan)} (${KINDS[card.kind].toLowerCase()}) y tu probabilidad de ganar bajó del ${Math.round(card.win)} % al ${Math.round(card.win - card.drop)} %.</p>`;
      await study({ fen: card.fen, side: card.color, lines: [...(mine ? [{ label: 'Tu jugada:', sans: mine }] : []), { label: 'Mejor:', sans: card.bestLine }, { label: 'En la partida:', sans: [card.playedSan, ...card.refut], wrong: true }, ...(slip ? [{ label: 'Tu intento:', sans: slip, wrong: true }] : [])], path, body, tail, t, auto: !path.length }); if (t === token) finish(!failed);
    };
    newBoard(async m => {
      if (over) return;
      board.set(m.after, { side: card.color, last: [m.from, m.to] });
      let good = m.lan === card.best, same = m.lan === card.played;
      if (!good && !same) {
        panel.innerHTML = head + '<p class="soft">Comprobando tu jugada…</p>';
        try { const s = await search(m.after, 300000, true); good = card.win - (100 - winPct(s)) <= room; if (good) mine = [m.san, ...follow(m.after, s.pv.slice(0, 4))]; }
        catch { good = false; }
        if (t !== token) return;
      }
      if (good) {
        board.mark(m.to, 'good');
        return solved(`<div class="fb ok"><p><b>¡Correcto!</b> ${es(m.san)}${m.lan === card.best ? '' : ` es una buena solución. Stockfish prefiere ${es(card.bestLine[0])} por poco.`}</p></div>`, [m.san]);
      }
      failed = true; tries++;
      board.mark(m.to, 'wrong');
      panel.innerHTML = head + '<p class="soft">Mirando por qué no funciona…</p>';
      const r = await refute(m, prev, card.color, t); if (t !== token || over) return;
      if (!same && r.sans.length) slip = [m.san, ...r.sans];
      if (tries >= 2) return solved(failBox(`${es(m.san)} tampoco funciona.`, r.text));
      panel.innerHTML = head + failBox(`${es(m.san)} no es la mejor.`, (same ? 'Es la misma que jugaste en la partida. ' : '') + r.text) + buttons([['sol', 'Ver solución'], ['again', 'Probar otra vez', true]]);
      const k = await pressed(); if (t !== token || over) return;
      if (k === 'sol') return solved('<div class="fb"><p><b>Solución</b></p></div>');
      board.set(card.fen, base); show();
    });
    show();
    if (prev) playRival(prev, card.color, () => t === token && !over, () => board.set(card.fen, base)); else board.set(card.fen, base);
  });
}

async function runLine(card, t, save) {
  const line = byId[card.line];
  if (!card.seen) {
    panel.innerHTML = `<h1>${line.name}</h1><p>${line.plan}</p><p class="soft">Primero la aprendes con ayuda. Después la repites de memoria.</p>${buttons([['go', 'Empezar', true]])}`;
    newBoard(() => {}); board.set(line.moves.at(-1).after, { side: line.color });
    await pressed(); if (t !== token) return false;
    await walk(line, t, true); if (t !== token) return false;
    panel.innerHTML = `<h1>Ahora, de memoria</h1><p>Misma línea, sin flechas.</p>${buttons([['go', 'Repetir', true]])}`;
    await pressed(); if (t !== token) return false;
  }
  const missed = [], errs = await walk(line, t, false, missed);
  if (t !== token) return false;
  // Cada posición fallada vuelve por separado
  for (const ply of missed) await put('cards', { id: 'o:' + line.id + ':' + ply, type: 'pos', line: line.id, ply, box: 0, seen: 1, due: today() + 1 });
  if (errs <= 1) { const read = await getKV('read', {}); if (!read[line.id + ':main']) { read[line.id + ':main'] = 1; await setKV('read', read); } }
  await save(errs <= 1); // un solo fallo no obliga a repetir la línea entera
  if (t !== token) return false;
  panel.innerHTML = `<h1>${line.name}</h1><div class="fb ${errs ? 'bad' : 'ok'}"><p><b>${errs ? `${errs} ${errs === 1 ? 'fallo' : 'fallos'}` : 'Línea completa sin fallos'}</b></p></div><p><b>Plan:</b> ${line.plan}</p>${buttons([['next', 'Siguiente', true]])}`;
  await pressed();
  return errs <= 1;
}

// from: jugadas que ya están hechas al empezar (variantes de un estudio)
// soft: otra jugada casi igual de buena no cuenta como fallo, pero se pide la del estudio
async function walk(line, t, learn, list, from = 0, soft = false) {
  let errs = 0, last = null, note = '', rival = '';
  let resolve; newBoard(m => resolve?.(m));
  const bar = evalBar(line.color); bar.ask(line.moves[from].before);
  if (from) { const p = line.moves[from - 1]; last = [p.from, p.to]; }
  const say = msg => { panel.innerHTML = `<h1>${line.name}</h1>${note}${rival}<p>${msg}</p>` + (learn ? '' : buttons([['show', 'No la sé', false, true]])); };
  for (const [i, m] of line.moves.entries()) {
    if (i < from) continue;
    if (m.color !== line.color) {
      board.set(m.before, { side: line.color, last });
      say('Juega el rival…');
      await wait(i ? 650 : 350); if (t !== token) return;
      last = [m.from, m.to];
      board.set(m.after, { side: line.color, last }); bar.ask(m.after);
      rival = why(m, line.moves[i - 1]).replace('class="why"', 'class="why foe"');
      if (i + 1 === line.moves.length) { say('Final de la línea.'); await wait(1200); }
      continue;
    }
    let missed = false, fine = '';
    for (;;) {
      board.set(m.before, { side: line.color, last, can: true });
      if (learn || missed || fine) board.arrows([arrow(m.lan)]);
      say(fine ? `<b>${es(fine)}</b> también es buena. En este estudio se juega <b>${es(m.san)}</b>: hazla en el tablero.` : missed ? `La jugada es <b>${es(m.san)}</b>. Hazla en el tablero.` : learn ? `Juega <b>${es(m.san)}</b>.` : 'Tu turno.');
      const got = await new Promise(r => { resolve = r; if (!learn && !missed && !fine) { const b = panel.querySelector('[data-k=show]'); b.disabled = false; b.onclick = () => r(null); } }); if (t !== token) return;
      if (got?.lan === m.lan) break;
      if (got && soft && !missed && !fine) {
        board.set(got.after, { side: line.color, last: [got.from, got.to] }); say('Comprobando tu jugada…');
        const ok = await nearBest(got); if (t !== token) return;
        if (ok) { fine = got.san; continue; }
      }
      if (!missed && !learn && !fine) { errs++; list?.push(i); }
      missed = true;
    }
    last = [m.from, m.to]; note = why(m, line.moves[i - 1], m.note); rival = '';
    board.set(m.after, { side: line.color, last }); bar.ask(m.after);
    say(i + 1 < line.moves.length ? '' : 'Final de la línea.');
    if (learn && m.note) { panel.insertAdjacentHTML('beforeend', buttons([['go', 'Seguir', true]])); await pressed(); }
    else await wait(450);
    if (t !== token) return;
  }
  return errs;
}

// ¿Es la jugada casi tan buena como la mejor? (5 puntos de probabilidad de ganar o menos)
async function nearBest(m) {
  try { const a = await search(m.before, 200000, true), b = await search(m.after, 200000, true); return winPct(a) - (100 - winPct(b)) <= 5; } catch { return false; }
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Posición clave: encontrar la jugada. Devuelve si se ha acertado a la primera
function runKey(k, side, t, label) {
  return new Promise(finish => {
    const prev = k.moves.at(-1), best = new Chess(prev.after).move(k.a), base = { side, last: [prev.from, prev.to], can: true };
    const head = `<p class="soft small">${label}</p><h1>${k.q}</h1>${why(prev, k.moves.at(-2)).replace('class="why"', 'class="why foe"')}`;
    let ok = true, over = false, busy = false;
    const ask = (msg = '') => { panel.innerHTML = head + msg + buttons([['sol', 'Ver solución']]); panel.querySelector('[data-k=sol]').onclick = () => { if (busy || over) return; ok = false; end([], ''); }; };
    const end = async (path, msg) => {
      over = true;
      await study({ fen: prev.after, side, t, path, auto: !path.length, lines: [{ label: 'Jugada:', sans: [best.san], notes: [k.t] }], body: `<h1 class="${ok ? 't-ok' : ''}">${ok ? 'Correcto' : `Era ${es(best.san)}`}</h1>${msg}<p>${k.t}</p>`, tail: '' });
      if (t === token) finish(ok);
    };
    newBoard(async m => {
      if (over || busy) return;
      if (m.lan === best.lan) return end([m.san], '');
      busy = true; board.set(m.after, { side, last: [m.from, m.to] }); panel.innerHTML = head + '<p class="soft">Comprobando tu jugada…</p>';
      const good = await nearBest(m); if (t !== token) return;
      busy = false;
      if (good) return end([], `<p><b>${es(m.san)}</b> también es buena. La del estudio es <b>${es(best.san)}</b>.</p>`);
      ok = false; board.mark(m.to, 'wrong'); busy = true;
      const r = await refute(m, prev, side, t); if (t !== token) return;
      panel.innerHTML = head + failBox(`${es(m.san)} no es la mejor.`, r.text) + buttons([['sol', 'Ver solución'], ['again', 'Probar otra vez', true]]);
      const pick = await pressed(); if (t !== token) return; busy = false;
      if (pick === 'sol') return end([], '');
      board.set(prev.after, base); ask();
    });
    board.set(prev.after, base); ask();
  });
}

const methodList = `<ol class="method">${METHOD.map(([q, x]) => `<li><b>${q}</b><p>${x}</p></li>`).join('')}</ol>`;

// Plan de la sesión diaria: además de la repetición espaciada, cuenta en el estudio de su apertura
export const planCard = (line, i) => ({ id: `pl:${line}:${i}`, type: 'plan', line, i, box: 0, due: 0, seen: 0 });
// Repasar de memoria una variante de un estudio dentro de la sesión
async function runVar(c, t, save, again) {
  const v = STUDIES[c.line].vars[c.i], line = byId[c.line];
  const errs = await walk({ name: v.n, color: line.color, moves: v.moves }, t, false, null, v.from, true); if (t !== token) return;
  if (!again) { const read = await getKV('read', {}); noteTry(c.line, c.i, !errs, read); await setKV('read', read); }
  await save(!errs); if (t !== token) return;
  panel.innerHTML = `<p class="soft small">${line.name}</p><h1 class="${errs ? '' : 't-ok'}">${errs ? `${errs} ${errs === 1 ? 'fallo' : 'fallos'}` : 'De memoria'}</h1><p>${v.t}</p>${buttons([['next', 'Continuar', true]])}`;
  await pressed();
}
function runPlanCard(c, t, save) {
  if (c.own) return runPlan(ownPlan(c), c.own.side, t, ownLabel(c), async ok => { c.day = today(); await save(ok); });
  const mark = async (k, v) => { const read = await getKV('read', {}); read[`${c.line}:p${c.i}:${k}`] = v; await setKV('read', read); };
  return runPlan(STUDIES[c.line].plans[c.i], byId[c.line].color, t, byId[c.line].name, async ok => { c.day = today(); await save(ok); await mark('ok', ok ? 1 : 0); }, () => mark('j', 1));
}
const ownLabel = c => `De tu partida contra ${esc(c.vs)}, ${new Date(c.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}, jugada ${Math.floor(c.ply / 2) + 1}`;
// Un plan fallado fuera de la sesión también vuelve en los días siguientes
const planFailed = async (line, i, ok) => { if (!ok) await put('cards', grade(planCard(line, i), false)); };

// Elegir el plan en una posición de medio juego y ver cómo se lleva a cabo. Devuelve si se ha acertado a la primera
function runPlan(p, side, t, label, save, played) {
  return new Promise(finish => {
    const prev = p.moves.at(-1), opts = shuffle([[p.ok], ...p.no]), out = new Set();
    let ok = true;
    newBoard(() => {}); board.set(prev.after, { side, last: [prev.from, prev.to] });
    const ask = (msg = '') => {
      panel.innerHTML = `<p class="soft small">${label}</p><h1>¿Cuál es tu plan?</h1><p>Juegas con ${side === 'w' ? 'blancas' : 'negras'} y te toca mover.</p>${msg}<div class="opts">${opts.map((o, i) => `<button data-o="${i}" ${out.has(i) ? 'disabled' : ''}>${o[0]}</button>`).join('')}</div>
        <details class="guide"><summary>Preguntas para encontrarlo</summary>${methodList}</details>`;
      panel.querySelectorAll('[data-o]').forEach(b => b.onclick = async () => {
        const o = opts[b.dataset.o];
        if (o[1]) { ok = false; out.add(+b.dataset.o); ask(`<div class="fb bad"><p><b>${o[0]}.</b> ${o[1]}</p></div>`); root.scrollTop = 0; return; }
        root.scrollTop = 0; await save(ok); if (t !== token) return;
        const next = await study({ fen: prev.after, side, t, auto: true, lines: [{ label: 'Así sigue:', sans: p.line.map(m => m.san), notes: p.line.map(m => m.note) }, ...(p.game ? [{ label: 'Tu partida:', sans: p.game, wrong: true }] : [])], body: `<h1 class="${ok ? 't-ok' : ''}">${ok ? 'Buen plan' : 'Ese es el plan'}</h1><p><b>${p.ok}.</b></p><p><b>Cómo verlo:</b> ${p.t}</p>`, tail: '<p><button class="btn" data-k="drill">Jugarlo contra Stockfish</button></p>' });
        if (next === 'drill' && t === token) await playPlan(p, side, t, played);
        if (t === token) finish(ok);
      });
    };
    ask();
  });
}

// Partida contra Stockfish desde la posición de un plan. El nivel cambia lo flojo que juega.
const LEVELS = [['Fácil', 0, 60], ['Medio', 2, 5000], ['Difícil', 8, 30000]], TURNS = 12;
async function playPlan(p, side, t, played) {
  const prev = p.moves.at(-1); let lv = await getKV('planLevel', 0);
  for (;;) {
    if (t !== token) return;
    root.scrollTop = 0; newBoard(() => {}); board.set(prev.after, { side, last: [prev.from, prev.to] });
    const intro = () => {
      panel.innerHTML = `<h1>Lleva a cabo el plan</h1><p><b>${p.ok}.</b></p><p class="soft">${p.t}</p><p>Juegas ${TURNS} jugadas contra Stockfish y después las repasamos.</p><div class="seg" role="group" aria-label="Nivel del rival">${LEVELS.map((l, i) => `<button data-lv="${i}" aria-pressed="${i === lv}">${l[0]}</button>`).join('')}</div>` + buttons([['back', 'Volver'], ['go', 'Jugar', true]]);
      panel.querySelectorAll('[data-lv]').forEach(b => b.onclick = async () => { lv = +b.dataset.lv; intro(); wire(); await setKV('planLevel', lv); });
    };
    let wire; const choice = new Promise(ok => { wire = () => panel.querySelectorAll('[data-k]').forEach(b => b.onclick = () => ok(b.dataset.k)); intro(); wire(); });
    if (await choice === 'back' || t !== token) return;
    const g = await planGame(p, side, t, LEVELS[lv]); if (t !== token) return;
    if (!g.mine) continue;
    panel.innerHTML = '<h1>Repasando tu partida…</h1><p class="soft">Stockfish está mirando cada jugada.</p>';
    const evs = await Promise.all(g.evs); if (t !== token) return;
    const r = planReport(p, side, g, evs);
    if (r.passed && played) { await played(); if (t !== token) return; }
    const next = await study({ fen: prev.after, side, t, path: r.path, long: false, done: 'Volver', body: r.body, lines: [{ label: 'Tu partida:', sans: g.moves.map(m => m.san), notes: r.notes }, { label: 'Plan modelo:', sans: p.line.map(m => m.san), notes: p.line.map(m => m.note) }], tail: '<p><button class="btn" data-k="drill">Jugarlo otra vez</button></p>' });
    if (next !== 'drill') return;
  }
}
// La partida en sí. Cada posición se analiza de fondo mientras se juega
async function planGame(p, side, t, [, level, nodes]) {
  const prev = p.moves.at(-1), g = new Chess(prev.after), ask = () => search(g.fen(), 150000).catch(() => null), evs = [ask()];
  let mine = 0, limit = TURNS, last = [prev.from, prev.to], put = null, said = '', failed = false;
  newBoard(m => put?.(m));
  const draw = (can, msg) => {
    board.set(g.fen(), { side, last, can });
    panel.innerHTML = `<p class="soft small">Jugada ${Math.min(mine + 1, limit)} de ${limit}</p><h1>${msg}</h1>${said}<details class="guide"><summary>Recordar el plan</summary><p>${p.ok}.</p></details>` + buttons([['end', 'Terminar y repasar']]);
  };
  const add = m => { const x = g.move(m); last = [x.from, x.to]; evs.push(ask()); return x; };
  while (!g.isGameOver()) {
    draw(true, 'Tu turno');
    const got = await new Promise(ok => { put = ok; panel.querySelector('[data-k=end]').onclick = () => ok(null); });
    put = null; if (t !== token) return {};
    if (!got) break;
    add(got.san); mine++;
    if (g.isGameOver()) break;
    said = ''; draw(false, 'Stockfish está pensando…'); panel.querySelector('[data-k=end]').disabled = true;
    // Si sigues el plan modelo, la mitad de las veces responde como en él
    const h = g.history(), model = p.line[h.length], same = model && h.every((s, i) => s === p.line[i].san), pause = wait(600);
    let u = same && Math.random() < .5 ? model.lan : null;
    if (!u) { try { u = (await search(g.fen(), nodes, true, level)).best; } catch { failed = true; } }
    await pause; if (t !== token) return {};
    if (failed) break;
    const m = add(mv(u));
    said = why(m, g.history({ verbose: true }).at(-2)).replace('class="why"', 'class="why foe"');
    if (mine >= limit && !g.isGameOver()) {
      board.set(g.fen(), { side, last });
      panel.innerHTML = `<h1>Has jugado ${mine} jugadas</h1>${said}<p>Puedes repasarlas ya o seguir la partida.</p>` + buttons([['more', 'Seguir jugando'], ['go', 'Repasar', true]]);
      const k = await pressed(); if (t !== token) return {};
      if (k !== 'more') break;
      limit += TURNS;
    }
  }
  board.set(g.fen(), { side, last });
  return { g, evs, mine, failed, moves: g.history({ verbose: true }) };
}
// Qué pasos del plan se han dado, dónde se ha perdido ventaja y con qué opciones se termina
function planReport(p, side, { g, mine, moves, failed }, evs) {
  const v = i => evs[i] && (i % 2 ? 100 - winPct(evs[i]) : winPct(evs[i])), mate = g.isCheckmate(), won = mate && g.turn() !== side;
  const from = v(0), to = mate ? (won ? 100 : 0) : g.isDraw() ? 50 : v(evs.length - 1), known = from != null && to != null;
  const own = p.line.filter(m => m.color === side), quiet = own.filter(m => !m.captured), did = m => moves.some(x => x.color === side && x.piece === m.piece && x.to === m.to);
  const steps = (quiet.length ? quiet : own).filter((m, i, a) => a.findIndex(x => x.piece === m.piece && x.to === m.to) === i), done = steps.filter(did).length;
  const notes = [], slips = [];
  moves.forEach((m, i) => {
    if (m.color !== side || !evs[i]?.pv?.[0] || !evs[i + 1] || m.san.includes('#')) return;
    const loss = v(i) - v(i + 1), u = evs[i].pv[0]; if (loss <= 10 || u === m.lan) return;
    const b = new Chess(m.before).move(mv(u));
    slips.push({ i, m, b, loss }); notes[i] = `Aquí pierdes ${Math.round(loss)} puntos. Mejor era <b>${es(b.san)}</b>. ${explain(b, moves[i - 1])}`;
  });
  const passed = won || (known && !mate && mine >= 6 && to >= from - 10), worst = [...slips].sort((a, b) => b.loss - a.loss)[0], first = slips[0];
  const num = x => x.m.before.split(' ')[5] + (side === 'w' ? '.' : '...') + es(x.m.san);
  const title = won ? 'Jaque mate: has ganado' : mate ? 'Te han dado mate' : !known ? 'Partida terminada' : mine < 6 && to >= from - 10 ? 'Vas bien, pero es pronto para juzgarlo' : passed ? 'Has llevado bien el plan' : 'El plan se te ha torcido';
  const body = `<h1 class="${passed ? 't-ok' : ''}">${title}</h1>${failed ? '<p class="t-bad">Stockfish ha dejado de responder y la partida se ha cortado aquí.</p>' : ''}
    ${known ? `<p>Empezaste con un <b class="num">${Math.round(from)} %</b> de opciones y has terminado con un <b class="num">${Math.round(to)} %</b>.</p>` : ''}
    <p><b>Pasos del plan: ${done} de ${steps.length}</b></p><ul class="steps">${steps.map(m => `<li class="${did(m) ? 'on' : ''}">${es(m.san.replace(/[+#]/, ''))}</li>`).join('')}</ul><p class="soft small">Son los del plan modelo. Si el rival juega otra cosa, no hace falta darlos todos.</p>
    ${first ? `<p><b>Dónde te desviaste:</b> en ${num(first)}. Mejor era ${es(first.b.san)}.${worst !== first ? ` La que más te costó fue ${num(worst)}.` : ''}</p>` : '<p>No has cometido ningún error importante.</p>'}`;
  return { body, notes, passed, path: moves.slice(0, first ? first.i + 1 : moves.length).map(m => m.san) };
}

// Lección general: el método y planes mezclados de las líneas indicadas
// own: planes de las partidas propias { n: partidas analizadas, cards(), find(avance, parar) }
export async function planning(ids, close, own) {
  open(close);
  const t = token, read = await getKV('read', {}); if (t !== token) return;
  const all = ids.flatMap(id => STUDIES[id].plans.map((p, i) => ({ id, p, i, k: `${id}:p${i}:ok` })));
  const rank = x => (read[x.k] ? 1 : 0) + (read[x.k.replace(/ok$/, 'j')] ? 0 : 2);
  for (;;) {
    root.querySelector('.bar').style.visibility = 'hidden'; root.querySelector('[data-n]').textContent = '';
    newBoard(() => {}); const show = all[0] || { id: 'italiana', p: Object.values(STUDIES)[0].plans[0] }, m = show.p.moves.at(-1); board.set(m.after, { side: byId[show.id]?.color || 'w' });
    panel.innerHTML = `<h1>Cómo encontrar un plan</h1><p>Un plan es una respuesta corta a «¿qué quiero conseguir en las próximas jugadas?». Hazte estas preguntas en orden y quédate con la primera que te dé algo.</p>${methodList}<p class="soft">${all.length ? `Tienes ${all.filter(x => read[x.k]).length} de ${all.length} planes resueltos en las aperturas que ya has aprendido.` : 'Para practicar, aprende antes la línea principal de una apertura.'}</p>` + buttons([['play', 'Jugar un plan', false, !all.length], ['own', 'De mis partidas', false, !own.n], ['go', 'Practicar', true, !all.length]]);
    root.scrollTop = 0;
    const pick = await pressed(); if (t !== token) return;
    const played = x => async () => { read[x.k.replace(/ok$/, 'j')] = 1; await setKV('read', read); };
    if (pick === 'own') { await runOwn(own, t); if (t !== token) return; continue; }
    if (pick === 'play') {
      // Primero los que ya sabes resolver y no has jugado
      const x = shuffle([...all]).sort((a, b) => rank(b) - rank(a))[0];
      await playPlan(x.p, byId[x.id].color, t, played(x)); if (t !== token) return;
      continue;
    }
    const mixed = shuffle([...all]), left = mixed.filter(x => !read[x.k]), todo = (left.length ? left : mixed).slice(0, 5); let good = 0;
    root.querySelector('.bar').style.visibility = '';
    for (const [n, x] of todo.entries()) {
      progress(n, todo.length);
      const ok = await runPlan(x.p, byId[x.id].color, t, byId[x.id].name, async good => { read[x.k] = good ? 1 : 0; await setKV('read', read); await planFailed(x.id, x.i, good); }, played(x)); if (t !== token) return;
      if (ok) good++;
    }
    progress(todo.length, todo.length);
    panel.innerHTML = `<h1>${good} de ${todo.length} a la primera</h1><p>${good === todo.length ? 'Buen trabajo.' : 'Los que has fallado volverán a salir.'}</p>` + buttons([['next', 'Continuar', true]]);
    await pressed(); if (t !== token) return;
  }
}

// Planes de tus partidas: primero los que tocan; si faltan, se buscan en partidas ya analizadas
async function runOwn(own, t) {
  let stop = false;
  panel.innerHTML = '<h1>Buscando en tus partidas…</h1><p class="soft">Momentos en los que perdiste ventaja poco a poco, sin un error grave.</p><p class="soft num" data-left></p>' + buttons([['stop', 'Parar']]);
  root.scrollTop = 0; panel.querySelector('[data-k=stop]').onclick = e => { stop = true; e.currentTarget.disabled = true; };
  let todo = [], failed = false;
  try { await own.find(left => { const e = panel.querySelector('[data-left]'); if (e && t === token) e.textContent = `Quedan ${left} por mirar.`; }, () => stop || t !== token); } catch { failed = true; }
  if (t !== token) return;
  todo = own.cards().slice(0, 5);
  if (!todo.length) {
    panel.innerHTML = `<h1>${failed ? 'Stockfish ha dejado de responder' : 'No hay ninguno por ahora'}</h1><p>${failed ? 'Vuelve a intentarlo.' : stop ? 'Has parado la búsqueda antes de encontrar uno.' : 'En las partidas que tienes analizadas no hay ninguno pendiente. Analiza más en Partidas y vuelve.'}</p>` + buttons([['next', 'Volver', true]]);
    await pressed(); return;
  }
  let good = 0; root.querySelector('.bar').style.visibility = '';
  for (const [n, c] of todo.entries()) {
    progress(n, todo.length);
    const ok = await runPlanCard(c, t, async x => { if (!x || !c.seen || c.due <= today()) await put('cards', grade(c, x)); }); if (t !== token) return;
    if (ok) good++;
  }
  progress(todo.length, todo.length);
  panel.innerHTML = `<h1>${good} de ${todo.length} a la primera</h1><p>Volverán a salir, cada vez más espaciados.</p>` + buttons([['next', 'Continuar', true]]);
  await pressed();
}

// Estudio de una apertura: un recorrido por etapas. Cada etapa tiene su pantalla y el botón Atrás vuelve a la anterior
export async function course(id, card, close, more) {
  open(close);
  const first = token, line = byId[id], st = STUDIES[id], read = await getKV('read', {}), side = line.color;
  if (first !== token) return;
  if (card.box && !read[id + ':main']) { read[id + ':main'] = 1; await setKV('read', read); if (first !== token) return; }
  const wrap = root.querySelector('.bwrap'), label = root.querySelector('[data-n]'), bar = root.querySelector('.bar'), start = new Chess().fen(), end = line.moves.at(-1);
  root.querySelector('.tbody').classList.add('course');
  const save = () => setKV('read', read), mark = (k, v) => { read[id + ':' + k] = v; return save(); };
  const go = (name, arg) => { views.at(-1)[2] = root.scrollTop; views.push([name, arg, 0]); history.pushState({ train: 1 }, ''); token++; showView(); };
  const back = (n = 1) => { views.splice(views.length - n + 1, n - 1); history.go(-n); };
  const segs = list => `<span class="segs" aria-hidden="true">${list.map(s => `<i class="${s}"></i>`).join('')}</span>`;
  const head = (title, text) => `<button class="up" data-up>${ICO.p.replace(/^/, '<svg viewBox="0 0 24 24" aria-hidden="true">')}</svg>${views.length > 2 ? 'Volver' : line.name}</button><h1>${title}</h1>${text ? `<p class="soft">${text}</p>` : ''}`;
  // size: '' tablero grande; 'sm' pequeño en el móvil; 'off' sin tablero en el móvil
  const page = (html, size = '') => { wrap.className = 'bwrap ' + size; panel.innerHTML = html; panel.querySelector('[data-up]')?.addEventListener('click', () => back()); };
  const rest = () => { newBoard(() => {}); board.set(end.after, { side, last: [end.from, end.to] }); };
  const cite = s => `<li><a href="${s.url}" target="_blank" rel="noopener">${s.title}</a><span class="soft small">${s.by}</span></li>`;
  const link = (src, ref) => `<p class="soft small">Fuente: <a href="${src.url}" target="_blank" rel="noopener">${src.title}</a>${ref ? ', ' + ref : ''}.</p>`;
  const report = async (title, ok, text, btns = [['next', 'Continuar', true]]) => { page(`<h1 class="${ok ? 't-ok' : ''}">${title}</h1><p>${text}</p>${buttons(btns)}`); root.scrollTop = 0; return pressed(); };
  const steps_ = (n, m) => { bar.style.visibility = m > 1 ? '' : 'hidden'; if (m > 1) progress(n, m); else label.textContent = ''; };

  // Antes de preguntar, enseñar. Devuelve true si no hay que seguir con la pantalla
  const early = async (t, title) => {
    if (card.seen || read[id + ':main']) return false;
    rest(); page(`${head(title, 'Todavía no has aprendido la línea principal de esta apertura. Empieza por ella y esto te resultará mucho más fácil.')}${buttons([['go', 'Aprender la línea', true]])}`, 'sm');
    await pressed(); if (t === token) go('line'); return true;
  };
  const VIEW = {
    async hub(t) {
      const M = mastery(id, read), nx = next(id, read, card), all = steps(id, read, card);
      rest();
      page(`<h1>${line.name}</h1><p class="soft">Con ${side === 'w' ? 'blancas' : 'negras'}</p>
        <div class="total"><div class="bar"><i style="width:${M.pct}%"></i></div><b class="num">${M.pct} %</b></div>
        <div class="nextup"><p class="soft small">${nx ? 'Lo siguiente' : 'Recorrido completo'}</p><h2>${nx ? nx.title : 'Lo tienes dominado'}</h2><p>${nx ? nx.why : 'Los repasos irán saliendo aquí cuando toquen.'}</p>${nx ? buttons([['go', M.pct ? 'Seguir' : 'Empezar', true]]) : ''}</div>
        ${all.map(([title, list]) => `<h2 class="stage">${title}</h2><ol class="path">${list.map(s => `<li class="${s.full ? 'full' : nx?.k === s.k ? 'now' : ''}"><button data-k="${s.k}"><span class="node" aria-hidden="true">${s.full ? '✓' : ''}</span><span class="grow"><b>${s.title}</b><span class="soft small">${s.text}</span>${segs(s.segs)}</span><span class="small num soft">${s.right}</span></button></li>`).join('')}</ol>`).join('')}
        <h2 class="stage">Para ampliar</h2><ul class="toc">${st.games.length || more?.n ? `<li><button data-k="games"><span class="grow"><b>Partidas para aprender</b><span class="soft small">Comentadas y de maestros</span></span></button></li>` : ''}<li><button data-k="books"><span class="grow"><b>Bibliografía</b><span class="soft small">De dónde sale este estudio y qué leer después</span></span></button></li></ul>`, 'sm');
      const k = await pressed(); if (t !== token) return;
      k === 'go' ? go(...nx.view) : go(k);
    },

    // Fichas: una idea por pantalla y cada frase dibujada en el tablero
    async ideas(t) {
      const list = cards(id); let i = list.findIndex((_, n) => !read[`${id}:l${n}`]); if (i < 0) i = 0;
      rest(); bar.style.visibility = '';
      for (;;) {
        const c = list[i], pts = c.points.map(p => draw(p, end.after, side, line.moves)); let cur = pts.findIndex(p => p.any);
        progress(i, list.length); root.scrollTop = 0;
        page(`${head(c.title)}<${c.steps ? 'ol' : 'ul'} class="points">${pts.map((p, n) => `<li>${p.any ? `<button data-p="${n}">${p.html}</button>` : `<p>${p.html}</p>`}</li>`).join('')}</${c.steps ? 'ol' : 'ul'}>
          ${cur >= 0 ? '<p class="key small soft"><span><i class="k-me"></i>Tú</span><span><i class="k-foe"></i>El rival</span><span>Toca una frase para verla.</span></p>' : ''}${buttons([['p', 'Anterior', false, !i], ['go', i + 1 < list.length ? 'Siguiente' : 'Terminar', true]])}`, 'pin');
        const show = n => { cur = n; board.set(end.after, { side }); const p = pts[n]; if (p) { for (const s of p.spots) board.marks[s] = 'spot'; board.arrows(p.arrows); } panel.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.p === n)); };
        panel.querySelectorAll('[data-p]').forEach(b => b.onclick = () => show(+b.dataset.p)); show(cur);
        keyNav = k => { const b = { ArrowRight: 'go', ArrowLeft: 'p' }[k]; if (b) panel.querySelector(`[data-k=${b}]`)?.click(); };
        const k = await pressed(); if (t !== token) return;
        if (k === 'p') { i--; continue; }
        if (!read[`${id}:l${i}`]) { await mark('l' + i, 1); if (t !== token) return; }
        if (++i >= list.length) return back();
      }
    },

    // La línea en tabla: tocar una jugada la enseña en el tablero con su explicación
    async line(t) {
      const ms = line.moves; let cur = ms.length;
      newBoard(() => {});
      const cell = i => ms[i] ? `<button data-m="${i + 1}">${es(ms[i].san)}</button>` : '';
      page(`${head('La línea principal', line.plan)}<div class="score">${ms.map((m, i) => i % 2 ? '' : `<span class="soft num">${i / 2 + 1}</span>${cell(i)}${cell(i + 1) || '<span></span>'}`).join('')}</div><div class="reason"></div>${buttons([['p', 'Atrás'], ['n', 'Adelante'], ['go', card.seen ? 'Practicar' : 'Aprender', true]])}`, 'pin');
      const show = n => {
        cur = Math.max(0, Math.min(ms.length, n)); const m = ms[cur - 1];
        board.set(m ? m.after : start, { side, last: m && [m.from, m.to] });
        panel.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('cur', +b.dataset.m === cur));
        panel.querySelector('.reason').innerHTML = m ? why(m, ms[cur - 2], m.note).replace('class="why"', m.color === side ? 'class="why"' : 'class="why foe"') : '';
        panel.querySelector('[data-k=p]').disabled = !cur; panel.querySelector('[data-k=n]').disabled = cur >= ms.length;
      };
      const move = k => { if (k === 'p') show(cur - 1); if (k === 'n') show(cur + 1); };
      panel.querySelectorAll('[data-m]').forEach(b => b.onclick = () => show(+b.dataset.m));
      panel.querySelectorAll('[data-k]').forEach(b => b.onclick = () => b.dataset.k === 'go' ? go('linerun') : move(b.dataset.k));
      keyNav = k => move({ ArrowLeft: 'p', ArrowRight: 'n' }[k]);
      show(cur);
    },
    async linerun(t) {
      wrap.className = 'bwrap';
      await runLine(card, t, async ok => { if (ok) read[id + ':main'] = 1; await save(); if (!ok || !card.seen || card.due <= today()) await put('cards', grade(card, ok)); });
      if (t === token) back(2); // al recorrido, para ver qué toca después
    },

    vars: t => rows(t, false, 'Si cambia de camino', 'Ordenadas por el momento en que dejan la línea principal. Toca una para verla.'),
    traps: t => rows(t, true, 'Trampas y errores típicos', 'Lo que puedes castigar y lo que debes evitar. Toca una para verla.'),
    // Ver una variante
    async v(t, i) {
      const v = st.vars[i];
      if (!read[`${id}:v${i}`]) { await mark('v' + i, 1); if (t !== token) return; }
      wrap.className = 'bwrap'; newBoard(() => {});
      const k = await study({ fen: start, side, t, path: v.moves.slice(0, v.from).map(m => m.san), from: v.from, auto: true, done: 'Volver', lines: [{ label: '', sans: v.moves.map(m => m.san), notes: v.moves.map(m => m.note) }],
        body: `<h1>${v.n}</h1><p>${v.t}</p>`, tail: (v.warn ? '<p class="t-bad"><b>Aquí se enseña un error.</b> No lo juegues.</p>' : '<p><button class="btn" data-k="drill">Practicar de memoria</button></p>') + (SOURCES[v.s] ? link(SOURCES[v.s]) : '') });
      if (t !== token) return;
      k === 'drill' ? go('drill', { ids: [i] }) : back();
    },
    // Practicar variantes: la nueva se aprende con flechas y luego se repite sin ayuda
    async drill(t, { ids }) {
      wrap.className = 'bwrap';
      for (let n = 0; n < ids.length;) {
        const i = ids[n], v = st.vars[i], own = { name: v.n, color: side, moves: v.moves }, m = v.moves[v.from];
        steps_(n, ids.length); root.scrollTop = 0; wrap.className = 'bwrap';
        if (stateOf(id, i, read) === 'new') {
          newBoard(() => {}); board.set(m.before, { side }); board.arrows([arrow(m.lan, m.color === side ? '' : 'foe')]);
          page(`<h1>${v.n}</h1><p>${v.t}</p><p class="soft">Se separa de tu línea con <b>${numbered(m.before, [m.san])}</b>.</p>${buttons([['mem', 'Ya me la sé'], ['go', 'Aprenderla', true]])}`);
          const k = await pressed(); if (t !== token) return;
          await mark('v' + i, 1); if (t !== token) return;
          if (k === 'go') {
            await walk(own, t, true, null, v.from); if (t !== token) return;
            await report('Ahora, de memoria', false, 'La misma variante, sin flechas.', [['go', 'Repetir', true]]); if (t !== token) return;
          }
        }
        const errs = await walk(own, t, false, null, v.from, true); if (t !== token) return;
        noteTry(id, i, !errs, read); await save(); if (t !== token) return;
        const lastOne = n + 1 >= ids.length;
        const k = await report(errs ? `${errs} ${errs === 1 ? 'fallo' : 'fallos'}` : 'De memoria', !errs, v.t, [['again', 'Repetir'], ...(lastOne ? [] : [['end', 'Dejarlo aquí']]), ['next', lastOne ? 'Terminar' : 'Siguiente', true]]); if (t !== token) return;
        if (k === 'end') break;
        if (k === 'next') n++;
      }
      back();
    },

    async keys(t) {
      if (await early(t, 'Posiciones clave')) return;
      rest();
      page(`${head('Posiciones clave', 'Momentos decisivos de esta apertura. Busca la mejor jugada en cada uno.')}<ul class="minis">${st.keys.map((k, i) => `<li><button data-k="${i}" class="${read[`${id}:k${i}:ok`] ? 'ok' : ''}"><span class="mini" data-fen="${i}" aria-hidden="true"></span><span class="small">${read[`${id}:k${i}:ok`] ? '✓ Resuelta' : 'Pendiente'}</span></button></li>`).join('')}</ul>${buttons([['go', 'Practicar', true]])}`, 'off');
      panel.querySelectorAll('[data-fen]').forEach(e => new Board(e, () => {}).set(st.keys[e.dataset.fen].moves.at(-1).after, { side }));
      const k = await pressed(); if (t !== token) return;
      go('keyrun', k === 'go' ? {} : { ids: [+k] });
    },
    async keyrun(t, { ids }) {
      const all = shuffle(st.keys.map((_, i) => i)), left = all.filter(i => !read[`${id}:k${i}:ok`]), todo = ids || (left.length ? left : all).slice(0, 5); let good = 0;
      wrap.className = 'bwrap';
      for (const [n, i] of todo.entries()) {
        steps_(n, todo.length); root.scrollTop = 0;
        const ok = await runKey(st.keys[i], side, t, line.name); if (t !== token) return;
        if (ok) good++; await mark(`k${i}:ok`, ok ? 1 : 0); if (t !== token) return;
      }
      if (todo.length > 1) { steps_(todo.length, todo.length); await report(`${good} de ${todo.length} a la primera`, good === todo.length, good === todo.length ? 'Buen trabajo.' : 'Las que has fallado quedan pendientes.'); if (t !== token) return; }
      back();
    },

    async plans(t) {
      if (await early(t, 'Encontrar el plan')) return;
      const solved = st.plans.filter((_, i) => read[`${id}:p${i}:ok`]).length;
      rest();
      const found = i => read[`${id}:p${i}:ok`], played = i => read[`${id}:p${i}:j`];
      page(`${head('Encontrar el plan', 'Primero elige el plan correcto. Después juégalo contra Stockfish.')}<ul class="toc planlist">${st.plans.map((p, i) => `<li><button data-k="${i}"><span class="mini" data-fen="${i}" aria-hidden="true"></span><span class="grow"><b>${found(i) ? p.ok : `Plan ${i + 1}: por descubrir`}</b><span class="small ${found(i) ? 't-ok' : 'soft'}">${found(i) ? '✓ Encontrado' : 'Sin encontrar'}</span><span class="small ${played(i) ? 't-ok' : 'soft'}">${played(i) ? '✓ Jugado' : 'Sin jugar'}</span></span></button></li>`).join('')}</ul>
        <details class="guide"><summary>Preguntas para encontrar un plan</summary>${methodList}</details>${buttons(!solved ? [['go', 'Encontrar', true]] : solved < st.plans.length ? [['play', 'Contra Stockfish'], ['go', 'Encontrar', true]] : [['go', 'Repetir'], ['play', 'Jugar contra Stockfish', true]])}`, 'off'); // jugarlo antes de encontrarlo desvelaría el plan
      panel.querySelectorAll('[data-fen]').forEach(e => new Board(e, () => {}).set(st.plans[e.dataset.fen].moves.at(-1).after, { side }));
      const k = await pressed(); if (t !== token) return;
      k === 'play' ? go('playrun') : go('planrun', k === 'go' ? {} : { ids: [+k] });
    },
    async planrun(t, { ids }) {
      const all = shuffle(st.plans.map((_, i) => i)), left = all.filter(i => !read[`${id}:p${i}:ok`]), todo = ids || (left.length ? left : all); let good = 0;
      wrap.className = 'bwrap';
      for (const [n, i] of todo.entries()) {
        steps_(n, todo.length); root.scrollTop = 0;
        const ok = await runPlan(st.plans[i], side, t, line.name, async x => { await mark(`p${i}:ok`, x ? 1 : 0); await planFailed(id, i, x); }, () => mark(`p${i}:j`, 1)); if (t !== token) return;
        if (ok) good++;
      }
      if (todo.length > 1) { steps_(todo.length, todo.length); await report(`${good} de ${todo.length} a la primera`, good === todo.length, good === todo.length ? 'Buen trabajo.' : 'Los que has fallado volverán a salir.'); if (t !== token) return; }
      back();
    },
    async playrun(t) {
      const w = i => (read[`${id}:p${i}:j`] ? 0 : 2) + (read[`${id}:p${i}:ok`] ? 1 : 0), i = shuffle(st.plans.map((_, n) => n)).sort((a, b) => w(b) - w(a))[0];
      wrap.className = 'bwrap';
      await playPlan(st.plans[i], side, t, () => mark(`p${i}:j`, 1)); if (t === token) back();
    },

    async exam(t) {
      if (await early(t, 'Examen')) return;
      const x = read[id + ':x'] || { n: 0 }, n = Math.min(EXAMS, x.n), ready = st.vars.filter((v, i) => !v.warn && stateOf(id, i, read) !== 'new').length, need = Math.min(6, st.vars.filter(v => !v.warn).length);
      rest();
      if (ready < need) { page(`${head('Examen', 'Solo pregunta variantes que ya hayas practicado.')}<p>Llevas <b>${ready} de ${need}</b> para poder empezarlo.</p>${buttons([['go', 'Practicar variantes', true]])}`, 'sm'); await pressed(); if (t === token) go('vars'); return; }
      page(`${head('Examen', 'Seis variantes de las que ya has practicado, al azar y sin ayuda. Apruebas con dos fallos o menos.')}<p><b>${n} de ${EXAMS} aprobados</b></p>${segs(Array.from({ length: EXAMS }, (_, i) => i < n ? 'ok' : 'new'))}<p class="soft">${x.d === today() ? 'Hoy ya has aprobado uno. Puedes repetirlo, pero el siguiente contará otro día.' : 'Solo cuenta un aprobado al día: así compruebas que no se te olvida.'}</p>${buttons([['go', 'Empezar el examen', true]])}`, 'sm');
      await pressed(); if (t === token) go('examrun');
    },
    async examrun(t) {
      const list = shuffle(st.vars.map((v, i) => i).filter(i => !st.vars[i].warn && stateOf(id, i, read) !== 'new')).slice(0, 6), wrong = []; let errs = 0;
      wrap.className = 'bwrap';
      for (const [n, i] of list.entries()) {
        const v = st.vars[i]; steps_(n, list.length); root.scrollTop = 0;
        const bad = await walk({ name: 'Examen', color: side, moves: v.moves }, t, false, null, v.from, true); if (t !== token) return;
        errs += bad; if (bad) { wrong.push(v.n); noteTry(id, i, false, read); await save(); } if (t !== token) return;
      }
      const pass = errs <= 2, old = read[id + ':x'] || { n: 0, d: 0 }, fresh = old.d !== today();
      if (pass && fresh) { await mark('x', { n: old.n + 1, d: today() }); if (t !== token) return; }
      steps_(list.length, list.length);
      await report(pass ? 'Examen aprobado' : 'Todavía no', pass, `${errs} ${errs === 1 ? 'fallo' : 'fallos'} en ${list.length} variantes. ${pass ? fresh ? 'Para que cuente otra vez, repítelo otro día.' : 'Hoy ya contaba uno aprobado.' : 'Se aprueba con dos o menos.'}${wrong.length ? `</p><p><b>Vuelven a quedar pendientes:</b></p><ul class="plain">${wrong.map(x => `<li>${x}</li>`).join('')}</ul><p>` : ''}`);
      if (t === token) back();
    },

    async games(t) {
      rest();
      page(`${head('Partidas para aprender', 'Reproduce una y fíjate en cómo aparecen los planes que has estudiado.')}<ul class="toc">${st.games.map(g => `<li><button data-k="${g}"><span class="grow"><b>${GAMES[g].w} – ${GAMES[g].b}</b><span class="soft small">${GAMES[g].idea}</span></span>${read[`${id}:g${g}`] ? '<span class="t-ok" aria-label="Vista">✓</span>' : ''}</button></li>`).join('')}</ul>${more?.n ? `<p><button class="btn" data-k="*">Ver ${more.n} partidas de maestros</button></p>` : ''}`, 'off');
      const k = await pressed(); if (t !== token) return;
      if (k === '*') { more.open(); return shut(); }
      go('game', k);
    },
    async game(t, k) {
      const g = GAMES[k]; await mark('g' + k, 1); if (t !== token) return;
      wrap.className = 'bwrap'; newBoard(() => {});
      await study({ fen: start, side, t, long: true, done: 'Volver', lines: [{ label: '', sans: g.moves.map(m => m.san), notes: g.moves.map(m => m.note) }],
        body: `<h1>${g.w} – ${g.b}, ${g.res}</h1><p class="soft">${g.ev ? g.ev + '. ' : ''}${g.idea}</p>`, tail: `<p class="small">${g.end}</p>${link(SOURCES[g.src], g.ref)}` });
      if (t === token) back();
    },
    books() {
      const used = [...new Set([...st.games.map(g => GAMES[g].src), ...st.vars.map(v => v.s).filter(Boolean)])];
      rest();
      page(`${head('Bibliografía')}${used.length ? `<h2>Consultada para este estudio</h2><ul class="refs">${used.map(s => cite(SOURCES[s])).join('')}</ul>` : ''}
        <h2>Para seguir leyendo</h2><p class="soft small">Libros recomendados, no consultados aquí.</p><ul class="refs">${st.read.map(b => `<li><i>${b[0]}</i><span class="soft small">${b[1]}</span></li>`).join('')}</ul><p class="soft small">Todas las variantes están comprobadas con Stockfish.</p>`, 'off');
    },
  };
  // Lista de variantes, agrupadas por la jugada en la que dejan la línea principal
  async function rows(t, trap, title, text) {
    rest();
    const todo = pending(id, trap, read), due = todo.filter(i => stateOf(id, i, read) === 'due').length, ids = listOf(id, trap), count = s => ids.filter(i => stateOf(id, i, read) === s).length;
    const row = i => { const v = st.vars[i], s = stateOf(id, i, read); return `<li><button data-k="${i}"><i class="dotk ${s}" aria-hidden="true"></i><span class="grow"><b>${v.n}</b><span class="soft small">${numbered(v.moves[v.from].before, v.moves.slice(v.from, v.from + 3).map(m => m.san))}</span></span><span class="small ${s === 'due' ? 't-due' : s === 'ok' ? 't-ok' : 'soft'}">${v.warn ? s === 'ok' ? 'Vista' : 'Solo ver' : STATE[s]}</span></button></li>`; };
    page(`${head(title, text)}${segs(ids.map(i => stateOf(id, i, read)))}<p class="soft small">${[[count('ok') + count('due'), trap && ids.some(i => st.vars[i].warn) ? 'hechas' : 'de memoria'], [count('due'), 'por repasar'], [count('seen'), 'a medias'], [count('new'), 'nuevas']].filter(x => x[0]).map(x => x.join(' ')).join(', ')}.</p>
      ${buttons([['go', due ? 'Repasar' : todo.length ? 'Practicar las siguientes' : 'Practicar', true]])}
      ${branches(id, trap).map(b => `<h2 class="branch">${b.after ? 'Después de la línea principal' : `Jugada ${Math.floor(b.from / 2) + 1}`}${b.after || !b.from ? '' : `<span class="soft small">tras ${numbered(line.moves[b.from - 1].before, [line.moves[b.from - 1].san])}</span>`}</h2><ul class="toc">${b.ids.map(row).join('')}</ul>`).join('')}`, 'off');
    // En ordenador, al pasar por una variante se ve dónde se separa
    const peek = e => { const b = e.target.closest?.('.toc [data-k]'); if (!b || b === peek.b || t !== token) return; peek.b = b; const v = st.vars[b.dataset.k], m = v.moves[v.from]; board.set(m.before, { side }); board.arrows([arrow(m.lan, m.color === side ? '' : 'foe')]); };
    panel.onpointerover = e => { if (e.pointerType === 'mouse') peek(e); }; panel.onfocusin = null;
    const k = await pressed(); if (t !== token) return;
    if (k !== 'go') return go('v', +k);
    const known = shuffle(ids.filter(i => !st.vars[i].warn));
    if (todo.length || known.length) go('drill', { ids: (todo.length ? todo : known).slice(0, 5) });
  }

  views = [['hub', null, 0]];
  showView = () => {
    const [name, arg, y] = views.at(-1); keyNav = null; panel.onclick = panel.onpointerover = null;
    bar.style.visibility = 'hidden'; label.textContent = '';
    VIEW[name](token, arg); root.scrollTop = y; fade(panel);
  };
  showView();
}

// Explorador: mueve libremente y mira cómo se llama cada continuación
export function explorer(side, stats, close) {
  open(close);
  const t = token, path = [];
  root.querySelector('.bar').style.visibility = 'hidden';
  let game = new Chess(), full = '';
  const redo = () => { game = new Chess(); path.forEach(s => game.move(s)); };
  const play = m => { path.push(m.san); redo(); draw(m); };
  newBoard(play);
  const bar = evalBar(side);
  const draw = m => {
    const hist = game.history({ verbose: true }), last = m || hist.at(-1), mine = stats(side)[epd(game.fen())] || {}, own = game.turn() === side;
    board.set(game.fen(), { side, last: last && [last.from, last.to], can: true });
    const known = nextMoves(game), sans = new Set(known.map(x => x.m.san));
    const rows = [...known, ...game.moves({ verbose: true }).filter(x => mine[x.san] && !sans.has(x.san)).map(x => ({ m: x, name: '' }))]
      .map(x => ({ ...x, s: mine[x.m.san], rep: own && byId_move(side, x.m) })).sort((a, b) => !!b.rep - !!a.rep || (b.s?.n || 0) - (a.s?.n || 0) || (b.more || 0) - (a.more || 0) || !!b.name - !!a.name), show = full === game.fen() ? rows : rows.filter((x, i) => i < 8 || x.rep || x.s);
    panel.innerHTML = `<div class="ophead"><h1>${esc(openingAt(hist) || 'Posición inicial')}</h1><span class="num ev" title="Evaluación de Stockfish"></span></div><p class="soft">${path.length ? numbered(new Chess().fen(), path) : 'Mueve en el tablero o elige una jugada.'}</p>
      ${why(last, hist.at(-2), last && byId_move(last.color, last) ? bookMove(last.color, last.before).note : '')}
      ${buttons([['0', 'Inicio', false, !path.length], ['p', 'Deshacer', false, !path.length], ['f', 'Girar']])}
      <h2>${own ? 'Tus opciones' : 'Lo que puede jugar el rival'}</h2>${rows.length ? `<ul class="next">${show.map(x => `<li><button data-s="${x.m.san}"><b>${es(x.m.san)}</b><span class="grow">${esc(cap(x.name.split(': ').at(-1))) || '<span class="soft">Sin nombre propio</span>'}${x.rep ? '<span class="t-ok small"> Tu repertorio</span>' : ''}</span><span class="soft small num">${x.s ? `${x.s.n} ${x.s.n === 1 ? 'partida' : 'partidas'}, ${Math.round(100 * x.s.p / x.s.n)} %` : ''}</span></button></li>`).join('')}</ul>${show.length < rows.length ? `<p><button class="btn" data-k="all">Ver las otras ${rows.length - show.length}</button></p>` : ''}` : '<p class="soft">Aquí termina la teoría del catálogo.</p>'}`;
    const fen = game.fen();
    search(fen, 60000, true, 20, () => t === token && fen === game.fen()).then(s => { const e = panel.querySelector('.ev'); if (!s || t !== token || fen !== game.fen() || !e) return; bar.show(s, game.turn()); const k = game.turn() === 'w' ? 1 : -1; e.textContent = s.mate === undefined ? evText(s.cp * k) : 'M' + Math.abs(s.mate); }).catch(() => {});
  };
  const go = k => { if (k === 'all') { full = game.fen(); return draw(); } if (k === '0') path.length = 0; if (k === 'p') path.pop(); if (k === 'f') bar.side(side = side === 'w' ? 'b' : 'w'); redo(); draw(); };
  panel.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.s) play(game.moves({ verbose: true }).find(x => x.san === b.dataset.s)); else go(b.dataset.k); };
  keyNav = k => { if (k === 'ArrowLeft') go('p'); };
  draw();
}
const byId_move = (side, m) => bookMove(side, m.before)?.san === m.san;

const cap = s => s && s[0].toUpperCase() + s.slice(1);
const evText = v => typeof v === 'string' ? v.replace('M-', '−M').replace(/M0$/, '#') : (v > 0 ? '+' : v < 0 ? '−' : '') + (Math.abs(v) / 100).toFixed(1).replace('.', ',');

// Analizador: valora cada jugada de los dos bandos
export function viewer(game, close, start = 0, analyzeOne) {
  open(close);
  const t = token, pos = positions(game);
  root.querySelector('.bar').style.visibility = 'hidden';
  root.querySelector('[data-n]').textContent = { win: 'Victoria', loss: 'Derrota', draw: 'Tablas' }[game.result] || game.res || '';
  const wrap = root.querySelector('.bwrap');
  let i = start, rev = null, pct = null;
  let topBar, lowBar, evalbar;
  const mount = () => {
  newBoard(tryMove);
  const line = document.createElement('div'); line.className = 'bline';
  board.el.replaceWith(line);
  line.innerHTML = '<div class="evalbar" hidden><i></i></div>'; line.append(board.el);
  line.insertAdjacentHTML('beforebegin', '<div class="pbar"></div>'); line.insertAdjacentHTML('afterend', '<div class="pbar"></div>');
  [topBar, lowBar] = wrap.querySelectorAll('.pbar'); evalbar = wrap.querySelector('.evalbar');
  };
  const foe = game.color === 'w' ? 'b' : 'w';
  const clockAt = c => { for (let j = i - 1; j >= 0; j--) if (pos[j].color === c) return game.clocks?.[j]; return game.clocks?.length && game.base > 1 ? game.base : null; };
  const prepare = () => { rev = game.wins ? review(game, pos, f => isTheory(f) || inBook(f)) : null; };
  const white = j => game.color === 'w' ? game.wins[j] : 100 - game.wins[j];
  const name = c => esc(c === 'w' ? game.white : game.black);

  const comment = () => {
    if (!rev) return i ? `<div class="say">${why(pos[i - 1], pos[i - 2])}</div>` : '';
    if (!i) return `<div class="say">${game.intro || ''}<p>Avanza con las flechas o toca una jugada. Si quieres probar otra idea, mueve las piezas.</p></div>`;
    const m = pos[i - 1], r = rev.moves[i - 1], best = game.best?.[i - 1], bad = ['imprecision', 'error', 'grave', 'oportunidad'].includes(r.q);
    const say = (fen, u, before) => { const x = new Chess(fen).move(mv(u)); return `<b>${es(x.san)}</b>. ${explain(x, before)}`; };
    let more = '';
    if (!['libro', 'mejor', 'excelente'].includes(r.q) && best) { try { more = `<p><span class="soft">Mejor era</span> ${say(m.before, best, pos[i - 2])}</p>`; } catch {} }
    const reply = game.best?.[i];
    if (bad && reply) { try { more += `<p><span class="soft">El problema es que permite</span> ${say(m.after, reply, m)}</p>`; } catch {} }
    return `<div class="say"><p><span class="mk q-${r.q}">${QUALITY[r.q][1]}</span> <b>${es(m.san)}</b> ${QUALITY[r.q][2]}.</p><p>${game.notes?.[i - 1] || explain(m, pos[i - 2])}</p>${more}</div>`;
  };
  const graph = () => {
    const n = pos.length, y = j => (100 - white(j)) * .6, pts = Array.from({ length: n + 1 }, (_, j) => `${(j / n * 300).toFixed(1)},${y(j).toFixed(1)}`).join(' ');
    return `<svg class="graph" viewBox="0 0 300 60" preserveAspectRatio="none" role="img" aria-label="Ventaja durante la partida"><rect width="300" height="60" class="g-b"/><polygon class="g-w" points="0,60 ${pts} 300,60"/><line x1="0" x2="300" y1="30" y2="30" class="g-m"/><line x1="${i / n * 300}" x2="${i / n * 300}" y1="0" y2="60" class="g-c"/></svg>`;
  };
  const summary = () => `<table class="sum"><thead><tr><th></th><th>${name('w')}</th><th>${name('b')}</th></tr></thead><tbody>
    <tr><td>Precisión</td><td><b>${rev.sides.w.acc.toFixed(1).replace('.', ',')}</b></td><td><b>${rev.sides.b.acc.toFixed(1).replace('.', ',')}</b></td></tr>
    ${Object.entries(QUALITY).map(([k, [label, mk]]) => `<tr><td><span class="mk q-${k}">${mk}</span> ${label}</td><td>${rev.sides.w.count[k] || 0}</td><td>${rev.sides.b.count[k] || 0}</td></tr>`).join('')}</tbody></table>`;

  const draw = () => {
    const m = pos[i - 1], r = rev?.moves[i - 1], best = game.best?.[i - 1];
    board.set(m ? m.after : pos[0].before, { side: game.color, last: m && [m.from, m.to], can: pct === null });
    if (r) {
      board.note(m.to, r.q, QUALITY[r.q][1]);
      if (best && !['libro', 'mejor', 'excelente'].includes(r.q)) board.arrows([arrow(best)]);
      evalbar.hidden = false;
    }
    if (rev) {
      evalbar.hidden = false; evalbar.firstChild.style.height = white(i) + '%'; evalbar.classList.toggle('flip', game.color === 'b');
    }
    const fen = m ? m.after : pos[0].before;
    topBar.innerHTML = playerBar(name(foe), foe, fen, clockAt(foe)); lowBar.innerHTML = playerBar(name(game.color), game.color, fen, clockAt(game.color));
    panel.innerHTML = `<p class="soft small opname"><span>${esc(openingAt(pos, i || pos.length))}</span>${rev ? `<b class="num">${game.ev ? evText(game.ev[i]) : Math.round(white(i)) + ' %'}</b>` : ''}</p>`
      + (pct !== null ? `<p class="soft">Analizando la partida… <span class="num">${Math.round(pct * 100)} %</span></p><div class="bar"><i style="width:${pct * 100}%"></i></div>`
        : !game.best ? `<p class="soft">${rev ? 'Esta partida tiene un análisis antiguo, sin las mejores jugadas.' : 'Analízala para ver cómo ha sido cada jugada.'}</p><button class="btn main big" data-k="an">Analizar esta partida</button>` : '')
      + '<div class="say"></div>'
      + buttons([['0', 'Inicio', false, !i], ['p', 'Anterior', false, !i], ['n', 'Siguiente', false, i >= pos.length], ...(rev ? [['e', game.master ? 'Fallo' : 'Mi fallo', false, !rev.moves.some(bad)]] : [])])
      + (rev ? graph() : '')
      + `<div class="moves">${pos.map((x, j) => (x.color === 'w' ? `<div><span class="soft num">${j / 2 + 1}.</span>` : '') + `<button data-j="${j + 1}" class="${j + 1 === i ? 'cur' : ''}">${es(x.san)}${rev && !['libro', 'excelente', 'buena'].includes(rev.moves[j].q) ? `<span class="tq q-${rev.moves[j].q}">${QUALITY[rev.moves[j].q][1]}</span>` : ''}</button>` + (x.color === 'b' || j === pos.length - 1 ? '</div>' : '')).join('')}</div>`
      + (rev ? summary() : '');
    const now = i; // la explicación se calcula aparte para que pasar jugadas sea inmediato
    setTimeout(() => { const s = panel.querySelector('.say'); if (t === token && now === i && s) s.outerHTML = comment(); }, 30);
    const list = panel.querySelector('.moves'), cur = list.querySelector('.cur');
    if (cur) list.scrollTop = cur.offsetTop - list.offsetTop - 40;
  };
  const bad = (r, j) => (game.master || pos[j].color === game.color) && ['error', 'grave', 'oportunidad'].includes(r.q);
  const go = k => {
    if (k === '0') i = 0;
    if (k === 'p') i = Math.max(0, i - 1);
    if (k === 'n') i = Math.min(pos.length, i + 1);
    if (k === 'e') { const js = rev.moves.map((r, j) => bad(r, j) ? j + 1 : 0).filter(Boolean); i = js.find(x => x > i) ?? js[0]; }
  };
  const click = async ev => {
    const g = ev.target.closest('.graph');
    if (g) { const b = g.getBoundingClientRect(); i = Math.round((ev.clientX - b.x) / b.width * pos.length); return draw(); }
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.k === 'an') {
      pct = 0; draw();
      let done = null;
      try { done = await analyzeOne(game, x => { if (t !== token) return; const old = Math.round(pct * 100); pct = x; if (Math.round(x * 100) !== old) { const p = panel.querySelector('.bar i'); if (p) { p.style.width = x * 100 + '%'; panel.querySelector('p .num').textContent = Math.round(x * 100) + ' %'; } } }, () => t !== token); }
      catch { if (t === token) { pct = null; draw(); panel.insertAdjacentHTML('afterbegin', '<p class="t-bad"><b>No se ha podido analizar la partida.</b> Prueba otra vez.</p>'); } return; }
      pct = null; if (t !== token) return;
      if (done) prepare();
      return draw();
    }
    if (b.dataset.j) i = +b.dataset.j; else go(b.dataset.k);
    draw();
  };
  const listen = () => { panel.onclick = click; keyNav = k => { const a = { ArrowLeft: 'p', ArrowRight: 'n' }[k]; if (a) { go(a); draw(); } }; };
  // Mover una pieza abre un tablero de pruebas desde esa posición; al volver, la partida sigue donde estaba
  async function tryMove(m) {
    if (pct !== null) return;
    const rest = pos.slice(i, i + 10).map(x => x.san);
    root.scrollTop = 0; newBoard(() => {});
    await study({ fen: m.before, side: game.color, t, path: [m.san], done: 'Volver', lines: [{ label: rest.length ? 'En la partida:' : 'La partida acaba aquí.', sans: rest }], body: '<h1>Prueba tu idea</h1>', tail: '' });
    if (t !== token) return;
    mount(); listen(); draw();
  }
  mount(); listen(); prepare(); draw();
}

// Pantallas apiladas dentro de una ventana ya abierta: Atrás vuelve a la anterior
function stack(VIEW, first) {
  views = [[first, null, 0]];
  showView = () => { const [name, arg, y] = views.at(-1); keyNav = null; panel.onclick = null; VIEW[name](token, arg); root.scrollTop = y; fade(panel); };
  showView();
  return {
    go(name, arg) { views.at(-1)[2] = root.scrollTop; views.push([name, arg, 0]); history.pushState({ train: 1 }, ''); token++; showView(); },
    back() { history.back(); },
  };
}
const upBtn = text => `<button class="up" data-up><svg viewBox="0 0 24 24" aria-hidden="true">${ICO.p}</svg>${text}</button>`;
const wire = (sel, fn) => panel.querySelectorAll(sel).forEach(b => { b.onclick = () => fn(b); });

// Un punto del informe con las jugadas que lo demuestran
// list: [{ game, i }]; act: { label, run } para practicarlo; show(game, jugada): abre la partida
export function evidence(f, list, close, act, show, at) {
  open(close);
  const wrap = root.querySelector('.bwrap'), bar = root.querySelector('.bar'), label = root.querySelector('[data-n]');
  const leave = fn => { onClose = fn; shut(); };
  const data = n => { const { game, i } = list[n], pos = positions(game), m = pos[i], u = game.best[i]; let best = null; try { best = new Chess(m.before).move(mv(u)); } catch {} return { game, i, m, prev: pos[i - 1], best, reply: game.best[i + 1] }; };
  const place = d => { board.set(d.m.before, { side: d.game.color, last: d.prev && [d.prev.from, d.prev.to] }); board.arrows([...(d.best && d.best.lan !== d.m.lan ? [arrow(d.best.lan)] : []), arrow(d.m.lan, 'wrong')]); };
  const nav = stack({
    sum() {
      bar.style.visibility = 'hidden'; label.textContent = ''; wrap.className = 'bwrap off'; newBoard(() => {}); place(data(0));
      const minis = list.slice(0, 12);
      panel.innerHTML = `<h1>${esc(f.title)}</h1><p>${f.text}</p>${f.versus ? `<p>${f.versus}</p>` : ''}${f.tip ? `<div class="why"><p style="margin:0"><b>Qué hacer:</b> ${f.tip}</p></div>` : ''}
        <h2>${list.length > minis.length ? `Las ${minis.length} que más te costaron, de ${list.length}` : 'Dónde ha pasado'}</h2><ul class="minis">${minis.map((x, n) => `<li><button data-n="${n}"><span class="mini" aria-hidden="true"></span><span class="small">${es(x.game.sans[x.i])}, <span class="t-bad num">−${Math.round(x.game.wins[x.i] - x.game.wins[x.i + 1])}</span></span></button></li>`).join('')}</ul>`
        + buttons([['see', 'Ver una a una', !act], ...(act ? [['go', act.label, true]] : [])]);
      panel.querySelectorAll('.mini').forEach((e, n) => { const x = minis[n], p = positions(x.game)[x.i]; new Board(e, () => {}).set(p.before, { side: x.game.color }); });
      wire('.minis [data-n]', b => nav.go('pos', +b.dataset.n)); wire('[data-k]', b => b.dataset.k === 'go' ? leave(act.run) : nav.go('pos', 0));
    },
    pos(t, n) {
      wrap.className = 'bwrap'; bar.style.visibility = ''; newBoard(() => {});
      const draw = () => {
        views.at(-1)[1] = n; progress(n, list.length); place(d = data(n));
        const a = Math.round(d.game.wins[d.i]), b = Math.round(d.game.wins[d.i + 1]), who = esc(d.game.color === 'w' ? d.game.black : d.game.white); let bad = '';
        if (d.reply) { try { const r = new Chess(d.m.after).move(mv(d.reply)); bad = `<p><span class="soft">Permitía</span> <b>${es(r.san)}</b>. ${explain(r, d.m)}</p>`; } catch {} }
        panel.innerHTML = `${upBtn(esc(f.title))}<h1>Jugaste ${es(d.m.san)}${d.best && d.best.lan !== d.m.lan ? `. Mejor era ${es(d.best.san)}` : ''}</h1><p class="soft">Contra ${who}, ${new Date(d.game.end).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}, jugada ${Math.floor(d.i / 2) + 1}. Tus opciones bajaron del ${a} % al ${b} %.</p>
          ${d.best && !/sin amenaza directa/.test(explain(d.best, d.prev)) ? `<p><b>${es(d.best.san)}</b> ${explain(d.best, d.prev)}</p>` : ''}${bad}<p class="key small soft"><span><i class="k-bad"></i>Lo que jugaste</span><span><i class="k-me"></i>La mejor</span></p>`
          + buttons([['p', 'Anterior', false, !n], ['n', 'Siguiente', false, n + 1 >= list.length], ['g', 'Ver la partida', true]]);
        panel.querySelector('[data-up]').onclick = nav.back;
        wire('[data-k]', b => press(b.dataset.k));
      };
      let d; const press = k => { if (k === 'g') return leave(() => show(d.game, d.i + 1, () => evidence(f, list, close, act, show, n))); const x = n + (k === 'n' ? 1 : -1); if (x >= 0 && x < list.length) { n = x; root.scrollTop = 0; draw(); } };
      keyNav = k => { const a = { ArrowLeft: 'p', ArrowRight: 'n' }[k]; if (a) press(a); };
      draw();
    },
  }, 'sum');
  if (at !== undefined) nav.go('pos', at);
}

// Sin pista: hay una sola oportunidad, como en una partida, y no se dice si hay algo que ver
export async function mixed(close) {
  open(close);
  const t = token; let todo; panel.innerHTML = '<p class="soft">Preparando las posiciones…</p>';
  for (;;) {
    try { todo = await round(); } catch { if (t === token) panel.innerHTML = '<h1>No se han podido cargar las posiciones</h1><p>Cierra la app y vuelve a abrirla.</p>'; return; }
    if (t !== token) return;
    const got = { t: [0, 0], p: [0, 0], n: [0, 0] };
    for (const [i, x] of todo.entries()) {
      progress(i, todo.length); root.scrollTop = 0;
      const ok = await runMixed(x, t); if (t !== token) return;
      got[x.k][1]++; if (ok) got[x.k][0]++;
    }
    progress(todo.length, todo.length); root.querySelector('.bwrap').innerHTML = '';
    const good = got.t[0] + got.p[0] + got.n[0], weak = ['p', 't', 'n'].map(k => [k, got[k][0] / got[k][1]]).sort((a, b) => a[1] - b[1])[0];
    const TIP = { t: 'Se te escapan ocasiones: en cada turno, mira primero los jaques y las capturas.', p: 'Se te pasan amenazas: antes de pensar en lo tuyo, pregúntate qué haría el rival si le tocara jugar otra vez.', n: 'Fuerzas posiciones tranquilas: si no hay nada, mejora tu peor pieza y no busques lo que no existe.' };
    panel.innerHTML = `<h1>${good} de ${todo.length}</h1><dl class="tally">${Object.entries(got).map(([k, [a, b]]) => `<div><dt>${KIND[k][0]}</dt><dd class="num">${a} de ${b}</dd></div>`).join('')}</dl><p>${weak[1] === 1 ? 'Has distinguido bien cuándo había algo y cuándo no.' : TIP[weak[0]]}</p>` + buttons([['x', 'Volver'], ['go', 'Otras diez', true]]);
    const k = await pressed(); if (t !== token) return;
    if (k === 'x') return shut();
  }
}
function runMixed(x, t) {
  const g = new Chess(x.puzzle ? x.puzzle.fen : x.f);
  const prev = g.move(x.puzzle ? mv(x.puzzle.moves[0]) : x.p), fen = g.fen(), side = g.turn();
  let line = x.b, good = x.a, fine = x.c || [];
  if (x.puzzle) { good = [x.puzzle.moves[1]]; const c = new Chess(fen); line = x.puzzle.moves.slice(1).map(u => c.move(mv(u)).san); }
  return new Promise(finish => {
    let over = false; const base = { side, last: [prev.from, prev.to], can: true };
    const head = `${turnHead(side)}${rivalLine(prev)}`;
    const ask = () => {
      panel.innerHTML = head + '<p class="soft">Juega lo que jugarías en una partida. Puede haber una táctica, una amenaza que parar o nada especial.</p>' + buttons([['rival', 'Ver su jugada'], ['sol', 'Ver solución']]);
      panel.querySelector('[data-k=rival]').onclick = () => { if (!over && board.can) playRival(prev, side, () => t === token && !over, () => board.set(fen, base)); };
      panel.querySelector('[data-k=sol]').onclick = () => { if (!over) { over = true; end(false, '', null); } };
    };
    const end = async (ok, msg, slip) => {
      await noteMixed(x, ok); if (t !== token) return;
      let about = '';
      if (x.k === 'p' && x.th?.length) { const p = fen.split(' '); p[1] = side === 'w' ? 'b' : 'w'; p[3] = '-'; try { const m = new Chess(p.join(' ')).move(x.th[0]); about = ` El rival amenazaba <b>${es(m.san)}</b>. ${explain(m, prev)}`; } catch {} }
      if (x.k === 'n') about = ` ${good.length} jugadas valían casi lo mismo. En estos casos basta con mejorar una pieza sin crear problemas.`;
      if (x.puzzle) { const names = x.puzzle.themes.map(k => THEMES[k]).filter(Boolean); if (names.length) about = ` ${names.join(', ')}.`; }
      await study({ fen, side, t, path: slip ? [] : msg ? [msg.san] : [], auto: !ok, lines: [{ label: 'Mejor:', sans: line }, ...(slip?.sans.length > 1 ? [{ label: 'Tu intento:', sans: slip.sans, wrong: true }] : [])],
        body: `<h1 class="${ok ? 't-ok' : ''}">${ok ? 'Bien jugado' : 'Esta vez no'}</h1>${slip ? failBox(`${es(slip.sans[0])} no funciona.`, slip.text) : ''}<p><b>${KIND[x.k][1]}</b>${about}</p>${msg?.text || ''}`, tail: '' });
      if (t === token) finish(ok);
    };
    newBoard(async m => {
      if (over) return; over = true;
      board.set(m.after, { side, last: [m.from, m.to] });
      let ok = good.includes(m.lan) || m.san.includes('#');
      if (!ok && x.puzzle) { panel.innerHTML = head + '<p class="soft">Comprobando tu jugada…</p>'; ok = await nearBest(m); if (t !== token) return; }
      if (ok) { board.mark(m.to, 'good'); await wait(350); if (t === token) end(true, { san: m.san, text: '' }); return; }
      if (fine.includes(m.lan)) return end(true, { san: m.san, text: `<p>Tu jugada vale, pero <b>${es(line[0])}</b> era un poco mejor.</p>` });
      board.mark(m.to, 'wrong'); panel.innerHTML = head + '<p class="soft">Mirando por qué no funciona…</p>';
      const r = await refute(m, prev, side, t); if (t !== token) return;
      await wait(700); if (t === token) end(false, null, { text: r.text, sans: [m.san, ...r.sans] });
    });
    ask(); playRival(prev, side, () => t === token && !over, () => board.set(fen, base));
  });
}

// Finales básicos contra Stockfish. Una jugada que cambia el resultado se deshace y se explica
export async function endings(close) {
  open(close);
  const read = await getKV('read', {}), wrap = root.querySelector('.bwrap'), all = ENDINGS.flatMap(x => x.list);
  root.querySelector('.bar').style.visibility = 'hidden';
  const state = e => read['f:' + e.id] || 0;
  const nav = stack({
    async list(t) {
      const next = all.find(e => state(e) < 2) || all[0];
      wrap.className = 'bwrap off'; newBoard(() => {}); board.set(next.fen, { side: next.fen.split(' ')[1] });
      panel.innerHTML = `<h1>Finales básicos</h1><p class="soft">Se juegan contra Stockfish hasta el final. ${all.filter(e => state(e) === 2).length} de ${all.length} sin fallos.</p>${ENDINGS.map(x => `<h2>${x.g}</h2><ul class="minis">${x.list.map(e => `<li><button data-e="${e.id}" class="${state(e) === 2 ? 'ok' : ''}"><span class="mini" aria-hidden="true"></span><b>${e.n}</b><span class="small">${state(e) === 2 ? '✓ Sin fallos' : state(e) ? 'Con ayuda' : GOAL[e.goal]}</span></button></li>`).join('')}</ul>`).join('')}` + buttons([['go', state(all[0]) ? 'Seguir' : 'Empezar', true]]);
      panel.querySelectorAll('[data-e]').forEach(b => { const e = all.find(x => x.id === b.dataset.e); new Board(b.firstChild, () => {}).set(e.fen, { side: e.fen.split(' ')[1] }); b.onclick = () => nav.go('play', e); });
      panel.querySelector('[data-k=go]').onclick = () => nav.go('play', next);
    },
    async play(t, e) {
      wrap.className = 'bwrap';
      for (;;) {
        const r = await runEnding(e, t); if (t !== token) return;
        if (!r) return nav.back();
        if (r.done && (r.clean ? 2 : 1) > state(e)) { read['f:' + e.id] = r.clean ? 2 : 1; const now = await getKV('read', {}); now['f:' + e.id] = read['f:' + e.id]; await setKV('read', now); if (t !== token) return; }
        const n = all[all.indexOf(e) + 1];
        panel.innerHTML = `<h1 class="${r.done ? 't-ok' : ''}">${r.done ? { mate: 'Jaque mate', win: 'Ganado', draw: 'Tablas' }[e.goal] : r.why}</h1><p>${r.done ? r.clean ? `En ${r.mine} jugadas y sin fallos.` : 'Lo has conseguido con ayuda. Repítelo para dejarlo sin fallos.' : 'Vuelve a intentarlo desde el principio.'}</p><div class="why"><p style="margin:0">${e.k}</p></div>` + buttons([['x', 'Todos'], ...(r.done && r.clean && n ? [['again', 'Repetir'], ['next', 'Siguiente', true]] : [['again', 'Repetir', true]])]);
        root.scrollTop = 0; const k = await pressed(); if (t !== token) return;
        if (k === 'x') return nav.back();
        if (k === 'next') { e = n; views.at(-1)[1] = e; }
      }
    },
  }, 'list');
}
async function runEnding(e, t) {
  const g = new Chess(e.fen), side = g.turn(), NODES = 100000;
  let last = null, clean = true, mine = 0, put = null, said = '', prev = null, crowned = false;
  newBoard(m => put?.(m)); board.set(e.fen, { side });
  panel.innerHTML = `<h1 class="turn">${king(side)}${e.n}</h1><p><b>${GOAL[e.goal]}.</b> ${e.t}</p><p class="soft">${e.goal === 'draw' ? `Aguanta ${e.max} jugadas o llega a unas tablas.` : `Con buena técnica bastan unas ${e.max} jugadas.`}</p>` + buttons([['x', 'Todos'], ['go', 'Empezar', true]]);
  root.scrollTop = 0; if (await pressed() === 'x' || t !== token) return null;
  // La base de finales confirma estos dos límites en las posiciones de la lista
  const holds = s => { const v = s.mate !== undefined ? (s.mate > 0 ? -9999 : 9999) : -s.cp; return e.goal === 'draw' ? v > -200 : v > 150; };
  const count = c => { const o = { p: 0, r: 0, q: 0 }; for (const p of g.board().flat()) if (p?.color === c && p.type in o) o[p.type]++; return o; };
  const foePawns = count(side === 'w' ? 'b' : 'w').p;
  const won = () => { const me = count(side), foe = count(side === 'w' ? 'b' : 'w'); return e.goal === 'win' && !foe.q && !foe.r && ((crowned && (me.q || me.r)) || (foePawns && !foe.p && (me.q || me.r))); };
  const draw = (can, msg) => {
    board.set(g.fen(), { side, last, can });
    panel.innerHTML = `<p class="soft small">${e.n}. ${e.goal === 'draw' ? `Quedan ${Math.max(0, e.max - mine)} jugadas` : `Jugada ${mine + 1}`}</p><h1>${msg}</h1>${said}` + buttons([['x', 'Dejarlo'], ['hint', 'Pista', false, !can]]);
  };
  const over = () => g.isCheckmate() ? g.turn() !== side : g.isDraw() ? e.goal === 'draw' : null;
  const end = ok => ({ done: ok, clean, mine, why: g.isStalemate() ? 'Ahogado: son tablas' : g.isCheckmate() ? 'Te han dado mate' : 'Se ha quedado en tablas' });
  const best = async nodes => { const s = await search(g.fen(), nodes, true).catch(() => null); return s?.pv[0]; };
  while (true) {
    draw(true, 'Tu turno');
    const got = await new Promise(ok => { put = ok; wire('[data-k]', async b => { if (b.dataset.k === 'x') return ok(null); clean = false; b.disabled = true; const f = g.fen(), u = await best(300000); if (t === token && u && f === g.fen() && put) board.arrows([arrow(u)]); }); });
    put = null; if (t !== token || !got) return null;
    const m = g.move(got.san); last = [m.from, m.to]; draw(false, 'Comprobando…');
    if (g.isCheckmate()) { mine++; board.set(g.fen(), { side, last }); return end(true); }
    let s; try { s = await search(g.fen(), NODES, true); } catch { s = null; } if (t !== token) return null;
    if (s && !holds(s)) {
      clean = false; board.mark(m.to, 'wrong');
      const ahogado = g.isStalemate(), u = s.pv[0]; let reply = '';
      if (u) { await wait(500); if (t !== token) return null; const r = new Chess(g.fen()).move(mv(u)); board.ms = 420; board.set(r.after, { side, last: [r.from, r.to] }); const b = board; setTimeout(() => { b.ms = 170; }, 450); reply = ` El rival contesta <b>${es(r.san)}</b>. ${explain(r, m)}`; }
      panel.innerHTML = `<p class="soft small">${e.n}</p>` + failBox(`Con ${es(m.san)} ${e.goal === 'draw' ? 'pierdes las tablas' : 'se escapa la victoria'}.`, ahogado ? 'El rival no tiene jugadas legales y es ahogado.' : reply) + `<details class="guide" open><summary>La idea</summary><p>${e.k}</p></details>` + buttons([['x', 'Dejarlo'], ['again', 'Probar otra', true]]);
      if (await pressed() === 'x' || t !== token) return null;
      g.undo(); last = prev && [prev.from, prev.to]; continue;
    }
    mine++; if (m.promotion) crowned = true;
    if (over() !== null) { board.set(g.fen(), { side, last }); return end(over()); }
    draw(false, 'Juega el rival…');
    const u = (s?.pv[0]) || await best(NODES), pause = wait(550); await pause; if (t !== token) return null;
    if (!u) return null;
    prev = g.move(mv(u)); last = [prev.from, prev.to]; said = why(prev, m).replace('class="why"', 'class="why foe"');
    if (over() !== null) { board.set(g.fen(), { side, last }); return end(over()); }
    if (won() || (e.goal === 'draw' && mine >= e.max)) { board.set(g.fen(), { side, last }); await wait(500); return end(true); }
  }
}