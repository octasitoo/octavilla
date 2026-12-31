// Repertorio. Tras una jugada, {texto} es la explicación que se muestra.
import { Chess } from '../vendor/chess.js';
import { epd } from './games.js';

const RAW = [
  // ---------- BLANCAS ----------
  { id: 'w-ital-bc5', color: 'w', core: true, name: 'Italiana con 3...Ac5',
    plan: 'Enroca, pon la torre en e1 y lleva el caballo de b1 por d2 a f1 y g3. Cuando d4 esté bien apoyado, rompe en el centro.',
    pgn: `e4 {Ocupas el centro y abres paso al alfil y a la dama.} e5 Nf3 {Desarrollas atacando el peón de e5.} Nc6 Bc4 {El alfil apunta a f7, el punto más débil de las negras.} Bc5 c3 {Preparas d4 y das una casilla de retirada al alfil.} Nf6 d3 {Defiendes e4 con calma. d4 llegará más tarde, con más apoyo.} d6 O-O {Rey a salvo antes de abrir el juego.} O-O Re1 {La torre refuerza e4 y libera f1 para el caballo.} a6 Bb3 {Te adelantas a ...Ca5 y conservas el alfil bueno.} Ba7 Nbd2 {Empieza el viaje del caballo: d2, f1 y g3.}` },
  { id: 'w-ital-nf6', color: 'w', core: true, name: 'Italiana con 3...Cf6',
    plan: 'Es la misma estructura que con 3...Ac5: c3, Te1, Cbd2-f1-g3 y d4 en el momento oportuno.',
    pgn: `e4 e5 Nf3 Nc6 Bc4 Nf6 d3 {Defiendes e4 y evitas las líneas afiladas de 4.Cg5.} Be7 O-O {Primero el rey.} O-O Re1 {Apoyas e4.} d6 c3 {Preparas d4 y abres c2 para el alfil.} Na5 Bb5 {No regales el alfil: retíralo ganando tiempo.} a6 Ba4 {Mantienes el alfil en juego.} b5 Bc2 {Desde c2 protege e4 y mira hacia el flanco de rey.} c5 Nbd2 {El caballo va camino de f1 y g3.}` },
  { id: 'w-sici-d5', color: 'w', name: 'Siciliana: Alapin con 2...d5',
    plan: 'Aceptas un peón aislado en d4 a cambio de piezas activas. Juega en el centro y hacia el rey negro.',
    pgn: `e4 c5 c3 {Quieres jugar d4 y recapturar con el peón. Así evitas casi toda la teoría de la Siciliana.} d5 exd5 {Aceptas y obligas a la dama a salir pronto.} Qxd5 d4 {Centro. Ya no hay Cc3 posible, pero ganas espacio.} Nf6 Nf3 {Desarrollo natural.} e6 Bd3 {El alfil apunta hacia h7.} Nc6 O-O {Rey a salvo.} cxd4 cxd4 {Queda un peón aislado: a cambio tienes casillas activas.} Be7 Nc3 {Desarrollas atacando la dama.}` },
  { id: 'w-sici-nf6', color: 'w', name: 'Siciliana: Alapin con 2...Cf6',
    plan: 'El peón de e5 te da espacio. Desarrolla rápido y presiona d5 y f7.',
    pgn: `e4 c5 c3 Nf6 e5 {Ganas espacio echando al caballo.} Nd5 d4 {Ocupas el centro.} cxd4 Nf3 {No hay prisa por recuperar: primero, desarrollo.} Nc6 Bc4 {Atacas el caballo de d5.} Nb6 Bb3 {El alfil sigue mirando a f7.}` },
  { id: 'w-francesa', color: 'w', name: 'Francesa: variante del cambio',
    plan: 'Posición simétrica y abierta. Desarrolla deprisa, enroca y usa la columna e.',
    pgn: `e4 e6 d4 {Con dos peones en el centro tienes ventaja de espacio.} d5 exd5 {Simplificas: el alfil de c1 y el tuyo de f1 quedan libres.} exd5 Nf3 {Desarrollo natural.} Nf6 Bd3 {Casilla activa, apuntando a h7.} Bd6 O-O {Rey a salvo.} O-O Bg5 {Clavas el caballo de f6 contra la dama.}` },
  { id: 'w-caro', color: 'w', name: 'Caro-Kann: variante del cambio',
    plan: 'Controla e5, desarrolla con comodidad y busca juego en el flanco de rey.',
    pgn: `e4 c6 d4 {Ocupas el centro.} d5 exd5 {Aclaras la estructura.} cxd5 Bd3 {Impides que el alfil negro salga cómodo a f5.} Nc6 c3 {Proteges d4.} Nf6 Bf4 {Alfil fuera de la cadena de peones y control de e5.} Bg4 Qb3 {Atacas b7, que ha quedado sin defensa.}` },
  { id: 'w-escand', color: 'w', name: 'Escandinava',
    plan: 'Vas por delante en desarrollo. Saca piezas y usa la posición expuesta de la dama negra.',
    pgn: `e4 d5 exd5 {Capturas y haces salir a la dama.} Qxd5 Nc3 {Desarrollas ganando un tiempo.} Qa5 d4 {Centro y apertura para el alfil.} Nf6 Nf3 {Desarrollo.} Bf5 Bc4 {Alfil activo hacia f7.} e6 Bd2 {Amenazas descubiertas con el caballo sobre la dama.}` },
  { id: 'w-petrov', color: 'w', name: 'Petrov (2...Cf6)',
    plan: 'Desarrolla y presiona el caballo de e4 con Te1 y c4.',
    pgn: `e4 e5 Nf3 Nf6 Nxe5 {Capturas el peón.} d6 Nf3 {Retirada correcta. Tomar en f7 es un sacrificio innecesario.} Nxe4 d4 {Centro.} d5 Bd3 {Atacas el caballo de e4.}` },
  { id: 'w-philidor', color: 'w', name: 'Philidor (2...d6)',
    plan: 'Tienes más espacio. Desarrolla todas las piezas antes de atacar.',
    pgn: `e4 e5 Nf3 d6 d4 {Golpeas el centro de inmediato.} exd4 Nxd4 {Caballo centralizado.} Nf6 Nc3 {Defiendes e4.} Be7 Bc4 {Alfil activo.} O-O O-O {Rey a salvo.}` },

  // ---------- NEGRAS ----------
  { id: 'b-ital-d3', color: 'b', core: true, name: 'Italiana tranquila (5.d3)',
    plan: 'Enroca, guarda el alfil en a7 y prepara ...Ae6 o ...Ce7-g6. Rompe con ...d5 cuando esté apoyado.',
    pgn: `e4 e5 {Ocupas tu parte del centro.} Nf3 Nc6 {Defiendes e5 desarrollando.} Bc4 Bc5 {Alfil activo. Además, el salto Cg5 ya no funciona.} c3 Nf6 {Desarrollas atacando e4.} d3 d6 {Aseguras e5 y abres el alfil de c8.} O-O O-O {Rey a salvo.} Re1 a6 {Das a tu alfil la casilla a7.} Bb3 Ba7 {Lo proteges de d4 y sigue mirando a f2.}` },
  { id: 'b-ital-d4', color: 'b', core: true, name: 'Italiana con 5.d4 y 7.Ad2',
    plan: 'Has roto el centro blanco: bloquea el peón aislado de d4 con un caballo en d5.',
    pgn: `e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 {Hay que tomar: el alfil y e5 están atacados.} cxd4 Bb4+ {El jaque es la clave: no te dejes avasallar por los peones.} Bd2 Bxd2+ {Cambias y mantienes la presión en e4.} Nbxd2 d5 {¡La ruptura importante! Deshace el centro blanco.} exd5 Nxd5 {Caballo fuerte frente al peón aislado.}` },
  { id: 'b-ital-moller', color: 'b', name: 'Italiana con 5.d4 y 7.Cc3',
    plan: 'Las blancas sacrifican peones por ataque. Devuelve material si hace falta y completa el desarrollo.',
    pgn: `e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Nc3 Nxe4 {Aceptas el peón central.} O-O Bxc3 {Eliminas un atacante.} d5 Bf6 {El alfil vuelve a defender al rey.} Re1 Ne7 {Cierras la columna e.} Rxe4 d6 {Peón de más y posición sólida.}` },
  { id: 'b-ital-ng5', color: 'b', name: 'Italiana: castigar 4.Cg5',
    plan: 'Una sola idea: el caballo de g5 no está defendido y tu dama lo ataca.',
    pgn: `e4 e5 Nf3 Nc6 Bc4 Bc5 Ng5 Qxg5 {Caballo gratis: con ...Ac5 la dama controla g5.}` },
  { id: 'b-evans', color: 'b', name: 'Gambito Evans (4.b4)',
    plan: 'Acepta el peón, devuélvelo si hace falta y termina el desarrollo.',
    pgn: `e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 {Aceptas el gambito.} c3 Ba5 {El alfil clava el peón de c3 y no estorba.} d4 d6 {Refuerzas e5.} Qb3 Qd7 {Proteges f7.}` },
  { id: 'b-esp', color: 'b', name: 'Española cerrada',
    plan: 'Posición sólida. Después, ...Ca5 y ...c5 ganan espacio en el flanco de dama.',
    pgn: `e4 e5 Nf3 Nc6 Bb5 a6 {Preguntas al alfil qué quiere hacer.} Ba4 Nf6 {Desarrollas atacando e4.} O-O Be7 {Preparas el enroque.} Re1 b5 {Ahora sí amenazaban e5: echa al alfil.} Bb3 d6 {Aseguras e5.} c3 O-O {Rey a salvo.}` },
  { id: 'b-esp-cambio', color: 'b', name: 'Española: tomar en e5 no gana peón',
    plan: 'Tienes la pareja de alfiles a cambio de los peones doblados. Abre el juego.',
    pgn: `e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 {Tomas con este peón para abrir el alfil y la dama.} Nxe5 Qd4 {Doble ataque a e5 y e4.} Nf3 Qxe4+ {Recuperas el peón con buena posición.}` },
  { id: 'b-esc-nxc6', color: 'b', name: 'Escocesa con 5.Cxc6',
    plan: 'Presiona el peón avanzado de e5, que puede quedar débil.',
    pgn: `e4 e5 Nf3 Nc6 d4 exd4 {Tomas en el centro.} Nxd4 Nf6 {Desarrollas atacando e4.} Nxc6 bxc6 {Hacia el centro, y abres la columna b.} e5 Qe7 {Clavas el peón de e5.} Qe2 Nd5 {Caballo centralizado.} c4 Ba6 {Clavas el peón de c4: no puede tomar el caballo.}` },
  { id: 'b-esc-nc3', color: 'b', name: 'Escocesa con 5.Cc3',
    plan: 'Presiona e4, rompe con ...d5 y termina el desarrollo.',
    pgn: `e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nc3 Bb4 {Clavas el caballo que defiende e4.} Nxc6 bxc6 {Refuerzas el centro.} Bd3 d5 {Ruptura liberadora.} exd5 cxd5 {Centro sano.} O-O O-O {Rey a salvo.}` },
  { id: 'b-4c', color: 'b', name: 'Cuatro caballos con 4.Ab5',
    plan: 'Mantén la simetría unas jugadas y cambia en c3 en el momento adecuado.',
    pgn: `e4 e5 Nf3 Nc6 Nc3 Nf6 {Desarrollo natural.} Bb5 Bb4 {Respondes con la misma idea.} O-O O-O {Rey a salvo.} d3 d6 {Defiendes e5.}` },
  { id: 'b-gambito-rey', color: 'b', name: 'Gambito de rey (2.f4)',
    plan: 'Desarrolla rápido: el rey blanco está más expuesto que el tuyo.',
    pgn: `e4 e5 f4 d5 {Contraatacas en el centro en vez de defender un peón de más.} exd5 exf4 {Tomas y abres líneas.} Nf3 Nf6 {Desarrollas y atacas d5.}` },
  { id: 'b-alfil', color: 'b', name: 'Apertura de alfil (2.Ac4)',
    plan: 'Construye un centro fuerte con ...c6 y ...d5.',
    pgn: `e4 e5 Bc4 Nf6 {Atacas e4.} d3 c6 {Preparas ...d5.} Nf3 d5 {Ocupas el centro ganando un tiempo sobre el alfil.} Bb3 Bd6 {Defiendes e5 desarrollando.}` },
  { id: 'b-gdr', color: 'b', name: 'Gambito de dama rehusado',
    plan: 'Posición sólida. Desarrolla el alfil de c8 por b7 y rompe con ...c5.',
    pgn: `d4 d5 {Ocupas el centro.} c4 e6 {Sostienes d5 con un peón.} Nc3 Nf6 {Desarrollas y refuerzas d5.} Bg5 Be7 {Deshaces la clavada.} e3 O-O {Rey a salvo.} Nf3 h6 {Preguntas al alfil.} Bh4 b6 {Tu alfil de c8 saldrá por b7.}` },
  { id: 'b-londres', color: 'b', name: 'Sistema Londres (2.Af4)',
    plan: 'Presiona d4 con ...c5 y ofrece el cambio del alfil de f4.',
    pgn: `d4 d5 Bf4 Nf6 {Desarrollo natural.} e3 e6 {Abres paso al alfil.} Nf3 c5 {Atacas el centro.} c3 Nc6 {Más presión sobre d4.} Nbd2 Bd6 {Propones cambiar su mejor alfil.}` },
];

