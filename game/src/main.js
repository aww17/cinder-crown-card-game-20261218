// Boot and the one loop. Normal play starts on the title screen. ?seed=N fixes
// the shuffle; ?shot=1..4 stages a deterministic scene, paints it twice and sets
// window.__shotReady for the screenshot operator.

import {
  BEST_KEY,
  DIFFICULTIES,
  SCREEN_LOSS,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  SCREEN_WIN,
  difficultyById,
} from './config.js';
import { cardById } from './cards.js';
import {
  canAttack,
  canPlayCard,
  createGame,
  endEnemyTurn,
  endPlayerTurn,
  performAttack,
  playCard,
  validTargetsFor,
} from './state.js';
import { aiAct } from './ai.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { spawnCardFlight, updateEffects } from './effects.js';
import {
  HAND,
  HELP_PANEL,
  OVERLAY,
  boardCenter,
  boardRect,
  endTurnRect,
  handLayout,
  helpCloseRect,
  heroCenter,
  heroRect,
  pauseButtonRect,
  pointInCircle,
  pointInRect,
  titleDifficultyRect,
  titlePlayRect,
} from './layout.js';

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedRaw = params.get('seed');
const seedParsed = seedRaw === null ? null : Number.parseInt(seedRaw, 10);
const fixedSeed = Number.isInteger(seedParsed) ? seedParsed : null;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const input = createInput(canvas, renderer.toLogical);
const audio = createAudio();

let shotMode = false;
let screen = SCREEN_TITLE;
const initialSeed = fixedSeed ?? (shotParam !== null ? 1 : Math.floor(Math.random() * 4294967296));
let game = createGame(initialSeed, 'knight');
let ui = createUi('knight');
let best = readBest();
let screenBest = best;
let last = performance.now();

function createUi(difficulty) {
  return {
    difficulty,
    hoverHand: -1,
    pending: null,
    attackerUid: null,
    nav: [],
    selIndex: 0,
    pointer: { x: -1, y: -1, inside: false },
    showHelp: false,
    pauseIndex: 0,
  };
}

function readBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed.turns === 'number' && typeof parsed.life === 'number') {
      return { turns: parsed.turns, life: parsed.life };
    }
  } catch {
    // Storage is optional.
  }
  return null;
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(value));
  } catch {
    // Private mode: the best lasts this visit.
  }
}

function recordWin(result) {
  const candidate = { turns: result.stats.turns, life: result.life.player };
  if (best === null || candidate.turns < best.turns || (candidate.turns === best.turns && candidate.life > best.life)) {
    best = candidate;
    saveBest(candidate);
    return { ...candidate, newBest: true };
  }
  return { ...best, newBest: false };
}

function announce(message) {
  status.textContent = message;
}

function nextSeed() {
  return fixedSeed ?? Math.floor(Math.random() * 4294967296);
}

function startGame() {
  const difficulty = difficultyById(ui.difficulty);
  game = createGame(nextSeed(), difficulty.id);
  ui = createUi(difficulty.id);
  screen = SCREEN_PLAY;
  screenBest = best;
  audio.unlock();
  audio.turn();
  announce(`Duel begins against ${difficulty.name}. You have 20 life.`);
}

function goTitle() {
  const difficulty = ui.difficulty;
  screen = SCREEN_TITLE;
  ui = createUi(difficulty);
  screenBest = best;
  audio.click();
  announce('Cinder & Crown. Choose a foe and press Play.');
}

function finishGame() {
  if (screen !== SCREEN_PLAY) return;
  if (game.winner === 'player') {
    screen = SCREEN_WIN;
    screenBest = recordWin(game);
    audio.win();
    announce(`Victory. ${game.life.player} life remaining in ${game.stats.turns} turns.`);
  } else {
    screen = SCREEN_LOSS;
    screenBest = best;
    audio.lose();
    announce('Defeat. Vexalia holds the crown.');
  }
  ui.showHelp = false;
  ui.pending = null;
  ui.attackerUid = null;
  ui.selIndex = 0;
  ui.nav = [];
}

