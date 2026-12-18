// Rules and state with no drawing and no browser: decks, hands, energy, combat,
// spells, fatigue, the turn cycle and the win condition. The AI and the UI both
// call these functions, so the same rules apply to both heroes.

import {
  BOARD_LIMIT,
  FACTIONS,
  HAND_LIMIT,
  MAX_ENERGY,
  START_HAND,
  START_LIFE,
} from './config.js';
import { buildDeck, cardById, isCreature, playerDeck } from './cards.js';
import { createRandom, shuffle } from './random.js';
import { boardCenter, heroCenter } from './layout.js';
import {
  spawnAsh,
  spawnFloater,
  spawnHeal,
  spawnLunge,
  spawnParticles,
  spawnRing,
  spawnShake,
} from './effects.js';

export function otherSide(side) {
  return side === 'player' ? 'enemy' : 'player';
}

export function sideLabel(side) {
  return side === 'player' ? 'You' : 'Vexalia';
}

function heroName(side) {
  return side === 'player' ? 'you' : 'Vexalia';
}

export function addLog(game, text) {
  game.log.push(text);
  if (game.log.length > 12) game.log.shift();
}

export function makeHandCard(game, id) {
  return { uid: game.nextUid++, id };
}

export function createCreature(game, def, options = {}) {
  const maxHealth = options.maxHealth ?? def.health;
  return {
    uid: options.uid ?? game.nextUid++,
    id: def.id,
    name: def.name,
    type: 'creature',
    faction: def.faction,
    cost: def.cost,
    attack: options.attack ?? def.attack,
    health: options.health ?? maxHealth,
    maxHealth,
    baseAttack: def.attack,
    baseHealth: def.health,
    sick: options.sick ?? true,
    canAttack: options.canAttack ?? false,
    buffs: options.buffs ?? 0,
  };
}

export function createGame(seed, difficultyId = 'knight') {
  const rng = createRandom(seed);
  const game = {
    seed,
    rng,
    difficulty: difficultyId,
    turn: 1,
    phase: 'player',
    winner: null,
    life: { player: START_LIFE, enemy: START_LIFE },
    maxEnergy: { player: 0, enemy: 0 },
    energy: { player: 0, enemy: 0 },
    hand: { player: [], enemy: [] },
    deck: { player: shuffle(playerDeck(), rng), enemy: shuffle(buildDeck(difficultyId), rng) },
    board: { player: [], enemy: [] },
    grave: { player: [], enemy: [] },
    fatigue: { player: 0, enemy: 0 },
    stats: { damageDealt: 0, damageTaken: 0, cardsPlayed: 0, turns: 1, creaturesLost: 0 },
    log: [],
    effects: [],
    nextUid: 1,
    overTimer: 0,
    aiTimer: 0,
    banner: { text: 'YOUR TURN', side: 'player', t: 2.2 },
  };

  drawCards(game, 'player', START_HAND, { silent: true });
  drawCards(game, 'enemy', START_HAND, { silent: true });
  addLog(game, 'The tavern falls quiet. You go first.');
  beginTurn(game, 'player');
  return game;
}

export function beginTurn(game, side) {
  if (game.winner !== null) return;
  game.phase = side;
  game.maxEnergy[side] = Math.min(MAX_ENERGY, game.maxEnergy[side] + 1);
  game.energy[side] = game.maxEnergy[side];
  for (const creature of game.board[side]) {
    creature.sick = false;
    creature.canAttack = true;
  }
  game.banner = {
    text: side === 'player' ? 'YOUR TURN' : "VEXALIA'S TURN",
    side,
    t: 2.2,
  };
  if (side === 'player') {
    game.stats.turns = game.turn;
    addLog(game, `Turn ${game.turn}. Your move.`);
  } else {
    addLog(game, 'Vexalia begins her turn.');
  }
  drawCards(game, side, 1, { silent: true });
}

export function endPlayerTurn(game) {
  if (game.phase !== 'player' || game.winner !== null) return false;
  addLog(game, 'You end your turn.');
  beginTurn(game, 'enemy');
  game.aiTimer = 0.85;
  return true;
}

