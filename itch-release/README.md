# Publicar Astral Jump 1.2.0 en itch.io

Todo lo necesario para rellenar la página `david7ce.itch.io/astral-jump`, en el
mismo orden que el formulario de itch («Edit game»). Copia y pega cada valor.

## Qué hay en esta carpeta

| Archivo                       | Para qué                                                                                                                                           |
|-------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------|
| `astral-jump-1.2.0.html`      | **El juego entero en un solo archivo** (1,3 MB). Se sube tal cual a itch, se puede incrustar en un `<iframe>` o abrir con doble clic sin servidor. |
| `astral-jump-1.2.0.zip`       | El mismo build en zip, con `index.html` en la raíz y rutas relativas, probado servido desde una subcarpeta como hace itch. Usa uno de los dos.     |
| `description.md`              | Título, URL y descripción corta.                                                                                                                   |
| `description.html`            | Descripción larga, lista para pegar (solo inglés).                                                                                                 |
| `images/1.1.5/embed-bg-960x540.png` | Imagen del marco antes de «Run game» (Edit theme → Embed BG); fuente en `.cover/embed.html`.                                                       |
| `images/1.1.5/sphere-and-cord.gif` | La esfera en 1-1 y el farol de 3-1 en movimiento. |
| `images/1.1.5/cover-630x500.png`    | Portada (tamaño recomendado por itch).                                                                                                             |
| `images/1.1.5/cover-1260x1000.png`  | La misma portada al doble, por si la quieres más nítida (itch acepta la misma proporción).                                                         |
| `images/1.1.5/screenshot-0*.png`    | 9 capturas a 1280×720, en inglés, sin repetir el nombre del juego ni el de un capítulo.                                                            |
| `.cover/`                     | La fuente de la portada (HTML + fondo), por si hay que regenerarla. No se sube.                                                                    |

## Campos del formulario

**Title**
```
Astral Jump
```

**Project URL** — se queda `astral-jump` (ya existe).

**Short description or tagline**
```
Hold SHIFT. Leave your body. Walk through the wall.
```

**Classification** — `Games`

**Kind of project** — `HTML` (se juega en el navegador)

**Release status** — `Released` (el juego está completo: trece salas, final, créditos y ático). Si prefieres seguir iterando tras el jam, `In development` también es válido.

**Pricing** — `0.00€ or donate` · *Suggested donation*: `2.00€`
(Si no quieres el aviso de donación al descargar, `No payments`.)

**Uploads**
1. *Upload files* → `astral-jump-1.2.0.html` (recomendado: un solo archivo) o `astral-jump-1.2.0.zip`.
2. Marca **«This file will be played in the browser»**.
3. Borra el *External file* antiguo (el enlace al zip `v0.1.0`): es una versión vieja y confunde.

**Embed options**
- Modo: **Embed in page**, tamaño manual **960 × 540** (la resolución nativa del juego; con fullscreen se escala nítido).
- Marca **Mobile friendly** (tiene mando táctil) → *Orientation*: `Landscape`.
- Marca **Fullscreen button**.
- *Enable scrollbars*: **no**. *SharedArrayBuffer support*: **no**.
- Si itch solo ofrece «Click to launch in fullscreen», también funciona, pero el embed en la página se ve mejor en la portada del jam.

El juego arranca **en inglés** aunque el sistema esté en español; en el título, `L` cambia a español y la elección se recuerda por navegador.

**Description** — pega `description.html` en la vista de código del editor (botón `<>`).

**Genre** — `Platformer`

**Tags** (máximo 10; sin repetir género ni plataforma)
```
pixel-art, 2d, singleplayer, short, atmospheric, time-manipulation, gamepad, game-off, astral, story-rich
```

**AI generation disclosure** — `Yes`
- Tipos: **Code**, **Graphics**, **Sounds**, **Text & Dialog**.
  - Graphics y Sounds porque los píxeles y el audio los genera código escrito con IA (no hay imágenes ni audio generados por modelos de imagen o sonido).
  - Text & Dialog porque parte de los textos (por ejemplo, la despedida de Lumen en la 3-3) se escribieron con IA. Si revisas y reescribes tú todos los textos, puedes desmarcarlo.
- **Statement of AI usage**:
```
Code, the procedural pixel art (drawn in code, no image files), the synthesised Web Audio sound, most of the story text and part of the level design were made with AI assistance — OpenCode and Claude Code, using DeepSeek V4.1 Flash, GPT-6 Luna, Claude Sonnet 5.5 and Claude Opus 5.5. Game concept, direction, design decisions, playtesting and the final review are by the author. No image, sound or music generator models were used, and the build contains no image, font or audio files.
```