function buildNav() {
  if (game.winner !== null || game.phase !== 'player') return [];
  if (ui.pending) {
    return validTargetsFor(game, 'player', ui.pending.def).map((target) => ({ kind: 'target', target }));
  }
  const nav = [];
  if (ui.attackerUid !== null) {
    for (const creature of game.board.enemy) nav.push({ kind: 'enemyCreature', uid: creature.uid });
    nav.push({ kind: 'enemyHero' });
    for (const creature of game.board.player) nav.push({ kind: 'ownCreature', uid: creature.uid });
    nav.push({ kind: 'endTurn' });
    return nav;
  }
  for (let i = 0; i < game.hand.player.length; i += 1) nav.push({ kind: 'hand', index: i });
  for (const creature of game.board.player) nav.push({ kind: 'ownCreature', uid: creature.uid });
  for (const creature of game.board.enemy) nav.push({ kind: 'enemyCreature', uid: creature.uid });
  nav.push({ kind: 'enemyHero' });
  nav.push({ kind: 'endTurn' });
  return nav;
}

function clampSelection() {
  if (ui.nav.length === 0) {
    ui.selIndex = 0;
    return;
  }
  if (ui.selIndex < 0) ui.selIndex = ui.nav.length - 1;
  if (ui.selIndex >= ui.nav.length) ui.selIndex = 0;
}

function updatePointer() {
  const pointer = input.pointer();
  ui.pointer = pointer;
  ui.hoverHand = -1;
  if (screen !== SCREEN_PLAY || game.phase !== 'player' || ui.showHelp) return;
  const items = handLayout(game.hand.player.length);
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i];
    if (pointInRect(pointer.x, pointer.y, { x: item.x, y: item.y, w: HAND.w, h: HAND.h })) {
      ui.hoverHand = i;
      break;
    }
  }
}

function cycleDifficulty(direction) {
  const index = DIFFICULTIES.findIndex((entry) => entry.id === ui.difficulty);
  const next = (index + direction + DIFFICULTIES.length) % DIFFICULTIES.length;
  ui.difficulty = DIFFICULTIES[next].id;
  audio.click();
}

function findTargetAt(point, def) {
  const targets = validTargetsFor(game, 'player', def);
  for (const target of targets) {
    if (target.type === 'hero') {
      const center = heroCenter(target.side);
      if (pointInRect(point.x, point.y, heroRect(target.side)) || pointInCircle(point.x, point.y, center.x, center.y, 62)) {
        return target;
      }
    } else {
      const index = game.board[target.side].findIndex((creature) => creature.uid === target.uid);
      if (index >= 0 && pointInRect(point.x, point.y, boardRect(target.side, index))) return target;
    }
  }
  return null;
}

function selectAttacker(uid) {
  const creature = game.board.player.find((entry) => entry.uid === uid);
  if (creature && canAttack(game, 'player', creature)) {
    ui.attackerUid = uid;
    ui.pending = null;
    ui.selIndex = 0;
    audio.click();
    announce(`Selected ${creature.name}. Choose an enemy target.`);
  } else {
    audio.deny();
  }
}

function clearCombatSelection() {
  ui.attackerUid = null;
  ui.selIndex = 0;
}

function doAttack(target) {
  if (ui.attackerUid === null) {
    audio.deny();
    return;
  }
  const result = performAttack(game, 'player', ui.attackerUid, target);
  if (result.ok) {
    audio.attack();
    clearCombatSelection();
    announce('Attack lands.');
  } else {
    audio.deny();
  }
}

function doEndTurn() {
  if (game.phase !== 'player' || game.winner !== null) return;
  endPlayerTurn(game);
  ui.pending = null;
  ui.attackerUid = null;
  ui.selIndex = 0;
  audio.turn();
  announce('Turn ended. Vexalia moves.');
}

