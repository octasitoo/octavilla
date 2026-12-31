// Entrenamiento de planes de medio juego: en una posición real de cada apertura, elegir el plan y ver cómo se lleva a cabo.
// { pgn: jugadas hasta tu turno, ok: plan correcto, no: [[plan erróneo, por qué no]], t: señales que lo indican, go: cómo sigue (con comentarios) }
// Las tres respuestas deben tener una longitud parecida: si la correcta es siempre la más larga, se acierta sin pensar.
// Todas las continuaciones están comprobadas con Stockfish.
const P = (pgn, ok, no, t, go) => ({ pgn: pgn.trim() + ' ', ok, no, t, go });

// Método general, para cualquier posición
export const METHOD = [
  ['¿Qué quiere hacer el rival?', 'Mira su última jugada y busca su amenaza o su ruptura. Si es buena, tu plan empieza por frenarla.'],
  ['¿Dónde está cada rey?', 'Rey en el centro: abre líneas. Enroques opuestos: avanza peones hacia el suyo. Los dos enrocados corto: juega en el centro antes de atacar.'],
  ['¿Qué ruptura de peón tengo?', 'Tus peones señalan hacia dónde juegas. Busca el avance que choca con los suyos (d4, d5, c5, f4…) y pregúntate qué falta para hacerlo bien.'],
  ['¿Qué debilidad puedo atacar?', 'Un peón aislado o doblado, una casilla que ya no defiende ningún peón, una pieza sin apoyo. Apunta varias piezas al mismo sitio.'],
  ['¿Cuál es mi peor pieza?', 'Si no ves nada de lo anterior, mejora la pieza que menos hace. Piensa primero en qué casilla la quieres y después en el camino.'],
];

const I = 'e4 e5 Nf3 Nc6 Bc4 ', IC = I + 'Bc5 c3 Nf6 ', D3 = IC + 'd3 d6 ', B1 = D3 + 'O-O O-O Re1 a6 Bb3 Ba7 ', T1 = I + 'Nf6 d3 Be7 O-O O-O Re1 d6 c3 ', D4 = IC + 'd4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2 d5 exd5 Nxd5 ',
  A = 'e4 c5 c3 ', AD = A + 'd5 exd5 Qxd5 d4 ', AN = A + 'Nf6 e5 Nd5 d4 cxd4 Nf3 ', FR = 'e4 e6 d4 d5 exd5 exd5 Nf3 ', CK = 'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 ', EQ = 'e4 d5 exd5 Qxd5 Nc3 ', EA = EQ + 'Qa5 d4 Nf6 Nf3 ',
  PM = 'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 ', PX = 'e4 e5 Nf3 d6 d4 exd4 Nxd4 ', MO = IC + 'd4 exd4 cxd4 Bb4+ Nc3 Nxe4 O-O Bxc3 ', EV = I + 'Bc5 b4 Bxb4 c3 Ba5 ',
  SH = 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5 d4 Qc7 ', SB = 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O ', SX = 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 ',
  SN = 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 ', S6 = SN + 'Nxc6 bxc6 ', SM = SN + 'Nc3 Bb4 Nxc6 bxc6 Bd3 d5 exd5 cxd5 O-O O-O Bg5 ', F4 = 'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O ', KF = 'e4 e5 f4 d5 exd5 exf4 Nf3 Nf6 ', BO = 'e4 e5 Bc4 Nf6 ',
  QG = 'd4 d5 c4 e6 Nc3 Nf6 ', QB = QG + 'Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6 ', LN = 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 ';

// Primeras entradas de la guía de las líneas básicas (las demás ya las llevan en su archivo)
export const GUIDE_MORE = {
  'w-ital-bc5': [
    ['Tu objetivo', 'Conseguir d4 en buenas condiciones, o que las negras se desgasten evitándolo. Si d4 no se puede jugar bien, tu segundo objetivo es la casilla f5.'],
    ['El plan paso a paso', '1) Te1 y Ab3. 2) Cbd2, Cf1 y Cg3. 3) h3 si molesta ...Cg4 o ...Ag4. 4) Ae3 para cambiar su alfil de a7. 5) Torre a d1 y d4. 6) Si no hay d4, Cf5 o Ch4 y juego contra el rey.'],
  ],
  'w-ital-nf6': [
    ['Tu objetivo', 'Conservar el alfil bueno, terminar el viaje del caballo y elegir entre dos frentes: d4 en el centro o a4 en el flanco de dama.'],
    ['El plan paso a paso', '1) Alfil a c2. 2) Cbd2, Cf1 y Cg3. 3) h3. 4) Mira su caballo: si está en a5, juega d4; si ha vuelto a c6, juega a4. 5) Alfil de c1 a g5 o e3 y torre a c1 o d1. 6) Cf5 cuando su alfil de c8 no lo pueda tomar.'],
  ],
  'b-ital-d3': [
    ['Tu objetivo', 'Jugar ...d5 sin perder e5. Si lo consigues, has igualado y tus piezas quedan activas. Si no se puede, mejora con el caballo a g6.'],
    ['El plan paso a paso', '1) ...h6 para quitar g5. 2) ...Te8 para sostener e5. 3) ...Ae6 para discutir el alfil de b3. 4) ...d5. 5) Dama a d6 y torre a d8. 6) Si d5 no funciona, ...Ce7, ...Cg6 y ...c6.'],
  ],
  'b-ital-d4': [
    ['Tu objetivo', 'Primero romper el centro con ...d5. Después, bloquear el peón de d4 y ganarlo poco a poco.'],
    ['El plan paso a paso', '1) ...d5 y caballo en d5. 2) ...Cce7 y ...c6: el bloqueo es firme. 3) ...Db6 para cambiar damas. 4) Alfil a e6 o f5. 5) Torre a d8 y presión sobre d4. 6) Cambia piezas menores hasta que no puedan defenderlo.'],
  ],
};