export function endEnemyTurn(game) {
  if (game.phase !== 'enemy' || game.winner !== null) return false;
  addLog(game, 'Vexalia ends her turn.');
  game.turn += 1;
  beginTurn(game, 'player');
  game.aiTimer = 0;
  return true;
}

export function drawCards(game, side, count, options = {}) {
  for (let i = 0; i < count; i += 1) {
    if (game.winner !== null) break;
    if (game.deck[side].length > 0) {
      const id = game.deck[side].shift();
      if (game.hand[side].length >= HAND_LIMIT) {
        game.grave[side].push({ id });
        if (!options.silent) addLog(game, `${sideLabel(side)}'s hand is full; ${cardById(id).name} burns away.`);
      } else {
        game.hand[side].push(makeHandCard(game, id));
      }
    } else {
      game.fatigue[side] += 1;
      const amount = game.fatigue[side];
      addLog(game, `Fatigue burns ${heroName(side)} for ${amount}.`);
      damageHero(game, side, amount, null, 'fatigue');
      if (game.winner !== null) break;
    }
  }
}

export function damageHero(game, targetSide, amount, sourceSide, cause = 'damage') {
  if (amount <= 0 || game.winner !== null) return 0;
  game.life[targetSide] = Math.max(0, game.life[targetSide] - amount);
  const pos = heroCenter(targetSide);
  spawnFloater(game, `-${amount}`, pos.x + 62, pos.y - 10, cause === 'fatigue' ? '#d7a7ff' : '#ff7d68', amount >= 5 ? 40 : 32);
  spawnParticles(game, pos.x, pos.y, cause === 'fatigue' ? '#c38bff' : '#ff8a5a', 12, { speed: 70, size: 2.5 });
  spawnShake(game, Math.min(12, 4 + amount));
  if (sourceSide === 'player' && targetSide === 'enemy') game.stats.damageDealt += amount;
  if (targetSide === 'player') game.stats.damageTaken += amount;
  checkGameOver(game);
  return amount;
}

export function healHero(game, side, amount) {
  if (amount <= 0) return 0;
  const before = game.life[side];
  game.life[side] = Math.min(START_LIFE, game.life[side] + amount);
  const healed = game.life[side] - before;
  if (healed > 0) {
    const pos = heroCenter(side);
    spawnFloater(game, `+${healed}`, pos.x + 62, pos.y - 8, '#7dff9c', 30);
    spawnHeal(game, pos.x, pos.y);
  }
  return healed;
}

export function damageCreature(game, side, creature, amount, sourceSide) {
  if (amount <= 0) return;
  creature.health -= amount;
  const index = game.board[side].indexOf(creature);
  const pos = index >= 0 ? boardCenter(side, index) : heroCenter(side);
  spawnFloater(game, `-${amount}`, pos.x, pos.y - 34, '#ff8b6e', 28);
  spawnParticles(game, pos.x, pos.y, '#ffb08a', 8, { speed: 55, size: 2 });
  if (sourceSide === 'player' && side === 'enemy') game.stats.damageDealt += amount;
  if (side === 'player') game.stats.damageTaken += amount;
}

export function cleanupDeaths(game) {
  for (const side of ['player', 'enemy']) {
    for (let i = game.board[side].length - 1; i >= 0; i -= 1) {
      const creature = game.board[side][i];
      if (creature.health > 0) continue;
      const pos = boardCenter(side, i);
      const faction = FACTIONS[creature.faction] ?? FACTIONS.Star;
      spawnAsh(game, pos.x, pos.y, faction.light);
      addLog(game, `${creature.name} is reduced to ash.`);
      game.grave[side].push({ id: creature.id });
      game.board[side].splice(i, 1);
      if (side === 'player') game.stats.creaturesLost += 1;
    }
  }
}

export function findCreature(game, side, uid) {
  const index = game.board[side].findIndex((creature) => creature.uid === uid);
  if (index === -1) return null;
  return { creature: game.board[side][index], index };
}

