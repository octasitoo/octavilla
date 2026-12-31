import { all, put, putMany, getKV, setKV, today, MASTERED } from './store.js';
import { epd, importChessCom, importPgn, analyze, errorCards, isClear, CLEAR, FINE, positions, openingEs, es, KINDS } from './games.js';
import { LINES, byId, compare, recommend, BOOK_ID } from './repertoire.js';
import { session, practice, lesson, explorer, viewer, course, planning, planCard, evidence, mixed, endings, fade, esc } from './train.js';
import { ready, fresh, digest, rivals, findings, priorities, trend, CLASSES, MIN_GAMES, MIN_RIVALS } from './report.js';
import { ALL as ENDS } from './endings.js';
import { loadMasters, masters, mine, toGame, lineFamily } from './masters.js';
import { mastery, STUDIES } from './studies.js';
import { ownPlans } from './drift.js';
import { repeats } from './path.js';
import { loadPieces, Board } from './board.js';
import { Chess } from '../vendor/chess.js';
import { loadOpenings, openingAt } from './openings.js';
import { P, THEMES, UNITS, pathOf, examples, loadPuzzles, puzzle, pick as pickPuzzle, card as puzzleCard, solvedToday, shift } from './puzzles.js';

const $ = s => document.querySelector(s);
const view = $('#view');
const S = { tab: 'hoy', games: [], cards: [], cfg: null, days: [], cmp: new Map(), job: null, busy: '' };
const TC = { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rápida', daily: 'Por correspondencia', torneo: 'Torneo / PGN' };
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

// Chrome avisa cuando la app se puede instalar, a veces antes de que termine de cargar
addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.install = e; if (S.shown === 'hoy' && $('#train').hidden) render(); });
addEventListener('appinstalled', () => { S.install = null; if (S.shown && $('#train').hidden) render(); });
const guide = t => `<p><a class="guidelink" href="https://github.com/octasitoo/octavilla/blob/main/GUIA.md" target="_blank" rel="noopener">${t}</a></p>`;

let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4500); }

async function load() {
  S.games = (await all('games')).sort((a, b) => b.end - a.end);
  for (const g of S.games) g.opening = openingEs(g.opening);
  S.cards = await all('cards');
  // Los ejercicios de antes también pasan por el criterio actual, y se recuperan los que se descartaron
  if (await getKV('cv', 0) !== CLEAR) {
    const by = new Map(S.games.map(g => [g.id, g])), have = new Set(S.cards.map(c => c.id)), old = S.cards.filter(c => c.type === 'error');
    for (const c of old) { c.clear = isClear(c, by.get(c.game)); c.cv = CLEAR; }
    const more = [...new Map(S.games.flatMap(g => g.errors ? errorCards(g, have) : []).map(c => [c.id, c])).values()];
    if (old.length + more.length) await putMany('cards', [...old, ...more]);
    S.cards.push(...more); await setKV('cv', CLEAR);
  }
  S.cfg = await getKV('cfg', { user: '', types: ['blitz', 'rapid', 'daily'] });
  S.days = await getKV('days', []);
  S.read = await getKV('read', {}); S.backup = await getKV('backup', 0);
  await loadPuzzles();
  // La comparación con el repertorio se guarda: reproducir cientos de partidas al abrir la app tarda segundos
  if (!S.cmp.size) { const old = await getKV('cmp', null); if (old?.v === BOOK_ID) S.cmp = old.m; }
  const left = S.games.filter(g => !S.cmp.has(g.id));
  for (const g of left) S.cmp.set(g.id, compare(g, positions(g, 30)));
  if (left.length) await setKV('cmp', { v: BOOK_ID, m: S.cmp });
  // Las líneas básicas están activas desde el principio
  const have = new Set(S.cards.map(c => c.id));
  const core = LINES.filter(l => l.core && !have.has('l:' + l.id)).map(lineCard);
  if (core.length) { await putMany('cards', core); S.cards.push(...core); }
}
const lineCard = l => ({ id: 'l:' + l.id, type: 'line', line: l.id, box: 0, due: 0, seen: 0 });
// Errores propios que se proponen: los importantes y, con nivel suficiente, también las jugadas finas
const useful = c => c.type === 'error' && (c.clear || (P.level >= FINE && c.win - c.drop < 75));
const active = l => S.cards.find(c => c.id === 'l:' + l.id);
const timesSeen = l => S.games.filter(g => S.cmp.get(g.id)?.reached.includes(l.id)).length;

const recs = () => recommend(timesSeen, l => active(l)?.box >= MASTERED);

// Sesión: problemas al nivel actual, errores propios y alguna línea de apertura
const DAILY = 6;
function todayCards() {
  const d = today(), due = S.cards.filter(c => c.due <= d && (c.type !== 'error' || useful(c)));
  const take = (type, max, maxNew, order) => {
    const rev = due.filter(c => c.type === type && c.seen).sort((a, b) => a.due - b.due).slice(0, max);
    const fresh = due.filter(c => c.type === type && !c.seen).sort(order);
    return [...rev, ...fresh.slice(0, Math.min(maxNew, max - rev.length))];
  };
  const old = due.filter(c => c.type === 'puzzle' && puzzle(c.pid)).slice(0, 4);
  const want = Math.max(0, DAILY - solvedToday()), key = d + ':' + P.n + ':' + P.level;
  if (S.pickKey !== key) {
    S.pickKey = key; S.picks = [];
    for (let i = 0; i < want; i++) S.picks.push(pickPuzzle(null, [...S.picks, ...old.map(c => c.pid)].map(x => x.id || x)));
    S.picks.sort((a, b) => a.rating - b.rating);
  }
  const errs = take('error', 6, 4, (a, b) => !!b.clear - !!a.clear || (b.tclass === 'torneo') - (a.tclass === 'torneo') || b.date - a.date);
  const lines = take('line', 2, 0, () => 0);
  if (S.newLines !== d && lines.length < 2) {
    const next = recs().map(r => active(r.l) || lineCard(r.l)).find(c => !c.seen) || due.find(c => c.type === 'line' && !c.seen);
    if (next) lines.push(next);
  }
  return [...S.picks.map(puzzleCard), ...old, ...errs, ...take('pos', 4, 0, () => 0), ...repeats(S.read).slice(0, 3), ...todayPlan(due), ...lines];
}
// Solo se pregunta por aperturas cuya línea principal ya se ha aprendido
const learnt = l => !!(active(l)?.seen || S.read[l.id + ':main']);
// Un plan al día: primero los que toca repasar y después uno nuevo de una línea aprendida
function todayPlan(due) {
  const plans = S.cards.filter(c => c.type === 'plan');
  if (plans.some(c => c.day === today())) return [];
  const old = due.filter(c => c.type === 'plan' && c.seen && (c.own || (STUDIES[c.line]?.plans[c.i] && learnt(byId[c.line])))).sort((a, b) => a.due - b.due)[0];
  if (old) return [old];
  // Un día de tus partidas y otro de tus aperturas
  const own = plans.find(c => c.own && !c.seen); if (own && today() % 2) return [own];
  const have = new Set(plans.map(c => c.id)), lines = [...new Set([...recs().map(r => r.l), ...LINES])].filter(learnt);
  const fresh = lines.flatMap(l => STUDIES[l.id].plans.map((_, i) => planCard(l.id, i))).filter(c => !have.has(c.id));
  return [fresh.find(c => !S.read[`${c.line}:p${c.i}:ok`]) || own || fresh[0]].filter(Boolean);
}
// La jugada del rival anterior a cada error, para poder verla
function withPrev(cards) {
  for (const c of cards) if (c.type === 'error' && c.ply && !c.prev) {
    const g = S.games.find(x => x.id === c.game), m = g && positions(g)[c.ply - 1];
    if (m) c.prev = { san: m.san, from: m.from, to: m.to, captured: m.captured, before: m.before };
  }
  return cards;
}
async function startToday() {
  const cards = withPrev(todayCards()), d = today();
  const hasNewLine = cards.some(c => c.type === 'line' && !c.seen);
  await session(cards, async () => {
    if (cards.some(c => c.due > d || c.solved)) {
      if (!S.days.includes(d)) { S.days.push(d); await setKV('days', S.days); }
      if (hasNewLine && cards.some(c => c.type === 'line' && c.seen === 1)) { S.newLines = d; await setKV('newLines', d); }
    }
    await refresh();
  });
}
async function refresh() { await load(); render(); }

