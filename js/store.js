// Almacenamiento local (IndexedDB) y repetición espaciada
let dbp;
function open() {
  return dbp ??= new Promise((ok, ko) => {
    const r = indexedDB.open('ajedrez', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('kv');
      r.result.createObjectStore('games', { keyPath: 'id' });
      r.result.createObjectStore('cards', { keyPath: 'id' });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
}
async function tx(store, mode, fn) {
  const db = await open();
  return new Promise((ok, ko) => {
    const t = db.transaction(store, mode);
    const req = fn(t.objectStore(store));
    t.oncomplete = () => ok(req?.result);
    t.onerror = t.onabort = () => ko(t.error);
  });
}
export const all = s => tx(s, 'readonly', o => o.getAll());
export const put = (s, v) => tx(s, 'readwrite', o => o.put(v));
export const putMany = (s, vs) => tx(s, 'readwrite', o => { vs.forEach(v => o.put(v)); });
export const del = (s, k) => tx(s, 'readwrite', o => o.delete(k));
export const getKV = async (k, d) => (await tx('kv', 'readonly', o => o.get(k))) ?? d;
export const setKV = (k, v) => tx('kv', 'readwrite', o => o.put(v, k));

// Día local como número entero
export const today = () => {
  const d = new Date();
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
};
// Días de espera tras cada acierto seguido
const STEPS = [1, 3, 7, 16, 35, 90];
export const MASTERED = 4;
export function grade(card, ok) {
  card.seen = (card.seen || 0) + 1;
  if (ok) {
    card.due = today() + STEPS[Math.min(card.box, STEPS.length - 1)];
    card.box++;
  } else {
    card.box = 0;
    card.lapses = (card.lapses || 0) + 1;
    card.due = today() + 1;
  }
  return card;
}