**App store links** — vacío.

**Custom noun** — vacío (queda «game»).

**Download & install instructions** — si además ofreces el `.html` como descarga para jugar sin conexión:
```
Download astral-jump-1.2.0.html and open it in any modern browser (double click). No install, no internet needed. Each player name keeps its own save, record and attic in that browser.
```

**Community** — `Comments` (lo normal en un jam: los jugadores dejan su opinión ahí).

**Visibility & access** — `Public` cuando lo hayas probado en la propia página (ver «Antes de publicar»).

**Theme** (Edit theme) — BG `#080a1c`, BG 2 `#11142b`, Text `#d5dbec`, Link `#8fe6ff`, Headers y Buttons `#f2c46b`, Screenshots `Sidebar`, Embed BG `embed-bg-960x540.png`

**Cover image** — `images/1.1.5/cover-630x500.png`

**Gameplay video or trailer** — opcional; no hay vídeo.

**Screenshots** (en este orden)
1. `sphere-and-cord.gif` — cruzar el muro de 1-1 y llevar el cuerpo a un farol
2. `screenshot-01-sphere.png` — la esfera, el cordón de plata y el muro de 1-1
3. `screenshot-04-cord.png` — cordón de oro y sierra en 3-2
4. `screenshot-05-climb.png` — subida a un farol en 3-5
5. `screenshot-03-stalker.png` — el acechador y el cuerpo vacío en 2-3
6. `screenshot-06-bell.png` — la campana y el amanecer
7. `screenshot-02-wheels.png` — las ruedas de medianoche
8. `screenshot-07-attic.png` — el ático, con la esfera sobre el muro
9. `screenshot-09-tutorial.png` — el tutorial

## Antes de publicar

1. Guarda la página en `Draft`, pulsa **View page** y juega 1 minuto dentro del iframe de itch: título, empezar, proyectarte con Shift.
2. Comprueba que el botón de pantalla completa funciona.
3. Pásalo a `Public`.
4. Envía la entrada al jam: <https://itch.io/jam/game-off-2026> → *Submit your project* (cierre **1 dic, 21:37 hora de Canarias**). El push a GitHub no inscribe.

## Qué cambió en 1.2.0 respecto a 1.1.8

- Historia nueva, de la intro al final; Lumen habla con el astral y quien acecha sube detrás de quien juega.
- La luz es una esfera que la piedra corta; los enemigos cambian a un cuerpo de luz.
- Falsas luces en la 3-4; si se salta al embestidor mientras corre, tropieza.
- La campana suena en re, el último muro desaparece y cada jugador deja un farol con su nombre.
- Bestiario en el menú; el cielo tiene la hora de cada sala; fuera la ciudad del fondo.
- Las plataformas móviles ya no quedan detrás del escenario y dejan aparecer al cuerpo encima.
- Récords nuevos: los de antes se guardan y no se comparan.
- Quien habla contigo es un lugar a salvo.

## Qué cambió en 1.1.8 respecto a 1.1.7

- La luz convierte a los enemigos en seres luminosos durante cuatro segundos; la campana final, para siempre.

## Qué cambió en 1.1.7 respecto a 1.1.6

- La luz se llama «dormir»: Zzz sobre el enemigo, y en el móvil el botón brilla cuando sirve.
- En la intro el cuerpo se duerme de pie y el astral sale de él.

## Qué cambió en 1.1.6 respecto a 1.1.5

- Luces escondidas: solo se ven bajo la esfera y dan energía al astral.
- SHIFT del móvil más grande, separado del borde y centrado con el stick.

## Qué cambió en 1.1.5 respecto a 1.1.4

- Marcador en una línea, con símbolos y sin banda oscura; el nombre de la sala pasa a la pausa.
- La tecla SHIFT solo sale en el tutorial y la 1-1, y nunca en el móvil.

## Qué cambió en 1.1.4 respecto a 1.1.3

- Móvil: vida, barra, textos y cámara más grandes; stick y SHIFT más pequeños.

## Qué cambió en 1.1.3 respecto a 1.1.2

- Soltar SHIFT sale siempre del astral: con suelo firme, ahí; si no, en el cuerpo. En el móvil se mantiene pulsado.
- Móvil: stick, botones y tarjetas grandes, cámara más cerca, pantalla completa, y tocar dos veces un cuerpo para jugar.
- Tutorial y controles según el dispositivo.

## Qué cambió en 1.1.2 respecto a 1.1.1

- Móvil: solo cruceta y SHIFT (y LIGHT desde el capítulo 2), más pequeños; ▲ salta y las esquinas son diagonales.