async function doImport() {
  if (S.busy) return;
  if (!S.cfg.user) { toast('Escribe tu usuario de chess.com.'); $('#user')?.focus(); return; }
  S.busy = 'Conectando con chess.com…'; render();
  try {
    const gs = await importChessCom(S.cfg.user, S.cfg.types, new Set(S.games.map(g => g.id)), m => { S.busy = m; const e = $('#busy'); if (e) e.textContent = m; });
    await putMany('games', gs);
    toast(gs.length ? plural(gs.length, 'partida nueva', 'partidas nuevas') : 'No hay partidas nuevas');
  } catch (e) { toast(e instanceof TypeError ? 'No hay conexión con chess.com.' : e.message); }
  S.busy = ''; await refresh();
}

async function analyzeOne(g, onP, stopped) {
  const r = await analyze(g, onP, stopped);
  if (!r) return null;
  Object.assign(g, r); g.dig = digest(g); S.repKey = '';
  const live = S.games.find(x => x.id === g.id); if (live && live !== g) Object.assign(live, r, { dig: g.dig }); // la lista se recarga al entrenar mientras se analiza
  const cards = errorCards(g, new Set(S.cards.map(c => c.id)));
  await put('games', g); if (cards.length) await putMany('cards', cards);
  S.cards.push(...cards);
  await findPlans(g, stopped).catch(() => {}); // si falla, se vuelve a intentar al practicar
  return cards;
}
// Busca planes en una partida ya analizada. slow: ya se ha mirado
async function findPlans(g, stopped) {
  if (g.slow) return;
  const found = await ownPlans(g, stopped); if (!found) return;
  const fresh = found.filter(c => !S.cards.some(x => x.id === c.id));
  g.slow = 1; const live = S.games.find(x => x.id === g.id); if (live) live.slow = 1;
  if (fresh.length) { await putMany('cards', fresh); S.cards.push(...fresh); }
  await put('games', g);
}
const ownCards = () => S.cards.filter(c => c.own && (!c.seen || c.due <= today())).sort((a, b) => !!b.seen - !!a.seen || a.due - b.due || b.date - a.date);
const own = {
  get n() { return S.games.filter(g => g.errors).length; }, cards: ownCards,
  async find(onLeft, stopped) {
    const left = S.games.filter(g => g.errors && g.wins && !g.slow);
    while (left.length && ownCards().length < 5 && !stopped()) { onLeft(left.length); await findPlans(left.shift(), stopped); }
  },
};
async function openGame(g, ply = 0, close = render) { await loadOpenings(); viewer(g, close, ply, analyzeOne); }