function build(raw) {
  const c = new Chess(), moves = [];
  for (const t of raw.pgn.match(/\{[^}]*\}|[^\s{}]+/g)) {
    if (t[0] === '{') moves.at(-1).note = t.slice(1, -1);
    else moves.push(c.move(t));
  }
  return { ...raw, moves };
}
export const LINES = RAW.map(build);
export const byId = Object.fromEntries(LINES.map(l => [l.id, l]));
// Cambia si cambian las líneas, para volver a comparar las partidas
export const BOOK_ID = [...JSON.stringify(RAW)].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 7);

// Posición → jugada recomendada, por color
const BOOK = { w: new Map(), b: new Map() };
export const conflicts = [];
export const bookMove = (color, fen) => BOOK[color].get(epd(fen));
for (const l of LINES) for (const m of l.moves) if (m.color === l.color) {
  const k = epd(m.before), old = BOOK[l.color].get(k);
  if (old && old.san !== m.san) conflicts.push([l.id, old.line, m.san, old.san]);
  if (!old) BOOK[l.color].set(k, { san: m.san, lan: m.lan, line: l.id, note: m.note });
  else if (!old.note && m.note) old.note = m.note;
}
const KNOWN = new Set(LINES.flatMap(l => l.moves.map(m => epd(m.after))));
export const inBook = fen => KNOWN.has(epd(fen));

