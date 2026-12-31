// Tablero táctil: tocar-tocar o arrastrar
import { Chess } from '../vendor/chess.js';

const NAMES = { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' };
const HUE = { w: ['blanco', 'blanca'], b: ['negro', 'negra'] };
export async function loadPieces() {
  const t = await (await fetch('vendor/pieces.svg')).text();
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  d.setAttribute('aria-hidden', 'true');
  d.innerHTML = t.slice(t.indexOf('<svg'));
  document.body.prepend(d);
}
const pieceSvg = (color, type) => `<svg class="pc" viewBox="2 2 36 36"><use href="#${color}${type}"/></svg>`;

// Casillas a las que podría llegar una pieza, sin mirar qué hay en medio (para adelantar la jugada)
function reach({ type, color }, a, b) {
  const dx = Math.abs(b.charCodeAt(0) - a.charCodeAt(0)), up = (b[1] - a[1]) * (color === 'w' ? 1 : -1), dy = Math.abs(up);
  if (!dx && !dy) return false;
  const line = !dx || !dy, diag = dx === dy;
  if (type === 'p') return (up === 1 && dx <= 1) || (up === 2 && !dx && a[1] === (color === 'w' ? '2' : '7'));
  if (type === 'n') return dx * dy === 2;
  if (type === 'k') return Math.max(dx, dy) === 1 || (!dy && dx === 2 && a === (color === 'w' ? 'e1' : 'e8'));
  return type === 'b' ? diag : type === 'r' ? line : line || diag;
}

export class Board {
  constructor(el, onMove) {
    this.el = el; this.onMove = onMove; this.side = 'w'; this.can = false; this.ms = 170; // duración del deslizamiento
    el.classList.add('board');
    el.addEventListener('pointerdown', e => this.down(e));
    el.addEventListener('pointermove', e => this.move(e));
    el.addEventListener('pointerup', e => this.up(e));
    el.addEventListener('pointercancel', () => this.dropBack());
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  set(fen, { side = this.side, last = null, can = false, pre = false } = {}) {
    // Lo que se había adelantado mientras movía el rival: jugada completa o pieza aún en la mano
    const ready = this.pre && can ? this.premove : null, held = this.pre && can ? this.sel : null, drag = held && this.drag;
    // La pieza se desliza hasta su casilla, salvo si se ha arrastrado o si ya estaba en ella (al retroceder)
    const next = new Chess(fen), was = last && this.chess?.get(last[1]), now = last && next.get(last[1]), there = was && now && was.type === now.type && was.color === now.color;
    if (last && !there && this.fen && this.side === side && this.fen.split(' ')[0] !== fen.split(' ')[0] && !this.dropped && !matchMedia('(prefers-reduced-motion: reduce)').matches) this.anim = { from: last[0], to: last[1], t: performance.now() };
    this.dropped = false; this.closePromo?.();
    Object.assign(this, { fen, side, last, can, pre, premove: ready, sel: null, drag: null, arr: [], marks: {}, badge: null });
    this.chess = next;
    if (held && this.chess.get(held)?.color === this.chess.turn()) { this.sel = held; this.drag = drag; }
    this.draw();
    if (ready) setTimeout(() => {
      if (this.premove !== ready) return; // cancelada o ya hay otra posición
      this.premove = null; this.attempt(...ready);
    }, 230);
  }
  mark(sq, cls) { this.marks[sq] = cls; this.draw(); }
  arrows(list) { this.arr = list; this.draw(); }
  note(sq, cls, text) { this.badge = { sq, cls, text }; this.draw(); }

  draw() {
    const files = [...'abcdefgh'], ranks = [...'87654321'];
    if (this.side === 'b') { files.reverse(); ranks.reverse(); }
    const own = this.pre && this.sel && this.chess.get(this.sel);
    const targets = new Map(own ? files.flatMap(f => ranks.map(r => [f + r])).filter(([s]) => reach(own, this.sel, s)) : this.sel ? this.chess.moves({ square: this.sel, verbose: true }).map(m => [m.to, m]) : []);
    this.targets = targets;
    let h = '';
    ranks.forEach((r, y) => files.forEach((f, x) => {
      const sq = f + r, p = this.chess.get(sq);
      const cls = ['sq', (x + y) % 2 ? 'dk' : 'lt'];
      if (this.last?.includes(sq)) cls.push('last');
      if (sq === this.sel) cls.push(own ? 'pre' : 'sel');
      if (this.premove?.includes(sq)) cls.push('pre');
      if (targets.has(sq)) cls.push(p ? 'cap' : 'dot');
      if (this.marks[sq]) cls.push(this.marks[sq]);
      if (p?.type === 'k' && p.color === this.chess.turn() && this.chess.inCheck()) cls.push('chk');
      h += `<div class="${cls.join(' ')}" data-sq="${sq}"${p ? ` aria-label="${NAMES[p.type]} ${HUE[p.color][+'rq'.includes(p.type)]} en ${sq}"` : ''}>`
        + (x === 0 ? `<i class="rk">${r}</i>` : '') + (y === 7 ? `<i class="fl">${f}</i>` : '')
        + (p ? pieceSvg(p.color, p.type) : '') + (this.badge?.sq === sq ? `<b class="badge q-${this.badge.cls}">${this.badge.text}</b>` : '') + '</div>';
    }));
    const pos = s => [files.indexOf(s[0]) + .5, ranks.indexOf(s[1]) + .5];
    h += '<svg class="arrows" viewBox="0 0 8 8">' + this.arr.map(a => {
      const [x1, y1] = pos(a.from), [x2, y2] = pos(a.to);
      const dx = x2 - x1, dy = y2 - y1, knight = Math.abs(dx * dy) === 2;
      // El caballo dobla la esquina, como se mueve de verdad
      const [cx, cy] = knight ? (Math.abs(dx) > Math.abs(dy) ? [x2, y1] : [x1, y2]) : [x1, y1];
      const unit = (ax, ay, bx, by) => { const l = Math.hypot(bx - ax, by - ay); return [(bx - ax) / l, (by - ay) / l]; };
      const [ux, uy] = unit(cx, cy, x2, y2), [sx, sy] = knight ? unit(x1, y1, cx, cy) : [ux, uy];
      const p = (x, y) => `${x.toFixed(3)} ${y.toFixed(3)}`, tip = [x2 + ux * .08, y2 + uy * .08], neck = [tip[0] - ux * .32, tip[1] - uy * .32], w = .17;
      const shaft = `M${p(x1 + sx * .36, y1 + sy * .36)}${knight ? `L${p(cx, cy)}` : ''}L${p(...neck)}`;
      return `<g class="ar ${a.cls || ''}"><path class="sh" d="${shaft}"/><path class="hd" d="M${p(...tip)}L${p(neck[0] - uy * w, neck[1] + ux * w)}L${p(neck[0] + uy * w, neck[1] - ux * w)}Z"/></g>`;
    }).join('') + '</svg>';
    this.el.innerHTML = h;
    if (this.promo) this.el.append(this.promo); // el menú de coronación sigue abierto aunque se repinte
    if (this.drag && this.sel) { this.drag.node = this.el.querySelector(`[data-sq="${this.sel}"] .pc`); this.follow(); }
    const a = this.anim, gone = a && performance.now() - a.t;
    if (a && gone < this.ms) {
      const [x1, y1] = pos(a.from), [x2, y2] = pos(a.to), n = this.el.querySelector(`[data-sq="${a.to}"] .pc`);
      if (n) { n.style.zIndex = 2; n.animate([{ transform: `translate(${(x1 - x2) * 100}%,${(y1 - y2) * 100}%)` }, { transform: 'none' }], { duration: this.ms, easing: 'ease-out' }).currentTime = gone; }
      // Se repinta al acabar: algunos navegadores dejan la pieza a medio camino
      clearTimeout(this.animEnd); this.animEnd = setTimeout(() => { this.anim = null; if (!this.drag && !this.asking) this.draw(); }, this.ms + 20 - gone);
    }
  }
  at(e) { return document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-sq]')?.dataset.sq; }
  // Casilla donde caería la pieza: la que hay bajo el dedo o, si ahí no puede ir, una válida a menos de un cuarto de casilla
  aim(e) {
    const r = this.el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 8, y = (e.clientY - r.top) / r.height * 8;
    const spot = s => { const f = s.charCodeAt(0) - 97, n = s[1] - 1; return this.side === 'b' ? [7 - f, n] : [f, 7 - n]; };
    const away = s => { const [a, b] = spot(s); return Math.max(Math.abs(x - a - .5), Math.abs(y - b - .5)); };
    if (away(this.sel) <= .5) return null;
    const best = [...this.targets.keys()].sort((a, b) => away(a) - away(b))[0];
    return best && away(best) <= .75 ? best : null;
  }
  down(e) {
    if (!(this.can || this.pre) || this.asking) return;
    const waiting = this.premove; this.premove = null; // tocar el tablero cancela la jugada adelantada
    const sq = e.button ? null : this.at(e);
    if (!sq) { if (e.button) this.sel = this.drag = null; return this.draw(); }
    const p = this.chess.get(sq), mine = this.can ? this.chess.turn() : this.side;
    if (this.pre && this.sel && this.sel !== sq && reach(this.chess.get(this.sel), this.sel, sq)) this.attempt(this.sel, sq); // también sobre una pieza propia, para recapturar
    else if (p && p.color === mine) {
      this.was = this.sel === sq;
      this.sel = sq; this.draw();
      const node = this.el.querySelector(`[data-sq="${sq}"] .pc`), r = node.getBoundingClientRect();
      this.drag = { x: e.clientX, y: e.clientY, cx: r.left + r.width / 2, cy: r.top + r.height / 2, node };
      try { this.el.setPointerCapture(e.pointerId); } catch {}
    } else if (this.sel) this.attempt(this.sel, sq);
    else if (waiting) this.draw();
  }
  move(e) {
    if (!this.drag) return;
    const d = this.drag;
    if (!d.on && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return;
    // La pieza va centrada en el dedo, para que se vea donde de verdad va a caer
    d.dx = e.clientX - d.cx; d.dy = e.clientY - d.cy; d.on = true; d.to = this.aim(e); this.follow();
  }
  follow() {
    const { on, dx, dy, to } = this.drag;
    if (!on) return;
    this.el.querySelector('.over')?.classList.remove('over');
    if (to) this.el.querySelector(`[data-sq="${to}"]`).classList.add('over');
    this.drag.node.classList.add('dragging');
    this.drag.node.style.transform = `translate(${dx}px,${dy}px) scale(1.25)`;
  }
  up(e) {
    if (!this.drag) return;
    const on = this.drag.on; this.drag = null;
    if (!on) { if (this.was) { this.sel = null; this.draw(); } return; }
    const to = this.aim(e);
    if (to) { this.dropped = true; this.attempt(this.sel, to); } else this.draw();
  }
  dropBack() { if (this.drag) { this.drag = null; this.draw(); } }
  async attempt(from, to) {
    if (this.pre) {
      this.sel = null; this.dropped = false;
      const p = this.chess.get(from);
      if (p && reach(p, from, to)) this.premove = [from, to];
      return this.draw();
    }
    const ms = this.chess.moves({ square: from, verbose: true }).filter(m => m.to === to);
    this.sel = null;
    if (!ms.length) { this.dropped = false; return this.draw(); }
    let m = ms[0];
    if (m.promotion) {
      this.draw();
      const t = await this.askPromotion(m.color);
      if (!t) { this.dropped = false; return; }
      m = ms.find(x => x.promotion === t);
    }
    this.onMove(m);
  }
  askPromotion(color) {
    return new Promise(ok => {
      this.asking = true;
      const d = document.createElement('div');
      d.className = 'promo';
      d.innerHTML = ['q', 'r', 'b', 'n'].map(t => `<button data-t="${t}" aria-label="${NAMES[t]}">${pieceSvg(color, t)}</button>`).join('');
      this.promo = d;
      const close = this.closePromo = t => { this.asking = false; this.promo = this.closePromo = null; d.remove(); ok(t); };
      d.onclick = e => close(e.target.closest('[data-t]')?.dataset.t);
      this.el.append(d);
    });
  }
}