function cancelPending() {
  ui.pending = null;
  ui.selIndex = 0;
  audio.click();
}

function castPending(target) {
  const pending = ui.pending;
  if (!pending) return;
  const before = handLayout(game.hand.player.length)[pending.handIndex];
  const result = playCard(game, 'player', pending.handIndex, target);
  if (result.ok) {
    if (pending.def.spell === 'damage' || pending.def.spell === 'aoe') audio.damage();
    else audio.play();
    let to = { x: 640, y: 400 };
    if (target.type === 'hero') to = heroCenter(target.side);
    else {
      const index = game.board[target.side].findIndex((creature) => creature.uid === target.uid);
      if (index >= 0) to = boardCenter(target.side, index);
    }
    if (before) spawnCardFlight(game, pending.def.id, before.x + HAND.w / 2, before.y + HAND.h / 2, to.x, to.y, 0.8);
    announce(`You play ${pending.def.name}.`);
  } else {
    audio.deny();
  }
  ui.pending = null;
  ui.selIndex = 0;
}

function attemptPlayHand(index) {
  if (game.phase !== 'player' || game.winner !== null) {
    audio.deny();
    return;
  }
  const inst = game.hand.player[index];
  if (!inst) return;
  const def = cardById(inst.id);
  if (!canPlayCard(game, 'player', inst)) {
    audio.deny();
    return;
  }
  if (def.type === 'spell' && def.target) {
    const targets = validTargetsFor(game, 'player', def);
    if (targets.length === 0) {
      audio.deny();
      return;
    }
    ui.pending = { handIndex: index, def };
    ui.attackerUid = null;
    ui.selIndex = 0;
    audio.click();
    announce(`${def.name}: choose a target.`);
    return;
  }

  const before = handLayout(game.hand.player.length)[index];
  const result = playCard(game, 'player', index, null);
  if (result.ok) {
    if (result.kind === 'creature') audio.play();
    else if (def.spell === 'damage' || def.spell === 'aoe') audio.damage();
    else if (def.spell === 'heal' || def.spell === 'crown' || def.spell === 'buff') audio.heal();
    else audio.draw();
    let to = { x: 640, y: 400 };
    if (result.kind === 'creature') to = boardCenter('player', result.index);
    if (before) spawnCardFlight(game, def.id, before.x + HAND.w / 2, before.y + HAND.h / 2, to.x, to.y, 0.85);
    announce(`You play ${def.name}.`);
    ui.selIndex = 0;
  } else {
    audio.deny();
  }
}

function confirmSelection() {
  const item = ui.nav[ui.selIndex];
  if (!item) return;
  if (item.kind === 'hand') attemptPlayHand(item.index);
  else if (item.kind === 'ownCreature') selectAttacker(item.uid);
  else if (item.kind === 'enemyCreature') {
    if (ui.attackerUid !== null) doAttack({ type: 'creature', side: 'enemy', uid: item.uid });
    else audio.deny();
  } else if (item.kind === 'enemyHero') {
    if (ui.attackerUid !== null) doAttack({ type: 'hero', side: 'enemy' });
    else audio.deny();
  } else if (item.kind === 'endTurn') doEndTurn();
  else if (item.kind === 'target') castPending(item.target);
}

function moveSelection(direction) {
  if (ui.nav.length === 0) return;
  ui.selIndex = (ui.selIndex + direction + ui.nav.length) % ui.nav.length;
  audio.click();
}