export function validTargetsFor(game, side, def) {
  if (def.type !== 'spell' || !def.target) return [];
  const enemy = otherSide(side);
  if (def.target === 'enemy') {
    return [
      { type: 'hero', side: enemy },
      ...game.board[enemy].map((creature) => ({ type: 'creature', side: enemy, uid: creature.uid })),
    ];
  }
  if (def.target === 'friendlyCreature') {
    return game.board[side].map((creature) => ({ type: 'creature', side, uid: creature.uid }));
  }
  return [];
}

export function isValidTarget(game, side, def, target) {
  if (!def.target) return true;
  if (!target) return false;
  return validTargetsFor(game, side, def).some((candidate) => {
    if (candidate.type !== target.type || candidate.side !== target.side) return false;
    if (candidate.type === 'creature') return candidate.uid === target.uid;
    return true;
  });
}

export function canPlayCard(game, side, inst) {
  if (game.winner !== null || game.phase !== side) return false;
  const def = cardById(inst.id);
  if (game.energy[side] < def.cost) return false;
  if (isCreature(def) && game.board[side].length >= BOARD_LIMIT) return false;
  if (def.type === 'spell' && def.target && validTargetsFor(game, side, def).length === 0) return false;
  return true;
}

export function canAttack(game, side, creature) {
  return game.winner === null && game.phase === side && creature.canAttack && !creature.sick;
}

function applySpell(game, side, def, target) {
  const enemy = otherSide(side);
  const caster = side === 'player' ? 'You' : 'Vexalia';
  if (def.spell === 'damage') {
    if (target.type === 'hero') {
      damageHero(game, target.side, def.amount, side);
      addLog(game, `${caster} cast ${def.name} at ${heroName(target.side)} for ${def.amount}.`);
      spawnParticles(game, heroCenter(target.side).x, heroCenter(target.side).y, '#ff8a4a', 18, { speed: 90 });
    } else {
      const found = findCreature(game, target.side, target.uid);
      if (found) {
        damageCreature(game, target.side, found.creature, def.amount, side);
        addLog(game, `${caster} cast ${def.name} at ${found.creature.name} for ${def.amount}.`);
        spawnParticles(game, boardCenter(target.side, found.index).x, boardCenter(target.side, found.index).y, '#ff8a4a', 14, { speed: 80 });
        cleanupDeaths(game);
      }
    }
  } else if (def.spell === 'heal') {
    const healed = healHero(game, side, def.amount);
    addLog(game, `${caster} cast ${def.name} and restored ${healed} life.`);
  } else if (def.spell === 'buff') {
    const found = findCreature(game, side, target.uid);
    if (found) {
      found.creature.attack += def.amount;
      found.creature.maxHealth += def.amount;
      found.creature.health += def.amount;
      found.creature.buffs += 1;
      const pos = boardCenter(side, found.index);
      spawnHeal(game, pos.x, pos.y);
      spawnFloater(game, `+${def.amount}/+${def.amount}`, pos.x, pos.y - 46, '#9dff9d', 24);
      addLog(game, `${caster} sounded ${def.name}: ${found.creature.name} grows.`);
    }
  } else if (def.spell === 'draw') {
    drawCards(game, side, def.amount, { silent: false });
    addLog(game, `${caster} cast ${def.name} and drew ${def.amount}.`);
  } else if (def.spell === 'aoe') {
    const targets = game.board[enemy].slice();
    for (const creature of targets) {
      damageCreature(game, enemy, creature, def.amount, side);
      const index = game.board[enemy].indexOf(creature);
      if (index >= 0) spawnParticles(game, boardCenter(enemy, index).x, boardCenter(enemy, index).y, '#9fe8ff', 8, { speed: 50 });
    }
    addLog(game, `${caster} cast ${def.name}: ${targets.length} foe${targets.length === 1 ? '' : 's'} chilled for ${def.amount}.`);
    cleanupDeaths(game);
  } else if (def.spell === 'crown') {
    const healed = healHero(game, side, def.amount);
    drawCards(game, side, 1, { silent: true });
    addLog(game, `${caster} cast ${def.name}: +${healed} life, one card drawn.`);
  }
}