// Líneas sencillas y útiles para un nivel de 1200-1500, con el motivo
const FIT = {
  'w-ital-bc5': 'Es la base de tu apertura con blancas.', 'w-ital-nf6': 'La otra respuesta habitual. El plan es el mismo.',
  'w-caro': 'Desarrollo fácil y sin teoría larga.', 'w-francesa': 'Posición abierta, sin quedarte encerrado.', 'w-escand': 'Ganas tiempo atacando la dama.',
  'w-philidor': 'Ocupas el centro con jugadas naturales.', 'w-petrov': 'Evita trampas típicas con pocas jugadas.', 'w-sici-d5': 'Esquiva casi toda la teoría de la Siciliana.', 'w-sici-nf6': 'Completa tu sistema contra la Siciliana.',
  'b-ital-d3': 'Es lo más habitual en tu Italiana con negras.', 'b-ital-d4': 'Hay que saber responder a este ataque central.', 'b-gdr': 'Sólida, y vale contra casi todo 1.d4.',
  'b-londres': 'Muy frecuente a tu nivel.', 'b-esp': 'Contra 3.Ab5, con jugadas de desarrollo.', 'b-esc-nc3': 'Igualas rápido contra la Escocesa.', 'b-4c': 'Simétrica y fácil de recordar.',
  'b-gambito-rey': 'Frena un ataque peligroso si no se conoce.', 'b-alfil': 'Construyes un centro fuerte.', 'b-ital-ng5': 'Una sola jugada que gana una pieza.',
};
export function recommend(timesSeen, mastered) {
  const rank = color => LINES.filter(l => l.color === color && FIT[l.id] && !mastered(l))
    .map(l => ({ l, n: timesSeen(l), why: FIT[l.id] })).sort((a, b) => (b.l.core ? 6 : 0) + b.n - (a.l.core ? 6 : 0) - a.n);
  // Tres con blancas y tres con negras como mucho
  return [...rank('w').slice(0, 3), ...rank('b').slice(0, 3)];
}
// Posición que distingue cada línea de las demás del mismo color
for (const l of LINES) {
  const others = new Set(LINES.filter(o => o !== l && o.color === l.color).flatMap(o => o.moves.map(m => epd(m.after))));
  l.sig = epd((l.moves.find(m => !others.has(epd(m.after))) || l.moves.at(-1)).after);
}

// Compara una partida con el repertorio
export function compare(game, pos) {
  const book = BOOK[game.color], keys = new Set(pos.slice(0, 30).map(m => epd(m.after)));
  const reached = LINES.filter(l => l.color === game.color && keys.has(l.sig)).map(l => l.id);
  let known = 0;
  for (let i = 0; i < Math.min(pos.length, 30); i++) {
    const m = pos[i];
    if (m.color !== game.color) continue;
    const b = book.get(epd(m.before));
    if (!b) break;
    if (b.san !== m.san) return { reached, known, dev: { ply: i, fen: m.before, played: m.san, playedLan: m.lan, best: b.san, bestLan: b.lan, note: b.note || '', line: b.line } };
    known++;
  }
  return { reached, known, dev: null };
}