function handlePlayClick(click) {
  if (game.phase !== 'player' || game.winner !== null) return;
  if (pointInRect(click.x, click.y, endTurnRect())) {
    doEndTurn();
    return;
  }

  if (ui.pending) {
    const target = findTargetAt(click, ui.pending.def);
    if (target) castPending(target);
    else cancelPending();
    return;
  }

  if (ui.attackerUid !== null) {
    for (let i = 0; i < game.board.enemy.length; i += 1) {
      if (pointInRect(click.x, click.y, boardRect('enemy', i))) {
        doAttack({ type: 'creature', side: 'enemy', uid: game.board.enemy[i].uid });
        return;
      }
    }
    const center = heroCenter('enemy');
    if (pointInRect(click.x, click.y, heroRect('enemy')) || pointInCircle(click.x, click.y, center.x, center.y, 62)) {
      doAttack({ type: 'hero', side: 'enemy' });
      return;
    }
    for (let i = 0; i < game.board.player.length; i += 1) {
      if (pointInRect(click.x, click.y, boardRect('player', i))) {
        selectAttacker(game.board.player[i].uid);
        return;
      }
    }
    clearCombatSelection();
    audio.click();
    return;
  }

  const items = handLayout(game.hand.player.length);
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i];
    if (pointInRect(click.x, click.y, { x: item.x, y: item.y, w: HAND.w, h: HAND.h })) {
      attemptPlayHand(i);
      return;
    }
  }

  for (let i = 0; i < game.board.player.length; i += 1) {
    if (pointInRect(click.x, click.y, boardRect('player', i))) {
      selectAttacker(game.board.player[i].uid);
      return;
    }
  }

  if (pointInRect(click.x, click.y, endTurnRect())) {
    doEndTurn();
  }
}

function handleClicks() {
  const clicks = input.takeClicks();
  if (clicks.length > 0) audio.unlock();
  for (const click of clicks) {
    ui.pointer = click;
    if (ui.showHelp) {
      const close = helpCloseRect();
      if (pointInRect(click.x, click.y, close) || !pointInRect(click.x, click.y, HELP_PANEL)) {
        ui.showHelp = false;
        audio.click();
      }
      continue;
    }

    if (screen === SCREEN_TITLE) {
      if (pointInRect(click.x, click.y, titlePlayRect())) {
        audio.click();
        startGame();
        continue;
      }
      for (let i = 0; i < DIFFICULTIES.length; i += 1) {
        if (pointInRect(click.x, click.y, titleDifficultyRect(i))) {
          ui.difficulty = DIFFICULTIES[i].id;
          audio.click();
          break;
        }
      }
      continue;
    }

    if (screen === SCREEN_WIN || screen === SCREEN_LOSS) {
      if (pointInRect(click.x, click.y, OVERLAY.primary)) {
        audio.click();
        startGame();
      } else if (pointInRect(click.x, click.y, OVERLAY.menu)) {
        audio.click();
        goTitle();
      }
      continue;
    }

    if (screen === SCREEN_PAUSED) {
      if (pointInRect(click.x, click.y, pauseButtonRect(0))) {
        screen = SCREEN_PLAY;
        audio.click();
        announce('Resumed.');
      } else if (pointInRect(click.x, click.y, pauseButtonRect(1))) {
        audio.click();
        startGame();
      } else if (pointInRect(click.x, click.y, pauseButtonRect(2))) {
        audio.click();
        goTitle();
      }
      continue;
    }

    if (screen === SCREEN_PLAY) handlePlayClick(click);
  }
}