export function playCard(game, side, handIndex, target = null) {
  if (game.winner !== null) return { ok: false, reason: 'The duel is over.' };
  if (game.phase !== side) return { ok: false, reason: 'Not your turn.' };
  const hand = game.hand[side];
  const inst = hand[handIndex];
  if (!inst) return { ok: false, reason: 'No such card.' };
  const def = cardById(inst.id);
  if (game.energy[side] < def.cost) return { ok: false, reason: 'Not enough energy.' };
  if (isCreature(def) && game.board[side].length >= BOARD_LIMIT) return { ok: false, reason: 'Your board is full.' };
  if (def.type === 'spell' && !isValidTarget(game, side, def, target)) {
    return { ok: false, reason: def.target ? 'Choose a valid target.' : 'Invalid target.' };
  }

  game.energy[side] -= def.cost;
  hand.splice(handIndex, 1);
  if (side === 'player') game.stats.cardsPlayed += 1;
  const caster = side === 'player' ? 'You' : 'Vexalia';

  if (isCreature(def)) {
    const creature = createCreature(game, def, { sick: true, canAttack: false });
    game.board[side].push(creature);
    const pos = boardCenter(side, game.board[side].length - 1);
    spawnRing(game, pos.x, pos.y, side === 'player' ? '#ffe49a' : '#d7a7ff');
    addLog(game, `${caster} play${side === 'player' ? '' : 's'} ${def.name}.`);
    return { ok: true, def, kind: 'creature', creature, index: game.board[side].length - 1 };
  }

  applySpell(game, side, def, target);
  game.grave[side].push({ id: def.id });
  addLog(game, `${caster} play${side === 'player' ? '' : 's'} ${def.name}.`);
  return { ok: true, def, kind: 'spell' };
}

export function performAttack(game, side, attackerUid, target) {
  if (game.winner !== null) return { ok: false, reason: 'The duel is over.' };
  if (game.phase !== side) return { ok: false, reason: 'Not your turn.' };
  const found = findCreature(game, side, attackerUid);
  if (!found) return { ok: false, reason: 'No such creature.' };
  const attacker = found.creature;
  if (!canAttack(game, side, attacker)) return { ok: false, reason: 'That creature is not ready.' };
  const enemy = otherSide(side);
  if (!target) return { ok: false, reason: 'Choose a target.' };

  if (target.type === 'hero') {
    if (target.side !== enemy) return { ok: false, reason: 'Invalid target.' };
    attacker.canAttack = false;
    spawnLunge(game, side, attacker.uid);
    spawnShake(game, 3);
    damageHero(game, enemy, attacker.attack, side);
    addLog(game, `${attacker.name} hits ${heroName(enemy)} for ${attacker.attack}.`);
    return { ok: true };
  }

  if (target.type === 'creature') {
    if (target.side !== enemy) return { ok: false, reason: 'Invalid target.' };
    const defenderFound = findCreature(game, enemy, target.uid);
    if (!defenderFound) return { ok: false, reason: 'No such target.' };
    attacker.canAttack = false;
    spawnLunge(game, side, attacker.uid);
    spawnShake(game, 3);
    const defender = defenderFound.creature;
    const attackerDamage = attacker.attack;
    const defenderDamage = defender.attack;
    damageCreature(game, enemy, defender, attackerDamage, side);
    damageCreature(game, side, attacker, defenderDamage, enemy);
    addLog(game, `${attacker.name} clashes with ${defender.name}.`);
    cleanupDeaths(game);
    return { ok: true };
  }

  return { ok: false, reason: 'Invalid target.' };
}

export function checkGameOver(game) {
  if (game.winner !== null) return;
  if (game.life.player <= 0 || game.life.enemy <= 0) {
    game.winner = game.life.enemy <= 0 ? 'player' : 'enemy';
    game.phase = 'over';
    game.overTimer = 1.15;
    game.stats.turns = game.turn;
    addLog(game, game.winner === 'player' ? 'Vexalia falls. The crown is yours.' : 'Your ember gutters out.');
  }
}

export function getStarsForLife(life) {
  if (life >= 12) return 3;
  if (life >= 6) return 2;
  if (life >= 1) return 1;
  return 0;
}
