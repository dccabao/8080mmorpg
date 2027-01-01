# Whispering Meadows: handoff for the next phase

Read this first, then `src/content/schema/`. Those files are the source of truth for every data shape.

## Product
Browser 2.5D isometric co-op action RPG for 4 friends. Ragnarok-style stats, cards and job change; storybook look; roguelike blessings; gacha paid only with in-game drops. One map. Target cost: $0 a month.

Phases: 1 schemas (done), 2 rooms, movement and basic auto-attack (done), 3 combat, enemies, juice and loot, 4 classes, ascendancy, drafts and gacha. Build one phase only, then stop.

## Decisions
- Phaser 4.3, React 19, Tailwind 4, Zustand, Zod 4, Vite 8, TypeScript 7, Vitest 5. Versions are pinned in package.json. The phaser package ships its own guides in `node_modules/phaser/skills/`; read those, since most examples online are for Phaser 3.
- PeerJS, star layout: one player's browser is the host and the only authority. Guests send input and receive snapshots. Static files on Vercel.
- The simulation runs in a Web Worker on the host. WebRTC objects stay on the main thread and messages are passed through. Reason: Chrome checks page timers only once a second when the tab is hidden.
- `src/sim` imports nothing from the DOM, Phaser, React or PeerJS. That keeps it testable and lets the same code move to a Node server later.
- All traffic goes through `src/net/transport.ts`, so PeerJS can be replaced by Colyseus or a plain WebSocket.
- 30 Hz simulation, 15 Hz snapshots. Snapshots carry a tick number; drop any older than the newest seen. PeerJS "unreliable" channels are unordered but still retransmit.
- Positions are tiles on a flat plane. Isometric projection (2:1, 128 x 64 tiles) lives only in `src/game/iso.ts`. Sort by x + y.
- Art is referenced by key only. `public/assets/manifest.json` maps keys to files. Missing keys draw a generated placeholder.
- Each player's save is a PlayerProfile in their own IndexedDB. The host validates it on join, changes it during play, and sends it back to be stored.
- All names and monsters are original. Do not copy names, art or text from Ragnarok Online or Tree of Savior.

## Rules
- New skills, cards, gear and blessings are data. They share one Effect and Action vocabulary (`schema/effects.ts`). Add a kind only when nothing existing can express it.
- Never rename a content id: saves store them.
- "flat" adds. "pct" values for one stat sum, then multiply once.
- Passive skill "stat" effects are multiplied by rank. Status and blessing effects are applied once per stack.
- An attacker's "enemies" and "allies" are relative to the caster, so boss attacks use the same actions.
- Dual wield: a Berserker may put a second one-handed weapon in the offhand slot.
- Ascending needs base level 10 and job level 10. Job level restarts at 1. Base skills are kept.
- Drops roll separately for each player who took part in the kill.
- Blessings are per player and last until the party wipes or the room closes.
- Gacha pity at pull N: if that rarity or better has not appeared in the last N - 1 pulls, pull N is upgraded.
- Every number in `src/content/data/` is untested in play.

## Commands
`npm install`, `npm run typecheck`, `npm test`. `npm run dev` serves the game on http://localhost:5173. `npm run build` writes the static site to `dist/`.

## Phase 2: done
Rooms of 4 by code, movement with prediction, auto-attack on the camp dummies, rejoining, saves with export and import. Tested with four windowless Edge browsers on one PC, including a hidden host tab. Not tested yet: players on different networks, and other browsers.