## Qué cambió en 1.1.1 respecto a 1.1.0

- Móvil: cruceta, botón SHIFT y el juego girado en vertical para llenar la pantalla.
- Abajo sirve: agacharse, lanzarse y, con salto, bajar de una repisa.
- Portada y capturas nuevas.

## Qué cambió en 1.1.0 respecto a 1.0.0

- Intro y tutorial interactivo; los dos se pueden saltar.
- Continuar con otro cuerpo, mapa con arriba y abajo, y WASD + E en todos los menús.
- Pausa nueva: iconos, volumen arrastrable y controles; el ratón acierta en toda la fila.
- Móvil: ASTRAL se activa y desactiva con un toque; pausa y pantalla completa.
- Cordón tenso desde el pecho, barra y tecla SHIFT más pequeñas, campana final nueva.
- Licencia PolyForm Strict; el zip y el HTML llevan las licencias, también la de Phaser.

## Qué cambió en 1.0.0-rc.2 respecto a rc.1

- La campana cuelga en la 3-5: al llegar da tres campanadas y amanece.
- Sonidos propios del embestidor, el acechador, la sierra, el eco y las lámparas.
- El astral se estira y deja más estela al acelerar.
- «Cordón» en todos los textos; las historias de capítulo se escriben letra a letra.

## Qué cambió en 1.0.0-rc.1 respecto a 0.7.4

- El cordón (plata, oro en la torre) no se rompe con nada; la sierra solo hiere al astral que toca.
- El astral es más rápido, acelera al mantener la dirección y frena al soltar.
- Textos y diálogos más bajos, a la medida de lo que dicen, escritos letra a letra con sonido.
- Las lámparas ya no cambian de tamaño.

## Qué cambió en 0.7.4 respecto a 0.7.3

- Textos de ayuda con fondo, SHIFT sin «held», columnas detrás de los personajes y acechador de la 2-3 dos casillas más lejos.

## Qué cambió en 0.7.3 respecto a 0.7.2

- Esfera de éter: luz y volutas que giran, sin líneas.
- Las lámparas se encienden la primera vez que se pasa, también saltando, y sin círculo.
- Tecla SHIFT más pequeña y pegada a la barra.

## Qué cambió en 0.7.2 respecto a 0.7.1

- **Esfera en vez de círculo:** nace del cuerpo; dentro el mundo es astral y en su borde vuelve a ser material.
- **Altares y faroles** se encienden con luz suave al pasar y quedan como zona segura: nadie entra ni golpea.
- **Sin pociones de vida:** el altar de cada sala devuelve un corazón, una vez.
- **El cuerpo avisa** (rojo y sonido) cuando algo se acerca. Botón ▼ en móvil.

## Qué cambió en 0.7.1 respecto a 0.7.0

- **Mapa del mundo:** cada sala es un cuadro con el cielo de su capítulo y un emblema.
- **Plataformas:** el astral las atraviesa todas (repisas, móviles y ruedas), se posa encima y baja con ↓ o S.
- **Alcance del astral** visible en todo el juego: 14, 12 y 8 casillas según el capítulo.
- **Lámparas:** guardan una sola vez y sin destello. Cada voz alarga la barra.

## Qué cambió en 0.7.0 respecto a 0.6.4

- **Cada capítulo tiene su regla.** 1: el cuerpo te sigue. 2: el cuerpo vacío está en peligro. 3: un hilo te ata a él y solo un farol lo mueve.
- **Bestiario en los dos planos:** embestidor, acechador, buscador, cambiante, cortahílos y eco.
- **Luz** (E, X del mando, botón LIGHT) desde el capítulo 2.
- **Capítulo 3 rehecho** y sala nueva 3-5, trece en total. Los récords de doce salas quedan aparte.
- **Medianoche**, frases de Iris, Nao y Vero, barra más larga por capítulo, pausa al perder el foco.
- Un golpe en el astral devuelve al cuerpo y obliga a soltar SHIFT; antes podía dejarte dentro de un muro.
- Las capturas y el GIF siguen siendo de la 0.6. La 0.6.4 ya no está empaquetada: se rehace desde el commit `0327f83`.

## Qué cambió en 0.6.4 respecto a 0.6.3

- Las sombras ya no atraviesan los muros.
- La reserva de energía se recarga más rápido (de 2 a 3,5 por segundo, hasta el 25 %).

## Qué cambió en 0.6.3 respecto a 0.6.2

- El mapa muestra una miniatura de cada sala, y un candado en las bloqueadas.

## Qué cambió en 0.6.2 respecto a 0.6.1

