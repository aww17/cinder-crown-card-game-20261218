// The original 18-card pool: twelve creatures and six spells across four
// factions. Everything is data; state.js owns the rules, art.js draws the
// emblems named by `art`.

export const CARD_LIST = [
  // ---- creatures ----
  {
    id: 'cinder-imp',
    name: 'Cinder Imp',
    type: 'creature',
    cost: 1,
    attack: 2,
    health: 1,
    faction: 'Flame',
    art: 'imp',
    rules: 'A spark with a grudge.',
  },
  {
    id: 'tide-serpent',
    name: 'Tide Serpent',
    type: 'creature',
    cost: 4,
    attack: 4,
    health: 5,
    faction: 'Wave',
    art: 'serpent',
    rules: 'The deep answers the call.',
  },
  {
    id: 'thornback-boar',
    name: 'Thornback Boar',
    type: 'creature',
    cost: 3,
    attack: 3,
    health: 4,
    faction: 'Leaf',
    art: 'boar',
    rules: 'Thorns first. Questions later.',
  },
  {
    id: 'starfall-archer',
    name: 'Starfall Archer',
    type: 'creature',
    cost: 3,
    attack: 4,
    health: 2,
    faction: 'Star',
    art: 'archer',
    rules: 'Every arrow is a falling star.',
  },
  {
    id: 'ember-golem',
    name: 'Ember Golem',
    type: 'creature',
    cost: 5,
    attack: 6,
    health: 6,
    faction: 'Flame',
    art: 'golem',
    rules: 'Forged in the hearth, bound in slag.',
  },
  {
    id: 'mist-fox',
    name: 'Mist Fox',
    type: 'creature',
    cost: 2,
    attack: 3,
    health: 2,
    faction: 'Wave',
    art: 'fox',
    rules: 'Gone before the blade lands.',
  },
  {
    id: 'grove-warden',
    name: 'Grove Warden',
    type: 'creature',
    cost: 4,
    attack: 3,
    health: 7,
    faction: 'Leaf',
    art: 'warden',
    rules: 'Old roots hold the line.',
  },
  {
    id: 'void-herald',
    name: 'Void Herald',
    type: 'creature',
    cost: 6,
    attack: 7,
    health: 5,
    faction: 'Star',
    art: 'herald',
    rules: 'It speaks in fallen constellations.',
  },
  {
    id: 'ash-phoenix',
    name: 'Ash Phoenix',
    type: 'creature',
    cost: 7,
    attack: 8,
    health: 6,
    faction: 'Flame',
    art: 'phoenix',
    rules: 'Every ending feeds the flame.',
  },
  {
    id: 'reef-turtle',
    name: 'Reef Turtle',
    type: 'creature',
    cost: 2,
    attack: 1,
    health: 5,
    faction: 'Wave',
    art: 'turtle',
    rules: 'Slow, patient, impossible.',
  },
  {
    id: 'bramble-sprite',
    name: 'Bramble Sprite',
    type: 'creature',
    cost: 1,
    attack: 1,
    health: 3,
    faction: 'Leaf',
    art: 'sprite',
    rules: 'Small teeth. Long memory.',
  },
  {
    id: 'comet-knight',
    name: 'Comet Knight',
    type: 'creature',
    cost: 5,
    attack: 5,
    health: 5,
    faction: 'Star',
    art: 'knight',
    rules: 'Rides the burning sky.',
  },
  // ---- spells ----
  {
    id: 'firebolt',
    name: 'Firebolt',
    type: 'spell',
    cost: 2,
    faction: 'Flame',
    art: 'firebolt',
    spell: 'damage',
    amount: 3,
    target: 'enemy',
    rules: 'Deal 3 damage.',
  },
  {
    id: 'healing-rain',
    name: 'Healing Rain',
    type: 'spell',
    cost: 2,
    faction: 'Wave',
    art: 'rain',
    spell: 'heal',
    amount: 5,
    target: null,
    rules: 'Heal your hero 5.',
  },
  {
    id: 'war-horn',
    name: 'War Horn',
    type: 'spell',
    cost: 3,
    faction: 'Leaf',
    art: 'horn',
    spell: 'buff',
    amount: 2,
    target: 'friendlyCreature',
    rules: 'Give a creature +2/+2.',
  },
  {
    id: 'scrying-stars',
    name: 'Scrying Stars',
    type: 'spell',
    cost: 1,
    faction: 'Star',
    art: 'stars',
    spell: 'draw',
    amount: 2,
    target: null,
    rules: 'Draw 2 cards.',
  },
  {
    id: 'frost-nova',
    name: 'Frost Nova',
    type: 'spell',
    cost: 4,
    faction: 'Wave',
    art: 'frost',
    spell: 'aoe',
    amount: 2,
    target: null,
    rules: 'Deal 2 to all enemy creatures.',
  },
  {
    id: 'crown-blessing',
    name: "Crown's Blessing",
    type: 'spell',
    cost: 5,
    faction: 'Star',
    art: 'crown',
    spell: 'crown',
    amount: 8,
    target: null,
    rules: 'Heal 8. Draw 1.',
  },
];

