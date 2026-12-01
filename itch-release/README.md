# Publicar Astral Jump 1.0.0 en itch.io

Todo lo necesario para rellenar la página `david7ce.itch.io/astral-jump`, en el
mismo orden que el formulario de itch («Edit game»). Copia y pega cada valor.

## Qué hay en esta carpeta

| Archivo                       | Para qué                                                                                                                                           |
|-------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------|
| `astral-jump-1.0.0.html`      | **El juego entero en un solo archivo** (1,3 MB). Se sube tal cual a itch, se puede incrustar en un `<iframe>` o abrir con doble clic sin servidor. |
| `astral-jump-1.0.0.zip`       | El mismo build en zip, con `index.html` en la raíz y rutas relativas, probado servido desde una subcarpeta como hace itch. Usa uno de los dos.     |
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
1. *Upload files* → `astral-jump-1.0.0.html` (recomendado: un solo archivo) o `astral-jump-1.0.0.zip`.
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
Download astral-jump-1.0.0.html and open it in any modern browser (double click). No install, no internet needed. Each player name keeps its own save, record and attic in that browser.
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