- Esperar solo rellena el 25 % de la barra (marca dorada); cada sala empieza llena y el salto astral cuesta 22.
- El astral va más despacio y planea: menos inclinación y menos estela.
- Marcador apilado con aire entre título, vidas y energía, y una tecla SHIFT que muestra si está pulsada, bloqueada o buscando suelo.

## Qué cambió en 0.6.1 respecto a 0.6.0

- El cuerpo astral pierde las alas: planea, se inclina con el movimiento y deja estela.
- **Salto astral:** dos toques de salto mientras te proyectas avanzan cinco casillas a través de muros; un velo lo detiene.
- Puertas animadas, con una secuencia propia en la última.
- Arreglado: salir o reiniciar proyectado dejaba el tiempo a 2,5× y la música apagada; el ático borraba la partida guardada.

## Qué cambió en 0.6.0 respecto a 0.5.2

- **Velos:** barreras que detienen al astral y dejan pasar al cuerpo. Obligan a alternar; ya no se cruza media sala volando.
- **Tres salas nuevas** (1-4, 2-4 y 3-4), doce en total, y velos en 1-3, 2-3 y 3-3.
- **Récords por número de salas:** los de la torre de nueve se conservan aparte, debajo.
- El mapa marca con ◆ las salas con esquirlas pendientes; volumen de música y efectos por separado en la pausa; columnas en primer plano.
- «Shadow/sombra» pasa a «astral self/cuerpo astral».

## Qué cambió en 0.5.2 respecto a 0.5.1

- **Panel «¿Quién juega?»** con una tarjeta por jugador (retrato, capítulo, récord, salas, esquirlas y ático). El campo de nombre solo aparece al crear (`N`) o renombrar (`F2`).
- Mantener pulsada la `X` ya no borra un jugador, y `Esc` responde «no».

## Qué cambió en 0.5.1 respecto a 0.5.0

- **Menú del título** en una sola lista, con Continuar primero si hay partida; empezar de cero pide confirmación. El ático aparece bloqueado con su cuenta de esquirlas.
- **Tiempos (`B`)**: tabla local con la mejor partida de cada jugador y cuerpo en ese navegador. El ático y las repeticiones del mapa no cuentan.
- Las descripciones de los personajes ya no se cortan y el texto de Nao es neutro en español.

## Qué cambió en 0.5.0 respecto a 0.4.0

- Nueve salas: las tres de cierre de capítulo (1-3, 2-3, 3-3) están diseñadas a mano. Antes eran la misma sala generada tres veces.
  - **1-3 La galería rota**: dos muros que no se pueden saltar, un puente astral sobre un pozo y una cornisa sobre pinchos.
  - **2-3 El corredor de las horas**: una plataforma móvil y una rueda sobre pozos, y una losa astral vigilada por un fuego fatuo.
  - **3-3 El último tránsito**: un muro hasta el cielo, un pozo largo (plataforma móvil o losas astrales), una escalera sobre pinchos, la despedida de Lumen y la puerta astral como final (antes la partida terminaba saliendo por el borde de un pasillo).
- **Arreglo importante para itch:** el build usaba rutas absolutas (`/assets/...`). Itch sirve el juego desde una subcarpeta, así que el zip 0.4.0 se habría quedado **en negro**. Ahora las rutas son relativas y `npm run zip` se niega a empaquetar si vuelven a ser absolutas o si el zip trae rutas con `\`.
- **Un mundo y una hora por capítulo.** El umbral va del atardecer a la noche sobre una ciudad de torres; las ruedas son una medianoche de latón con engranajes; la torre astral sube sobre un mar de nubes y amanece; el ático tiene aurora y estanterías de nombres. La hora avanza a lo largo de todo el capítulo (al empezar la 1-1 atardece, al acabar la 1-3 es de noche) y una capa de luz tiñe la escena con esa hora; al proyectarte la luz se aclara.
- **HTML único:** `npm run release` genera el zip y `astral-jump-<versión>.html` con todo dentro.
- **Jugadores locales:** al abrir el juego pregunta quién juega; cada nombre tiene su partida, su récord y su ático en el navegador (sin cuenta ni servidor, igual en itch que en el HTML único). `P` cambia de jugador desde el título, `F2` lo renombra y `X` dos veces lo borra. La partida antigua se recupera como «Jugador 1» la primera vez.
- Créditos actualizados con Claude Code / Claude Opus 5.5.

La dificultad de las salas nuevas está comprobada con pruebas automáticas (alturas de salto, enemigos, pociones) y en el navegador, pero no con una partida completa de principio a fin: conviene que la juegues entera una vez antes de publicar.
