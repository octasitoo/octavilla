// Estudios de apertura: ideas, variantes, trampas, partidas modelo y bibliografía de cada línea del repertorio.
// vars: { n: título, t: explicación, pgn, s: fuente si la variante sale de ella, trap: trampa o error, warn: el error es tuyo (no se practica) }
// Las variantes sin `s` son teoría general. Todas se han comprobado con Stockfish; si añades alguna, compruébala también.
import { Chess } from '../vendor/chess.js';
import { byId } from './repertoire.js';
import { GAMES } from './model-games.js';
import { MASTERY } from './mastery.js';
import { MASTERY_W } from './mastery-w.js';
import { MASTERY_B } from './mastery-b.js';
import { PLANS, GUIDE_MORE } from './plans.js';
export { GAMES };

const wiki = (title, page, what) => ({ title: `Wikipedia: ${title}`, url: 'https://en.wikipedia.org/wiki/' + page, by: what });
export const SOURCES = {
  lasker: { title: 'Edward Lasker, Chess Strategy', url: 'https://www.gutenberg.org/ebooks/5614', by: 'Traducción de J. du Mont. Dominio público, en Project Gutenberg. Capítulo de aperturas y partidas comentadas.' },
  hastings: { title: 'H. F. Cheshire (ed.), The Hastings Chess Tournament 1895', url: 'https://www.irlchess.com/hastings/hastings1895_allfiles_v1.1/games_hastings1895/g106.htm', by: 'Libro del torneo (1896). Jugadas según la transcripción de IRLchess.' },
  fide: { title: 'FIDE: URSS contra el Resto del Mundo, 1970', url: 'https://old.fide.com/component/content/article/4-tournaments/2842-1333-a-look-back-at-the-1970-ussr-vs-rest-of-the-world.html', by: 'Crónica del encuentro, con la partida completa.' },
  'wiki-giuoco': wiki('Giuoco Piano', 'Giuoco_Piano', 'Artículo en inglés, con bibliografía propia.'),
  'wiki-alapin': wiki('variante Alapin', 'Sicilian_Defence,_Alapin_Variation', 'Artículo en inglés, con bibliografía propia.'),
  'wiki-francesa': wiki('defensa Francesa', 'French_Defence', 'Sección sobre la variante del cambio.'),
  'wiki-petrov': wiki('defensa Petrov', 'Petroff_Defence', 'Línea principal y Gambito Stafford.'),
  'wiki-escocesa': wiki('apertura Escocesa', 'Scotch_Game', 'Variantes Schmidt y Mieses.'),
  'wiki-espanola': wiki('apertura Española', 'Ruy_Lopez', 'Sección sobre la defensa cerrada.'),
  'wiki-cambio': wiki('Española, variante del cambio', 'Ruy_Lopez,_Exchange_Variation', 'Artículo en inglés.'),
  'wiki-4c': wiki('Cuatro caballos', 'Four_Knights_Game', 'Artículo en inglés.'),
  'wiki-evergreen': wiki('la Siempreviva', 'Evergreen_Game', 'Partida completa y su historia.'),
  'wiki-opera': wiki('la partida de la Ópera', 'Opera_Game', 'Partida completa, con notas sobre la Philidor.'),
  'wiki-deepblue': wiki('Deep Blue contra Kasparov, 1996', 'Deep_Blue_versus_Kasparov,_1996,_Game_1', 'Partida completa.'),
};

const I = 'e4 e5 Nf3 Nc6 Bc4 ', IC = I + 'Bc5 c3 Nf6 ', TK = I + 'Nf6 d3 ', AD = 'e4 c5 c3 d5 exd5 Qxd5 d4 ', AN = 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 ',
  FR = 'e4 e6 d4 d5 exd5 exd5 Nf3 ', CK = 'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 ', ES = 'e4 d5 exd5 ', PE = 'e4 e5 Nf3 Nf6 Nxe5 ', PH = 'e4 e5 Nf3 d6 d4 ',
  SP = 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 ', SX = 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 ', SC = 'e4 e5 Nf3 Nc6 d4 exd4 ', FK = 'e4 e5 Nf3 Nc6 Nc3 Nf6 ', KG = 'e4 e5 f4 d5 ', BO = 'e4 e5 Bc4 Nf6 ', QG = 'd4 d5 c4 e6 ', LO = 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 ',
  MO = IC + 'd4 exd4 cxd4 Bb4+ Nc3 Nxe4 O-O Bxc3 ';
const SOUL = ['Winning with the Slow (but Venomous!) Italian', 'Karsten Müller y Georgios Souleidis. New In Chess. Todo un repertorio blanco con c3 y d3.'],
  BOLO = ['Bologan’s Black Weapons in the Open Games', 'Victor Bologan. New In Chess, 2014. Repertorio negro completo contra 1.e4 e5.'];

