// Cinder & Crown -- every tuning number, colour and shared label in one place.
// The playfield is a fixed 1280x800 logical canvas; the renderer scales it to the
// window, so nothing below depends on the physical screen size.

export const WIDTH = 1280;
export const HEIGHT = 800;

/** Fixed simulation step, in seconds. */
export const STEP = 1 / 60;

export const START_LIFE = 20;
export const START_HAND = 4;
export const HAND_LIMIT = 7;
export const BOARD_LIMIT = 5;
export const MAX_ENERGY = 8;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSS = 'loss';
export const SCREEN_PAUSED = 'paused';

export const DIFFICULTIES = [
  {
    id: 'squire',
    name: 'Squire',
    blurb: 'A gentle first duel',
    aiSkill: 1,
    deck: 'squire',
    stars: 1,
  },
  {
    id: 'knight',
    name: 'Knight',
    blurb: 'A fair and cunning foe',
    aiSkill: 2,
    deck: 'knight',
    stars: 2,
  },
  {
    id: 'warlord',
    name: 'Warlord',
    blurb: 'The Ashen Court unleashed',
    aiSkill: 3,
    deck: 'warlord',
    stars: 3,
  },
];

export function difficultyById(id) {
  return DIFFICULTIES.find((entry) => entry.id === id) ?? DIFFICULTIES[1];
}

/** Faction colours: border, bright accent, deep shade. Distinct at thumbnail size. */
export const FACTIONS = {
  Flame: { name: 'Flame', color: '#d84a2b', light: '#ffb36b', dark: '#631b12' },
  Wave: { name: 'Wave', color: '#2f7fc4', light: '#8fdcff', dark: '#12345a' },
  Leaf: { name: 'Leaf', color: '#3f9950', light: '#a9e88a', dark: '#123a20' },
  Star: { name: 'Star', color: '#9a62cf', light: '#e3c3ff', dark: '#3a1f56' },
};

/** Rarity gem colour by energy cost. */
export const COST_COLORS = {
  1: '#8b8f99',
  2: '#4d9d5c',
  3: '#3b78c4',
  4: '#9257c4',
  5: '#cf7b2e',
  6: '#c94b45',
  7: '#d4a733',
  8: '#e0c45c',
};

export function costColor(cost) {
  return COST_COLORS[cost] ?? COST_COLORS[8];
}

export const COLORS = {
  ink: '#241a12',
  inkSoft: '#4a382a',
  parchment: '#f2e3bf',
  parchmentDark: '#d9c28e',
  parchmentLight: '#fff6dc',
  gold: '#e8bd5c',
  goldBright: '#ffe49a',
  goldDark: '#8e6526',
  green: '#58c46f',
  greenBright: '#a8ffa8',
  red: '#e5544b',
  redBright: '#ff8a7a',
  blue: '#7fd6ff',
  violet: '#4a2a63',
  violetDark: '#25112f',
  table: '#160d0a',
  felt: '#12352a',
  feltBurgundy: '#481a24',
  shadow: 'rgba(0,0,0,0.45)',
  text: '#f7edd4',
  muted: '#b9a98b',
  dim: 'rgba(7,5,10,0.72)',
};

export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Browser storage: the player's best winning duel. */
export const BEST_KEY = 'cinder-crown.best.v1';
export const MUTE_KEY = 'cinder-crown.muted.v1';

export const HERO_NAMES = {
  player: 'Ember Knight',
  enemy: 'Vexalia, the Ashen Courtier',
};
