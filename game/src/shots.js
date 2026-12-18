// The four deterministic screenshot scenes behind ?shot=1..4. Each one is a
// real game state assembled by hand from the same card pool and rules, with no
// Math.random: the operator's capture always gets this exact frame.

import {
  SCREEN_LOSS,
  SCREEN_PLAY,
  SCREEN_TITLE,
  SCREEN_WIN,
} from './config.js';
import { cardById } from './cards.js';
import {
  addLog,
  createCreature,
  createGame,
  makeHandCard,
} from './state.js';
import { boardCenter, heroCenter } from './layout.js';

const DECK_FILL = [
  'cinder-imp', 'mist-fox', 'bramble-sprite', 'thornback-boar', 'starfall-archer',
  'reef-turtle', 'tide-serpent', 'grove-warden', 'firebolt', 'healing-rain',
  'war-horn', 'scrying-stars', 'comet-knight', 'frost-nova',
];

function fillDeck(game, side, count) {
  const deck = [];
  for (let i = 0; i < count; i += 1) deck.push(DECK_FILL[i % DECK_FILL.length]);
  game.deck[side] = deck;
}

function clearTable(game) {
  game.hand.player = [];
  game.hand.enemy = [];
  game.board.player = [];
  game.board.enemy = [];
  game.grave.player = [];
  game.grave.enemy = [];
  game.log = [];
  game.effects = [];
  game.fatigue.player = 0;
  game.fatigue.enemy = 0;
  game.overTimer = 0;
  game.aiTimer = 0;
}

function hand(game, side, ids) {
  game.hand[side] = ids.map((id) => makeHandCard(game, id));
}

function boardCreature(game, side, id, options = {}) {
  const def = cardById(id);
  const creature = createCreature(game, def, options);
  game.board[side].push(creature);
  return creature;
}

