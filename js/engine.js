// Stockfish en un worker. Las búsquedas se hacen de una en una; las urgentes pasan delante.
import { Chess } from '../vendor/chess.js';

let worker, ready, onLine, onFail;
const queue = [];
let busy = false, skill = 20;

function boot() {
  return ready ??= new Promise((ok, ko) => {
    // Si no llega a arrancar, se avisa en vez de dejar esperando a todas las búsquedas
    const slow = setTimeout(() => { reset(); ko(new Error('Stockfish no ha podido arrancar. Prueba otra vez.')); }, 60000);
    skill = 20;
    worker = new Worker(new URL('../vendor/stockfish.js', import.meta.url));
    worker.onerror = e => { clearTimeout(slow); const x = new Error('Stockfish ha fallado: ' + (e.message || '')); reset(); ko(x); onFail?.(x); };
    worker.onmessage = e => {
      const s = String(e.data);
      if (s === 'uciok') { worker.postMessage('setoption name Hash value 16'); worker.postMessage('isready'); }
      else if (s === 'readyok') { clearTimeout(slow); ok(); }
      else onLine?.(s);
    };
    worker.postMessage('uci');
  });
}

function reset() { worker?.terminate(); worker = ready = null; }

async function pump() {
  if (busy || !queue.length) return;
  busy = true;
  const job = queue.shift();
  if (job.live && !job.live()) { busy = false; job.ok(null); return pump(); } // ya no hace falta
  try {
    await boot();
    let score = { cp: 0 }, pv = [], best = '';
    await new Promise((done, ko) => {
      // Si deja de responder (por ejemplo, tras dormir el móvil), se reinicia en vez de bloquear las demás búsquedas
      let timer; const alive = () => { clearTimeout(timer); timer = setTimeout(() => { reset(); onFail?.(new Error('Stockfish no responde. Prueba otra vez.')); }, 30000); };
      onFail = x => { clearTimeout(timer); ko(x); };
      alive();
      onLine = s => {
        alive();
        if (s.startsWith('bestmove')) { clearTimeout(timer); best = s.split(' ')[1]; return done(); }
        const m = s.match(/ score (cp|mate) (-?\d+)/), p = s.match(/ pv (.+)$/);
        if (m && p && !/bound/.test(s)) { score = { [m[1]]: +m[2] }; pv = p[1].trim().split(/\s+/); }
      };
      if (job.skill !== skill) worker.postMessage('setoption name Skill Level value ' + (skill = job.skill));
      worker.postMessage('position fen ' + job.fen);
      worker.postMessage('go nodes ' + job.nodes);
    });
    job.ok({ ...score, pv, best });
  } catch (e) {
    if (job.retried) job.ko(e); else { job.retried = true; queue.unshift(job); }
  }
  onLine = onFail = null;
  busy = false;
  pump();
}

// Devuelve la evaluación desde el punto de vista de quien mueve
// live: si devuelve false cuando le toca, no se busca y el resultado es null
// level (0-20): juega más flojo; la jugada elegida es `best`, que puede no ser la mejor
export function search(fen, nodes = 80000, urgent = false, level = 20, live = null) {
  const c = new Chess(fen);
  if (c.isCheckmate()) return Promise.resolve({ mate: 0, pv: [] });
  if (c.isStalemate() || c.isInsufficientMaterial()) return Promise.resolve({ cp: 0, pv: [] });
  return new Promise((ok, ko) => {
    queue[urgent ? 'unshift' : 'push']({ fen, nodes, skill: level, live, ok, ko });
    pump();
  });
}

// Probabilidad de ganar (0-100) para quien mueve
export function winPct(s) {
  if (s.mate !== undefined) return s.mate > 0 ? 100 : 0;
  return 100 / (1 + Math.exp(-0.00368208 * s.cp));
}
