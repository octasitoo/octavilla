# Guía de uso de Octavilla

La idea es sencilla: **juegas, la app encuentra en qué fallas y te lo hace practicar hasta que deja de pasarte.** Con 10 o 15 minutos al día basta.

[Abrir la app](https://octasitoo.github.io/octavilla/) · [Instalarla](README.md#instalarla-en-android)

## El primer día

1. **Trae tus partidas.** En **Hoy**, escribe tu usuario de chess.com y pulsa **Importar partidas**. Se cargan las de los últimos tres meses de blitz, rápidas y por correspondencia. Puedes cambiar los ritmos en **Partidas > Usuario y ritmos de juego**.
2. **Analiza al menos 5; mejor 20.** Pulsa **Analizar 10** y deja la app abierta. Cada partida tarda unos 10 segundos en un ordenador y algo más en el móvil. Mientras tanto puedes entrenar. Con 5 partidas aparece el informe y con 20 puedes compararte con tus rivales.
3. **Ajusta el nivel de los problemas.** Empiezas en 1000. Si son demasiado fáciles, ve a **Problemas** y pulsa **Más difícil** (sube 100 puntos cada vez). Los 15 primeros problemas también ajustan el nivel más deprisa.
4. **Haz la sesión de Hoy.**

## Cada día: la sesión de Hoy

Pulsa **Empezar** y sigue el orden que te propone. Mezcla problemas de tu nivel, errores de tus partidas, un plan de medio juego y aperturas. Lo que fallas vuelve al día siguiente. Lo que aciertas vuelve cada vez más tarde: 1, 3, 7, 16, 35 y 90 días.

Para que funcione de verdad:

- **Calcula antes de mover.** Busca la jugada y la respuesta del rival, y solo entonces mueve. Acertar probando no enseña nada.
- **Si dudas, usa Pista antes que adivinar.** Resolver con pista no te sube ni te baja el nivel.
- **Cuando falles, lee por qué.** La app enseña la respuesta del rival en el tablero. Al final puedes mover las piezas y probar tus ideas con Stockfish.
- **Mejor poco y a diario** que una hora el domingo: el repaso depende de los días que pasan.

<img src="capturas/hoy.jpg" width="220" alt="Pantalla Hoy"> <img src="capturas/informe.jpg" width="220" alt="Informe de tus partidas">

## Cada semana: el informe

1. En **Partidas**, pulsa **Buscar partidas nuevas** y después **Analizar**.
2. En **Progreso > Tu juego**, mira **Qué trabajar ahora**. El número rojo es lo que te cuesta cada punto por partida.
3. Toca el primero, repasa las jugadas y pulsa el botón de practicar, si aparece.
4. **Trabaja solo ese punto durante la semana.** Es más útil que querer arreglarlo todo a la vez.

En **Tú y tus rivales**, fíjate solo en lo que pone «Peor» o «Mejor». «Quizá» y «Parecido» quieren decir que todavía no hay datos para asegurarlo.

## Un plan para la semana

| Día | Además de la sesión de Hoy | Tiempo |
| --- | --- | --- |
| Lunes | Informe y el punto que más te cuesta | 15 min |
| Martes | **Sin pista**, una ronda de diez | 10 min |
| Miércoles | Una etapa de tu apertura | 10 min |
| Jueves | **Encontrar un plan** y jugarlo contra Stockfish | 15 min |
| Viernes | Uno o dos **finales básicos** | 10 min |
| Fin de semana | Juega partidas lentas y analízalas | Lo que quieras |

Si un día solo tienes diez minutos, haz la sesión de Hoy y nada más.

## Las secciones, una a una

### Problemas

- **Resolver problemas:** a tu nivel. Acertar a la primera lo sube y fallar lo baja.
- **Sin pista:** puede haber una táctica, un peligro o nada especial. Es lo más parecido a una partida. Pregúntate primero qué amenaza el rival y después mira tus jaques y capturas.
- **Finales básicos:** los juegas contra Stockfish. Si una jugada estropea el resultado, se deshace y te explica por qué. Repítelos hasta que ponga «Sin fallos».
- **Temas:** cada uno empieza con dos ejemplos guiados. Úsalos para reforzar la táctica que más se te escape.

### Aperturas

- **Céntrate en una línea con blancas y otra con negras.** No empieces otra hasta llevar estas bastante avanzadas.
- Sigue las etapas en orden: ideas, línea principal, variantes, trampas, planes, posiciones y examen. La app marca siempre **Lo siguiente** y solo te pregunta por aperturas cuya línea principal ya has aprendido.
- **Entiende los planes antes de memorizar jugadas.** Cuando el rival se salga de la teoría, es lo que te quedará.
- **Encontrar un plan** enseña un método para saber qué hacer cuando no hay táctica. **De mis partidas** usa posiciones donde fuiste perdiendo ventaja poco a poco.
- **Dónde te sales del plan** muestra en qué jugada dejas tu apertura.

### Partidas

- Toca una para verla jugada a jugada. **Mi fallo** salta a tus errores.
- **Antes de mirar la solución, piensa qué habrías jugado.** Si tienes una idea, mueve las piezas y Stockfish te responderá.
- Las de torneo se añaden pegando el PGN en **Añadir una partida de torneo**.
- En **De maestros** hay partidas ya analizadas. Con el filtro de apertura puedes ver cómo se juega la tuya.

### Progreso

- **Tu juego** es el informe de tus partidas. **Tu estudio** es lo que has entrenado y la copia de seguridad.
- **Practicar mis errores** repasa tus propios fallos sin esperar a la sesión diaria.

## Qué significan los símbolos

La app mide cuánto bajan tus opciones de ganar con cada jugada:

| Valoración | Opciones que pierdes |
| --- | --- |
| Excelente | Hasta 2 puntos |
| Buena | Hasta 5 |
| Imprecisión | Hasta 10 |
| Error | Hasta 20 |
| Error grave | Más de 20 |

Se convierten en ejercicios los errores en los que había algo importante: un mate corto, material que podías ganar o una amenaza que tenías que parar. Las jugadas finas, que solo mejoran la posición, se guardan y empiezan a salir cuando tu nivel de problemas llega a 1900. Mientras tanto las ves en el analizador y en tu informe. Tampoco cuentan las jugadas hechas con muy poco tiempo ni las posiciones ya perdidas.

## Guarda una copia

Tus datos están solo en tu dispositivo: si borras los datos de Chrome, se pierden. En **Progreso > Tu estudio > Guardar copia** se descarga un archivo; guárdalo una vez al mes. Con **Cargar copia** lo recuperas o lo pasas a otro dispositivo.

## Si algo no va

- **No salen partidas nuevas:** revisa el usuario, los ritmos marcados y la conexión.
- **El análisis se para:** deja la app abierta y en primer plano. Lo ya analizado queda guardado.
- **No ves la última versión:** ciérrala del todo y ábrela con conexión dos veces. La primera la descarga y la segunda la usa.