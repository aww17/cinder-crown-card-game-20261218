// Vexalia's turn planner. One action per call so the table can animate every
// play and every lunge. Difficulty changes both the deck (cards.js) and this
// planner's greed: Squire lunges at faces, Warlord hunts the best trade.

import { difficultyById } from './config.js';
import { cardById, isCreature } from './cards.js';
import {
  canAttack,
  canPlayCard,
  findCreature,
  otherSide,
  performAttack,
  playCard,
  validTargetsFor,
} from './state.js';

function enemyCreatures(game) {
  return game.board.player;
}

function scoreCreature(def) {
  return def.attack * 1.25 + def.health * 1.1 + def.cost * 1.7;
}

function bestFireboltTarget(game, skill) {
  const enemy = 'player';
  if (game.life[enemy] <= 3) return { type: 'hero', side: enemy };
  const killable = enemyCreatures(game)
    .filter((creature) => creature.health <= 3)
    .sort((a, b) => b.attack - a.attack);
  if (killable.length > 0) return { type: 'creature', side: enemy, uid: killable[0].uid };
  if (skill >= 2) {
    const biggest = enemyCreatures(game).slice().sort((a, b) => b.attack - a.attack)[0];
    if (biggest) return { type: 'creature', side: enemy, uid: biggest.uid };
  }
  return { type: 'hero', side: enemy };
}

function bestWarHornTarget(game) {
  const candidates = game.board.enemy.slice().sort((a, b) => b.attack + b.health - (a.attack + a.health));
  if (candidates.length === 0) return null;
  return { type: 'creature', side: 'enemy', uid: candidates[0].uid };
}

function scoreSpell(game, def, skill) {
  if (def.spell === 'damage') {
    if (game.life.player <= def.amount) return 1000;
    const killable = enemyCreatures(game).filter((creature) => creature.health <= def.amount);
    if (killable.length > 0) return 70 + killable[0].attack * 4;
    return skill >= 3 ? 34 : 22;
  }
  if (def.spell === 'heal') {
    if (game.life.enemy <= 8) return 100;
    if (game.life.enemy <= 13) return 62;
    return 8;
  }
  if (def.spell === 'crown') {
    if (game.life.enemy <= 12) return 110;
    return 30;
  }
  if (def.spell === 'buff') {
    const best = game.board.enemy.slice().sort((a, b) => b.attack + b.health - (a.attack + a.health))[0];
    if (!best) return 0;
    return 42 + best.attack * 2;
  }
  if (def.spell === 'draw') {
    return game.hand.enemy.length <= 4 ? 48 : 12;
  }
  if (def.spell === 'aoe') {
    const count = enemyCreatures(game).length;
    if (count >= 3) return 92;
    if (count === 2) return 62;
    if (count === 1) return 28;
    return 0;
  }
  return 0;
}

function choosePlay(game, skill) {
  const options = [];
  for (let i = 0; i < game.hand.enemy.length; i += 1) {
    const inst = game.hand.enemy[i];
    if (!canPlayCard(game, 'enemy', inst)) continue;
    const def = cardById(inst.id);
    let score;
    if (isCreature(def)) {
      score = scoreCreature(def) - def.cost * 0.8;
      if (skill >= 3 && def.attack >= 5) score += 12;
      if (skill === 1) score += game.rng() * 18;
    } else {
      score = scoreSpell(game, def, skill);
      if (def.target && validTargetsFor(game, 'enemy', def).length === 0) score = 0;
    }
    if (score > 0) options.push({ index: i, def, score });
  }
  if (options.length === 0) return null;

  if (skill === 1 && game.rng() < 0.35) {
    return options[Math.floor(game.rng() * options.length)];
  }
  options.sort((a, b) => b.score - a.score);
  if (skill === 2 && options.length > 1 && game.rng() < 0.2) return options[1];
  return options[0];
}

function chooseTargetFor(game, def, skill) {
  if (!def.target) return null;
  if (def.spell === 'damage') return bestFireboltTarget(game, skill);
  if (def.spell === 'buff') return bestWarHornTarget(game);
  const valid = validTargetsFor(game, 'enemy', def);
  return valid[0] ?? null;
}

function chooseAttack(game, skill) {
  const ready = game.board.enemy.filter((creature) => canAttack(game, 'enemy', creature));
  if (ready.length === 0) return null;

  let attacker;
  if (skill === 1) {
    attacker = ready[Math.floor(game.rng() * ready.length)];
  } else {
    attacker = ready.slice().sort((a, b) => b.attack - a.attack)[0];
  }

  const defenders = enemyCreatures(game);
  if (defenders.length === 0) {
    return { attacker, target: { type: 'hero', side: 'player' } };
  }
  if (game.life.player <= attacker.attack) {
    return { attacker, target: { type: 'hero', side: 'player' } };
  }

  if (skill === 1) {
    if (game.rng() < 0.7) return { attacker, target: { type: 'hero', side: 'player' } };
    const defender = defenders[Math.floor(game.rng() * defenders.length)];
    return { attacker, target: { type: 'creature', side: 'player', uid: defender.uid } };
  }

  let best = null;
  for (const defender of defenders) {
    const kills = attacker.attack >= defender.health;
    const dies = defender.attack >= attacker.health;
    const value = (kills ? defender.attack * 2 + defender.health + 6 : defender.attack * 0.4)
      - (dies ? attacker.attack * 1.4 + attacker.health : 0);
    if (best === null || value > best.value) best = { defender, value };
  }

  const faceValue = attacker.attack * (skill >= 3 ? 1.15 : 1);
  if (best !== null && best.value > faceValue) {
    return { attacker, target: { type: 'creature', side: 'player', uid: best.defender.uid } };
  }
  if (skill === 2 && best !== null && best.value > 0 && best.defender.attack >= 4) {
    return { attacker, target: { type: 'creature', side: 'player', uid: best.defender.uid } };
  }
  return { attacker, target: { type: 'hero', side: 'player' } };
}

/** One visible AI action. Returns true if something happened. */
export function aiAct(game) {
  if (game.phase !== 'enemy' || game.winner !== null) return false;
  const skill = difficultyById(game.difficulty).aiSkill;

  const play = choosePlay(game, skill);
  if (play) {
    const target = chooseTargetFor(game, play.def, skill);
    const result = playCard(game, 'enemy', play.index, target);
    if (result.ok) return true;
  }

  const attack = chooseAttack(game, skill);
  if (attack) {
    const result = performAttack(game, 'enemy', attack.attacker.uid, attack.target);
    if (result.ok) return true;
  }
  return false;
}