export const STUDIES = {
  // ---------- BLANCAS ----------
  'w-ital-bc5': {
    own: 'Que d4 llegue bien apoyado. Hasta entonces mejoras piezas: torre en e1, alfil a c2 si lo molestan y caballo de d2 a f1 y g3, mirando a f5.',
    foe: 'Jugar ...d5 en buen momento. Si lo consigue sin problemas, está igualado. Antes de cada jugada, pregúntate si ...d5 le funciona.',
    vars: [
      { n: 'El plan completo tras 9.Cbd2', t: 'Así se colocan las piezas en la práctica. Las negras preparan ...d5 y tú mantienes el centro con De2, sin prisa por cambiar.', pgn: IC + 'd3 d6 O-O O-O Re1 a6 Bb3 Ba7 Nbd2 h6 Nf1 {Primera parada del viaje.} Re8 Ng3 {Desde aquí mira a f5 y protege e4.} Be6 Bc2 {Evitas el cambio y sostienes e4.} d5 Qe2 {Mantienes la tensión: e4 está bien defendido.}' },
      { n: 'Rompen pronto con 5...d5', t: 'Edward Lasker la recomendaba, pero Stockfish encuentra la respuesta: con Db3 atacas d5 y f7 a la vez y quedas claramente mejor.', s: 'lasker', pgn: IC + 'd3 d5 exd5 Nxd5 Qb3 {Doble ataque: caballo de d5 y peón de f7.}' },
      { n: 'Sostienen el centro con 4...De7', t: 'La dama defiende e5 para no tener que cambiar en d4. A cambio estorba a sus piezas. Ocupas el centro y evitas la clavada con h3.', s: 'lasker', pgn: I + 'Bc5 c3 Qe7 d4 Bb6 O-O d6 h3 {Sin ...Ag4 no hay presión sobre d4.} Nf6 Re1 {Centro completo y e4 defendido.}' },
      { n: 'Juegan 4...d6', t: 'No atacan e4, así que puedes jugar d4 de inmediato. Te quedas con un centro ideal de dos peones.', pgn: I + 'Bc5 c3 d6 d4 {Sin ...Cf6, nada te lo impide.} exd4 cxd4 Bb6 Nc3 {Aquí el caballo sí va a c3: defiende e4 y mira a d5.} Nf6 O-O' },
      { n: 'Te clavan con ...Ag4', t: 'No corras a jugar g4, que debilita tu rey. El caballo llega a g3 y molesta al alfil de h5 él solo.', pgn: IC + 'd3 d6 O-O Bg4 h3 Bh5 Re1 O-O Nbd2 a6 Nf1 Ba7 Ng3 {Atacas el alfil con una jugada que ya querías hacer.}' },
      { n: 'El ataque prematuro 5...Cg4', trap: 1, t: 'Van a f2 con dos piezas. Enroca: si toman, entregan alfil y caballo por torre y peón, y en esta fase dos piezas valen más. También es muy buena 6.d4.', pgn: IC + 'd3 Ng4 O-O {f2 queda defendido dos veces.} Nxf2 Rxf2 Bxf2+ Kxf2 {Dos piezas por torre y peón.}' },
    ],
    games: ['griffith', 'mason'],
    read: [SOUL, ['The Modernized Italian Game for White', 'Alexander Kalinin y Nicolai Kalinichenko. Thinkers Publishing, 2021.'], ['My First Chess Opening Repertoire for White', 'Vincent Moret. New In Chess, 2016. Para empezar, con la Italiana.']],
  },
  'w-ital-nf6': {
    own: 'La misma estructura que contra 3...Ac5, para estudiar la mitad. Con el alfil negro en e7 tienes todavía más calma.',
    foe: 'Ganar espacio con ...Ca5, ...b5 y ...c5, o liberarse con ...d5.',
    vars: [
      { n: 'El plan completo tras 11.Cbd2', t: 'El caballo hace el viaje de siempre y h3 evita clavadas. Después llegará d4.', pgn: TK + 'Be7 O-O O-O Re1 d6 c3 Na5 Bb5 a6 Ba4 b5 Bc2 c5 Nbd2 Re8 Nf1 h6 Ng3 Bf8 h3' },
      { n: 'Vuelven a 4...Ac5', t: 'Has llegado a tu otra línea por otro camino. No hay nada nuevo que aprender.', s: 'wiki-giuoco', pgn: TK + 'Bc5 c3 d6 O-O O-O Re1' },
      { n: 'Evitan Cg5 con 4...h6', t: 'Gastan un tiempo, y tú lo usas para conseguir d4 antes.', pgn: TK + 'h6 O-O d6 c3 g6 d4 {La ruptura, sin esperar más.} Qe7 Re1 Bg7 Nbd2' },
      { n: '...d5 y defensa con ...f6', t: 'El peón de e5 quedaba atacado. Defenderlo con ...f6 debilita la diagonal de tu alfil, así que abres el centro.', pgn: TK + 'd5 exd5 Nxd5 O-O Be7 Re1 {Atacas e5.} f6 d4 {Abres líneas contra un rey sin enrocar.}' },
      { n: '...d5 sin defender e5', trap: 1, t: 'Si enrocan sin proteger e5, el peón se gana limpiamente. Después desarrolla y devuelve la torre a un sitio seguro.', pgn: TK + 'Be7 O-O d5 exd5 Nxd5 Re1 O-O Nxe5 Nxe5 Rxe5 {Un peón de más.} c6 Nd2' },
    ],
    games: ['salwe', 'griffith'],
    read: [SOUL, ['The Two Knights Defence', 'Jan Pinski. Everyman Chess, 2004.']],
  },
  'w-sici-d5': {
    own: 'Un peón en d4, casillas e5 y c5 para tus caballos y la ruptura d5 cuando las piezas estén listas.',
    foe: 'Bloquear d5, cambiar piezas y llegar a un final donde d4 sea débil. Por eso no te conviene cambiar sin motivo.',
    vars: [
      { n: 'El plan con el peón aislado', t: 'Batería de dama y alfil contra h7. Obligas a debilitar el enroque y mantienes las piezas en el tablero.', pgn: AD + 'Nf6 Nf3 e6 Bd3 Nc6 O-O cxd4 cxd4 Be7 Nc3 Qd6 a3 {Quitas b4 al caballo.} O-O Bc2 b6 Qd3 {Apuntas a h7.}' },
      { n: 'La clavada 5...Ag4', t: 'La alternativa principal. Rompes la clavada con Ae2 y h3, y con Db3 presionas b7, que el alfil ha dejado solo.', s: 'wiki-deepblue', pgn: AD + 'Nf6 Nf3 Bg4 Be2 e6 h3 Bh5 O-O Nc6 Be3 cxd4 cxd4 Be7 Nc3 Qd6 Qb3 {Atacas b7.}' },
      { n: 'Juegan 2...e6', t: 'Parecida a tu Francesa del cambio. Aíslas su peón de d5 y desarrollas contra él.', s: 'wiki-alapin', pgn: 'e4 c5 c3 e6 d4 d5 exd5 exd5 Nf3 Nc6 Bb5 Bd6 O-O Nge7 dxc5 {Ahora el peón aislado lo tienen ellas.} Bxc5 Nbd2 {Va a b3, para controlar d4.}' },
      { n: 'Juegan 2...d6', t: 'Te dejan montar el centro entero. Ad3 protege e4 y todo sigue con jugadas naturales.', s: 'wiki-alapin', pgn: 'e4 c5 c3 d6 d4 Nf6 Bd3 cxd4 cxd4 g6 Nf3 Bg7 O-O O-O h3' },
      { n: 'Juegan 2...e5', t: 'Frena d4, pero deja un agujero en d5. Juega como en la Italiana.', s: 'wiki-alapin', pgn: 'e4 c5 c3 e5 Nf3 Nc6 Bc4 {Apunta a d5 y f7.} Nf6 d3 Be7 O-O O-O Re1' },
      { n: 'Ganan un peón que no deben', trap: 1, t: 'Si cambian pronto en d4 y luego toman ese peón, tu caballo salta a b5 con amenaza en c7.', pgn: AD + 'cxd4 cxd4 Nc6 Nf3 Bg4 Nc3 {No defiendes d4: desarrollas atacando la dama.} Bxf3 gxf3 Qxd4 Qxd4 Nxd4 Nb5 {Atacas d4 y c7 a la vez.}' },
    ],
    games: ['deepblue', 'nimzowitsch'],
    read: [['The Complete c3 Sicilian', 'Evgeny Sveshnikov. New In Chess, 2010. Del mayor especialista en esta línea.'], ['Starting Out: The c3 Sicilian', 'John Emms. Everyman Chess, 2008. Más sencillo.']],
  },
  'w-sici-nf6': {
    own: 'El peón de e5 quita f6 al caballo negro. Desarrollas rápido, aun a costa de dejar el peón de d4 un rato.',
    foe: 'Atacar e5 con ...d6 o ...d5 antes de que termines el desarrollo.',
    vars: [
      { n: 'La línea principal 7...d5', t: 'Las negras devuelven el centro. Si cambias en d6 recuperas el peón y la posición queda igualada, pero cómoda para ti.', pgn: AN + 'Nc6 Bc4 Nb6 Bb3 d5 exd6 Qxd6 O-O {Primero el rey: el peón de d4 no se escapa.} Be6 Bxe6 Qxe6 Nxd4 {Recuperas el peón.} Nxd4 Qxd4 Rd8 Qb4' },
      { n: 'Desarrollan con 7...g6', t: 'Es lenta. Saltas a g5 y f7 se queda sin buenas defensas.', pgn: AN + 'Nc6 Bc4 Nb6 Bb3 g6 Ng5 {Amenaza directa sobre f7.} d5 exd6 e6 Qf3 {Insistes en f7.}' },
      { n: 'Juegan 5...e6', t: 'Una estructura sólida. Recuperas el peón, desarrollas y mantienes el espacio.', pgn: AN + 'e6 cxd4 d6 Bc4 Nc6 O-O Be7 Qe2 {Apoyas e5.} O-O Nc3' },
      { n: 'El peón de c3 envenenado', trap: 1, t: 'Al tomar en c3 abren la columna d y tu dama ve el caballo de d5. Ganas una pieza.', pgn: AN + 'dxc3 Qxd5 {Caballo gratis.} cxb2 Bxb2' },
    ],
    games: ['alapin'],
    read: [['The Complete c3 Sicilian', 'Evgeny Sveshnikov. New In Chess, 2010.'], ['Chess Explained: The c3 Sicilian', 'Sam Collins. Gambit, 2007.']],
  },
  'w-francesa': {
    own: 'Desarrollo rápido y piezas activas. Si quieres más juego, c4 presiona d5 a cambio de un posible peón aislado.',
    foe: 'Igualar copiando, o romper la simetría con ...c5.',
    vars: [
      { n: 'Devuelven la clavada con 7...Ag4', t: 'La posición de Capablanca y Maróczy. Refuerza d4, pon la dama en c2 y lucha por la columna e.', s: 'wiki-francesa', pgn: FR + 'Nf6 Bd3 Bd6 O-O O-O Bg5 Bg4 Nbd2 Nbd7 c3 c6 Qc2 Qc7 Rfe1' },
      { n: 'Desarrollan con 4...Cc6', t: 'Clava el caballo con Ab5 y enroca. Tu juego está en e5 y en la columna e.', pgn: FR + 'Nc6 Bb5 Bd6 O-O Nge7 Re1 O-O c3' },
      { n: 'La clavada temprana 4...Ag4', t: 'Un jaque en e2 les complica el desarrollo. Con enroques largos, tus peones de rey avanzan ganando tiempos.', pgn: FR + 'Bg4 h3 Bh5 Qe2+ {Tapan con la dama y se encierran.} Qe7 Be3 Nc6 Nc3 {Atacas d5.} O-O-O g4 Bg6 O-O-O' },
      { n: 'Rompen con 4...c5', t: 'El jaque en b5 aprovecha que aún no han enrocado. Después cambia en c5 y presiona el peón aislado de d5.', pgn: FR + 'c5 Bb5+ Nc6 O-O Nf6 Re1+ Be7 dxc5' },
    ],
    games: ['maroczy', 'korchnoi'],
    read: [['Play the French', 'John Watson. Everyman Chess, 4.ª ed., 2012. Desde el lado negro: útil para entender sus planes.'], ['How to Beat the French Defence', 'Andreas Tzermiadianos. Everyman Chess, 2008. Otra línea (3.Cd2), para más adelante.']],
  },
  'w-caro': {
    own: 'Caballo a e5, dama y alfil contra h7, y avance f4-f5 cuando esté todo listo. Es el plan de Fischer.',
    foe: 'El ataque de minorías: ...b5 y ...b4 para debilitar c3. Con a4 lo frenas.',
    vars: [
      { n: 'La respuesta 7...Ca5 (Fischer)', t: 'Atacan tu dama. El jaque obliga al alfil a volver a d7, donde estorba, y la dama se coloca en c2 mirando a h7.', s: 'fide', pgn: CK + 'Nf6 Bf4 Bg4 Qb3 Na5 Qa4+ {Un tiempo ganado.} Bd7 Qc2 e6 Nf3 Qb6 a4 {Frenas ...Ab5.}' },
      { n: 'Defienden con 7...Dd7', t: 'Desarrolla y no tomes en b7: ese peón te haría perder tiempos. Lleva las torres al centro.', pgn: CK + 'Nf6 Bf4 Bg4 Qb3 Qd7 Nd2 e6 Ngf3 Bxf3 Nxf3 Bd6 Bxd6 Qxd6 O-O {Antes el rey que el peón de b7.} O-O Rae1 {Control de e5.}' },
      { n: 'Desarrollan con 6...g6', t: 'Quieren cambiar alfiles con ...Af5. Juega natural y quita g4 con h3.', pgn: CK + 'Nf6 Bf4 g6 Nf3 Bg7 O-O O-O h3' },
      { n: 'Evitan Af4 con 5...Dc7', t: 'La dama controla f4, pero el alfil llega igualmente un poco después, y ganando un tiempo.', pgn: CK + 'Qc7 Ne2 {Prepara Af4.} Bg4 f3 Bd7 Bf4 {Atacas la dama.}' },
    ],
    games: ['fischer'],
    read: [['Starting Out: The Caro-Kann', 'Joe Gallagher. Everyman Chess, 2002.'], ['First Steps: The Caro-Kann Defence', 'Andrew Martin. Everyman Chess, 2018. Explica los planes desde cero.']],
  },
  'w-escand': {
    own: 'Aprovechar cada tiempo que pierde la dama. d4 cuanto antes, alfil en c4 y amenaza de Ad2 con descubiertas.',
    foe: 'Una estructura sólida con ...c6 y ...e6 y el alfil de c8 fuera. Si se la dejas gratis, iguala.',
    vars: [
      { n: 'La continuación 7...c6', t: 'La dama ya tiene retirada en d8 o c7. De2 y enroque largo dan un juego agresivo y sencillo.', s: 'lasker', pgn: ES + 'Qxd5 Nc3 Qa5 d4 Nf6 Nf3 Bf5 Bc4 e6 Bd2 c6 Qe2 Bb4 O-O-O Nbd7 a3' },
      { n: 'La clavada 5...Ag4', t: 'Aquí sí avanzas los peones: ganas tiempos contra el alfil y tu caballo se planta en e5.', pgn: ES + 'Qxd5 Nc3 Qa5 d4 Nf6 Nf3 Bg4 h3 Bh5 g4 Bg6 Ne5 {Puesto dominante.} e6 h4 {Amenaza de encerrar al alfil.}' },
      { n: 'La dama a d6', t: 'Prepara Af4 con g3 para molestar a la dama. Si enrocan largo, abre el centro con d5.', pgn: ES + 'Qxd5 Nc3 Qd6 d4 Nf6 Nf3 a6 g3 {Prepara Af4 contra la dama.} Bg4 Bg2 Nc6 O-O O-O-O d5 {Abres la posición contra su rey.}' },
      { n: 'La dama vuelve a d8', t: 'Has ganado dos jugadas de desarrollo. Úsalas con calma: pareja de alfiles y más espacio.', pgn: ES + 'Qxd5 Nc3 Qd8 d4 Nf6 Nf3 Bg4 h3 Bxf3 Qxf3 c6 Be3 e6 Bd3' },
      { n: 'Juegan 2...Cf6', t: 'No defiendas el peón de d5. Ocupa el centro y echa al caballo con c4.', pgn: ES + 'Nf6 d4 Nxd5 Nf3 g6 c4 Nb6 Nc3 Bg7 h3 {Sin ...Ag4, tu centro es firme.} O-O Be3' },
      { n: 'El jaque en e5', trap: 1, t: 'Parece molesto y solo pierde tiempo. Tapas con el alfil y sacas las piezas atacando a la dama.', pgn: ES + 'Qxd5 Nc3 Qe5+ Be2 c6 Nf3 {Otro tiempo.} Qc7 d4 Bf5 O-O {Mucha ventaja de desarrollo.}' },
    ],
    games: ['barasz'],
    read: [['Starting Out: The Scandinavian', 'Jovanka Houska. Everyman Chess, 2009.'], ['The Scandinavian: Move by Move', 'Cyrus Lakdawala. Everyman Chess, 2013.']],
  },
  'w-petrov': {
    own: 'Echar al caballo de e4 con c4 y Te1, y aprovechar el desarrollo mientras se mueve.',
    foe: 'Mantener el caballo en e4 con ...d5 y ...f5, o cambiar piezas hasta igualar.',
    vars: [
      { n: 'La línea principal 6...Ae7', t: 'c4 ataca el apoyo del caballo. Cuando atacan tu alfil, se retira a e2 y sigues con ventaja de espacio.', s: 'wiki-petrov', pgn: PE + 'd6 Nf3 Nxe4 d4 d5 Bd3 Be7 O-O Nc6 c4 {Atacas d5, que sostiene el caballo.} Nb4 Be2 O-O Nc3' },
      { n: 'Más activa: 6...Ad6', t: 'El mismo plan: enroque, c4 y Cc3.', s: 'wiki-petrov', pgn: PE + 'd6 Nf3 Nxe4 d4 d5 Bd3 Bd6 O-O O-O c4 c6 Nc3' },
      { n: 'La trampa de la dama', trap: 1, t: 'Si toman en e4 enseguida, De2. Y si retiran el caballo, un jaque a la descubierta gana la dama.', s: 'wiki-petrov', pgn: PE + 'Nxe4 Qe2 {Atacas el caballo de e4.} Nf6 Nc6+ {Jaque de la dama y ataque del caballo a la dama negra.} Be7 Nxd8' },
      { n: 'Si defienden bien con 4...De7', trap: 1, t: 'Entonces te quedas con un peón de más, y basta con desarrollar.', pgn: PE + 'Nxe4 Qe2 Qe7 Qxe4 d6 d4 dxe5 dxe5 Nc6 Bb5' },
      { n: 'El Gambito Stafford, bien jugado', trap: 1, t: 'Muy frecuente en internet. Está lleno de trampas, pero no es correcto: con Ae2, c3 y d4 quedas mucho mejor.', s: 'wiki-petrov', pgn: PE + 'Nc6 Nxc6 dxc6 d3 Bc5 Be2 {Quita g4 y prepara el enroque.} h5 c3 Ng4 d4 {Cierras el paso al alfil.}' },
      { n: 'Stafford: el error que buscan', trap: 1, warn: 1, t: 'Clavar con Ag5 parece natural y pierde. Las negras entregan la dama y dan mate.', pgn: PE + 'Nc6 Nxc6 dxc6 d3 Bc5 Bg5 {El error.} Nxe4 {La clavada no existe.} Bxd8 Bxf2+ Ke2 Bg4#' },
    ],
    games: [],
    read: [['Petroff Defence', 'Alexander Raetsky y Maxim Chetverik. Everyman Chess, 2005.'], ['Beating the Petroff', 'Vassilios Kotronias y Andreas Tzermiadianos. Batsford, 2005. Desde el lado blanco.']],
  },
  'w-philidor': {
    own: 'Más espacio y desarrollo fácil. Los puntos f7 y d5 son tus objetivos.',
    foe: 'Aguantar con una posición sólida y buscar ...d5 o ...c5 más adelante.',
    vars: [
      { n: 'El truco del tenedor 7...Cxe4', t: 'Recuperan la pieza con ...d5. No te asustes: queda una posición abierta y algo mejor para ti.', pgn: PH + 'exd4 Nxd4 Nf6 Nc3 Be7 Bc4 O-O O-O Nxe4 Nxe4 d5 Bd3 dxe4 Bxe4' },
      { n: 'La defensa 3...Cf6 y 4...Cbd7', t: 'Mantienen el peón en e5. Enroca, Te1 y espera el momento de abrir el juego.', pgn: PH + 'Nf6 Nc3 Nbd7 Bc4 Be7 O-O O-O Re1' },
      { n: '3...Ag4, como en la Ópera', trap: 1, t: 'Pierden el alfil por el caballo y tiempo. Db3 ataca f7 y b7 a la vez.', s: 'wiki-opera', pgn: PH + 'Bg4 dxe5 {Amenazas ganar un peón.} Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3' },
      { n: '3...Cd7 y el golpe 7.Cg5', trap: 1, t: 'La casilla f7 cede. Tras cambiar en g5, la dama en h5 ataca g5 y f7.', s: 'wiki-opera', pgn: PH + 'Nd7 Bc4 c6 O-O Be7 dxe5 dxe5 Ng5 {Doble ataque a f7.} Bxg5 Qh5' },
      { n: '3...Cd7 y 4...Ae7: gana Dd5', trap: 1, t: 'Si toman en e5 con el peón, la dama llega a d5 y no hay buena defensa de f7.', pgn: PH + 'Nd7 Bc4 Be7 dxe5 dxe5 Qd5' },
    ],
    games: ['opera'],
    read: [['The Philidor Files', 'Christian Bauer. Everyman Chess, 2006.'], ['The Modern Philidor Defence', 'Vladimir Barsky. Chess Stars, 2010.']],
  },

  // ---------- NEGRAS ----------
  'b-ital-d3': {
    own: 'La ruptura ...d5. La preparas con ...h6, ...Te8 y ...Ae6, y la haces cuando el peón de e5 esté bien defendido.',
    foe: 'Llevar un caballo a f5 y jugar d4. Vigila f5 con el alfil de c8 y no lo cambies sin motivo.',
    vars: [
      { n: 'El plan completo con ...d5', t: 'Cada jugada prepara la siguiente. Cuando llega ...d5, tus piezas están mejor que las suyas o igual.', pgn: IC + 'd3 d6 O-O O-O Re1 a6 Bb3 Ba7 h3 h6 {Quitas g5 a sus piezas.} Nbd2 Re8 {Refuerzas e5.} Nf1 Be6 Bc2 d5 {La ruptura, en su momento.}' },
      { n: 'Cambiar los alfiles', t: 'Un plan más sencillo: con ...Ae6 ofreces el cambio de su mejor alfil.', pgn: IC + 'd3 d6 O-O O-O Re1 a6 Bb3 Ba7 Nbd2 Be6 Nf1 Bxb3 Qxb3 Qd7' },
      { n: 'La clavada temprana 6.Ag5', t: 'Como aún no has enrocado, puedes echar al alfil con ...h6 y ...g5. Si ya hubieras enrocado, sería peligroso.', pgn: IC + 'd3 d6 Bg5 h6 Bh4 g5 {Solo porque tu rey sigue en e8.} Bg3 a6 {Casilla para el alfil.}' },
      { n: 'Con 5.Cc3 y Ag5', t: 'Muy popular entre aficionados. El caballo a a5 cambia su alfil de c4 y se acaban los problemas.', pgn: I + 'Bc5 d3 Nf6 Nc3 d6 Bg5 h6 Bh4 Na5 {Vas a por el alfil de c4.}' },
      { n: 'Ofrecen cambio con 5.Ae3', t: 'No tomes en e3: les abrirías la columna f. Retírate a b6 y, si cambian ellos, la columna a es tuya.', s: 'lasker', pgn: I + 'Bc5 d3 Nf6 Be3 Bb6' },
      { n: 'Expansión con 6.b4', t: 'Quieren ganar espacio y molestar al alfil. ...a6 le asegura la casilla a7.', pgn: IC + 'd3 d6 b4 Bb6 a4 a6' },
      { n: 'El avance a4', t: 'Es muy habitual hoy. Respondes igual: ...a6 y ...Aa7.', pgn: IC + 'd3 d6 O-O O-O a4 a6 Re1 Ba7 h3 h6' },
    ],
    games: ['mason', 'griffith'],
    read: [BOLO, SOUL],
  },
  'b-ital-d4': {
    own: 'Romper con ...d5 en cuanto se pueda. Después, caballo en d5 y presión sobre el peón aislado de d4.',
    foe: 'Ocupar el centro y atacar antes de que enroques. Si le quitas el centro, se queda sin juego.',
    vars: [
      { n: 'El plan contra el peón aislado', t: 'Así jugó Capablanca: refuerza d5, enroca y ataca d4 con todas las piezas.', s: 'lasker', pgn: IC + 'd4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2 d5 exd5 Nxd5 Qb3 Nce7 {Refuerzas d5.} O-O O-O Rfe1 c6 {El caballo ya no se mueve de ahí.} a4 Qb6' },
      { n: 'El avance 6.e5', t: 'La respuesta es siempre ...d5: atacas el alfil en lugar de mover el caballo.', pgn: IC + 'd4 exd4 e5 d5 {La jugada que hay que recordar.} Bb5 Ne4 cxd4 Bb6' },
      { n: 'El enroque 6.O-O', t: 'Entregan e4 por desarrollo. Lo tomas y devuelves con ...d5, que ataca el alfil.', pgn: IC + 'd4 exd4 O-O Nxe4 cxd4 d5 {Otra vez ...d5.} dxc5 dxc4 {Material igualado y buena posición.}' },
      { n: 'Tapan con 7.Cbd2', t: 'El mismo golpe funciona aquí.', pgn: IC + 'd4 exd4 cxd4 Bb4+ Nbd2 d5 exd5 Nxd5 O-O O-O' },
      { n: 'Mueven el rey: 7.Rf1', t: 'Quieren atrapar tu alfil con d5 y Da4. No les des tiempo: rompe el centro.', pgn: IC + 'd4 exd4 cxd4 Bb4+ Kf1 d5 exd5 Nxd5' },
      { n: 'Recapturan con la dama', t: 'Entonces e4 se queda sin defensa y lo tomas. Apóyalo enseguida con ...d5 y enroca pronto: la columna e está abierta.', pgn: IC + 'd4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Qxd2 Nxe4 {El peón ya no tenía defensa.} Qe2 d5 {Defiendes el caballo atacando el alfil.}' },
      { n: 'No tomar en d4', trap: 1, warn: 1, t: 'Retirar el alfil a b6 sin cambiar en d4 pierde: la dama en d5 ataca f7 y el caballo.', pgn: IC + 'd4 Bb6 {El error: había que tomar en d4.} dxe5 Nxe4 Qd5 {Amenaza mate en f7 y el caballo de e4.}' },
    ],
    games: ['tarrasch', 'steinitz'],
    read: [BOLO, ['Italian Game and Evans Gambit', 'Jan Pinski. Everyman Chess, 2005.']],
  },
  'b-ital-moller': {
    own: 'Aguantar unas jugadas precisas. Si sales del ataque, tienes material de más o tablas seguras.',
    foe: 'Llegar al rey antes de que te organices, con sacrificios en h7 o la torre por la columna h.',
    vars: [
      { n: 'La línea principal y el sacrificio en h7', t: 'Enroca aunque puedan sacrificar en h7. Según Lasker, las blancas logran como mucho jaque continuo, y Stockfish prefiere a las negras. ...h6 en vez de enrocar es peor.', s: 'lasker', pgn: MO + 'd5 Bf6 Re1 Ne7 Rxe4 d6 Bg5 Bxg5 Nxg5 O-O {Lo correcto, aunque dé miedo.} Nxh7 Kxh7 Qh5+ Kg8 Rh4 f5 {Abres una salida al rey.}' },
      { n: 'Si recapturan en c3 enseguida', t: 'Sin d5 no hay ataque. Tu propio ...d5 te deja con un peón de más.', pgn: MO + 'bxc3 d5' },
      { n: 'El ataque de peones 12.g4', t: 'Es agresivo y debilita su rey. El alfil encuentra una gran casilla en e5.', pgn: MO + 'd5 Bf6 Re1 Ne7 Rxe4 d6 g4 O-O g5 Be5' },
    ],
    games: ['steinitz'],
    read: [['Italian Game and Evans Gambit', 'Jan Pinski. Everyman Chess, 2005.'], BOLO],
  },
  'b-ital-ng5': {
    own: 'Tomar lo que te regalan y terminar el desarrollo sin complicarte.',
    foe: 'Sorprenderte. Son ataques que solo funcionan si te pones nervioso.',
    vars: [
      { n: 'Siguen con 5.d4', t: 'Atacan tu dama con el alfil de c1. Tómate también g2, con ataque a la torre.', trap: 1, pgn: I + 'Bc5 Ng5 Qxg5 d4 Qxg2 {Tu dama sale del ataque y amenaza la torre.} Rf1 Nxd4 {Ya tienes una pieza y dos peones.}' },
      { n: 'El sacrificio 4.Axf7+', t: 'No es correcto. Toma las dos piezas, devuelve el alfil y ofrece cambiar damas.', trap: 1, s: 'wiki-giuoco', pgn: I + 'Bc5 Bxf7+ Kxf7 Nxe5+ Nxe5 d4 {Recuperan una pieza.} Bxd4 Qxd4 Qf6 {Defiendes el caballo y buscas el cambio de damas.}' },
    ],
    games: ['salwe'],
    read: [BOLO],
  },
  'b-evans': {
    own: 'Aceptar el peón y devolverlo a tiempo. ...d6, ...Ab6 y ...Ca5 contra su alfil de c4.',
    foe: 'Líneas abiertas y tu rey en el centro. Por eso ...d6 es más segura que tomar todo.',
    vars: [
      { n: 'Devolver el peón con ...Ab6', t: 'Dejas que tomen en d6 y ganas la pareja de alfiles. El ataque blanco desaparece.', pgn: I + 'Bc5 b4 Bxb4 c3 Ba5 d4 d6 Qb3 Qd7 dxe5 Bb6 {No tomes: así evitas problemas.} exd6 Na5 Qb4 Nxc4 {Eliminas el alfil peligroso.} Qxc4 Qxd6' },
      { n: 'La defensa de Lasker', t: 'Contra el enroque, ...d6 y ...Ab6. Si cambian damas, el gambito se queda sin veneno.', pgn: I + 'Bc5 b4 Bxb4 c3 Ba5 O-O d6 d4 Bb6 {Refuerzas d4 y proteges el rey.} dxe5 dxe5 Qxd8+ Nxd8 Nxe5 Be6 {Final cómodo y sin riesgos.}' },
    ],
    games: ['siempreviva'],
    read: [['Play the Evans Gambit', 'Tim Harding y Bernard Cafferty. Cadogan, 1997.'], ['Italian Game and Evans Gambit', 'Jan Pinski. Everyman Chess, 2005.']],
  },
  'b-esp': {
    own: 'Espacio en el flanco de dama con ...Ca5 y ...c5, y la dama en c7 sosteniendo e5. El alfil de c8 vigila f5.',
    foe: 'Centro con c3 y d4, y el caballo de b1 a f1, g3 y f5 para atacar a tu rey.',
    vars: [
      { n: 'La línea clásica 9.h3', t: 'La posición más jugada de la Española. ...Ca5 echa al alfil, ...c5 gana espacio y ...Dc7 defiende e5.', s: 'wiki-espanola', pgn: SP + 'Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5 d4 Qc7 Nbd2 cxd4 cxd4 Nc6 {Vuelve a presionar d4.}' },
      { n: 'La tranquila 9.d3', t: 'El mismo plan. Lo importante: no muevas el alfil de c8 a b7, porque f5 quedaría sin vigilancia.', s: 'lasker', pgn: SP + 'Re1 b5 Bb3 d6 c3 O-O d3 Na5 Bc2 c5 Nbd2 Nc6 Nf1 Re8' },
      { n: 'Defienden con 6.d3', t: 'Acaba en la misma estructura con otro orden de jugadas.', s: 'wiki-espanola', pgn: SP + 'd3 b5 Bb3 d6 c3 O-O Re1 Na5 Bc2 c5' },
      { n: 'Cambian tarde: 6.Axc6', t: 'Han perdido un tiempo con el alfil. El caballo a d7 defiende e5 y libera f6 para el peón.', pgn: SP + 'Bxc6 dxc6 d3 Nd7' },
      { n: 'El Arca de Noé', trap: 1, t: 'Si juegan d4 sin preparar c3 y recuperan con la dama, tus peones encierran al alfil de b3.', s: 'lasker', pgn: SP + 'Re1 b5 Bb3 d6 d4 Nxd4 Nxd4 exd4 Qxd4 {El error.} c5 {Tiempo contra la dama.} Qd1 c4 {El alfil no tiene salida.}' },
    ],
    games: ['rubinstein', 'schlechter'],
    read: [BOLO, ['Easy Guide to the Ruy Lopez', 'John Emms. Everyman Chess, 1999.']],
  },
  'b-esp-cambio': {
    own: 'Dos alfiles y desarrollo rápido. Cambia damas si quieres, pero mantén las piezas activas y enroca largo.',
    foe: 'Llegar a un final de peones: allí tiene cuatro contra tres sanos en el flanco de rey.',
    vars: [
      { n: 'La buena: 5.O-O', t: 'Ahora sí amenazan e5, porque la columna e estaría abierta. ...f6 defiende y prepara el juego de los alfiles.', s: 'wiki-cambio', pgn: SX + 'O-O f6 {Defensa sólida de e5.} d4 exd4 Nxd4 c5 {Echas al caballo del centro.} Nb3 Qxd1 Rxd1 Bg4 f3 Be6' },
      { n: 'Cambio de damas con 5.d4', t: 'Enroca largo: tu rey protege c7 y tus alfiles juegan. No te quedes pasivo, como le pasó a Capablanca.', s: 'lasker', pgn: SX + 'd4 exd4 Qxd4 Qxd4 Nxd4 Bd7 {Camino del enroque largo.} Be3 O-O-O' },
      { n: 'La tranquila 5.d3', t: 'Desarrolla con naturalidad. ...Ce7 y luego ...f6 o ...Cg6.', pgn: SX + 'd3 Bd6 O-O Ne7' },
      { n: 'Tras recuperar el peón', t: 'El cambio de damas te favorece: rey blanco en el centro y dos alfiles.', pgn: SX + 'Nxe5 Qd4 Nf3 Qxe4+ Qe2 Qxe2+ Kxe2 Bf5' },
      { n: 'Cuándo no puedes recuperar en e4', trap: 1, warn: 1, t: 'Si ya han enrocado, tomar en e4 pierde la dama, porque la torre llega a e1. Por eso contra 5.O-O hay que defender e5.', s: 'wiki-cambio', pgn: SX + 'O-O h6 {Descuida e5.} Nxe5 Qd4 Nf3 Qxe4 Re1 {La dama está clavada contra el rey.}' },
    ],
    games: ['lasker'],
    read: [BOLO, ['Caruana’s Ruy Lopez', 'Fabiano Caruana. New In Chess, 2021. Desde el lado blanco y avanzado.']],
  },
  'b-esc-nxc6': {
    own: 'Atacar e5 y c4 con piezas. Tu estructura está rota, pero tus piezas son más activas.',
    foe: 'Usar el peón de e5 para quitarte espacio y castigar los peones doblados.',
    vars: [
      { n: 'La línea Mieses hasta el enroque', t: 'El alfil va a g7 para atacar e5. Tu rey estará seguro y su peón, no.', s: 'wiki-escocesa', pgn: SC + 'Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4 Ba6 b3 g6 g3 Bg7 {Apuntas a e5.} Bb2 O-O' },
      { n: 'La antigua 6.Ad3', t: 'Contestas ...d5. Si avanzan e5, el caballo va a g4 y tus piezas miran a f2.', s: 'wiki-escocesa', pgn: SC + 'Nxd4 Nf6 Nxc6 bxc6 Bd3 d5 e5 Ng4 O-O Bc5' },
      { n: '6.Ad3 con cambio en d5', t: 'La posición queda igualada y muy fácil de jugar.', s: 'wiki-escocesa', pgn: SC + 'Nxd4 Nf6 Nxc6 bxc6 Bd3 d5 exd5 cxd5 O-O Be7' },
      { n: 'Sin echarte: 8.Cd2', t: 'La torre a b8 aprovecha la columna abierta y molesta el desarrollo del alfil de c1.', pgn: SC + 'Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 Nd2 Rb8' },
    ],
    games: ['blackburne'],
    read: [['The Scotch Game', 'Yelena Dembo y Richard Palliser. Everyman Chess, 2011.'], BOLO],
  },
  'b-esc-nc3': {
    own: 'Llegar a ...d5 y a un centro sano. Contra los gambitos, la respuesta también es ...d5.',
    foe: 'Clavar tu caballo con Ag5 y presionar c6 y d5.',
    vars: [
      { n: 'La continuación principal', t: '...c6 refuerza d5 y ...Ae7 deshace la clavada. Posición igualada.', s: 'wiki-escocesa', pgn: SC + 'Nxd4 Nf6 Nc3 Bb4 Nxc6 bxc6 Bd3 d5 exd5 cxd5 O-O O-O Bg5 c6 {Sostienes d5.} Qf3 Be7 {Fuera la clavada.}' },
      { n: 'Gambito Escocés con 5.e5', t: 'Se juega mucho a tu nivel. ...d5 ataca el alfil y tu caballo se instala en e4.', pgn: SC + 'Bc4 Nf6 e5 d5 {No muevas el caballo: ataca.} Bb5 Ne4 Nxd4 Bd7 Bxc6 bxc6 O-O Bc5' },
      { n: 'Gambito Escocés con 5.O-O', t: 'Toma en e4 sin miedo: ...d5 y la dama a a5 devuelven el material en buenas condiciones.', pgn: SC + 'Bc4 Nf6 O-O Nxe4 Re1 d5 Bxd5 Qxd5 Nc3 {La torre clava el caballo de e4.} Qa5 Nxe4 Be6' },
      { n: 'El ataque 5.Cg5', trap: 1, t: 'Peor que en la Italiana, porque tienes el centro abierto. ...d5 y jaque en e7.', pgn: SC + 'Bc4 Nf6 Ng5 d5 exd5 Qe7+ {Deshaces su ataque.}' },
      { n: 'Gambito Göring: 4.c3', t: 'No hace falta aceptarlo. Con ...d5 igualas y ...Dc4 impide enrocar.', s: 'wiki-escocesa', pgn: SC + 'c3 d5 exd5 Qxd5 cxd4 Bg4 Be2 Bb4+ Nc3 Bxf3 Bxf3 Qc4 {Controlas f1: no pueden enrocar corto.}' },
    ],
    games: ['blackburne'],
    read: [['Starting Out: The Scotch Game', 'John Emms. Everyman Chess, 2005.'], BOLO],
  },
  'b-4c': {
    own: 'Cambiar en c3 cuando haya clavada y llevar el caballo de c6 a e6 para molestar al alfil de g5.',
    foe: 'Aprovechar la clavada de f6 con Cd5. Por eso no hay que copiar demasiado tiempo.',
    vars: [
      { n: 'La maniobra contra Ag5', t: 'Cambias en c3 antes de que salte a d5. Dama a e7 y caballo a e6.', s: 'wiki-4c', pgn: FK + 'Bb5 Bb4 O-O O-O d3 d6 Bg5 Bxc3 {Antes de que llegue Cd5.} bxc3 Qe7 Re1 Nd8 {Rumbo a e6.} d4 Ne6' },
      { n: 'El tenedor contra 4.Ac4', trap: 1, t: 'Con el caballo en c3, el alfil en c4 permite tomar en e4 y recuperar la pieza con ...d5.', s: 'wiki-giuoco', pgn: FK + 'Bc4 Nxe4 {El truco.} Nxe4 d5 {Tenedor a alfil y caballo.} Bd3 dxe4 Bxe4 Bd6' },
      { n: 'Si responden 5.Axf7+', trap: 1, t: 'No arregla nada: pierdes el enroque, pero el centro entero es tuyo.', s: 'wiki-giuoco', pgn: FK + 'Bc4 Nxe4 Bxf7+ Kxf7 Nxe4 d5' },
      { n: 'La Escocesa de cuatro caballos', t: 'Has llegado a tu línea de la Escocesa con 5.Cc3.', s: 'wiki-4c', pgn: FK + 'd4 exd4 Nxd4 Bb4 Nxc6 bxc6 Bd3 d5' },
      { n: 'El Gambito Halloween', trap: 1, t: 'Entregan un caballo por el centro. Retrocede sin miedo y devuelve golpe con ...d5.', s: 'wiki-4c', pgn: FK + 'Nxe5 Nxe5 d4 Ng6 e5 Ng8 Bc4 d5 {Frenas la avalancha.}' },
    ],
    games: ['janowski'],
    read: [['The Four Knights Game', 'Andrey Obodchuk. New In Chess, 2011.'], BOLO],
  },
  'b-gambito-rey': {
    own: 'Desarrollo y líneas abiertas contra su rey. El peón de f4 es un extra, no el objetivo.',
    foe: 'Recuperar f4 y atacar por la columna f.',
    vars: [
      { n: 'El jaque 5.Ab5+', t: 'Tapas con ...c6 y recuperas con el caballo: desarrollo perfecto.', pgn: KG + 'exd5 exf4 Nf3 Nf6 Bb5+ c6 dxc6 Nxc6 d4 Bd6 {Defiendes f4.} O-O O-O' },
      { n: 'La natural 5.Ac4', t: 'Recuperas en d5 y pones el alfil en e6. Todas tus piezas salen con facilidad.', pgn: KG + 'exd5 exf4 Nf3 Nf6 Bc4 Nxd5 O-O Be6 {Refuerzas d5 antes de nada.} Bb3 Nc6' },
      { n: 'Defienden d5 con 5.c4', t: 'Rompes con ...c6 y das jaque en b4: tu ventaja de desarrollo cuenta más que el peón.', pgn: KG + 'exd5 exf4 Nf3 Nf6 c4 c6 d4 cxd5 Bxf4 Bb4+ Nc3 O-O' },
      { n: 'No toman en d5: 3.Cf3', t: 'Tomas en e4 y sacas las piezas. Has igualado sin problemas.', pgn: KG + 'Nf3 dxe4 Nxe5 Bd6 d4 exd3 Bxd3 Nf6' },
      { n: 'Tomar en e5 pierde una torre', trap: 1, t: 'Sin el peón de f, el jaque en h4 es demoledor. La dama toma en e4 con doble ataque al rey y a la torre.', pgn: KG + 'fxe5 Qh4+ g3 Qxe4+ {Rey y torre a la vez.} Qe2 Qxh1' },
    ],
    games: ['leonhardt'],
    read: [['The King’s Gambit', 'John Shaw. Quality Chess, 2013. Muy completo.'], BOLO],
  },
  'b-alfil': {
    own: 'Centro con ...c6 y ...d5, ganando un tiempo contra el alfil.',
    foe: 'Llegar a una Italiana por otro camino, o jugar f4 con ataque.',
    vars: [
      { n: 'El plan completo', t: 'Sostienes el centro con piezas y dejas a los blancos sin objetivos.', pgn: BO + 'd3 c6 Nf3 d5 Bb3 Bd6 Nc3 Be6 {Refuerzas d5.} O-O Nbd7' },
      { n: 'Cambian en d5', t: 'Toma con el caballo y tus piezas quedan activas.', pgn: BO + 'd3 c6 Nf3 d5 Bb3 Bd6 exd5 Nxd5 O-O O-O Re1 Nd7' },
      { n: 'El centro abierto: 3.d4 y 4.e5', t: 'La regla de siempre: contra e5, ...d5.', s: 'lasker', pgn: BO + 'd4 exd4 e5 d5 {Atacas el alfil.} Bb3 Ne4' },
      { n: 'Con 3.d4 y 4.Cf3', t: 'Defiende d4 con el caballo. Has llegado al Gambito Escocés, que ya conoces.', pgn: BO + 'd4 exd4 Nf3 Nc6' },
      { n: 'Con 3.Cc3', t: 'Va a por el alfil de c4 con ...Ca5.', pgn: BO + 'Nc3 Nc6 d3 Na5' },
      { n: 'El mate pastor', trap: 1, t: 'Salen con la dama para dar mate en f7. Defiende con ...g6 y ...Cf6; si insisten en b3, ...Cd4 gana.', pgn: 'e4 e5 Qh5 Nc6 {Defiendes e5.} Bc4 g6 {Para el mate y echa a la dama.} Qf3 Nf6 {Segunda amenaza parada.} Qb3 Nd4 {Atacas dama y c2.} Bxf7+ Ke7 Qc4 b5 {La dama no puede defender el alfil y c2.}' },
    ],
    games: [],
    read: [['The Bishop’s Opening Explained', 'Gary Lane. Batsford, 2004.'], BOLO],
  },
  'b-gdr': {
    own: 'Alfil a b7 o e6 y la ruptura ...c5. Hasta entonces, solidez.',
    foe: 'Presión en la columna c, o enroque largo con ataque de peones a tu rey.',
    vars: [
      { n: 'Cambian en d5', t: 'Los cambios te liberan. Quedas con una posición muy sana y ...c5 llega pronto.', pgn: QG + 'Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6 cxd5 Nxd5 {Cada cambio te da espacio.} Bxe7 Qxe7 Nxd5 exd5 Rc1 Be6 Bd3 c5' },
      { n: 'Desarrollan con 8.Ae2', t: 'Alfil a b7, y si cambian en d5 recuperas con el caballo. Después, ...c5.', pgn: QG + 'Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6 Be2 Bb7 O-O Nbd7 cxd5 Nxd5' },
      { n: 'La variante del cambio', t: 'Una estructura distinta. El orden es ...c6, ...Cbd7, ...Te8 y ...Cf8, que protege h7.', pgn: QG + 'Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 c6 Bd3 Nbd7 Qc2 O-O Nf3 Re8 O-O Nf8 {El caballo defiende h7.}' },
      { n: 'Con 3.Cf3 y g3 (Catalana)', t: 'Toma en c4 cuando ya hayas enrocado, y prepara ...b5.', pgn: QG + 'Nf3 Nf6 g3 Be7 Bg2 O-O O-O dxc4 Qc2 a6' },
      { n: 'Con 5.Af4', t: 'La ruptura ...c5 llega enseguida.', pgn: QG + 'Nc3 Nf6 Nf3 Be7 Bf4 O-O e3 c5 dxc5 Bxc5' },
      { n: 'La trampa del elefante', trap: 1, warn: 1, t: 'Sale con ...Cbd7 en vez de ...Ae7, así que no es tu orden. Pero conviene conocerla: si toman en d5, entregas la dama y ganas una pieza.', s: 'lasker', pgn: QG + 'Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5 {Creen que el caballo está clavado.} Nxd5 Bxd8 Bb4+ {Tienen que devolver la dama.} Qd2 Bxd2+ Kxd2 Kxd8' },
    ],
    games: ['rotlewi', 'bernstein'],
    read: [['Starting Out: Queen’s Gambit Declined', 'Neil McDonald. Everyman Chess, 2006.'], ['Chess Explained: The Queen’s Gambit Declined', 'James Rizzitano. Gambit, 2007.']],
  },
  'b-londres': {
    own: 'Discutir e5 con ...Ad6 y presionar d4 con ...c5 y ...Cc6. Luego, ...b6 y ...Ab7, o ...e5.',
    foe: 'Montar siempre lo mismo: caballo en e5, alfil en d3 y ataque a h7.',
    vars: [
      { n: 'Retiran el alfil a g3', t: 'No cambies tú en g3, que les abre la columna h. Alfil a b7 y control de e4.', pgn: LO + 'c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3 b6 Ne5 Bb7' },
      { n: 'Cambian en d6', t: 'La dama recupera y apoya ...e5. Con esa ruptura has igualado.', pgn: LO + 'c3 Nc6 Nbd2 Bd6 Bxd6 Qxd6 Bd3 O-O O-O e5 {La ruptura que buscabas.}' },
      { n: 'Saltan pronto a e5', trap: 1, t: 'Toma en e5 y ataca el peón que queda: no lo pueden mantener y te quedas con el centro.', s: 'lasker', pgn: LO + 'c3 Nc6 Nbd2 Bd6 Bg3 O-O Ne5 Bxe5 {Tu alfil por su mejor caballo.} dxe5 Nd7 Bd3 Ndxe5 Bxe5 Nxe5 Bxh7+ Kxh7 Qh5+ Kg8 Qxe5 f6 {Y ahora ...e5, con un gran centro.}' },
      { n: 'Toman en c5', t: 'Recuperas con un tiempo de desarrollo a favor.', pgn: LO + 'dxc5 Bxc5 Bd3 Nc6 O-O O-O' },
      { n: 'Sin Af4: la Colle', t: 'La misma colocación te sirve.', pgn: 'd4 d5 Nf3 Nf6 e3 e6 Bd3 c5 c3 Nc6 Nbd2 Bd6 O-O O-O' },
      { n: 'Con Cc3 y Af4 (Jobava)', t: '...a6 evita el salto a b5, que ataca c7. Después, lo de siempre.', pgn: 'd4 d5 Nc3 Nf6 Bf4 a6 {Quitas b5 al caballo.} e3 e6 Nf3 c5' },
    ],
    games: ['vidmar'],
    read: [['Fighting the London System', 'Kiril Georgiev. Chess Stars, 2017. Desde el lado negro.'], ['Win with the London System', 'Sverre Johnsen y Vlatko Kovačević. Gambit, 2005. Para conocer sus ideas.']],
  },
};