// Informe de tus partidas. El resumen de cada una se calcula una vez y se guarda con ella (dig)
const spoilt = new Set(); // partidas que no se han podido resumir
const judged = () => S.games.filter(g => ready(g) && !spoilt.has(g.id));
function report() {
  const l = judged(); if (l.length < MIN_GAMES || !l.every(fresh)) return null;
  const key = l.map(g => g.id + g.errors.length).join(); if (S.repKey === key) return S.rep;
  S.repKey = key; const all = findings(l);
  return S.rep = { n: l.length, all, top: priorities(all), vs: rivals(l), trend: trend(l) };
}
async function digestAll() {
  if (S.digging) return; S.digging = true;
  const left = judged().filter(g => !fresh(g)), n = left.length;
  for (const [i, g] of left.entries()) {
    try { g.dig = digest(g); await put('games', g); } catch { spoilt.add(g.id); }
    const e = $('#dig'); if (e) e.style.width = 100 * i / n + '%';
    await new Promise(r => setTimeout(r)); // deja respirar a la pantalla
  }
  S.digging = false; if ($('#train').hidden && ['hoy', 'progreso'].includes(S.tab)) render();
}
const comma = (x, d = 1) => x.toFixed(d).replace('.', ',').replace('-', '−');
// Curva de una partida: tus opciones de principio a fin
const curve = g => { const w = g.wins, k = Math.max(1, Math.ceil(w.length / 40)), p = w.filter((_, i) => i % k === 0 || i === w.length - 1); return `<svg class="curve ${g.result}" viewBox="0 0 60 36" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="60" y1="18" y2="18"/><polyline points="${p.map((v, i) => `${(i / (p.length - 1) * 58 + 1).toFixed(1)},${(34 - v * .32).toFixed(1)}`).join(' ')}"/></svg>`; };
const WORD = { win: 'Victoria', loss: 'Derrota', draw: 'Tablas', unknown: 'Sin resultado' };
// Abre un punto del informe con sus jugadas y con lo que toca practicar
function openFinding(f) {
  const by = new Map(S.games.map(g => [g.id, g])), list = f.ev.map(e => ({ game: by.get(e.g), i: e.i })).filter(x => x.game);
  const ids = new Set(list.map(x => 'e:' + epd(positions(x.game)[x.i].before))), cards = S.cards.filter(c => useful(c) && ids.has(c.id)).sort((a, b) => a.due - b.due);
  let act = null;
  if (f.act === 'plans') act = { label: 'Practicar planes', run: A.plans };
  else if (f.act === 'endings') act = { label: 'Practicar finales', run: A.endings };
  else if (f.act === 'opening') { const l = LINES.find(l => l.color === f.color && lineFamily[l.id] === f.opening) || LINES.find(l => l.color === f.color && f.opening.startsWith(lineFamily[l.id])); if (l) act = { label: 'Estudiarla', run: () => openCourse(l) }; }
  if (!act && cards.length) act = { label: `Practicar ${cards.length > 1 ? Math.min(8, cards.length) : 'este'}`, run: () => session(withPrev(cards.slice(0, 8)), refresh) };
  const r = f.rel && S.rep?.vs[f.rel]; if (r?.grade === 'claro') f.versus = `${CLASSES[f.rel][0]}, ${r.gap > 0 ? 'también pierdes más que tus rivales' : 'aun así pierdes menos que tus rivales'}.`;
  evidence(f, list, render, act, (g, ply, again) => openGame(g, ply, again));
}
// Tus fallos en una clase de posiciones
function openClass(k) {
  const by = k === 'todo' ? () => true : s => s.ph === k || s.st === k || (k === 'tactica' ? s.tac : k === 'tranquila' ? !s.tac : false), r = S.rep.vs[k];
  const ev = judged().flatMap(g => g.dig.slips.filter(by).map(s => ({ g: g.id, i: s.i, l: s.l }))).sort((a, b) => b.l - a.l).slice(0, 30);
  if (!ev.length) return toast('No tienes fallos de este tipo.');
  openFinding({ title: CLASSES[k][0], text: `${CLASSES[k][1]}. Cada diez jugadas pierdes ${comma(r.me)} puntos de opciones y tus rivales ${comma(r.foe)}.`, ev, act: { final: 'endings', tranquila: 'plans' }[k] });
}
const topRow = (f, i) => `<li><button data-find="${esc(f.id)}"><b class="rank num">${i}</b><span class="grow"><b>${esc(f.title)}</b><span class="soft small">${f.text}</span></span><span class="cost num" title="Puntos perdidos por partida">−${comma(f.cost)}</span></button></li>`;
function versus(vs, n) {
  if (n < MIN_RIVALS) return `<p class="soft">Hacen falta ${MIN_RIVALS} partidas analizadas para comparar con fiabilidad. Tienes ${n}.</p>`;
  const keys = Object.keys(CLASSES).filter(k => vs[k].ok), none = Object.keys(CLASSES).filter(k => !vs[k].ok), max = Math.max(4, ...keys.map(k => Math.max(Math.abs(vs[k].lo), Math.abs(vs[k].hi)))), x = v => 50 + 48 * v / max;
  if (!keys.length) return '<p class="soft">Todavía no hay jugadas suficientes para comparar.</p>';
  const word = r => r.grade === 'claro' ? r.gap > 0 ? 'Peor' : 'Mejor' : r.grade === 'posible' ? r.gap > 0 ? 'Quizá peor' : 'Quizá mejor' : 'Parecido';
  const row = k => { const r = vs[k], c = r.grade === 'igual' ? '' : (r.gap > 0 ? 'worse' : 'better') + (r.grade === 'posible' ? ' weak' : ''); return `<li><button data-class="${k}"><span class="vk"><b>${CLASSES[k][0]}</b><span class="small ${c}">${word(r)}</span></span><span class="track ${c}" aria-hidden="true"><i class="band" style="left:${x(-r.hi)}%;right:${100 - x(-r.lo)}%"></i><i class="pt" style="left:${x(-r.gap)}%"></i></span></button></li>`; };
  return `<div class="axis small soft"><span>Peor que ellos</span><span>Mejor</span></div><ul class="versus">${keys.map(row).join('')}</ul><p class="soft small">Compara lo que perdéis en cada jugada en las mismas ${n} partidas. La banda es el margen de error: si cruza la línea del centro, no se puede asegurar que haya diferencia.${none.length ? ` Faltan datos para comparar: ${none.map(k => CLASSES[k][0].toLowerCase()).join(', ')}.` : ''}</p>`;
}
function trendSvg(l) {
  const v = l.flatMap(x => [x.me, x.foe]), lo = Math.floor(Math.min(...v) - 2), hi = Math.ceil(Math.max(...v) + 2), pts = k => l.map((x, i) => `${(i / (l.length - 1) * 300).toFixed(1)},${(80 - (x[k] - lo) / (hi - lo) * 80).toFixed(1)}`).join(' ');
  return `<svg class="trend" viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label="Tu precisión ha pasado del ${comma(l[0].me)} al ${comma(l.at(-1).me)} por ciento"><polyline class="foe" points="${pts('foe')}"/><polyline class="me" points="${pts('me')}"/></svg><p class="key small soft"><span><i class="k-line"></i>Tú: ${comma(l.at(-1).me)} %</span><span><i class="k-grey"></i>Tus rivales: ${comma(l.at(-1).foe)} %</span></p>`;
}
function openCourse(l) {
  const c = active(l), fam = lineFamily[l.id];
  return loadMasters().catch(() => {}).then(() => course(l.id, c || lineCard(l), refresh, { n: masters().filter(m => m.fam === fam).length, open: () => { S.tab = 'partidas'; S.sub = 'maestros'; S.mf = fam; S.mp = ''; S.mmore = 0; } }));
}

async function doAnalyze(n) {
  if (S.job) { S.job.stop = true; return; }
  const list = S.games.filter(g => !g.errors).sort((a, b) => (b.src === 'PGN') - (a.src === 'PGN') || b.end - a.end).slice(0, n);
  if (!list.length) return;
  const job = S.job = { stop: false, i: 0, n: list.length, p: 0, found: 0 };
  let lock; try { lock = await navigator.wakeLock?.request('screen'); } catch {}
  render();
  try {
    for (const g of list) {
      const cards = await analyzeOne(g, p => { job.p = p; paintJob(); }, () => job.stop);
      if (!cards) break;
      job.found += cards.filter(useful).length; job.i++; job.p = 0; paintJob();
    }
    toast(`${plural(job.i, 'partida analizada', 'partidas analizadas')}, ${plural(job.found, 'ejercicio nuevo', 'ejercicios nuevos')}`);
  } catch (e) { toast(e.message); }
  lock?.release(); S.job = null; render();
}
function paintJob() {
  const b = $('#jobbar'); if (!b || !S.job) return;
  b.style.width = 100 * (S.job.i + S.job.p) / S.job.n + '%';
  $('#jobtxt').textContent = `Analizando partida ${Math.min(S.job.i + 1, S.job.n)} de ${S.job.n}. ${plural(S.job.found, 'ejercicio encontrado', 'ejercicios encontrados')}.`;
}
function jobCard() {
  const left = S.games.filter(g => !g.errors).length;
  if (S.job) return `<div class="box"><p id="jobtxt">Preparando el análisis…</p><div class="bar"><i id="jobbar" style="width:0"></i></div><p class="small soft" style="margin-top:10px">Puedes entrenar mientras tanto. Deja la app abierta.</p><button class="btn" data-a="analyze">Parar</button></div>`;
  if (!left) return '';
  return `<div class="box"><p><b>${plural(left, 'partida sin analizar', 'partidas sin analizar')}</b></p><p class="soft small">El análisis busca tus errores y los convierte en ejercicios.</p><button class="btn" data-a="analyze">Analizar ${Math.min(10, left)}</button></div>`;
}

