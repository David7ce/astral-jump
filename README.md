# Astral Jump

A pixel-art platformer about **astral projection**, made for
[Game Off 2026](https://itch.io/jam/game-off-2026) (theme **SHIFT**).

You are an oneironaut climbing a tower that stopped at midnight. Your body cannot
cross its walls; your astral self can. Hold **Shift** to leave the body: the world
slows to a crawl, the walls stop being walls, and a bar pays for every second.

**Play it on [itch.io](https://david7ce.itch.io/astral-jump)**, the only official page, or
[download the latest build](https://github.com/David7ce/astral-jump/releases/latest).

> © 2026 David7ce. Source-available, [not open source](LICENSE): copies, builds and
> modified versions may not be published. [Contributions](CONTRIBUTING.md), translations
> included, are welcome here and credited.

## Play

- `←` `→` or `A` `D` — walk · `Space`, `↑` or `W` — jump (hold for height, tap for a short hop)
- `Shift` — astral projection, **held** while you want it; in the astral, **hold jump to fly, tap it twice for an astral jump**
- A new game opens with a short intro and, the first time, an **interactive tutorial**, which can be skipped (`T`, the button or the pause menu). The title menu brings the tutorial back and lists every control.
- `↓` or `S` — crouch, dive in the air, twice (or with jump) to drop from a ledge. A phone held upright shows the game turned, filling the screen.
- Scroll through each room to its door: every room, passage included, ends at a door.
- `E` — shine, from chapter 2: whoever is near, with no stone between, turns into a luminous, harmless being for four seconds, for a little energy (X on a pad, ☀ on a phone)
- `Esc` — pause and settings (language, mute, restart, title) · `R` — restart the room · `M` — mute
- Title menu: `↑` `↓` choose, `←` `→` body, `Enter` activate. Shortcuts: `C` continue, `L` language (the game opens in English), `V` world map, `B` times, `T` the attic once unlocked, `P` players. The **bestiary** fills up as you meet them
- **Players.** The first time you open the game it asks for a name; that name keeps
  its own run, its own record and its own attic in this browser. `P` on the title
  switches player or adds another one, without touching the others.
- The world map groups rooms by chapter. Select an unlocked room with WASD or arrows and
  Enter, a controller, or a click. Completing a room unlocks the next one.
  Map replays return to the map and do not overwrite the active saved run.
- **Gamepad**: left stick or D-pad to move, A/✕ jump, B/○ or a trigger to project, Start to pause; the same buttons move through the menus.
- On a phone the on-screen pad appears while a room is played: a cross (the thumb can slide over it), with up to jump and the corners for two directions at once, SHIFT (**a switch: tap to leave, tap to come back**) and LIGHT from chapter 2.
- Menus answer to `W` `A` `S` `D`, the arrows, `E`, Enter, the mouse, a finger or a controller. **Continue** goes on with whichever body is selected.

## The two worlds

| | Material | Astral |
| --- | --- | --- |
| Ground (`#`) | solid | solid |
| Ledges, movers and wheels (`=`) | solid | pass through, rest on top, `↓` drops |
| Walls (`W`) | solid | **pass through** |
| Astral bridges (`~`) | a faint outline; where the astral has stood they **hold you for four seconds** | solid, walk on them, `↓` drops; never up through them |
| Veils (`V`) | **walk through** | solid, floor to ceiling |
| Spikes (`^`) | hurt | hurt |
| Shades (`e`), chargers (`c`), stalkers (`h`) | hurt on touch | harmless to the astral; from chapter 2 they hit **the body left behind** |
| Turncoats (`g`) | walk, hurt on touch | **rise and chase** |
| Wisps (`w`), seekers (`k`) | harmless | **hurt on touch**; seekers chase |
| Lanterns (`L`) | fill the bar | let go next to one and your body goes there |
| Gates | solid until the body weighs on their plate | same |
| Movement | walk and jump | **fly**: hold jump to rise, soft gravity when you let go |
| Time | normal | ×2.5 slower, the astral is faster and gathers speed |

There are three hearts, for everyone (one in Midnight). The astral bar drains while projected (16/s,
characters vary, about seven seconds with Iris) and waiting gives back only a quarter of it (3.5/s for Iris, after a two-second delay); every room starts with a full bar. Empty it and projection locks for
a moment. Potions refill it; each shard is something let go of on the way up, and gives a little
energy. There are no life potions: each room has one altar, and lighting it gives a
heart back. A lit altar or lantern is a **safe place**, and so is whoever talks to you: no enemy enters.

You cannot come back to the body inside a wall or in mid-air: the projection holds until your feet are on something that exists in
both worlds. If the bar runs out while you are somewhere impossible, the game
nudges you to the nearest free tile.

A blow to either half wakes you up in your body.

## What changes as you climb

| | 1 · The threshold | 2 · The wheels | 3 · The astral tower |
| --- | --- | --- | --- |
| The body | follows the astral | follows, but it is **in danger** while empty | **stays**; only a lantern moves it |
| Range of the astral | 14 tiles | 12 | 8 |
| New enemies | shades, wisps | chargers, stalkers | seekers, turncoats, saws, the echo |
| New tools | astral jump | **light** (`E`) | lanterns, plates and gates |
| Bar | 100 %, waiting refills a quarter | 110 %, a quarter | 120 %, waiting refills it all |

Every voice you talk to lengthens the bar for the rest of the run. Lamps save once
each. Those numbers live in [`src/content/rules.ts`](src/content/rules.ts). **Midnight**
opens when the tower is finished: one heart, the body in danger from the first room,
every shade a charger and every wisp a seeker. It has its own record.

## Chapters

1. **El umbral** — the wall, the first astral bridge, and the broken gallery: walls in a row, a longer bridge and a ledge over spikes. *(1-1–1-4)*
2. **Las ruedas** — spinning wheels, shades, and the corridor of hours: a mover and a wheel over pits, then a bridge under a wisp. *(2-1–2-4)*
3. **La torre astral** — the cord: rooms climbed lantern by lantern, past saws,
   plates and echoes, up to the bell, which asks for everything at once. *(3-1–3-5)*
4. **El ático** *(hidden)* — opens from the title after a run ends with all nine
   shards: one room, the Archivist, and the book of those who climbed. *(4-1)*

Each chapter opens with a story card and closes with one; the flow between levels
is continuous (you walk through the door). Altars are save points: they write the
run to `localStorage`, and that is where you come back after dying.

Players are local: a name, a save, a record and an attic, one set per player, all
in the browser. There is no account and no server, so the itch build and the
single-file build behave exactly the same. The first launch after this existed
recovers the old single save as the first player (named `Jugador 1`; `F2` on the
player card renames it).

The title also has a local board of times: the best run of each player with each
body, in this browser. Attic runs and map replays never enter it.

Every run is on a clock. The HUD counts the time you actually play (the pause menu
does not), the credits compare it with your best, and the title keeps the record.

Finish a run with **all nine shards** and the title opens **El ático** (*the attic*):
a hidden fourth chapter with one room, the Archivist and the book with the names of
those who climbed. It is not part of the main run and never competes for the record.

Three bodies, one story: **Iris** (balanced), **Nao** (fast and light, the bar
drains faster) and **Vero** (slow and sturdy, cheaper projection). All of them have
three hearts; their stats are multipliers in
[`src/content/characters.ts`](src/content/characters.ts).

## Run it

```sh
npm ci
npm run dev      # http://localhost:5173
npm test         # level shape, allies, shard count
npm run build    # tsc --noEmit && vite build -> dist/
npm run zip      # astral-jump-<version>.zip, index.html at the root, for itch.io
npm run single   # astral-jump-<version>.html: the whole game in one file
npm run release  # both, plus the checks (relative paths, forward-slash zip entries)
```

In development, `?room=2-4&pill=1` (or `__jump('2-4', 1)` in the console) starts straight
in a room, on one of its pills. It is stripped from the published build.

## Structure

```
src/
  config.ts              tuning in one place (physics, astral, player)
  types.ts               the data model: chapters, levels, characters, save
  content/
    chapters.ts          the game as data: chapters, ASCII levels, allies, story
    emblems.ts           the emblem of each room on the world map
    tower.ts             chapter 3, the rooms of the thread
    rules.ts             what each chapter asks for, and Midnight
    voices.ts            what each body thinks
    tutorial.ts          the room of the lessons, outside the chapters
    level.ts             ASCII parser + which tiles are solid in each world
    characters.ts        the three bodies (palette + stat multipliers)
    strings.ts           every UI string, ES and EN, side by side
  core/
    art.ts               every visible pixel, generated at boot
    backdrop.ts          parallax sky and the astral sky that fades in
    events.ts            typed emitter: systems talk without knowing each other
    device.ts            touch or keyboard
    gamepad.ts           one poller for every pad, edges included
    input.ts             keyboard + pad + gamepad, edges vs held
    profiles.ts          local players: the book of names and which one is active
    save.ts              save and settings, keyed by the active player
    run.ts               progress: chapter, level, shards, checkpoint, clock
    time.ts              m:ss formatting for the HUD, the credits and the title
  systems/
    vitals.ts            hp + astral energy, no Phaser
    astral.ts            the projection state machine and its budget
    bestiary.ts          how every enemy thinks, no Phaser
    thread.ts            the leash, the lanterns and the echo
    tutorial.ts          which lesson the player is in, no Phaser
  entities/
    Player.ts            movement, coyote time, jump buffer, poses
    Enemy.ts             the enemies of both planes
    ThreadWorld.ts       the thread, plates, gates, cutters and echoes
    Lamps.ts             altars and lanterns: light, save, safe place
    Sphere.ts            the reach of the astral, and where its world ends
    Platforms.ts         moving platforms and spinner wheels, with carry
  audio/
    engine.ts            Web Audio graph: compressor, generated reverb, SFX
    music.ts             a 16th-note sequencer, one theme per chapter
  scenes/
    BootScene.ts         builds the textures and opens the right first card
    ProfileScene.ts      "who plays?": a card per player; create, rename or delete
    IntroScene.ts        the night the tower stopped, before a new game
    TitleScene.ts        character select, language, continue
    StoryScene.ts        chapter cards and the ending
    CreditsScene.ts      the roll of names, the run summary and the record
    GameScene.ts         the level: tiles, spawns, HUD, astral, doors
  ui/
    hud.ts               chapter, level, energy, life, shards, clock, toasts
    typewriter.ts        letter by letter, with its tick
    pause.ts             the pause menu
    controls.ts          the card of controls
    coach.ts             the steps of the tutorial
    keys.ts, icons.ts    drawn keys and icons
    pin.ts               fixes a container and its children to the screen
    dialogue.ts          typewriter box used by the allies
    touch.ts             DOM pad -> the same input as the keyboard
tests/
  levels.test.ts         guards the maps and the chapter shape
  time.test.ts           guards the clock format and the saved time
```

## Extending it

- **A chapter**: add an object to `CHAPTERS` in `src/content/chapters.ts` with
  `story`, `outro`, `theme` and `levels`. Nothing in the scenes changes; the
  story card, save point and music follow.
- **A level**: one more entry with an ASCII `map` and `objects`. Tiles are
  documented at the top of the file; `npm test` checks the spawn and the door
  have floor under them, and that every ally marked `n` has an ally object.
- **A tile or a pickup**: add the character to the parser in `level.ts`, draw it
  in `art.ts` (or reuse one), and handle it in `buildSpawns`.
- **A mechanic**: listen to the bus in `GameScene.wireEvents` and put the state
  machine in `src/systems/`. The astral bar is the reference: `Vitals` holds the
  numbers, `AstralSystem` the rules, the scene only reacts.
- **A character**: one entry in `characters.ts`; the sprite, the card and the
  stats all come from it.
- **A music theme**: one entry in `THEMES` in `music.ts` (bpm, four chords, a bell
  line).

## Audio

No files: the music is a step sequencer over chord progressions (pads, bass,
arpeggio, bell, brush) — one theme for the menu and a different one for each
chapter — and every sound is an oscillator or a noise buffer. A generated plate
reverb and a low-pass filter sit on the music bus; the filter closes while
projected, so the shift is audible. Browsers demand a gesture, so nothing plays
until the first click or key. `M` mutes, and the pause menu toggles it.

## Assets and licences

Copyright (c) 2026 David7ce. The game is source-available under the
[PolyForm Strict License 1.0.0](LICENSE): play it, read it and learn from it, but do not
publish copies or versions of it. [CONTRIBUTING.md](CONTRIBUTING.md) allows forks made to
contribute and asks for attribution. Versions up to 1.0.0 were released under MIT.

No images, fonts or audio files. [Phaser](THIRD-PARTY.md) is MIT. The
margin comments in `src/core/art.ts` are the art direction; the palettes are the
style guide. Code, procedural art and synthesised audio were built with OpenCode
and Claude Code, using DeepSeek V4.1 Flash 1017, gpt-6-luna, claude-sonnet-5.5 and
claude-opus-5.5.

## Status

Playable prototype, end to end: title → character → thirteen rooms → three story
cards → ending → credits. The mechanics were checked in a browser (movement, jump,
flight, wall phasing, the bar burning out, death and respawn, shards, the mover
carry, the wheels, dialogue, doors, pause and settings, the clock and the record,
the ending, the unlock and the attic chapter) and the maps were redesigned for
this pass — **the level difficulty is the owner's to playtest**, not something the
code can prove. What comes next: tune the rooms with real runs and a proper sound
pass by ear.