// Convierte el PGN con {comentarios} en jugadas de chess.js con `note`
function parse(pgn) {
  const c = new Chess(), moves = [];
  for (const t of pgn.match(/\{[^}]*\}|[^\s{}]+/g)) t[0] === '{' ? moves.at(-1).note = t.slice(1, -1) : moves.push(c.move(t));
  return moves;
}
// Se calcula solo al abrir un estudio, para no retrasar el arranque
const lazy = (o, k, f) => Object.defineProperty(o, k, { configurable: true, enumerable: true, get() { const v = f(); Object.defineProperty(o, k, { value: v }); return v; } });
for (const g of Object.values(GAMES)) lazy(g, 'moves', () => parse(g.pgn));
// Todas las líneas llevan además guía, más variantes, posiciones clave (mastery*.js) y planes (plans.js)
for (const [id, m] of Object.entries({ ...MASTERY, ...MASTERY_W, ...MASTERY_B })) {
  const st = STUDIES[id];
  st.vars.push(...m.vars.map(v => ({ ...v, deep: 1 }))); st.guide = [...(GUIDE_MORE[id] || []), ...m.guide]; st.keys = m.keys; st.plans = PLANS[id];
  for (const p of st.plans) { lazy(p, 'moves', () => parse(p.pgn)); lazy(p, 'line', () => parse(p.pgn + p.go).slice(p.moves.length)); }
  for (const k of st.keys) lazy(k, 'moves', () => parse(k.pgn));
}
export const EXAMS = 3;
// Cuánto dominas una línea: ideas leídas, línea principal, variantes de memoria, posiciones, planes y exámenes aprobados en días distintos
export function mastery(id, read) {
  const st = STUDIES[id]; if (!st.keys) return null;
  const vs = st.vars.map((v, i) => i).filter(i => !st.vars[i].warn), v = vs.filter(i => read[`${id}:v${i}:ok`]).length, k = st.keys.filter((_, i) => read[`${id}:k${i}:ok`]).length, p = st.plans.filter((_, i) => read[`${id}:p${i}:ok`]).length, x = Math.min(EXAMS, read[id + ':x']?.n || 0), l = read[id + ':main'] ? 1 : 0, n = st.guide.length + 2, c = Array.from({ length: n }, (_, i) => read[`${id}:l${i}`]).filter(Boolean).length;
  return { v, vn: vs.length, k, kn: st.keys.length, p, pn: st.plans.length, x, pct: Math.floor(100 * (.1 * c / n + .1 * l + .3 * v / vs.length + .15 * k / st.keys.length + .2 * p / st.plans.length + .15 * x / EXAMS) + 1e-9) };
}
for (const [id, st] of Object.entries(STUDIES)) for (const v of st.vars) {
  lazy(v, 'moves', () => parse(v.pgn));
  // from: primera jugada que ya no está en la línea del repertorio
  lazy(v, 'from', () => { const l = byId[id].moves; let i = 0; while (i < v.moves.length - 1 && l[i]?.san === v.moves[i].san) i++; return i; });
}
