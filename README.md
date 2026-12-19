# ASHLINE INTERCEPTOR: 6 sorties, 3 ash fronts, 12 refits — defend Veskar Reach, push-or-divert through volcanic ash, graded carrier landings, per-part damage

[![make.fun competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/RenaldiRenaldi/best-flight-game-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/RenaldiRenaldi/best-flight-game-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

You are the interceptor pilot holding the volcanic island chain of **Veskar Reach**
against drone swarms while a volcanic **ash wall** closes the field on every sortie.
Grey twin-engine jet, chase view, orange afterburners, thin green HUD — and one
decision that defines every flight: when the banner reads
**ASH FRONT CLOSING — PUSH OR DIVERT?**, do you stay in the ash for double score
while visibility collapses and the airframe abrades, or break off to the carrier
and live?

## How a career runs

- **6 sorties, 3 ash fronts.** Each sortie has a kill quota over a named reach of
  the chain (Kargu Shoal → Veskar Crown); each ash front is denser than the last
  and visibly swallows more of the horizon.
- **Lock-on combat.** Steer the reticle onto a drone — green box, amber closing,
  red **LOCK** — then fire a missile with a white contrail, or use the gun up close.
  Drones weave, shoot back, and leak past to damage Veskar itself.
- **Push or divert.** Mid-sortie the ash front forces the call. PUSH: ×2 score,
  +2 quota, grey-out, ash streaks, per-part abrasion. DIVERT: safe carrier
  approach, small score. The scene changes the moment you choose.
- **Graded carrier landings.** Line up the deck, fly the PAPI (2 red, 2 white),
  mind the target speed, trap with Space. Grades S/A/B/C/D; a hard trap bends
  the airframe.
- **12 refits.** Between sorties pick 1 of 3 from a 12-refit pool — extra
  missiles, ash armour, drop tank, wide radar, hot turbines, heavy gun, flare
  pod, ash seeker, deck crew, intake filters and more. Every refit changes a
  real number.
- **Per-part damage.** Wing, engine and radar take separate damage, shown on the
  jet silhouette and the sortie screen. A hurt wing dulls agility, a hurt radar
  slows lock-on, a dead engine ends the career.
- **Cockpit view.** Press V for the lit panel: six needle gauges (SPD/ALT/HDG/
  FUEL/EGT/DMG), warning lights, Veskar MFD, carrier PAPI through the windshield,
  ash streaks on the glass.
- **Debrief.** VESKAR HELD or the line breaks: career grade S–D, per-sortie
  score/kills/landing/call, medals (Ash Ace, Front Runner, Deck Master,
  Veskar Shield), damage report, NEW CAREER.

Win by flying all six sorties with Veskar standing. Lose if the jet goes down
or drones overrun the chain.

## Controls

| Input | Action |
|---|---|
| Arrows / WASD / mouse | Steer (bank, climb, dive) |
| Space / F / click / red FIRE button | Fire missile when locked, gun otherwise; trap on landing |
| Shift / Ctrl / throttle slider | Throttle up / down |
| Y / N or PUSH / DIVERT buttons | Answer the ash front |
| 1 / 2 / 3 or click a card | Pick a refit |
| V | Cockpit / chase view |
| P | Pause |
| R | Restart career |
| M | Mute |

Procedural WebAudio throughout: engine hum tied to throttle, lock tones, missile
launch, explosions, warning klaxon and an ambient pad loop. No audio files, no
network, no external assets — original art, names and sounds.

## Screenshots

1. `screenshots/1-action.jpg` — chase view, missile away on a red LOCK, the ash
   wall swallowing the right horizon, PUSH OR DIVERT banner up.
2. `screenshots/2-cockpit.jpg` — lit panel, six gauges agreeing with the HUD,
   carrier PAPI 2 red / 2 white through the windshield.
3. `screenshots/3-sortie.jpg` — Veskar Reach map, ash front closing the eastern
   nodes, per-part damage, three refit cards.
4. `screenshots/4-end.jpg` — debrief: VESKAR HELD, career grade, per-sortie
   score / kills / landing / call, medals, NEW CAREER.

## Run it

```sh
node serve.ts          # http://localhost:8080
MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in bundle + dossier.json
```

Static files under `game/`, ES modules split one job per file:
`config.js` (tables/RNG), `world.js` (terrain/ash wall/carrier), `jet.js`,
`drones.js` (combat visuals), `career.js` (sorties/refits/grades), `hud.js`,
`render.js` (chase/cockpit/map/debrief), `input.js`, `audio.js`, `shots.js`
(deterministic `?shot=` states), `main.js` (rules + loop).
Deterministic with `?seed=N`; screenshots staged via `?shot=action|cockpit|sortie|end&seed=7`.