const pc = id => `<svg class="ic" viewBox="2 2 36 36" aria-hidden="true"><use href="#${id}"/></svg>`;
const trio = list => `<dl class="trio">${list.map(([v, k]) => `<div><dt>${k}</dt><dd class="num">${v}</dd></div>`).join('')}</dl>`;
// Resultado de las últimas partidas
function lately(n = 20) {
  const l = S.games.filter(g => g.result !== 'unknown').slice(0, n), c = r => l.filter(g => g.result === r).length;
  const w = c('win'), d = c('draw');
  return { n: l.length, w, d, l: l.length - w - d, pct: l.length ? Math.round(100 * (w + d / 2) / l.length) : 0 };
}
function week() {
  const d = today(), first = d - (d + 3) % 7; // lunes de esta semana
  return `<ol class="week" aria-label="Días entrenados esta semana">${[...'LMXJVSD'].map((x, i) => { const k = first + i, on = S.days.includes(k); return `<li class="${on ? 'on' : ''} ${k === d ? 'now' : ''}"><i>${on ? '✓' : ''}</i>${x}</li>`; }).join('')}</ol>`;
}

const V = {
  hoy() {
    const c = todayCards(), n = t => c.filter(x => x.type === t), d = today();
    const pz = n('puzzle').length, er = n('error').length, ln = n('line'), ps = n('pos').length, vs = n('var'), plan = n('plan')[0], pl = plan ? 1 : 0, did = S.days.includes(d);
    let streak = 0; for (let k = S.days.includes(d) ? d : d - 1; S.days.includes(k); k--) streak++;
    const mins = Math.max(1, Math.round(pz * .7 + er * .8 + ps * .3 + vs.length * .7 + pl + ln.length * 2));
    let h = `<header><h1>${S.days.includes(d) ? 'Hoy ya has entrenado' : 'Entrenamiento de hoy'}</h1><p class="soft">${new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}${streak ? ', ' + plural(streak, 'día seguido', 'días seguidos') : ''}</p></header>`;
    const bring = S.games.length ? '' : `<div class="box"><p><b>Trae tus partidas</b></p><p class="soft">Importa las de los últimos tres meses de chess.com. No hace falta contraseña.</p><label class="f">Usuario de chess.com<input type="text" id="user" value="${esc(S.cfg.user)}" autocapitalize="off" autocomplete="off" spellcheck="false"></label>${S.busy ? `<p id="busy">${esc(S.busy)}</p>` : '<button class="btn" data-a="import">Importar partidas</button>'}</div>`;
    const first = !S.days.length; // recién instalada: primero, traer las partidas
    if (first) h += bring;
    h += c.length ? `<div class="today"><div id="peek" aria-hidden="true"></div><div>
      <ol class="plan">${pz ? `<li>${pc('wp')}<b>${plural(pz, 'problema', 'problemas')}</b><span class="soft">nivel ${P.level}</span></li>` : ''}${er ? `<li>${pc('wq')}<b>${plural(er, 'error tuyo', 'errores tuyos')}</b><span class="soft">de tus partidas</span></li>` : ''}${ps ? `<li>${pc('wb')}<b>${plural(ps, 'jugada de apertura', 'jugadas de apertura')}</b><span class="soft">que fallaste</span></li>` : ''}${vs.length ? `<li>${pc(byId[vs[0].line].color + 'b')}<b>${plural(vs.length, 'variante', 'variantes')}</b><span class="soft">para repasar</span></li>` : ''}${pl ? `<li>${pc('wr')}<b>1 plan</b><span class="soft">${plan.own ? 'de tus partidas' : 'de medio juego'}</span></li>` : ''}${ln.map(x => `<li>${pc(byId[x.line].color + 'n')}<b>${byId[x.line].name}</b><span class="soft">${x.seen ? 'repaso' : 'línea nueva'}</span></li>`).join('')}</ol>
      <button class="btn main big" data-a="start">${did ? 'Seguir' : 'Empezar'}, ${mins === 1 ? 'un minuto' : `unos ${mins} minutos`}</button></div></div>`
      : `<div class="box"><p><b>Has terminado lo de hoy.</b></p><p class="soft">Si te apetece seguir, haz problemas a tu nivel.</p><button class="btn main" data-a="puzzles">Hacer problemas</button></div>`;
    const f = lately();
    h += `<div class="weekbox"><b>Esta semana</b>${week()}</div>`;
    if (f.n) h += trio([[P.level, 'nivel de problemas'], [f.pct + ' %', `en tus últimas ${f.n}`], [S.cards.filter(x => x.box >= MASTERED).length, 'ejercicios dominados']]);
    h += S.games.length ? jobCard() : first ? '' : bring;
    if (first) h += guide('Cómo sacarle partido: guía de uso');
    if (S.install) h += '<div class="box"><p><b>Instala la app</b></p><p class="soft">Se abre como las demás y funciona sin conexión.</p><button class="btn" data-a="install">Instalar</button></div>';
    if (S.days.length >= 5 && d - S.backup > 21) h += `<div class="box"><p><b>Guarda una copia</b></p><p class="soft">${S.backup ? `La última es de hace ${d - S.backup} días.` : 'Todavía no has hecho ninguna.'} Tus datos solo están en este dispositivo.</p><button class="btn" data-a="export">Guardar copia</button></div>`;
    if (judged().length >= MIN_GAMES && !report()) setTimeout(digestAll);
    const top = report()?.top[0], dev = !top && topDevs()[0];
    if (top) h += `<h2>Lo que más te cuesta ahora</h2><ol class="work">${topRow(top, 1)}</ol>`;
    if (dev) h += `<h2>Lo que más repites en la apertura</h2>${devList([dev])}`;
    return h;
  },
  problemas() {
    const hist = P.hist.slice(-30);
    const steps = t => { const s = pathOf(t); return `<span class="pips" role="img" aria-label="${s.passed} de ${s.levels.length} niveles superados">${s.levels.map((b, i) => `<i class="${i < s.passed ? 'on' : ''}"></i>`).join('')}</span>`; };
    let g = '';
    if (hist.length > 1) {
      const v = hist.map(x => x[1]), lo = Math.min(...v) - 20, hi = Math.max(...v) + 20;
      g = `<svg class="spark" viewBox="0 0 300 60" preserveAspectRatio="none" role="img" aria-label="Evolución de tu nivel">${(pts => `<polygon points="0,60 ${pts} 300,60"/><polyline points="${pts}"/>`)(v.map((y, i) => `${i / (v.length - 1) * 300},${60 - (y - lo) / (hi - lo) * 60}`).join(' '))}</svg>`;
    }
    return `<header><h1>Problemas</h1><p class="soft">Si aciertas a la primera, el siguiente será más difícil.</p></header>
      <div class="box level"><div><span class="soft">Tu nivel</span><strong class="num">${P.level}</strong><span class="soft small">${P.n ? `Mejor: ${Math.max(P.best, P.level)}. ${P.ok} de ${P.n} a la primera.` : 'Los primeros 15 ajustan el nivel más deprisa.'}</span></div>${g}</div>
      <button class="btn main big" data-a="puzzles">Resolver problemas</button>
      <div class="row adj"><span class="grow soft small">¿No es tu nivel?</span><button class="btn" data-shift="-100">Más fácil</button><button class="btn" data-shift="100">Más difícil</button></div>
      <ul class="list more"><li><button class="item" data-a="mixed">${pc('wq')}<span class="grow"><b>Sin pista</b><span class="soft small">Táctica, peligro o nada: tienes que descubrirlo tú, como en una partida.</span></span></button></li>
      <li><button class="item" data-a="endings">${pc('wk')}<span class="grow"><b>Finales básicos</b><span class="soft small">Juégalos contra Stockfish hasta ganarlos o hacer tablas.</span></span><span class="small num soft">${ENDS.filter(e => S.read['f:' + e.id] === 2).length}/${ENDS.length}</span></button></li></ul>
      ${UNITS.map(([name, ts], i) => `<h2>${i + 1}. ${name}</h2><ul class="cards">${Object.entries(ts).filter(([t]) => pathOf(t).levels.length).map(([t]) => `<li><button class="card" data-theme="${t}"><span class="mini" data-mini="${t}" aria-hidden="true"></span><b>${THEMES[t]}</b>${steps(t)}</button></li>`).join('')}</ul>`).join('')}`;
  },
  aperturas() {
    const late = new Set(repeats(S.read).map(v => v.line));
    const state = (l, pct) => { const c = active(l); return late.has(l.id) || (c?.seen && c.due <= today()) ? 'Repasar' : c?.box >= MASTERED ? 'Dominada' : c?.seen || pct ? 'En curso' : 'Nueva'; };
    const row = (l, sub) => { const pct = mastery(l.id, S.read)?.pct || 0, s = state(l, pct); return `<li><button class="item" data-line="${l.id}"><span class="mini" data-pos="${l.id}" aria-hidden="true"></span><span class="grow"><b>${l.name}</b><span class="soft small">${sub}</span>${pct ? `<span class="meter"><span class="bar" aria-hidden="true"><i style="width:${pct}%"></i></span><span class="num small">${pct} %</span></span>` : ''}</span><span class="small ${{ Dominada: 't-ok', Repasar: 'late' }[s] || 'soft'}">${s}</span></button></li>`; };
    const seen = n => n ? `Te ha salido en ${plural(n, 'partida', 'partidas')}` : '';
    const rs = recs(), ids = new Set(rs.map(r => r.l.id)), devs = topDevs().slice(0, 4);
    const group = c => `<h2>Con ${c === 'w' ? 'blancas' : 'negras'}</h2><ul class="list">${rs.filter(r => r.l.color === c).map(r => row(r.l, r.why + (r.n ? ' ' + seen(r.n) + '.' : ''))).join('')}</ul>`;
    const rest = LINES.filter(l => !ids.has(l.id));
    return `<header><h1>Aperturas para ti</h1><p class="soft">Pocas y útiles a tu nivel.</p></header><div class="duo"><button class="btn" data-a="plans">Encontrar un plan</button><button class="btn" data-a="explore">Explorar aperturas</button></div>${group('w')}${group('b')}`
      + (devs.length ? `<h2>Dónde te sales del plan</h2>${devList(devs)}` : '')
      + `<details><summary>Ver las otras ${rest.length} líneas</summary><ul class="list">${rest.map(l => row(l, `Con ${l.color === 'w' ? 'blancas' : 'negras'}. ${seen(timesSeen(l))}`)).join('')}</ul></details>`;
  },
  partidas() {
    const seg = `<div class="seg" role="group" aria-label="Qué partidas ver">${[['mias', 'Las tuyas'], ['maestros', 'De maestros']].map(([k, t]) => `<button data-sub="${k}" aria-pressed="${(S.sub || 'mias') === k}">${t}</button>`).join('')}</div>`;
    if (S.sub === 'maestros') return `<header><h1>Partidas</h1><p class="soft">Ya analizadas jugada a jugada con Stockfish.</p></header>${seg}${masterList()}`;
    const found = gamePick(), on = S.gs || S.go, list = found.slice(0, S.more || 40), f = lately(30), any = S.games.length;
    const conf = `<label class="f" style="margin-top:0">Usuario de chess.com<input type="text" id="user" value="${esc(S.cfg.user)}" autocapitalize="off" autocomplete="off" spellcheck="false"></label>
      <div>${['bullet', 'blitz', 'rapid', 'daily'].map(t => `<label class="c"><input type="checkbox" data-type="${t}" ${S.cfg.types.includes(t) ? 'checked' : ''}>${TC[t]}</label>`).join('')}</div>`;
    return `<header><h1>Partidas</h1><p class="soft">Toca una para analizarla jugada a jugada.</p></header>${seg}
      ${f.n ? `<div class="box"><div class="wdlh"><b>Últimas ${f.n} partidas</b><strong class="num">${f.pct} %</strong></div><div class="wdl" aria-hidden="true"><i class="win" style="flex:${f.w}"></i><i class="draw" style="flex:${f.d}"></i><i class="loss" style="flex:${f.l}"></i></div><div class="wdlk small soft"><span>${plural(f.w, 'victoria', 'victorias')}</span><span>${plural(f.d, 'tablas', 'tablas')}</span><span>${plural(f.l, 'derrota', 'derrotas')}</span></div></div>` : ''}
      <div class="box">${any ? '' : conf}
      ${S.busy ? `<p id="busy">${esc(S.busy)}</p>` : '<button class="btn main big" data-a="import">Buscar partidas nuevas</button>'}
      ${any ? `<details><summary>Usuario y ritmos de juego</summary>${conf}</details>` : ''}
      <details><summary>Añadir una partida de torneo (PGN)</summary><label class="f">Tu color<select id="pcolor"><option value="w">Blancas</option><option value="b">Negras</option></select></label><label class="f">PGN o lista de jugadas<textarea id="pgn" rows="5" placeholder="1. e4 e5 2. Nf3 Nc6"></textarea></label><p class="small soft">Las jugadas van en notación inglesa: N caballo, B alfil, R torre, Q dama, K rey.</p><button class="btn" data-a="pgn">Añadir partida</button></details></div>
      ${jobCard()}
      <h2>${on ? `${found.length} de ${plural(any, 'partida', 'partidas')}` : plural(any, 'partida guardada', 'partidas guardadas')}</h2>
      ${any > 5 || on ? gameFilters(found) : ''}
      ${list.length ? `<ul class="list">${list.map(g => `<li><button class="item" data-game="${esc(g.id)}"><span class="rz ${g.result}" title="${{ win: 'Victoria', loss: 'Derrota', draw: 'Tablas' }[g.result] || 'Sin resultado'}">${{ win: '1', loss: '0', draw: '½' }[g.result] || '–'}</span>${pc(g.color + 'k')}<span class="grow lines"><b>${esc(g.color === 'w' ? g.black : g.white)}</b><span class="soft small">${esc(g.opening)}</span><span class="soft small">${{ daily: 'Diaria', torneo: 'Torneo' }[g.tclass] || TC[g.tclass]}, ${new Date(g.end).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span></span>${g.errors ? `<span class="aside">${ready(g) ? curve(g) : ''}<span class="tag ${g.errors.length ? 'bad' : 'ok'}">${plural(g.errors.length, 'error', 'errores')}</span></span>` : ''}</button></li>`).join('')}</ul>` : ''}
      ${found.length > list.length ? '<p><button class="btn" data-a="more" style="margin-top:14px">Ver más</button></p>' : ''}`;
  },
  progreso() {
    const seg = `<div class="seg" role="group" aria-label="Qué ver">${[['juego', 'Tu juego'], ['estudio', 'Tu estudio']].map(([k, t]) => `<button data-prog="${k}" aria-pressed="${(S.prog || 'juego') === k}">${t}</button>`).join('')}</div>`;
    return `<header><h1>Progreso</h1></header>${seg}${S.prog === 'estudio' ? studyPart() : gamePart()}`;
  },
};