- `?player=2` in the address uses a second save, so one PC can run several players. In dev, the match screen has an "Add a test player" link.
- Snapshots are complete, not changes only. They travel on a second, unordered channel, so a dropped one must lose nothing.
- `src/net/host.ts` (HostRoom) owns seats and runs in the worker. `hostRelay.ts` carries its messages on the page. `src/app.ts` starts, joins, rejoins and ends matches.
- The client sends one input per simulation step while moving, and the host applies one per tick. `stepMove` is shared by both, so anything that changes movement speed must reach both sides.
- Clicking a target walks the client into range. The host only attacks while the player stands still.
- Trees and rocks come from `sim/scenery.ts` by tile position. They block players. Nothing about them is sent.
- `sim/loadout.ts` holds stand-in damage and max HP. Phase 3 replaces it with derived stats.
- Raise PROTOCOL in `net/codec.ts` when messages or content tables change.
- After editing files, restart `npm run dev` before driving the page from a script that imports `/src/...`, or the script gets a second copy of each module.
- No working relay (TURN) is set up: PeerJS's built-in ones did not answer on 2027-01-01. Two players behind strict networks may fail to connect. `api/turn.ts` is the planned fix if that happens.
- `npm run dev:wifi` also serves phones and other PCs on the same network. Those pages are plain http, where browsers hide features such as `crypto.randomUUID` and `navigator.clipboard`: use `content/uuid.ts` and `ui/copyText.ts`. Saves belong to one address, so localhost and the Wi-Fi address have separate characters.
- Hosting: Vercel's free plan, imported from GitHub, with the default Vite settings. Every push to `main` then publishes a new version, so push between play sessions.

## Folder structure
P1 to P4 mark the phase that creates each part. P1 and P2 exist, except api/turn.ts.

```
whispering-meadows/
├─ api/
│  └─ turn.ts                    P2  optional: short-lived TURN credentials
├─ public/assets/
│  ├─ manifest.json              P2  art key -> file, frame size, anchor, animations
│  ├─ sprites/  tiles/           P2  placeholder sheets, later the real art
│  ├─ fx/  icons/                P3  particles, item and skill icons
│  └─ audio/                     P3
├─ src/
│  ├─ content/                   P1  DONE: what exists in the game
│  │  ├─ schema/                     Zod schemas and the types inferred from them
│  │  ├─ data/                       classes, skills, items, gacha, monsters, map, balance
│  │  ├─ index.ts                    CONTENT: everything, validated at startup
│  │  └─ createProfile.ts            a new player's save
│  ├─ sim/                           pure TypeScript: no DOM, Phaser or network
│  │  ├─ worker.ts               P2  runs the sim in a Web Worker on the host
│  │  ├─ world.ts  rng.ts        P2  tick loop, entity list, seeded random
│  │  ├─ movement.ts  scenery.ts P2
│  │  ├─ combat/                 P3  derived stats, damage, statuses, effects
│  │  ├─ ai/  spawner.ts         P3
│  │  ├─ loot.ts                 P3
│  │  ├─ skills/                 P4  runs the actions in skill data
│  │  ├─ run/                    P4  waves, blessing drafts
│  │  ├─ progression.ts          P4  levels, job change
│  │  └─ gacha.ts                P4  rates, pity, duplicates
│  ├─ net/
│  │  ├─ transport.ts            P2  interface: send, onMessage, onClose
│  │  ├─ peerTransport.ts        P2  PeerJS
│  │  ├─ hostRelay.ts            P2  page side of the worker
│  │  ├─ interpolation.ts        P2  smooths other players
│  │  ├─ loopback.ts             P2  host's own player, solo play, tests
│  │  ├─ codec.ts                P2  compact snapshots
│  │  └─ host.ts  client.ts      P2  join, input, interpolation, prediction
│  ├─ game/                          Phaser: draws state, decides nothing
│  │  ├─ iso.ts                  P2  the only tile <-> screen maths
│  │  ├─ scenes/                 P2  Boot, World
│  │  ├─ entities/               P2  sprites, depth sorting
│  │  ├─ assets/                 P2  manifest loader, generated placeholders
│  │  └─ juice/                  P3  numbers, hit-stop, shake, particles
│  ├─ audio/                     P3  sound keys -> Howler
│  ├─ ui/                            React and Tailwind
│  │  ├─ lobby/  hud/            P2  room code, HP and SP bars
│  │  ├─ inventory/              P3
│  │  └─ gacha/  draft/  class/  P4  altar, blessings, ascendancy
│  ├─ store/                     P2  Zustand: the one bridge between game and UI
│  ├─ save/                      P2  IndexedDB, versions, export and import
│  ├─ app.ts                     P2  host, join, rejoin, leave
│  └─ main.tsx                   P2
├─ tests/
│  └─ content.test.ts            P1  DONE: cross-checks all content
├─ docs/HANDOFF.md               P1  DONE: paste or attach at the start of each phase
└─ package.json  tsconfig.json   P1  DONE
```