export const PLANS = {
  'w-ital-bc5': [
    P(B1 + 'Nbd2 h6', 'Llevar el caballo de d2 a g3 pasando por f1', [
      ['Jugar d4 ahora mismo, antes de que se organicen', 'Todavía no hace falta. El caballo en d2 estorba a tu alfil y a la dama, y tras los cambios e4 queda flojo. Primero termina de colocar las piezas.'],
      ['Atacar al rey avanzando g4 y h4', 'El alfil de c8 se come el peón de g4 y, además, abres a tu propio rey.']],
    'No hay ninguna debilidad que atacar y tu ruptura aún no está lista. Entonces se mejora la peor pieza: el caballo de d2, que además libera el alfil de c1.', 'Nf1 Re8 Ng3 {Mira a f5.} Be6 Bc2 {Conservas el alfil y sostienes e4.} d5 Qe2 {Mantienes la tensión.}'),
    P(B1 + 'Nbd2 Be6 Nf1 Bxb3 Qxb3 Qd7 Ng3 Rfe8', 'Cambiar el alfil de a7 con Ae3 y torre a d1', [
      ['Tomar en b7 con la dama y volver después', 'La torre a b8 atraparía a tu dama en territorio enemigo y perderías tiempo.'],
      ['Doblar las torres en la columna e para presionar', 'La columna e está cerrada por los peones de e4 y e5. Allí las torres no harían nada.']],
    'Su mejor pieza es el alfil de a7, que frena d4 y mira a f2. Al cambiarlo, tu ruptura d4 gana fuerza y la torre de d1 la prepara.', 'Be3 Bxe3 Rxe3 {La torre queda activa.} d5 Rd1 {Vigilas d5 y apoyas d4.} a5 a4 Rad8 Ree1'),
    P(D3 + 'O-O O-O Re1 Ne7', 'Ocupar ya el centro con d4', [
      ['Seguir con Cbd2 y Cf1, como siempre', 'Es jugable, pero dejas pasar tu oportunidad. Cuando el rival suelta el control de d4, el plan cambia.'],
      ['Clavar con Ag5 y cambiar después en f6', 'Cambiar tu alfil por el caballo no mejora nada y les das la pareja de alfiles.']],
    'Fíjate en qué ha dejado de hacer la pieza que se acaba de mover. El caballo de c6 vigilaba d4.', 'd4 exd4 cxd4 Bb6 Nc3 {Centro completo y piezas naturales.} Bg4 Bg5 Ng6 Nd5 {Aprovechas la casilla central.}'),
  ],
  'w-ital-nf6': [
    P(T1 + 'Na5 Bb5 a6 Ba4 b5 Bc2 c5 Nbd2 Nc6 Nf1 Re8 Ng3 Bf8 h3 g6', 'Abrir un segundo frente con a4', [
      ['Sacrificar un caballo en g5', 'El rey negro está bien defendido y no tienes más piezas cerca. Un sacrificio necesita al menos tres atacantes.'],
      ['Cambiar el alfil de c2 por un caballo', 'Es tu alfil de futuro. Cuando se abra el centro, su diagonal apunta al rey.']],
    'Su centro y su enroque están sólidos, pero b5 está avanzado y solo. Además, tu torre de a1 no juega. a4 resuelve las dos cosas.', 'a4 b4 a5 {Fijas a6 como debilidad.} h6 d4 {Ahora sí: dos frentes a la vez.} cxd4 cxd4 Bd7 dxe5'),
    P(T1 + 'Bg4 h3 Bh5 Nbd2 Re8', 'Perseguir su alfil llevando el caballo a g3', [
      ['Jugar g4 enseguida para quitarte la clavada', 'Rompes la clavada, pero debilitas tu enroque para siempre. Hay una forma gratis de conseguir lo mismo.'],
      ['Quitar la dama de la clavada y esperar', 'Es pasivo. Tu caballo de d2 aún tiene por delante un viaje útil.']],
    'El alfil de h5 es un objetivo: se quedará sin casillas cómodas. El viaje normal de tu caballo a g3 lo ataca sin gastar tiempo.', 'Nf1 Bf8 Ng3 {Atacas el alfil.} Bg6 Nh4 {Lo cambias por un caballo.}'),
    P(T1 + 'a6 Bb3 Na5 Bc2 c5', 'Romper con d4 en este momento', [
      ['Jugar b4 para echar al caballo de a5', 'Tras cambiar en b4, ese caballo vuelve a c6 con tiempo y te quedan peones flojos.'],
      ['Mejorar las piezas unas jugadas más', 'Si el caballo vuelve a c6, d4 será más difícil. Las ventajas de tiempo se usan enseguida.']],
    'Un caballo en la banda no defiende el centro. Esa es la señal para abrir el juego.', 'd4 {Con ventaja de piezas en el centro.} Qc7 h3 {Evitas ...Ag4.} b5 d5 {Cierras cuando te conviene: el caballo de a5 sigue fuera.}'),
  ],
  'w-sici-d5': [
    P(AD + 'Nf6 Nf3 e6 Bd3 Be7 O-O O-O Re1 cxd4 cxd4 Nc6 Nc3 Qd8 a3 b6', 'Activar las piezas hacia el rey: Af4, Ac2 y h4', [
      ['Cambiar piezas poco a poco para llegar al final', 'En el final, el peón aislado de d4 es una debilidad. Con peón aislado conviene mantener piezas.'],
      ['Defender d4 con todas las piezas posibles', 'Defender no es un plan. Si d4 está solo, tus piezas tienen que crear amenazas mayores.']],
    'Tienes más espacio y ellos tardarán en terminar el desarrollo. El alfil de c2 y la dama miran a h7; cuando jueguen ...g6, el peón de h abre su enroque.', 'Bf4 Bb7 Bc2 {Prepara Dd3.} g6 Rc1 {La última pieza entra en juego.} Rc8 h4 {Ataque contra las casillas debilitadas.}'),
    P(A + 'e6 d4 d5 exd5 exd5 Nf3 Nc6 Bb5 Bd6 O-O Nge7 dxc5 Bxc5 Nbd2 O-O', 'Bloquear d4 con Cb3 y cambiar piezas menores', [
      ['Atacar a su rey avanzando el peón a g4 y g5', 'No tienes piezas en ese flanco. Tu ventaja es estructural: hay que jugar despacio.'],
      ['Ganar espacio con b4 y a4 en el flanco de dama', 'Ganas espacio, pero no tocas la debilidad: el peón aislado de d5.']],
    'Ahora el peón aislado es suyo. Se bloquea la casilla de delante, se cambian piezas y se ataca al final con las torres.', 'Nb3 {Tiempo y control de d4.} Bd6 h3 {Quitas g4 al alfil.} Bf5 Bd3 {Ofreces el cambio que te conviene.} Bg6 Re1'),
    P(AD + 'Nf6 Nf3 Bg4 Be2 e6 h3 Bh5 O-O Nc6 Be3 cxd4 cxd4 Be7 Nc3 Qd6 Qb3 O-O', 'Torres a d1 y c1, y después ocupar e5', [
      ['Tomar en b7 con la dama para ganar un peón', 'Tras ...Tfb8 gastas tiempo en retirar la dama y ellas ganan actividad contra d4 y b2. Aprovecha que b7 las ata, sin comerlo.'],
      ['Jugar g4 y cazar el alfil de h5', 'g4 puede llegar, pero antes las torres. Si avanzas ya, tu rey se debilita con tus piezas sin coordinar.']],
    'Todas tus piezas menores ya están bien. Las que faltan son las torres: una apoya d4 y d5, la otra ocupa la columna abierta.', 'Rfd1 Rfd8 Rac1 {Todo desarrollado.} Qb4 Qxb4 Nxb4 g4 {Ahora sí, con las damas cambiadas.} Bg6 Ne5'),
  ],
  'w-sici-nf6': [
    P(AN + 'e6 cxd4 d6 Bc4 Nc6 O-O Be7 Qe2 O-O Nc3 Nxc3 bxc3 dxe5 dxe5 b6', 'Atacar al rey: Ad3, De4 y Ah6', [
      ['Presionar en la columna b con Tb1', 'El peón de b6 está bien defendido. Tu ventaja está al otro lado, donde el peón de e5 quita f6.'],
      ['Ofrecer el cambio de damas con Td1', 'Sin damas, tus peones de a y c quedan débiles. Tu ventaja es de ataque.']],
    'El peón de e5 impide un caballo en f6: h7 no tiene su defensor natural. Alfil, dama y caballo pueden llegar en tres jugadas.', 'Bd3 Qc7 Qe4 {Amenaza mate.} g6 Bh6 {Entras por las casillas negras.} Rd8'),
    P(AN + 'e6 cxd4 b6 Bc4 Bb7 O-O Be7 Nc3 Nxc3 bxc3 Nc6', 'Ir contra el rey: Ad3, Cd2-e4 y Dg4', [
      ['Avanzar d5 enseguida para ganar espacio', 'Entregas el centro y abres la diagonal de su alfil de b7 contra tu rey.'],
      ['Avanzar a4 y a5 para abrir la columna a', 'Es lento, y en ese flanco ellas tienen más piezas.']],
    'Su alfil y su caballo están en el flanco de dama. Tienes más piezas y más espacio cerca de su rey.', 'Bd3 Na5 Nd2 {Camino de e4.} Rc8 Qg4 g6 Ne4 {Controlas d6 y f6.}'),
    P(AN + 'd6 cxd4 Nc6 Bc4 Nb6 Bb5 dxe5 Nxe5 Bd7 Nxd7 Qxd7 Nc3 e6 O-O a6 Bxc6 Qxc6', 'Sacar las piezas con amenazas: Te1, Dg4 y Ce4', [
      ['Defender d4 y esperar a que el rival se decida', 'Tu ventaja es que su rey sigue en el centro. Si esperas, enroca y el peón aislado pasa a ser un problema.'],
      ['Buscar el cambio de damas cuanto antes', 'Sin damas desaparecen tus amenazas y queda un final con tu peón de d4 débil.']],
    'Su rey no ha enrocado y su alfil de f8 no ha salido. Cada jugada tuya debe sacar una pieza con una amenaza: la dama en g4 mira a g7 y retrasa el enroque.', 'Re1 Be7 Qg4 {Ataca g7 e incomoda el enroque.} Bf6 Ne4 {Ataca al defensor.} Nd5 Bf4'),
  ],
  'w-francesa': [
    P(FR + 'Nf6 Bd3 Bd6 O-O O-O Bg5 h6 Bh4 c6 Nbd2 Re8 c3 Nbd7 Qc2 Nf8', 'Ocupar la columna e e instalar un caballo en e5', [
      ['Avanzar los peones de g y h para atacar a su rey', 'Tu rey está detrás de ellos y el centro sigue abierto. Sería debilitarte.'],
      ['Preparar c4 cambiando antes el alfil de h4', 'El alfil de h4 mantiene la clavada. No lo sueltes sin conseguir algo.']],
    'La posición es simétrica: gana quien ocupe antes las casillas buenas. La columna e es la única abierta y e5 no la puede atacar ningún peón sin debilitarse.', 'Rae1 Rxe1 Rxe1 {La columna es tuya.} Be6 Ne5 {El caballo, a su casilla.}'),
    P(FR + 'Nf6 Bd3 c5 O-O Be7 dxc5 Bxc5 Nc3 O-O Bg5 Be6', 'Presionar d5 con Dd2, Te1 y el caballo en b5 o d4', [
      ['Tomar en f6 para dejarle los peones doblados', 'Recuperan con la dama y quedan activos. No doblas nada y entregas el alfil.'],
      ['Doblar las torres en la columna c para entrar en c7', 'El objetivo está en d5 y en el bloqueo de d4, no en la columna c.']],
    'El peón de d5 está aislado y tu clavada le quita un defensor. Añade atacantes y controla d4 para que no avance.', 'Qd2 Nc6 Rae1 {Presión en la columna e.} Re8 Nb5 {El caballo busca d4.} Rc8 c3 h6 Bh4 a6 Nbd4 {Bloqueo completo.}'),
    P(FR + 'Nc6 Bb5 Bd6 O-O Nge7 Re1 O-O c3 a6', 'Llevar el alfil por a4 y b3 hasta c2', [
      ['Cambiar en c6 para estropear sus peones', 'Les das la pareja de alfiles y abres la columna b. No ganas nada a cambio.'],
      ['Retirar el alfil a f1, donde está seguro', 'Es sólido, pero desde c2 hace mucho más: apunta a h7.']],
    'Cuando atacan una pieza buena, no la cambies por inercia. Busca el camino que la deja en su mejor diagonal.', 'Ba4 b5 Bb3 Na5 Bc2 {El alfil mira a h7.} Bf5 Bxf5 Nxf5 Ne5 {Y el caballo ocupa e5.}'),
  ],
  'w-caro': [
    P(CK + 'e6 Nf3 Bd6 Bxd6 Qxd6 O-O O-O Re1 Bd7', 'Caballo a e5 y dama a h3 pasando por f3', [
      ['Defenderte de ...b5 con a4 y b3 antes de atacar', 'Su ataque de minorías tarda. El tuyo va más rápido y al otro lado.'],
      ['Abrir la columna c avanzando c4', 'Les das un peón pasado o un objetivo en d4. Tu estructura está hecha para jugar en el flanco de rey.']],
    'Has cambiado su alfil de casillas negras, el mejor defensor de e5. Con un caballo allí, tu dama y tu alfil de d3 tienen el camino libre hacia h7.', 'Ne5 Ne7 Nd2 {Apoyas el puesto avanzado.} Qb6 Rb1 {Defiendes b2 sin perder el hilo.} a5 h4 {Ganas espacio en el flanco de rey.} Be8 Qf3 h6 Qh3'),
    P(CK + 'Bg4 Qb3 Na5 Qa4+ Bd7 Qc2 e6 Nf3 Qb6', 'Frenar ...Ab5 con a4 y ganar espacio con b4', [
      ['Seguir atacando al rey sin mirar el otro flanco', 'Ellas quieren cambiar tu alfil bueno con ...Ab5. Si lo logran, tu ataque pierde su pieza principal.'],
      ['Cambiar el alfil de f4 por un caballo', 'Es el alfil que controla e5. No lo entregues sin motivo.']],
    'Primera pregunta: ¿qué quiere el rival? El alfil de d7 y la dama preparan ...Ab5 para cambiar alfiles. a4 lo impide y, de paso, tus peones empujan al caballo de a5.', 'a4 {Evitas el cambio.} Nh5 Be3 Nc6 O-O Qc7 b4 {Ganas espacio.} Bd6 b5 Na5 Ne5 {Y el caballo llega a su casilla.}'),
    P(CK + 'Bg4 Qb3 Qc8 Nd2 e6 Ngf3 Be7 O-O O-O', 'Ce5 y, si cambian, alfil fuerte en el centro', [
      ['Tomar con la dama el peón de b7', 'No está gratis: la dama de c8 lo defiende.'],
      ['Jugar h3 y g4 para echar a su alfil', 'El alfil se va a g6 y se cambia por el tuyo. Pierdes tu pieza de ataque y debilitas al rey.']],
    'Tu casilla es e5. Si cambian allí, recuperas con el alfil, que no puede ser echado con comodidad.', 'Ne5 Nxe5 Bxe5 {Domina las dos alas.} Bh5 Rfe1 {La torre respalda e5.} Rd8 Bf1'),
  ],
  'w-escand': [
    P(EQ + 'Qd6 d4 Nf6 Nf3 c6 g3 Bg4 Bg2 e6 O-O Qc7 h3 Bxf3 Qxf3 Nbd7', 'Guardar los dos alfiles y ganar espacio', [
      ['Cambiar un alfil por un caballo para simplificar', 'Es renunciar a lo que acabas de ganar. La pareja de alfiles vale más cuanto más se abre el juego.'],
      ['Lanzar un ataque directo con g4', 'No hay prisa. Tu ventaja es duradera y el ataque daría juego a sus caballos.']],
    'Tienes la pareja de alfiles y más espacio. El plan es recolocar el caballo, situar Af4 y las torres en el centro, y abrir después.', 'Ne2 {Dejas paso a c4 y proteges f4.} Be7 Bf4 {Un tiempo sobre la dama.} Bd6 Bd2 {Evitas el cambio.}'),
    P(EA + 'Bf5 Bc4 e6 Bd2 c6 Qe2 Bb4 O-O-O Nbd7 a3 Bxc3 Bxc3 Qc7', 'Caballo a e5 y peones de g y h hacia su rey', [
      ['Cambiar damas y jugar el final con calma', 'Su estructura es muy sólida para el final. Tu ventaja es de espacio y de alfiles.'],
      ['Poner el rey en b1 y esperar su siguiente paso', 'El rey ya está razonablemente bien. Esperar les deja completar su defensa.']],
    'Enroque largo por tu parte y alfil en f5 por la suya: cada avance de g4 y h4 gana un tiempo. El caballo en e5 abre camino.', 'Ne5 Nxe5 dxe5 Nd5 Bd2 {Guardas el alfil.} O-O-O g4 {Un tiempo sobre el alfil.} Bg6 h3'),
    P('e4 d5 exd5 Nf6 d4 Nxd5 Nf3 g6 c4 Nb6 Nc3 Bg7 h3 O-O Be3 Nc6', 'Desarrollar y avanzar d5 cuando jueguen ...e5', [
      ['Avanzar c5 enseguida para echar al caballo de b6', 'Entregas la casilla d5 a sus caballos para siempre.'],
      ['Atacar su enroque con h4 y h5', 'Con el centro sin cerrar, el ataque de flanco se contesta con ...e5.']],
    'Tienes el centro completo y ellas quieren romperlo con ...e5. Lo mantienes hasta enrocar y, cuando choquen, lo avanzas ganando espacio.', 'Be2 Re8 O-O e5 d5 {Ganas espacio y un tiempo.} Ne7 g4 {Le quitas f5 a su caballo.}'),
  ],
  'w-petrov': [
    P(PM + 'Be7 O-O Nc6 c4 Nb4 Be2 O-O Nc3 Bf5 a3 Nxc3 bxc3 Nc6 Re1 Re8 cxd5 Qxd5 Bf4 Rac8', 'Consolidar con h3 y Af1, y preparar c4', [
      ['Jugar c4 ya, para echar a la dama de d5', 'Tu alfil de e2 y tu torre aún no están bien. Si avanzas antes, d4 queda débil.'],
      ['Cambiar todas las piezas que puedas', 'En el final, los peones de a y c serían objetivos. Tu centro necesita piezas detrás.']],
    'Tus peones de c3 y d4 valen si avanzan. Primero se quita g4, luego el alfil se retira con la torre activa, y entonces llega c4 atacando la dama.', 'h3 h6 Bf1 {Descubres la torre de e1.} Bd6 Rxe8+ Rxe8 c4 {El avance, con tiempo.}'),
    P(PM + 'Be7 O-O Nc6 c4 Nf6 Nc3 O-O h3 dxc4 Bxc4 h6', 'Torre a e1, caballo a e5 y piezas activas', [
      ['Cambiar las damas en cuanto puedas', 'Con peón aislado en d4 te interesan las piezas. Cambia solo si ganas actividad.'],
      ['Proteger d4 con Ae3 y Tc1 y quedarte ahí', 'Es sano, pero pasivo. El peón se defiende mejor creando amenazas.']],
    'Peón aislado en d4: casillas e5 y columna e. Es el mismo plan que en tu Siciliana Alapin.', 'Re1 {La columna e.} Bd6 Ne5 {La casilla e5.}'),
    P(PM + 'Nf6 O-O Be7 h3 O-O Bf4 c6 Re1 Nbd7', 'Crear tensión en el centro con c4', [
      ['Copiar su esquema y esperar un error', 'Tienes jugadas de más. Si no las usas, la simetría las borra.'],
      ['Lanzar los peones con g4 y g5', 'Abres a tu propio rey sin que haya debilidades delante del suyo.']],
    'La posición es simétrica, pero vas por delante. La forma de notarlo es crear tensión en el centro: c4 contra d5.', 'c4 {Creas tensión con ventaja de desarrollo.} dxc4 Bxc4'),
  ],
  'w-philidor': [
    P(PX + 'g6 Nc3 Bg7 Be3 Nf6 f3 O-O Qd2 Nc6 O-O-O Re8', 'Atacar con los peones de g y h', [
      ['Jugar en el centro avanzando f4', 'Dejas e4 sin defensa y paras tu propio ataque.'],
      ['Defender tu rey con Rb1 y a3', 'En enroques opuestos cada jugada de espera cuesta cara. Ellas aún no amenazan nada.']],
    'Enroques en lados distintos: es una carrera. Tus peones de g y h avanzan sin descubrir a tu rey y echan al caballo que defiende h7.', 'g4 {Preparas g5.} d5 g5 {El caballo tiene que irse.} Nh5 Bb5 {Aprovechas que su centro se abre.}'),
    P('e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7 Bc4 Be7 O-O O-O Re1 c6 a4 Qc7 h3 b6 Be3 Bb7', 'Mejorar piezas sin prisa: Aa2, Dd2 y torres', [
      ['Cambiar en e5 para simplificar la posición', 'Tienes más espacio: cambiar peones y piezas les da aire.'],
      ['Sacrificar el alfil en f7 para abrir a su rey', 'Hay torre en f8 y caballo en d7. No hay suficientes atacantes.']],
    'Están apretadas y no tienen rupturas buenas. Cuando el rival no puede hacer nada, no aceleres: quita sus recursos y coloca cada pieza.', 'Ba2 {Evitas ataques con ...b5 o ...d5.} Rad8 Qd2 {Conectas las torres.} a6 Bg5'),
    P(PX + 'Nf6 Nc3 Be7 Bc4 O-O O-O c6 a4 d5 exd5 cxd5 Bb3 Nc6', 'Presionar d5 con h3, Te1 y Af4', [
      ['Cambiar los caballos en c6', 'Les arreglas la estructura: el peón de b pasa a c6 y defiende d5.'],
      ['Ganar espacio en el flanco de rey con f4 y f5', 'Dejas e3 y e4 sin defensa, y ...Ac5 clava tu caballo de d4 contra el rey.']],
    'El peón de d5 está aislado. Tu caballo lo bloquea desde d4 y el alfil de b3 lo ataca. No cambies el bloqueador: suma piezas.', 'h3 {Quitas g4.} h6 Re1 {La columna abierta.} a6 Qd3 Re8 Bf4 {Todas las piezas en juego.}'),
  ],
  'b-ital-d3': [
    P(B1 + 'h3 h6 Nbd2', 'Preparar ...d5 con ...Te8 y ...Ae6', [
      ['Jugar ...d5 de inmediato, sin más preparación', 'Falta la torre en e8. Tras cambiar en d5, la torre blanca de e1 gana el peón de e5.'],
      ['Atacar a su rey con ...g5 y ...h5', 'El centro no está cerrado y tu rey queda abierto. Cd2-f1-g3-f5 sería muy fuerte.']],
    'Tu ruptura es ...d5. Pregúntate qué falta: el peón de e5 tiene un atacante de más. La torre en e8 lo arregla.', 'Re8 {Sostienes e5.} Nf1 Be6 {Y ahora d5 también.} Ng3 d5 {La ruptura, preparada.} exd5 Bxd5 Bc2 Qd6'),
    P(B1 + 'Be3 Bxe3 Rxe3', 'Llevar el caballo de c6 a g6, mirando a f4', [
      ['Jugar ...d5 ya y abrir el centro', 'Se puede, pero abres el centro cuando su torre ya está activa en e3. Primero reagrupa.'],
      ['Buscar jugadas en el flanco de dama con ...b5', 'No hay nada que atacar allí y debilitas c6 y c5.']],
    'Sin alfiles de casillas negras, f4 es una casilla excelente para un caballo. El de c6 es la pieza que menos hace.', 'Ne7 d4 Ng6 {Defiende e5 y mira a f4.} Nbd2 Qe7 {Conectas y sostienes el centro.} a4 a5'),
    P(D3 + 'O-O O-O b4 Bb6 a4 a6 Nbd2', 'Caballo a g6 y ofrecer cambio de alfiles en e6', [
      ['Responder con ...a5 para frenar sus peones', 'Tras b5 tu caballo pierde c6 y ellas ganan todavía más espacio.'],
      ['Contraatacar en el otro lado con ...Cg4 y ...f5', 'Su alfil de c4 mira a tu rey: abrir la columna f te expone a ti.']],
    'Han avanzado peones en el flanco de dama, lejos de tu rey. Tu juego está al otro lado y tu caballo puede llegar allí.', 'Ne7 Bb3 Ng6 h3 Be6 {Neutralizas su mejor pieza.} Bxe6 fxe6 {La columna f se abre para tu torre.}'),
  ],
  'b-ital-d4': [
    P(D4 + 'Qb3 Nce7 O-O O-O Rfe1 c6 a4', 'Cambiar damas con ...Db6 y presionar d4', [
      ['Atacar al rey blanco avanzando ...f5 y ...f4', 'Debilitas e5 y e6, justo donde apuntan sus piezas. Tu ventaja es de estructura.'],
      ['Cambiar el caballo de d5 por otra pieza', 'Es tu bloqueador. Si se va, el peón de d4 avanza y sus piezas despiertan.']],
    'Contra un peón aislado: bloquear, cambiar piezas y atacar. El bloqueo ya está. Toca cambiar, empezando por las damas.', 'Qb6 {Ofreces el cambio.} a5 Qxb3 Nxb3 Rd8 {Apuntas a d4.}'),
    P(D4 + 'O-O O-O Qb3 Na5 Qc2 Nxc4 Nxc4', 'Alfil a e6 y control de las casillas claras', [
      ['Tomar espacio en el flanco de dama con ...b5', 'Dejas agujeros en c5 y c6, y el caballo blanco entra en ellos.'],
      ['Ir a por el peón de d4 con la dama', 'No se puede tomar todavía. Primero el desarrollo.']],
    'Acabas de cambiar su alfil de casillas claras. Tu alfil no tiene rival en ese color: dale la mejor diagonal, detrás del caballo de d5.', 'Be6 {Respalda d5.} Rfe1 Nf4 {Y el caballo se vuelve agresivo.} Nce5 Bd5 {Dominio de las casillas claras.}'),
    P(IC + 'd4 exd4 e5 d5 Be2 Ne4 cxd4 Bb6 O-O O-O Nc3 Bg4 Be3', 'Atacar la cadena de peones con ...f6', [
      ['Cambiar el caballo de e4 en c3', 'Refuerzas su centro: el peón de b pasa a c3 y d4 queda defendido.'],
      ['Cambiar ya el alfil de g4 por el caballo de f3', 'Te conviene mantener la clavada mientras ataca d4 de forma indirecta.']],
    'Una cadena de peones (d4 y e5) se ataca en su cabeza o en su base. Aquí ...f6 abre además la columna de tu torre.', 'f6 {La ruptura.} exf6 Nxf6 {Desaparece el peón que te quitaba espacio.} h3 Bh5'),
  ],
  'b-ital-moller': [
    P(MO + 'd5 Bf6 Re1 Ne7 Rxe4 d6 Bg5 Bxg5 Nxg5 O-O Qh5 h6 Rae1', 'Centralizar el caballo de e7 en f5', [
      ['Tomar el caballo de g5 con el peón de h', 'Tras ...hxg5 su torre se lleva tu caballo de e7, y la dama sigue junto a tu rey.'],
      ['Contraatacar en el centro con ...c6', 'Tu caballo de e7 está atacado por las dos torres. Si no lo atiendes, lo pierdes.']],
    'Tienes material de más y te atacan. La pregunta es qué pieza tuya no defiende: el caballo de e7, que además está en la columna de sus torres.', 'Nf5 {Defiende y centraliza.} Nf3 {Su ataque se frena.} g6 Qg4 Qf6 {La dama sale con ventaja.}'),
    P(MO + 'd5 Bf6 dxc6 bxc6 Re1 d5 Qa4 O-O Qxc6', 'Soltar peones a cambio de actividad', [
      ['Defender todos los peones, uno por uno', 'Pierdes el ritmo. Tu fuerza está en el caballo de e4 y los dos alfiles.'],
      ['Cambiar el caballo de e4 para simplificar', 'Es tu mejor pieza y paraliza su posición.']],
    'Su dama ha ido lejos a comerse un peón. Es el momento de desarrollar atacándola.', 'Be6 {Desarrollas y sostienes d5.} Bd3 Qd6 {Ofreces el cambio y defiendes todo.} Qc2 Bf5'),
    P(MO + 'bxc3 d5 Bd3', 'Enrocar y sostener e4 con ...Te8 y ...Af5', [
      ['Ganar otro peón tomando en c3 con el caballo', 'Tu caballo sale del centro y tu rey se queda en e8 con la columna abierta. Primero, el enroque.'],
      ['Retirar el caballo a f6, donde está seguro', 'Está bien defendido y paraliza su juego. Retirarlo les regala tiempos.']],
    'Tienes un peón de más y un caballo dominante. No hace falta buscar nada: pon el rey a salvo y añade defensores a e4.', 'O-O Qc2 Re8 {Segundo defensor.} Bf4 Bf5 {Tercer defensor y pieza desarrollada.}'),
  ],
  'b-ital-ng5': [
    P(I + 'Bc5 Ng5 Qxg5 O-O', 'Dama activa en h4 y sacar los caballos', [
      ['Seguir ganando peones con la dama', 'Ya tienes una pieza de más. Lo que falta es sacar las otras.'],
      ['Volver con la dama a d8 para no arriesgarla', 'Es sólido, pero regalas tiempos. En h4 trabaja y no se la puede molestar.']],
    'Con ventaja de material, el plan es desarrollar con amenazas. En h4 la dama mira a f2 junto al alfil de c5.', 'Qh4 Nc3 Nge7 {Desarrollas con f7 vigilado.}'),
    P(I + 'Bc5 Bxf7+ Kxf7 Nxe5+ Nxe5 d4 Bxd4 Qxd4', 'Jugar ...Df6 y ofrecer el cambio de damas', [
      ['Defender el caballo con ...d6 y seguir igual', 'También es buena jugada, pero con tu rey en f7 el cambio de damas te quita todo el riesgo.'],
      ['Buscar jaques con ...De7 y ...Db4', 'No necesitas atacar: necesitas simplificar.']],
    'Tienes una pieza de más y el rey al descubierto. Cada cambio reduce el peligro y aumenta tu ventaja.', 'Qf6 {Si cambian, el final está ganado.} Qd1 d6 O-O Nc6 {Reagrupas con calma.}'),
  ],
  'b-evans': [
    P(EV + 'd4 d6 O-O Bb6 a4 Nf6 Bb5 a6 Bxc6+ bxc6 Nbd2', 'Abrir el centro y enrocar corto', [
      ['Mantener e5 a toda costa con ...f6', 'Encierras tus propias piezas y debilitas a tu rey.'],
      ['Enrocar largo y atacar con ...Ag4 y ...Dd7', 'El flanco de dama está abierto: tu rey no puede ir ahí.']],
    'Tienes la pareja de alfiles y tu rey sigue en el centro. Resuelve primero el centro y luego enroca.', 'exd4 cxd4 O-O {El rey, a salvo.} Qc2 Bd7'),
    P(EV + 'O-O d6 d4 Bb6 dxe5 dxe5 Qxd8+ Nxd8 Nxe5', 'Jugar ...Ae6 y atacar los peones de c3 y e4', [
      ['Recuperar el peón ya con ...f6 y ...g5', 'No hay prisa: el material está igualado. Debilitarte no ayuda.'],
      ['Cambiar todos los alfiles para simplificar', 'Tus dos alfiles son tu ventaja en un tablero abierto.']],
    'Damas cambiadas y peones blancos separados en a2 y c3: el final te conviene. Primero, piezas activas.', 'Be6 {Ofreces cambiar su mejor pieza y desarrollas.} Bb5+ c6 Bd3 f6 {Echas al caballo.} Nc4 Bc7'),
    P(EV + 'O-O d6 d4 Bb6 dxe5 dxe5 Qb3 Qf6 Bg5 Qg6 a4', 'Echar al alfil con ...h6 y seguir con ...Cf6', [
      ['Tomar el peón de e4 con la dama', 'Abres la columna e con tu rey en el centro y tu dama se convierte en un blanco.'],
      ['Enrocar largo cuanto antes para salir del centro', 'Sus peones de a y la columna b apuntan justo ahí.']],
    'Tienes un peón de más y te falta desarrollo en el flanco de rey. Cada jugada debe acercarte al enroque corto.', 'h6 Bh4 Nf6 {Desarrollas y atacas e4.} a5 Bc5 {El alfil sigue activo.}'),
  ],
  'b-esp': [
    P(SH + 'Nbd2 cxd4 cxd4 Nc6 Nb3', 'Jugar ...a5-a4 y ocupar la columna c', [
      ['Atacar en el flanco de rey con ...g5', 'Regalas un peón: el alfil de c1 toma en g5. Tu ventaja está en el otro lado.'],
      ['Tomar en d4 para abrir el centro', 'Activas sus caballos y sueltas tu punto fuerte de e5.']],
    'Tienes la columna c y peones avanzados en a y b. El caballo de b3 es un blanco perfecto para el peón de a.', 'a5 Be3 a4 {Lo echas ganando espacio.} Nbd2 Bd7 {Dejas paso a la torre.} Rc1 Rfc8 {La columna es tuya.}'),
    P(SH + 'd5', 'Flanco de dama: ...c4 y el caballo a c5', [
      ['Romper enseguida con ...f5 contra su centro', 'Tu rey queda abierto y sus dos alfiles apuntan ahí. Es demasiado pronto.'],
      ['Llevar todas las piezas a defender al rey', 'Con el centro cerrado hay que jugar donde tienes espacio. Si solo defiendes, su ataque crece.']],
    'Con el centro cerrado, cada bando ataca donde apuntan sus peones. Los tuyos (b5, c5) señalan el flanco de dama. El caballo de a5 debe volver por b7 a c5.', 'Bd7 Nbd2 c4 {Liberas c5.} Nf1 Nb7 {Camino de c5.}'),
    P(SB + 'd4 Bg4 Be3 exd4 cxd4', 'Presionar el centro con ...Ca5 y ...c5', [
      ['Tomar enseguida el caballo de f3', 'Entregas el alfil y refuerzas su control de d4 y e4. La clavada vale más que el cambio.'],
      ['Avanzar ...d5 para discutir el centro', 'Tras e5 tu caballo se retira y su centro queda muy fuerte.']],
    'Han montado el centro ideal, pero sin tiempo de sostenerlo. Se ataca con todo: el alfil clava, el caballo echa al alfil de b3 y el peón golpea d4.', 'Na5 Bc2 c5 {El golpe contra d4.} h3 Bxf3 Qxf3 cxd4 {Ahora sí, para abrir.} Bxd4 Rc8'),
  ],
  'b-esp-cambio': [
    P(SX + 'O-O f6 d4 exd4 Nxd4 c5 Ne2 Qxd1 Rxd1 Bd7 Be3', 'Enrocar largo y abrir con ...f5', [
      ['Cambiar los alfiles cuanto antes', 'Son tu única ventaja. Sin ellos queda un final con peor estructura.'],
      ['Mantener la posición lo más cerrada posible', 'Los alfiles necesitan líneas. Si no abres, mandan los caballos.']],
    'Pareja de alfiles contra mejor estructura: tú quieres abrir. El peón de e4 es el gancho, y ...f5 el golpe.', 'O-O-O Nbc3 f5 {La ruptura.} Rd2 fxe4 Nxe4 b6 {Consolidas c5.}'),
    P(SX + 'O-O f6 d4 exd4 Nxd4 c5 Nb3 Qxd1 Rxd1 Bg4 f3 Be6 Nc3', 'Desarrollar: ...Ad6, ...b6 y enroque largo', [
      ['Cambiar el alfil por el caballo de b3', 'Abres la columna a para su torre y pierdes un alfil, que es justo tu ventaja.'],
      ['Avanzar ...c4 y salir a buscar peones', 'Dejas d4 al caballo y tus peones quedan débiles.']],
    'No hay debilidades que atacar aún. Entonces, desarrollo: alfil activo, peón de c5 defendido y rey hacia el centro del final.', 'Bd6 Be3 b6 {c5 queda seguro.} a4 O-O-O {Torre a la columna abierta con el rey a mano.}'),
    P(SX + 'O-O f6 d3 c5 Nc3 Ne7 Be3', 'Caballo a g6 y preparar el enroque largo', [
      ['Romper con ...f5 antes de terminar de desarrollar', 'Tu rey está en el centro y su torre llega a la columna e.'],
      ['Ganar espacio con ...b5 y ...c4', 'Avanzas peones que no puedes defender todavía.']],
    'Posición cerrada con más espacio para ti. Tu peor pieza es el caballo de e7, que tapa a tu alfil y a tu dama.', 'Ng6 {Libera el alfil y mira a f4.} Nd2 Be6 a4 Qd7 a5 O-O-O'),
  ],
  'b-esc-nxc6': [
    P(S6 + 'e5 Qe7 Qe2 Nd5 c4 Ba6 b3 g6 Bb2 Bg7 Nd2', 'Enrocar corto y atacar e5 con ...Te8', [
      ['Enrocar largo para traer la torre a d8', 'La columna b está abierta y tu alfil de a6 no defiende. El rey está mejor en g8.'],
      ['Retirar ya el caballo a b6', 'Mientras c4 esté clavado, el caballo no está en peligro. No pierdas el tiempo.']],
    'Hay un objetivo claro, e5. Cuenta: dama y alfil ya lo atacan. Falta una torre, y para eso hay que enrocar.', 'O-O O-O-O Rfe8 {Tres atacantes.} Qe1 Nb6 f4 d6 {Y el golpe definitivo contra la cadena.}'),
    P(S6 + 'Bd3 d5 exd5 cxd5 O-O Be7 Nc3 O-O Bf4', 'Sostener d5 con ...c6 y activar las piezas', [
      ['Avanzar ...d4 para ganar espacio', 'Dejas el peón lejos de su apoyo y entregas e4 y c4 a sus piezas.'],
      ['Ofrecer el cambio de alfiles con ...Aa6', 'Ninguna pieza tuya defiende a6: el caballo de b8 ya no está. Te toman el alfil gratis.']],
    'Tu centro es bueno, pero necesita base. Una vez firme, tus torres usan las columnas b y e.', 'c6 h3 Re8 {La columna abierta.} Re1 Qb6 {Miras a b2 y f2.}'),
  ],
  'b-esc-nc3': [
    P(SM + 'c6 Qf3 Be7 Rae1', 'Torre a b8 y después la otra a e8', [
      ['Mover el caballo de f6 para cambiar en g5', 'Tu caballo de f6 defiende d5 y h7. No lo muevas sin motivo.'],
      ['Echar al alfil con ...h6 y ...g5', 'Con su dama en f3 y el alfil en d3 debilitarías justo donde atacan.']],
    'La clavada está resuelta. ¿Qué tienes tú que ellas no? Una columna b abierta que apunta a b2.', 'Rb8 {Atacas b2.} Nd1 {Su caballo se vuelve pasivo.} Re8 h3'),
    P(SM.replace('exd5 cxd5 O-O O-O Bg5 ', '') + 'e5 Ng4 O-O O-O Bf4', 'Destruir el peón de e5 con ...f6', [
      ['Defender el caballo con ...h5', 'Debilitas a tu rey y el peón de e5 sigue ahí.'],
      ['Cambiar en c3 para doblarle los peones', 'Les quitas un caballo, pero entregas el alfil que necesitas contra su rey.']],
    'El peón de e5 te quita f6 y sostiene su ataque. Ya lo atacas con el caballo: ...f6 añade otro golpe y abre tu torre.', 'f6 exf6 Qxf6 {La dama y la torre miran a f2 y f4.} Bg3 Bd6'),
    P('e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6 e5 d5 Bb5 Ne4 Nxd4 Bd7 Bxc6 bxc6 O-O Bc5 Be3', 'Enrocar y preparar ...f6 contra e5', [
      ['Ganar tiempo cambiando el alfil en d4', 'Entregas tu alfil fuerte y dejas a su dama en el centro.'],
      ['Atacar ya con ...Dh4 y ...Cg5', 'Sin enrocar, cualquier línea abierta se vuelve contra ti.']],
    'Caballo en e4, dos alfiles y un peón blanco adelantado en e5. Primero el rey, después la ruptura.', 'O-O f3 Ng5 f4 f6 {La ruptura llega con todo listo.}'),
  ],
  'b-4c': [
    P(F4 + 'd3 d6 Bg5 Bxc3 bxc3 Qe7 Re1 Nd8 d4 Ne6 Bc1', 'Mantener e5 y jugar ...a6 y ...Cd7', [
      ['Tomar en d4 para abrir la posición', 'Abres el juego para sus dos alfiles. Mantén cerrado.'],
      ['Atacar en el flanco de rey con ...Ch5 y ...f5', 'Tu rey queda expuesto en la diagonal de c4 en cuanto el alfil vuelva.']],
    'Tienen la pareja de alfiles y peones doblados. El plan es mantener e5, cerrar líneas y mejorar caballos.', 'a6 Bf1 Nd7 {Refuerzas e5 y miras a c5.} a4 a5 {Frenas su avance.} h3 Rd8'),
    P(F4 + 'd3 d6 Ne2', 'Caballo a g6, y luego ...c6 y ...d5', [
      ['Clavar el caballo de f3 con ...Ag4', 'No consigue nada: su caballo va a g3 igualmente y con h3 te echan el alfil.'],
      ['Tomar espacio en el flanco de dama con ...a5', 'El alfil de b4 se queda sin retirada cómoda.']],
    'Su caballo ha dejado de controlar d5. Es la señal para preparar ...c6 y ...d5.', 'Ne7 c3 Ba5 Ng3 c6 {Preparas ...d5.} Ba4 Ng6 d4 Bb6'),
  ],
  'b-gambito-rey': [
    P(KF + 'Bb5+ c6 dxc6 Nxc6 d4 Bd6 O-O O-O c4', 'Presionar d4 con ...Ag4 y conservar f4', [
      ['Devolver el peón de f4 para cambiar piezas', 'Ese peón encierra su alfil de c1. No lo regales.'],
      ['Atacar a su rey avanzando ...g5', 'Abres a tu propio rey cuando ya tienes ventaja de desarrollo.']],
    'Tienen centro, pero d4 depende del caballo de f3. Clavarlo ataca la base de todo.', 'Bg4 Nc3 Bc7 {El alfil evita c5 y sigue mirando a f4.} d5 Ne7 {El caballo va a f5 o g6.}'),
    P(KF + 'c4 c6 d4 cxd5 c5 Nc6 Bxf4 Be7 Bb5 O-O O-O', 'Caballo a e4 y clavada con ...Ag4', [
      ['Romper enseguida su cadena con ...b6', 'Tu caballo de c6 se queda sin su defensor y el alfil de b5 lo toma.'],
      ['Cambiar en el flanco de rey con ...Ch5', 'El caballo queda en la banda. En e4 hace mucho más.']],
    'Sin peón blanco en e4 ni en f3, la casilla e4 es tuya para siempre. Es el mejor lugar para tu caballo.', 'Ne4 {Puesto avanzado.} Nc3 Bg4 {Atacas a quien defiende d4.} Kh1 Bh4'),
  ],
  'b-alfil': [
    P(BO + 'd3 c6 Qe2 Be7 Nf3 d6 O-O O-O a4', 'Reforzar e5 con ...Te8 y ...Af8', [
      ['Jugar ...d5 ya, antes de que lo impidan', 'La dama en e2 está puesta contra eso: al abrirse la columna e, tu peón de e5 queda atacado.'],
      ['Atacar en el flanco de rey con ...Cg4 y ...f5', 'El alfil de c4 mira a tu rey por la diagonal. Abrir f7 te perjudica.']],
    'Han colocado la dama para frenar ...d5. Cuando tu ruptura no está lista, prepárala: la torre en e8 sostiene e5 y el alfil le deja paso.', 'Re8 h3 h6 {Quitas g5.} Nc3 Bf8 {La torre ya defiende e5.}'),
    P(BO + 'd3 c6 Nf3 d5 exd5 cxd5 Bb3 Bb4+ c3 Bd6 O-O O-O Bg5', 'Sostener d5 con ...Ae6 o jugar ...d4', [
      ['Cambiar peones en e4 para simplificar', 'No hay nada en e4 que cambiar. Tu centro es una ventaja: no lo disuelvas.'],
      ['Echar al alfil con ...h6 y ...g5', 'Debilitas el enroque con el alfil de b3 mirando a tu rey.']],
    'Tienes dos peones centrales contra ninguno. El plan es que estén siempre defendidos y que sus piezas no encuentren casillas.', 'Be6 {Refuerzas d5.}'),
    P('e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Be7 d4 O-O Bd3', 'Atacar e5 con ...f5 y abrir la columna f', [
      ['Retirar el caballo de e4 antes de que lo echen', 'Es tu mejor pieza. Defiéndela, no la muevas.'],
      ['Cambiar en c3 y esperar', 'Les refuerzas el centro y su ataque con e5 crece.']],
    'El caballo en e4 necesita apoyo y el peón de e5 es el blanco. ...f5 resuelve las dos cosas.', 'f5 exf6 Bxf6 {Columna f y diagonal abiertas.} O-O Nc6 {Presionas d4.}'),
  ],
  'b-gdr': [
    P(QB + 'Bd3 Bb7 O-O Nbd7 Qe2', 'Romper con ...c5 y ocupar e4', [
      ['Tomar enseguida el peón de c4', 'Ayudas a su alfil a salir. Conviene mantener la tensión hasta que tu ruptura esté lista.'],
      ['Preparar la ruptura ...e5 con ...Te8', 'Con el alfil en b7, tu diagonal se abre con ...c5, no con ...e5.']],
    'Has resuelto el alfil de c8. Tu ruptura natural es ...c5, y la casilla que controla tu alfil es e4.', 'c5 {La ruptura.} Bg3 Ne4 {La casilla.} cxd5 exd5 Ne5 Nxe5 Bxe5 Qd7'),
    P(QG + 'cxd5 exd5 Bg5 Be7 e3 c6 Bd3 Nbd7 Qc2 O-O Nf3 Re8 O-O Nf8 Rab1', 'Frenar b4 con ...a5 y saltar a e4', [
      ['Esperar y defender bien el peón de c6', 'Si dejas que b4 y b5 lleguen gratis, tendrás una debilidad toda la partida.'],
      ['Avanzar ...c5 antes de que lleguen', 'Quedas con un peón aislado en d5 sin compensación.']],
    'La torre en b1 anuncia b4 y b5: el ataque de minorías. Frénalo un poco y juega donde eres más fuerte, el centro y el flanco de rey.', 'a5 a3 Ne4 {Cambias piezas y tomas espacio.} Bxe7 Qxe7 Bxe4 dxe4 {El peón de e4 aprieta a su rey.} Nd2 f5'),
    P(QG + 'Bg5 Be7 e3 O-O Nf3 h6 Bxf6 Bxf6 Rc1 c6 Bd3 Nd7 O-O', 'Cambiar en c4 y liberarte con ...e5', [
      ['Sacar el alfil con ...b6 y ...Ab7', 'Con el peón en c6 tu alfil quedaría encerrado otra vez.'],
      ['Mantener el muro y esperar a que ataquen', 'Las blancas avanzarán e4 y tendrán el centro entero.']],
    'Tienes la pareja de alfiles y tu alfil de f6 mira a d4. ...e5 abre las diagonales de los dos.', 'dxc4 Bxc4 e5 {Se abren tus alfiles.} d5 Nb6 {Atacas el alfil y d5.}'),
  ],
  'b-londres': [
    P(LN + 'Bxd6 Qxd6 Bd3 O-O O-O', 'Romper en el centro con ...e5', [
      ['Cerrar la posición con ...c4', 'Quitas toda la presión sobre d4 y ellas rompen con e4.'],
      ['Preparar ...b6 y ...Ab7 sin prisa', 'Es jugable, pero si dejas pasar el momento, su caballo se instala en e5.']],
    'Su alfil de casillas negras ya no está: e5 es tuya. Dama y caballo la apoyan y tu rey está enrocado.', 'e5 {La ruptura liberadora.} dxe5 Nxe5 Nxe5 Qxe5 {Piezas activas a cambio de un peón aislado.} Nf3 Qe7'),
    P(LN + 'Bg3 O-O Bd3 b6 O-O Bb7 Qe2', 'Llevar el caballo de c6 a f5 por e7', [
      ['Tomar en g3 para doblarle los peones', 'Tras hxg3 su columna h se abre hacia tu rey.'],
      ['Saltar a e4 directamente con el caballo', 'Hay que calcular: tras los cambios, el alfil de g3 toma en d6 y pierdes material.']],
    'Su alfil de g3 es la pieza que sostiene Ce5. Un caballo en f5 lo ataca y, si se cambia, lo haces en tus condiciones.', 'Ne7 {Rumbo a f5.} Rad1 Nf5 e4 dxe4 {Abres la diagonal de b7.} Nxe4'),
    P(LN + 'Bg3 O-O Bd3 b6 Ne5 Bb7 Nxc6 Bxc6 Nf3', 'Ganar espacio con ...a5-a4 y saltar a e4', [
      ['Cerrar el centro con ...c4', 'Alivias la tensión y su ruptura e4 gana fuerza.'],
      ['Cambiar los alfiles en g3', 'Abres la columna h contra ti sin necesidad.']],
    'Han gastado tiempo cambiando un caballo. No hay ataque contra tu rey, así que ganas espacio donde tienes más peones avanzados.', 'a5 O-O a4 {Fijas su flanco de dama.} a3 Ne4 {Y ahora la casilla central.} Bxd6 Nxd6'),
  ],
};