const bars = (title, pairs) => pairs.length ? `<h2>${title}</h2><div>${pairs.map(([k, n, t]) => `<div class="stat"><span>${esc(k)}</span><span class="num">${t}</span><div class="bar"><i style="width:${n}%"></i></div></div>`).join('')}</div>` : '';
// Progreso > Tu juego: el informe de las partidas analizadas
function gamePart() {
  const l = judged(), n = l.length;
  if (n < MIN_GAMES) return `<p class="lead">Analiza ${n ? `${MIN_GAMES - n} ${n === MIN_GAMES - 1 ? 'partida' : 'partidas'} más` : `al menos ${MIN_GAMES} partidas`} y aquí verás <em>en qué pierdes tus partidas</em> y qué practicar.</p>${S.games.length ? jobCard() : '<p><button class="btn main" data-tab="partidas">Traer mis partidas</button></p>'}`;
  const r = report();
  if (!r) { setTimeout(digestAll); return '<p class="soft">Preparando el informe…</p><div class="bar"><i id="dig" style="width:0"></i></div>'; }
  const errs = l.flatMap(g => g.errors), sum = f => errs.filter(f).reduce((s, e) => s + e.drop, 0), all = sum(() => true), tac = sum(e => e.kind !== 'posicion'), share = Math.round(100 * Math.max(tac, all - tac) / all);
  const lead = !errs.length ? 'En tus partidas analizadas <em>no hay errores graves</em>.' : `Donde más se te va la partida es <em>${tac >= all - tac ? 'en la táctica' : 'en jugadas de posición'}</em>, ${tac >= all - tac ? 'por piezas o mates que se escapan' : 'sin que haya táctica'}: el ${share} % de lo que cuestan tus errores graves.`;
  const rest = r.all.filter(f => !r.top.includes(f)).slice(0, 8), last = [...l].sort((a, b) => b.end - a.end), show = last.slice(0, 40), acc = l.reduce((s, g) => s + g.dig.acc[0], 0) / n;
  const op = {}; S.games.forEach(g => { const k = `${g.opening} (${g.color === 'w' ? 'blancas' : 'negras'})`, o = op[k] ??= { n: 0, p: 0 }; if (g.result === 'unknown') return; o.n++; o.p += g.result === 'win' ? 1 : g.result === 'draw' ? .5 : 0; });
  const ops = Object.entries(op).filter(([, o]) => o.n >= 5).sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([k, o]) => [k, 100 * o.p / o.n, `${Math.round(100 * o.p / o.n)} % en ${o.n}`]);
  const hurry = errs.filter(e => e.hurry).length;
  return `<p class="lead">${lead}</p>
    ${trio([[comma(acc), 'precisión media'], [comma(errs.length / n), 'errores graves por partida'], [(errs.length ? Math.round(100 * hurry / errs.length) : 0) + ' %', 'con poco tiempo']])}
    <p class="soft small">Con ${plural(n, 'partida analizada', 'partidas analizadas')}.${n < MIN_RIVALS ? ' Con pocas partidas, tómalo como una pista.' : ''}</p>
    ${r.top.length ? `<h2>Qué trabajar ahora</h2><ol class="work">${r.top.map((f, i) => topRow(f, i + 1)).join('')}</ol><p class="soft small">El número es lo que te cuesta cada partida, en puntos de probabilidad de ganar.</p>` : '<p>Todavía no hay ningún fallo que se repita lo suficiente.</p>'}
    ${rest.length ? `<details><summary>Otros puntos (${rest.length})</summary><ol class="work">${rest.map((f, i) => topRow(f, i + 1 + r.top.length)).join('')}</ol></details>` : ''}
    <h2>Tú y tus rivales</h2>${versus(r.vs, n)}
    <h2>Tus partidas de un vistazo</h2><div class="mosaic">${show.map(g => `<button data-game="${esc(g.id)}" aria-label="${WORD[g.result]} contra ${esc(g.color === 'w' ? g.black : g.white)}">${curve(g)}</button>`).join('')}</div><p class="key small soft"><span><i class="k-line"></i>Victoria</span><span><i class="k-loss"></i>Derrota</span><span><i class="k-grey"></i>Tablas</span></p>
    ${r.trend.length > 2 ? `<h2>Tu precisión, de antes a ahora</h2>${trendSvg(r.trend)}` : ''}
    ${bars('Puntuación por apertura', ops)}${jobCard()}`;
}
// Progreso > Tu estudio: lo que se ha entrenado y la copia de seguridad
function studyPart() {
  const ec = S.cards.filter(useful), todo = ec.filter(c => c.box < MASTERED).length, sp = S.read.sp, done = ENDS.filter(e => S.read['f:' + e.id] === 2).length;
  return `${trio([[P.level, 'nivel de problemas'], [`${ec.filter(c => c.box >= MASTERED).length}<small>/${ec.length}</small>`, 'errores tuyos dominados'], [`${done}<small>/${ENDS.length}</small>`, 'finales sin fallos']])}
    ${todo ? '<p><button class="btn main big" data-a="errors">Practicar mis errores</button></p>' : ''}
    ${sp ? bars('Sin pista', [['t', 'Veo la táctica'], ['p', 'Veo el peligro'], ['n', 'No fuerzo si no hay nada']].filter(([k]) => sp[k][1]).map(([k, t]) => [t, 100 * sp[k][0] / sp[k][1], `${sp[k][0]} de ${sp[k][1]}`])) : ''}
    ${bars('Cuánto dominas cada apertura', LINES.map(l => [l.name, mastery(l.id, S.read)?.pct || 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, n, n + ' %']))}
    <h2>Copia de seguridad</h2><div class="box"><p class="soft">Los datos solo están en este dispositivo. Con la copia puedes pasarlos a otro. ${S.backup ? `Última copia: ${today() - S.backup ? 'hace ' + plural(today() - S.backup, 'día', 'días') : 'hoy'}.` : 'Todavía no has hecho ninguna.'}</p><div class="row"><button class="btn" data-a="export">Guardar copia</button><button class="btn" data-a="restore">Cargar copia</button></div><input type="file" id="file" accept=".json,application/json" hidden></div>${guide('Guía de uso de la app')}`;
}

