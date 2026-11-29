# Publicar Astral Jump 0.5.0 en itch.io

Todo lo necesario para rellenar la página `david7ce.itch.io/astral-jump`, en el
mismo orden que el formulario de itch («Edit game»). Copia y pega cada valor.

## Qué hay en esta carpeta

| Archivo | Para qué |
|---|---|
| `astral-jump-0.5.0.html` | **El juego entero en un solo archivo** (1,3 MB). Se sube tal cual a itch, se puede incrustar en un `<iframe>` o abrir con doble clic sin servidor. |
| `astral-jump-0.5.0.zip` | El mismo build en zip, con `index.html` en la raíz y rutas relativas, probado servido desde una subcarpeta como hace itch. Usa uno de los dos. |
| `description.md` | Título, URL y descripción corta. |
| `images/cover-630x500.png` | Portada (tamaño recomendado por itch). |
| `images/cover-1260x1000.png` | La misma portada al doble, por si la quieres más nítida (itch acepta la misma proporción). |
| `images/screenshot-0*.png` | 8 capturas a 1280×720, en inglés, en el orden de subida recomendado abajo. |
| `.cover/` | La fuente de la portada (HTML + fondo), por si hay que regenerarla. No se sube. |

## Campos del formulario

**Title**
```
Astral Jump
```

**Project URL** — se queda `astral-jump` (ya existe).

**Short description or tagline**
```
Leave your body to walk through walls, slow time and fly, while the blue bar pays for every second.
```

**Classification** — `Games`

**Kind of project** — `HTML` (se juega en el navegador)

**Release status** — `Released` (el juego está completo: nueve salas, final, créditos y ático). Si prefieres seguir iterando tras el jam, `In development` también es válido.

**Pricing** — `0.00€ or donate` · *Suggested donation*: `2.00€`
(Si no quieres el aviso de donación al descargar, `No payments`.)

**Uploads**
1. *Upload files* → `astral-jump-0.5.0.html` (recomendado: un solo archivo) o `astral-jump-0.5.0.zip`.
2. Marca **«This file will be played in the browser»**.
3. Borra el *External file* antiguo (el enlace al zip `v0.1.0`): es una versión vieja y confunde.

**Embed options**
- Modo: **Embed in page**, tamaño manual **960 × 540** (la resolución nativa del juego; con fullscreen se escala nítido).
- Marca **Mobile friendly** (tiene mando táctil) → *Orientation*: `Landscape`.
- Marca **Fullscreen button**.
- *Enable scrollbars*: **no**. *SharedArrayBuffer support*: **no**.
- Si itch solo ofrece «Click to launch in fullscreen», también funciona, pero el embed en la página se ve mejor en la portada del jam.

**Description** — el texto largo está en `docs/ITCH.md` (inglés y español); para algo breve basta la descripción corta de `description.md`.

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
Code, the procedural pixel art (drawn in code, no image files), the synthesised Web Audio sound and parts of the story text were written with AI assistance — OpenCode and Claude Code, using DeepSeek V4.1 Flash, GPT-6 Luna, Claude Sonnet 5.5 and Claude Opus 5.5. Game design, direction, level choices and the final review are by the author. No image, sound or music generator models were used, and the build contains no image, font or audio files.
```

**App store links** — vacío.

**Custom noun** — vacío (queda «game»).

**Download & install instructions** — si además ofreces el `.html` como descarga para jugar sin conexión:
```
Download astral-jump-0.5.0.html and open it in any modern browser (double click). No install, no internet needed. Each player name keeps its own save, record and attic in that browser.
```

**Community** — `Comments` (lo normal en un jam: los jugadores dejan su opinión ahí).

**Visibility & access** — `Public` cuando lo hayas probado en la propia página (ver «Antes de publicar»).

**Cover image** — `images/cover-630x500.png`

**Gameplay video or trailer** — opcional; no hay vídeo.

**Screenshots** (en este orden)
1. `screenshot-03-wall-material.png` — el umbral al atardecer, ante el muro
2. `screenshot-04-wall-astral.png` — la misma pared, proyectado
3. `screenshot-05-wheels.png` — medianoche de latón en las ruedas
4. `screenshot-06-final-stair-astral.png` — volando sobre los pinchos en la 3-3, al alba
5. `screenshot-08-attic.png` — la aurora del ático
6. `screenshot-09-players.png` — «Who's playing?»: tres jugadores con su récord y su ático
7. `screenshot-01-title.png` — título y elección de cuerpo
8. `screenshot-02-story.png` — tarjeta de historia
9. `screenshot-07-credits.png` — créditos con tiempo y récord

## Antes de publicar

1. Guarda la página en `Draft`, pulsa **View page** y juega 1 minuto dentro del iframe de itch: título, empezar, proyectarte con Shift.
2. Comprueba que el botón de pantalla completa funciona.
3. Pásalo a `Public`.
4. Envía la entrada al jam: <https://itch.io/jam/game-off-2026> → *Submit your project* (cierre **1 dic, 21:37 hora de Canarias**). El push a GitHub no inscribe.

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