function baseUi(difficulty) {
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

function stageTable() {
  const game = createGame(7, 'knight');
  clearTable(game);
  game.turn = 6;
  game.phase = 'player';
  game.winner = null;
  game.life.player = 14;
  game.life.enemy = 11;
  game.maxEnergy.player = 6;
  game.maxEnergy.enemy = 5;
  game.energy.player = 4;
  game.energy.enemy = 3;
  game.stats = { damageDealt: 18, damageTaken: 9, cardsPlayed: 11, turns: 6, creaturesLost: 1 };
  game.banner = { text: 'YOUR TURN', side: 'player', t: 1.7 };

  hand(game, 'player', ['firebolt', 'mist-fox', 'thornback-boar', 'starfall-archer', 'war-horn']);
  hand(game, 'enemy', ['tide-serpent', 'ember-golem', 'grove-warden', 'firebolt', 'crown-blessing']);
  fillDeck(game, 'player', 14);
  fillDeck(game, 'enemy', 12);

  boardCreature(game, 'player', 'ember-golem', { sick: false, canAttack: true });
  boardCreature(game, 'player', 'thornback-boar', { sick: false, canAttack: false, health: 2, maxHealth: 4 });
  boardCreature(game, 'player', 'bramble-sprite', { sick: true, canAttack: false });

  boardCreature(game, 'enemy', 'tide-serpent', { sick: false, canAttack: false, health: 2, maxHealth: 5 });
  boardCreature(game, 'enemy', 'starfall-archer', { sick: false, canAttack: false, health: 2, maxHealth: 2 });
  boardCreature(game, 'enemy', 'reef-turtle', { sick: false, canAttack: false, health: 3, maxHealth: 5 });

  game.log = [
    'You play Bramble Sprite.',
    'Vexalia plays Tide Serpent.',
    'Tide Serpent hits you for 4.',
    'Thornback Boar hits Tide Serpent for 3.',
  ];

  const floaterPos = boardCenter('enemy', 0);
  const floatX = floaterPos.x + 32;
  const floatY = floaterPos.y - 104;
  game.effects.push({
    type: 'float',
    text: '-3',
    x: floatX,
    y: floatY,
    vy: -26,
    life: 1.1,
    maxLife: 1.1,
    color: '#ff7d68',
    size: 42,
  });
  const random = game.rng;
  for (let i = 0; i < 8; i += 1) {
    game.effects.push({
      type: 'particle',
      x: floatX + (random() - 0.5) * 44,
      y: floatY + 6 + (random() - 0.5) * 24,
      vx: (random() - 0.5) * 40,
      vy: -20 - random() * 30,
      gravity: 20,
      life: 0.7 + random() * 0.3,
      maxLife: 1,
      color: '#ffb08a',
      size: 2 + random() * 2,
      shape: 'spark',
    });
  }

  return {
    screen: SCREEN_PLAY,
    game,
    ui: baseUi('knight'),
    best: { turns: 7, life: 15 },
    difficulty: 'knight',
    frozenTime: 1.15,
  };
}

function stageTitle() {
  const game = createGame(11, 'knight');
  clearTable(game);
  game.turn = 6;
  game.phase = 'player';
  game.life.player = 14;
  game.life.enemy = 11;
  game.maxEnergy.player = 6;
  game.maxEnergy.enemy = 5;
  game.energy.player = 4;
  game.energy.enemy = 3;
  return {
    screen: SCREEN_TITLE,
    game,
    ui: baseUi('knight'),
    best: { turns: 7, life: 15 },
    difficulty: 'knight',
    frozenTime: 1.3,
  };
}

function stageWin() {
  const game = createGame(3, 'knight');
  clearTable(game);
  game.turn = 7;
  game.phase = 'over';
  game.winner = 'player';
  game.life.player = 14;
  game.life.enemy = 0;
  game.maxEnergy.player = 7;
  game.maxEnergy.enemy = 6;
  game.energy.player = 4;
  game.energy.enemy = 2;
  game.stats = { damageDealt: 24, damageTaken: 9, cardsPlayed: 13, turns: 7, creaturesLost: 2 };
  game.banner = { text: 'YOUR TURN', side: 'player', t: 0 };

  hand(game, 'player', ['firebolt', 'mist-fox', 'crown-blessing']);
  hand(game, 'enemy', ['reef-turtle', 'war-horn']);
  fillDeck(game, 'player', 9);
  fillDeck(game, 'enemy', 10);

  boardCreature(game, 'player', 'ember-golem', { sick: false, canAttack: true });
  boardCreature(game, 'player', 'starfall-archer', { sick: false, canAttack: true });
  boardCreature(game, 'player', 'grove-warden', { sick: false, canAttack: false, health: 5, maxHealth: 7 });
  boardCreature(game, 'enemy', 'tide-serpent', { sick: false, canAttack: false, health: 2, maxHealth: 5 });

  game.log = [
    'Starfall Archer hits Vexalia for 4.',
    'Ember Golem hits Tide Serpent for 3.',
    'Vexalia plays Reef Turtle.',
    'Vexalia falls. The crown is yours.',
  ];
  return {
    screen: SCREEN_WIN,
    game,
    ui: baseUi('knight'),
    best: { turns: 7, life: 14, newBest: true },
    difficulty: 'knight',
    frozenTime: 1.0,
  };
}

function stageLoss() {
  const game = createGame(4, 'warlord');
  clearTable(game);
  game.turn = 8;
  game.phase = 'over';
  game.winner = 'enemy';
  game.life.player = 0;
  game.life.enemy = 12;
  game.maxEnergy.player = 7;
  game.maxEnergy.enemy = 6;
  game.energy.player = 2;
  game.energy.enemy = 3;
  game.stats = { damageDealt: 11, damageTaken: 21, cardsPlayed: 9, turns: 8, creaturesLost: 3 };
  game.banner = { text: "VEXALIA'S TURN", side: 'enemy', t: 0 };

  hand(game, 'player', ['cinder-imp', 'healing-rain']);
  hand(game, 'enemy', ['ember-golem', 'void-herald', 'firebolt', 'crown-blessing']);
  fillDeck(game, 'player', 8);
  fillDeck(game, 'enemy', 11);

  boardCreature(game, 'player', 'thornback-boar', { sick: false, canAttack: false, health: 1, maxHealth: 4 });
  boardCreature(game, 'enemy', 'ember-golem', { sick: false, canAttack: true });
  boardCreature(game, 'enemy', 'void-herald', { sick: false, canAttack: true });
  boardCreature(game, 'enemy', 'starfall-archer', { sick: false, canAttack: false, health: 2, maxHealth: 2 });

  game.log = [
    'Void Herald hits you for 7.',
    'Ember Golem hits you for 6.',
    'Your ember gutters out.',
    'Vexalia claims the crown.',
  ];
  return {
    screen: SCREEN_LOSS,
    game,
    ui: baseUi('warlord'),
    best: { turns: 7, life: 15 },
    difficulty: 'warlord',
    frozenTime: 1.0,
  };
}

const SHOTS = {
  1: stageTable,
  2: stageTitle,
  3: stageWin,
  4: stageLoss,
  table: stageTable,
  title: stageTitle,
  win: stageWin,
  loss: stageLoss,
};

export function stageShot(name) {
  const factory = SHOTS[String(name)] ?? stageTable;
  return factory();
}
