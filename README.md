# Cinder & Crown

A polished, original 1v1 fantasy card battler played on a candle-lit tavern table. You are the **Ember Knight**; across the felt sits **Vexalia, the Ashen Courtier**. Each hero has 20 life, a 24-card deck across four factions (Flame, Wave, Leaf and Star), creatures with summoning sickness, targeted spells, growing energy, fatigue, and an animated AI opponent with three difficulties.

Everything is static, offline Canvas code: no external assets, fonts, libraries, network requests or build step.

![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/aww17/cinder-crown-card-game-20261218/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/aww17/cinder-crown-card-game-20261218/reward.svg)

[Bounty page on make.fun](https://make.fun/c/best-card-game-20261218-0000)

## How to play

- Start with 20 life and a four-card hand. At the start of each turn you draw a card and gain one maximum energy (capped at 8).
- Play creatures by paying their cost (top-left gem). Creatures go to one of your five board slots and cannot attack the turn they arrive — a dimmed card with a moon badge.
- On your next turn a ready creature glows green. Click it, then click an enemy creature or Vexalia's portrait.
- Combat is simultaneous: both creatures deal their attack to each other. Reduce Vexalia to 0 life to win; if your life reaches 0, you lose.
- Spells deal damage, heal your hero, draw cards, buff a creature or chill the whole enemy board.
- When a deck is empty, each draw deals growing fatigue damage.
- Difficulty changes both Vexalia's deck strength and how greedily she trades: Squire, Knight or Warlord.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Hover a hand card to lift and enlarge it; click to play. Click a ready creature, then a target. |
| `1`–`7` | Play the matching hand card. |
| Arrow keys | Move the gold selection ring across hand, board, targets and End Turn. |
| `Enter` / `Space` | Confirm the current selection. |
| `E` | End turn. |
| `P` / `Esc` | Pause (or cancel targeting). |
| `R` | Restart the duel. |
| `M` | Mute / unmute synthesized sound. |
| `H` | Help overlay with the full rules. |

## Features

- 18 original cards: 12 creatures and 6 spells across Flame, Wave, Leaf and Star, each with a hand-drawn Canvas emblem.
- Complete turn loop with draw, growing energy, summoning sickness, combat, spells, hand limit, board limit and fatigue.
- Three AI difficulties with different decks and target priorities; Vexalia plays card by card with visible flips, lunges, floaters and a narrated combat log.
- Rich procedural art: wood-grain tavern table, deep felt mat with gold trim and crown watermark, candle vignettes, banners, coins and gems, parchment cards, gold-framed portraits, card backs with a crown lattice.
- Victory screen with crown, life-based stars, full stats and a best-result record in `localStorage`; defeat screen with a broken crown and the same stats.
- Deterministic `?seed=N` runs and four deterministic screenshot scenes through `?shot=1..4` (see `shots.json`).
- Keyboard and mouse controls, pause/help overlays, synthesized WebAudio sound and a mute toggle.

## Run it

```sh
node --experimental-strip-types serve.ts
# open http://localhost:8080
# Node 23.6+ can omit --experimental-strip-types
```

Or build the hand-in directory:

```sh
mkdir -p /tmp/card-out && MAKEFUN_OUTPUT_DIR=/tmp/card-out node --experimental-strip-types main.ts
```

Screenshot scenes:

- `?shot=1` — cover battle table: both hands, readable cards, both life totals, energy, log, floater.
- `?shot=2` — title screen with showcase cards, portraits, difficulty and Play.
- `?shot=3` — victory over the dimmed table with crown, stars and stats.
- `?shot=4` — defeat over the dimmed table with broken crown and stats.