const sortN = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
const opt = (v, t, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(t)}</option>`;
// Partidas propias, filtradas por resultado o análisis y por apertura
const SHOW = { win: ['Victorias', g => g.result === 'win'], draw: ['Tablas', g => g.result === 'draw'], loss: ['Derrotas', g => g.result === 'loss'], bad: ['Con errores graves', g => g.errors?.length], clean: ['Sin errores graves', g => g.errors && !g.errors.length], todo: ['Sin analizar', g => !g.errors] };
const gamePick = () => S.games.filter(g => (!S.gs || SHOW[S.gs][1](g)) && (!S.go || g.opening === S.go));
function gameFilters(found) {
  const ops = {}; S.games.forEach(g => { ops[g.opening] = (ops[g.opening] || 0) + 1; });
  const known = found.filter(g => g.result !== 'unknown'), pts = known.reduce((n, g) => n + (g.result === 'win' ? 1 : g.result === 'draw' ? .5 : 0), 0);
  return `<div class="filters"><label class="f">Mostrar<select id="gs">${opt('', 'Todas', S.gs || '')}${Object.entries(SHOW).map(([k, [t]]) => opt(k, t, S.gs)).join('')}</select></label>
    <label class="f">Apertura<select id="go">${opt('', 'Cualquiera', S.go || '')}${sortN(ops).map(([k, n]) => opt(k, `${k} (${n})`, S.go)).join('')}</select></label></div>
    ${!found.length ? '<p class="soft">No hay partidas con esos filtros.</p>' : S.go && !['win', 'draw', 'loss'].includes(S.gs) && known.length ? `<p class="soft small">Aquí sacas el ${Math.round(100 * pts / known.length)} % de los puntos.</p>` : ''}
    ${S.gs || S.go ? '<p><button class="btn" data-a="nofilter">Quitar filtros</button></p>' : ''}`;
}

// Partidas de maestros, filtradas por apertura y jugador
function masterPick() {
  const f = S.mf ?? 'rep', p = S.mp || '';
  return masters().filter(m => (f === 'todas' || (f === 'rep' ? mine(m) : m.fam === f)) && (!p || m.w === p || m.b === p));
}
function masterList() {
  const all = masters();
  if (!all.length) return '<div class="box"><p style="margin:0">No se han podido cargar las partidas. Cierra la app y vuelve a abrirla.</p></div>';
  const fams = {}, ppl = {}, f = S.mf ?? 'rep', l = masterPick(), show = l.slice(0, S.mmore || 30);
  all.forEach(m => { fams[m.fam] = (fams[m.fam] || 0) + 1; ppl[m.w] = (ppl[m.w] || 0) + 1; ppl[m.b] = (ppl[m.b] || 0) + 1; });
  const next = l.find(m => !S.read['m:' + m.id]);
  return `<div class="filters"><label class="f">Apertura<select id="mfam">${opt('rep', `Las de tu repertorio (${all.filter(mine).length})`, f)}${opt('todas', `Todas (${all.length})`, f)}${sortN(fams).map(([k, n]) => opt(k, `${k} (${n})`, f)).join('')}</select></label>
    <label class="f">Jugador<select id="mppl">${opt('', 'Cualquiera', S.mp || '')}${sortN(ppl).filter(([k, n]) => n > 2 || k === S.mp).map(([k, n]) => opt(k, `${k} (${n})`, S.mp)).join('')}</select></label></div>
    ${next ? `<button class="btn main big" data-master="${next.id}">Ver una que no has visto</button>` : ''}
    <h2>${plural(l.length, 'partida', 'partidas')}</h2>
    ${l.length ? `<ul class="list">${show.map(m => `<li><button class="item" data-master="${m.id}"><span class="grow"><b>${esc(m.w)} – ${esc(m.b)}</b><span class="soft small">${m.fam}, ${m.moves} jugadas${m.ev ? ', ' + esc(m.ev.split('. ')[0]) : ''}${m.id.startsWith('m-') ? '. Comentada' : ''}</span></span><span class="tag num">${m.res.replaceAll('1/2', '½')}</span>${S.read['m:' + m.id] ? '<span class="t-ok" aria-label="Vista">✓</span>' : ''}</button></li>`).join('')}</ul>` : '<p class="soft">No hay partidas con esa combinación.</p>'}
    ${l.length > show.length ? '<p><button class="btn" data-a="mmore" style="margin-top:14px">Ver más</button></p>' : ''}`;
}
async function openMaster(id) {
  const m = masters().find(x => x.id === id); if (!m) return;
  await loadOpenings();
  if (!S.read['m:' + id]) { S.read = { ...await getKV('read', {}), ['m:' + id]: 1 }; await setKV('read', S.read); }
  viewer(toGame(m), render);
}

function topDevs() {
  const m = new Map();
  for (const g of S.games) {
    const d = S.cmp.get(g.id)?.dev; if (!d || d.ply < 2) continue; // la primera jugada es una elección, no un desvío
    const k = d.fen + d.played, o = m.get(k) || { ...d, n: 0, color: g.color, game: g.id }; o.n++; m.set(k, o);
  }
  return [...m.values()].sort((a, b) => b.n - a.n);
}
const devList = ds => `<ul class="list">${ds.map(d => `<li><button class="item" data-game="${esc(d.game)}" data-ply="${d.ply + 1}"><span class="grow"><b>Jugada ${Math.floor(d.ply / 2) + 1} con ${d.color === 'w' ? 'blancas' : 'negras'}: ${es(d.best)} en vez de ${es(d.played)}</b><span class="soft small">${byId[d.line].name}. ${d.note}</span></span><span class="tag">${plural(d.n, 'vez', 'veces')}</span></button></li>`).join('')}</ul>`;

const ICON = {
  hoy: '<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
  problemas: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>',
  aperturas: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500V20"/>',
  partidas: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path fill="currentColor" stroke="none" d="M4 4h8v8H4zM12 12h8v8h-8z"/>',
  progreso: '<path d="M4 19.500h16M6.500 16v-4M12 16V5M17.500 16V9"/>',};
function render() {
  $('#nav').innerHTML = `<div class="brand">${pc('wn')}Octavilla</div>` + Object.keys(V).map(k => `<button data-tab="${k}" ${k === S.tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${k[0].toUpperCase() + k.slice(1)}</button>`).join('');
  // Al repintar la misma pantalla no se pierde lo escrito ni lo desplegado
  const same = S.shown === S.tab, open = same ? [...view.querySelectorAll('details')].map(x => x.open) : [], typed = same ? ['pgn', 'pcolor'].map(id => [id, $('#' + id)?.value]) : [];
  view.innerHTML = V[S.tab](); S.shown = S.tab; S.day = today(); paintJob();
  view.querySelectorAll('details').forEach((x, i) => { x.open = !!open[i]; });
  typed.forEach(([id, v]) => { const x = $('#' + id); if (x && v) x.value = v; });
  document.querySelectorAll('[data-mini]').forEach(el => { const p = examples(el.dataset.mini)[0]; if (p) mini(el, p); });
  document.querySelectorAll('[data-pos]').forEach(el => { const l = byId[el.dataset.pos]; new Board(el, () => {}).set(l.moves.at(-1).after, { side: l.color }); });
  const pk = $('#peek'); if (pk) peek(pk, todayCards()[0]);
}

// Tablero de muestra con lo primero que toca hoy
function peek(el, c) {
  let fen, side;
  if (c.type === 'puzzle') { const p = puzzle(c.pid), g = new Chess(p.fen), u = p.moves[0]; g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); fen = g.fen(); side = g.turn(); }
  else if (c.own) { fen = c.own.fen; side = c.own.side; }
  else if (c.type === 'plan') { fen = STUDIES[c.line].plans[c.i].moves.at(-1).after; side = byId[c.line].color; }
  else if (c.type === 'error') { fen = c.fen; side = c.color; }
  else { const l = byId[c.line]; fen = c.type === 'pos' ? l.moves[c.ply].before : l.moves.at(-1).after; side = l.color; }
  new Board(el, () => {}).set(fen, { side });
}

function mini(el, p) {
  const g = new Chess(p.fen), u = p.moves[0], v = p.moves[1];
  g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  const b = new Board(el, () => {}); b.set(g.fen(), { side: g.turn() }); b.arrows([{ from: v.slice(0, 2), to: v.slice(2, 4) }]);
}
// Qué has jugado en cada posición y con qué resultado, por color
const statCache = {};
function stats(side) {
  const key = side + S.games.length;
  if (statCache[key]) return statCache[key];
  const out = {};
  for (const g of S.games) {
    if (g.color !== side || g.result === 'unknown') continue;
    for (const m of positions(g, 24)) { const x = (out[epd(m.before)] ??= {})[m.san] ??= { n: 0, p: 0 }; x.n++; x.p += g.result === 'win' ? 1 : g.result === 'draw' ? .5 : 0; }
  }
  return statCache[key] = out;
}

const A = {
  explore: async () => { await loadOpenings(); explorer('w', stats, render); },
  puzzles: () => practice(refresh), mixed: () => mixed(refresh), endings: () => endings(refresh),
  plans: () => planning(LINES.filter(learnt).map(l => l.id), refresh, own),
  // Los que tocan primero; acertar uno antes de su día no lo adelanta
  errors: () => session(withPrev(S.cards.filter(c => useful(c) && c.box < MASTERED).sort((a, b) => a.due - b.due).slice(0, 8)), refresh),
  start: startToday, import: doImport, analyze: () => doAnalyze(10), more: () => { S.more = (S.more || 40) + 40; render(); }, nofilter: () => { S.gs = S.go = ''; S.more = 0; render(); }, mmore: () => { S.mmore = (S.mmore || 30) + 30; render(); },
  async pgn() {
    const { out, bad } = importPgn($('#pgn').value, $('#pcolor').value);
    if (!out.length) return toast('No he podido leer la partida. Revisa las jugadas.');
    await loadOpenings();
    for (const g of out) if (g.opening === 'Sin clasificar') g.opening = openingAt(positions(g)).split(':')[0] || g.opening;
    await putMany('games', out.filter(g => !S.games.some(x => x.id === g.id)));
    $('#pgn').value = '';
    toast(plural(out.length, 'partida añadida', 'partidas añadidas') + (bad ? `, ${bad} sin leer` : '')); await refresh();
    if (out.length === 1) openGame(S.games.find(g => g.id === out[0].id));
  },
  async export() {
    const data = { app: 'mi-ajedrez' /* nombre antiguo: no cambiar, identifica las copias */, v: 1, games: S.games.map(({ dig, ...g }) => g), cards: S.cards, cfg: S.cfg, days: S.days, puzzles: P, read: await getKV('read', {}) };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    a.download = `octavilla-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    S.backup = today(); await setKV('backup', S.backup); render();
  },
  restore: () => $('#file').click(),
  install: async () => { const e = S.install; S.install = null; await e?.prompt(); render(); },
};
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || b.closest('#train')) return;
  const d = b.dataset;
  if (d.tab) { const moved = d.tab !== S.tab; S.tab = d.tab; render(); scrollTo(0, 0); if (moved) fade(view); }
  else if (d.a) A[d.a]();
  else if (d.prog) { S.prog = d.prog; render(); }
  else if (d.find) { const f = S.rep?.all.find(x => x.id === d.find); if (f) openFinding(f); }
  else if (d.class) openClass(d.class);
  else if (d.sub) { S.sub = d.sub; if (S.sub === 'maestros') await loadMasters().catch(() => {}); render(); }
  else if (d.master) openMaster(d.master);
  else if (d.game) openGame(S.games.find(g => g.id === d.game), +d.ply || 0);
  else if (d.theme) lesson(d.theme, refresh);
  else if (d.shift) { await shift(+d.shift); render(); }
  else if (d.line) openCourse(byId[d.line]);
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'user' && t.value.trim()) { S.cfg.user = t.value.trim(); await setKV('cfg', S.cfg); }
  if (t.id === 'gs' || t.id === 'go') { S[t.id] = t.value; S.more = 0; render(); $('#' + t.id)?.focus(); }
  if (t.id === 'mfam' || t.id === 'mppl') { S[t.id === 'mfam' ? 'mf' : 'mp'] = t.value; S.mmore = 0; render(); }
  if (t.dataset.type) { S.cfg.types = [...document.querySelectorAll('[data-type]:checked')].map(x => x.dataset.type); await setKV('cfg', S.cfg); }
  if (t.id === 'file' && t.files[0]) {
    try {
      const d = JSON.parse(await t.files[0].text());
      if (d.app !== 'mi-ajedrez') throw 0;
      const own = new Map(S.games.map(g => [g.id, g])), mine = new Map(S.cards.map(c => [c.id, c])); // no se pierde lo que aquí esté más avanzado
      await putMany('games', d.games.filter(g => g.errors || !own.get(g.id)?.errors)); await putMany('cards', d.cards.filter(c => !(mine.get(c.id)?.seen > (c.seen || 0)))); await setKV('cv', 0); await setKV('cfg', d.cfg); await setKV('days', [...new Set([...S.days, ...d.days])]); await setKV('read', { ...await getKV('read', {}), ...d.read }); if (d.puzzles && d.puzzles.n >= P.n) { await setKV('puzzles', d.puzzles); await loadPuzzles(true); }
      for (const k in statCache) delete statCache[k];
      toast('Copia cargada'); await refresh();
    } catch { t.value = ''; toast('Ese archivo no es una copia válida de la app.'); }
  }
});

await loadPieces();
S.newLines = await getKV('newLines', 0);
try { await refresh(); } catch { view.innerHTML = '<h1>No se han podido cargar los datos</h1><p>Comprueba la conexión y vuelve a abrir la app. Tu progreso sigue guardado.</p>'; }
// Al volver a la app otro día, la pantalla se pone al día
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.day !== today() && $('#train').hidden) render(); });
navigator.storage?.persist?.();
// Actualizaciones: se buscan al abrir la app y al volver a ella, y se aplican solas si no se está entrenando
if (navigator.serviceWorker) {
  const old = navigator.serviceWorker.controller; let ready = false;
  const apply = () => { if (ready && $('#train').hidden && !S.job && !S.busy && !S.digging) location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!old) return; ready = true; apply(); });
  navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) { apply(); r.update().catch(() => {}); } })).catch(e => console.warn('Sin modo sin conexión:', e.message));
}