function handleKeys() {
  const keys = input.takeKeys();
  if (keys.length > 0) audio.unlock();
  for (const code of keys) {
    if (code === 'KeyM') {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
      continue;
    }
    if (code === 'KeyH') {
      ui.showHelp = !ui.showHelp;
      audio.click();
      continue;
    }
    if (ui.showHelp) {
      if (code === 'Escape' || code === 'Enter' || code === 'Space') {
        ui.showHelp = false;
        audio.click();
      }
      continue;
    }

    if (screen === SCREEN_TITLE) {
      if (code === 'ArrowLeft') cycleDifficulty(-1);
      else if (code === 'ArrowRight') cycleDifficulty(1);
      else if (code === 'Enter' || code === 'Space') startGame();
      continue;
    }

    if (screen === SCREEN_WIN || screen === SCREEN_LOSS) {
      if (code === 'Enter' || code === 'Space' || code === 'KeyR') startGame();
      else if (code === 'Escape') goTitle();
      continue;
    }

    if (screen === SCREEN_PAUSED) {
      if (code === 'KeyP' || code === 'Escape' || code === 'Enter' || code === 'Space') {
        screen = SCREEN_PLAY;
        audio.click();
        announce('Resumed.');
      } else if (code === 'KeyR') {
        startGame();
      }
      continue;
    }

    if (screen !== SCREEN_PLAY) continue;

    if (code === 'KeyR') {
      startGame();
      continue;
    }
    if (code === 'KeyP') {
      screen = SCREEN_PAUSED;
      audio.click();
      announce('Paused.');
      continue;
    }
    if (code === 'Escape') {
      if (ui.pending) cancelPending();
      else if (ui.attackerUid !== null) clearCombatSelection();
      else {
        screen = SCREEN_PAUSED;
        audio.click();
        announce('Paused.');
      }
      continue;
    }
    if (game.phase !== 'player' || game.winner !== null) continue;

    if (code === 'KeyE') {
      doEndTurn();
      continue;
    }
    if (/^Digit[1-7]$/.test(code)) {
      const index = Number(code.slice(5)) - 1;
      if (index < game.hand.player.length) attemptPlayHand(index);
      continue;
    }
    if (code === 'ArrowLeft' || code === 'ArrowUp') {
      moveSelection(-1);
      continue;
    }
    if (code === 'ArrowRight' || code === 'ArrowDown') {
      moveSelection(1);
      continue;
    }
    if (code === 'Enter' || code === 'Space') {
      confirmSelection();
    }
  }
}

function update(dt) {
  if (game.banner.t > 0) game.banner.t = Math.max(0, game.banner.t - dt);
  if (ui.showHelp) return;
  if (screen !== SCREEN_PLAY) return;

  updateEffects(game, dt);

  if (game.phase === 'over') {
    game.overTimer -= dt;
    if (game.overTimer <= 0) finishGame();
    return;
  }

  if (game.phase === 'enemy') {
    game.aiTimer -= dt;
    if (game.aiTimer > 0) return;
    const acted = aiAct(game);
    if (acted) {
      const actionLog = game.log.slice(-4).join(' ');
      if (/hits|clashes/.test(actionLog)) audio.attack();
      else if (/restored|Blessing|grows/.test(actionLog)) audio.heal();
      else if (/cast|chilled/.test(actionLog)) audio.damage();
      else if (/drew/.test(actionLog)) audio.draw();
      else if (/plays/.test(actionLog)) audio.play();
      else audio.flip();
      game.aiTimer = 0.82;
    } else {
      endEnemyTurn(game);
      audio.turn();
      game.aiTimer = 0;
      announce('Your turn.');
    }
  }
}

function runShot(name) {
  shotMode = true;
  const shot = stageShot(name);
  game = shot.game;
  ui = shot.ui;
  screen = shot.screen;
  screenBest = shot.best;
  let painted = 0;
  function paint() {
    renderer.draw(screen, game, ui, {
      time: shot.frozenTime,
      best: screenBest,
      difficulty: ui.difficulty,
      shotMode: true,
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  updatePointer();
  ui.nav = buildNav();
  clampSelection();
  handleKeys();
  handleClicks();
  ui.nav = buildNav();
  clampSelection();
  update(dt);
  renderer.draw(screen, game, ui, {
    time: now / 1000,
    best: screenBest,
    difficulty: ui.difficulty,
    shotMode: false,
  });
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === SCREEN_PLAY) {
    screen = SCREEN_PAUSED;
    announce('Paused.');
  }
});

announce('Cinder & Crown. Choose a foe and press Play.');
if (shotParam !== null) runShot(shotParam);
else requestAnimationFrame(frame);