export const CARD_MAP = new Map(CARD_LIST.map((card) => [card.id, card]));

export function cardById(id) {
  return CARD_MAP.get(id) ?? CARD_LIST[0];
}

export function isCreature(card) {
  return card.type === 'creature';
}

export function isSpell(card) {
  return card.type === 'spell';
}

function copies(deck, id, count) {
  for (let i = 0; i < count; i += 1) deck.push(id);
}

const PLAYER_DECK = [];
copies(PLAYER_DECK, 'cinder-imp', 2);
copies(PLAYER_DECK, 'mist-fox', 2);
copies(PLAYER_DECK, 'bramble-sprite', 2);
copies(PLAYER_DECK, 'reef-turtle', 1);
copies(PLAYER_DECK, 'thornback-boar', 2);
copies(PLAYER_DECK, 'starfall-archer', 2);
copies(PLAYER_DECK, 'tide-serpent', 1);
copies(PLAYER_DECK, 'grove-warden', 1);
copies(PLAYER_DECK, 'comet-knight', 1);
copies(PLAYER_DECK, 'ember-golem', 1);
copies(PLAYER_DECK, 'ash-phoenix', 1);
copies(PLAYER_DECK, 'void-herald', 1);
copies(PLAYER_DECK, 'firebolt', 2);
copies(PLAYER_DECK, 'healing-rain', 1);
copies(PLAYER_DECK, 'war-horn', 1);
copies(PLAYER_DECK, 'scrying-stars', 1);
copies(PLAYER_DECK, 'frost-nova', 1);
copies(PLAYER_DECK, 'crown-blessing', 1);

const SQUIRE_DECK = [];
copies(SQUIRE_DECK, 'cinder-imp', 3);
copies(SQUIRE_DECK, 'bramble-sprite', 3);
copies(SQUIRE_DECK, 'mist-fox', 3);
copies(SQUIRE_DECK, 'reef-turtle', 2);
copies(SQUIRE_DECK, 'thornback-boar', 2);
copies(SQUIRE_DECK, 'starfall-archer', 1);
copies(SQUIRE_DECK, 'tide-serpent', 1);
copies(SQUIRE_DECK, 'grove-warden', 1);
copies(SQUIRE_DECK, 'comet-knight', 1);
copies(SQUIRE_DECK, 'firebolt', 2);
copies(SQUIRE_DECK, 'healing-rain', 1);
copies(SQUIRE_DECK, 'war-horn', 1);
copies(SQUIRE_DECK, 'scrying-stars', 2);
copies(SQUIRE_DECK, 'frost-nova', 1);

const WARLORD_DECK = [];
copies(WARLORD_DECK, 'cinder-imp', 2);
copies(WARLORD_DECK, 'mist-fox', 2);
copies(WARLORD_DECK, 'thornback-boar', 2);
copies(WARLORD_DECK, 'starfall-archer', 2);
copies(WARLORD_DECK, 'tide-serpent', 2);
copies(WARLORD_DECK, 'grove-warden', 2);
copies(WARLORD_DECK, 'comet-knight', 2);
copies(WARLORD_DECK, 'ember-golem', 2);
copies(WARLORD_DECK, 'void-herald', 1);
copies(WARLORD_DECK, 'ash-phoenix', 1);
copies(WARLORD_DECK, 'firebolt', 2);
copies(WARLORD_DECK, 'war-horn', 1);
copies(WARLORD_DECK, 'frost-nova', 1);
copies(WARLORD_DECK, 'crown-blessing', 1);
copies(WARLORD_DECK, 'scrying-stars', 1);

/** Deck lists are exactly 24 cards each, mixed creatures and spells, four factions. */
export function buildDeck(difficultyId) {
  if (difficultyId === 'squire') return SQUIRE_DECK.slice();
  if (difficultyId === 'warlord') return WARLORD_DECK.slice();
  return PLAYER_DECK.slice();
}

export function playerDeck() {
  return PLAYER_DECK.slice();
}

export const SHOWCASE_CARDS = ['ember-golem', 'tide-serpent', 'thornback-boar', 'starfall-archer', 'ash-phoenix'];
