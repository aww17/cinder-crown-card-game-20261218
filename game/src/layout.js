// Shared geometry for the 1280x800 table. render.js paints with these rects and
// input.js hit-tests the very same numbers, so a card never moves away from its
// click target.

export const HAND = {
  w: 146,
  h: 202,
  centerX: 616,
  baseY: 566,
  maxStep: 138,
  minStep: 84,
  maxTotal: 680,
  arc: 5.5,
  rot: 0.032,
  hoverLift: 44,
  hoverScale: 1.14,
};

export const ENEMY_HAND = {
  w: 64,
  h: 92,
  centerX: 552,
  topY: 14,
  step: 50,
  arc: 2.5,
  rot: 0.055,
};

export const BOARD = {
  w: 108,
  h: 146,
  step: 120,
  centerX: 600,
  yEnemy: 172,
  yPlayer: 410,
  limit: 5,
};

export const END_TURN = { x: 1034, y: 332, w: 206, h: 64 };
export const BANNER = { x: 416, y: 334, w: 368, h: 62 };
export const LOG = { x: 968, y: 414, w: 288, h: 238 };
export const DECK_ENEMY = { x: 1132, y: 52, w: 62, h: 86 };
export const DECK_PLAYER = { x: 1132, y: 690, w: 62, h: 86 };
export const ENERGY = { x: 20, y: 740, w: 196, h: 44 };

export const TITLE = {
  play: { x: 490, y: 592, w: 300, h: 62 },
  leftPanel: { x: 28, y: 520, w: 286, h: 236 },
  rightPanel: { x: 966, y: 520, w: 286, h: 236 },
  showcaseY: 296,
  showcaseW: 132,
  showcaseH: 184,
  showcaseStep: 140,
};

export const OVERLAY = {
  panel: { x: 344, y: 58, w: 592, h: 684 },
  primary: { x: 427, y: 604, w: 226, h: 60 },
  menu: { x: 683, y: 604, w: 170, h: 60 },
};

export const PAUSE_PANEL = { x: 424, y: 192, w: 432, h: 416 };
export const HELP_PANEL = { x: 250, y: 60, w: 780, h: 680 };

export function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

export function pointInCircle(px, py, cx, cy, r) {
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= r * r;
}

export function handLayout(count) {
  const step = count <= 1 ? 0 : Math.max(HAND.minStep, Math.min(HAND.maxStep, (HAND.maxTotal - HAND.w) / (count - 1)));
  const total = HAND.w + step * Math.max(0, count - 1);
  const start = HAND.centerX - total / 2;
  const middle = (count - 1) / 2;
  const items = [];
  for (let i = 0; i < count; i += 1) {
    const offset = i - middle;
    items.push({
      index: i,
      x: start + i * step,
      y: HAND.baseY + Math.abs(offset) * HAND.arc,
      rot: offset * HAND.rot,
      scale: 1,
      step,
      total,
    });
  }
  return items;
}

export function enemyHandLayout(count) {
  const total = ENEMY_HAND.w + ENEMY_HAND.step * Math.max(0, count - 1);
  const start = ENEMY_HAND.centerX - total / 2;
  const middle = (count - 1) / 2;
  const items = [];
  for (let i = 0; i < count; i += 1) {
    const offset = i - middle;
    items.push({
      index: i,
      x: start + i * ENEMY_HAND.step,
      y: ENEMY_HAND.topY + Math.abs(offset) * ENEMY_HAND.arc,
      rot: offset * ENEMY_HAND.rot,
      total,
    });
  }
  return items;
}

export function boardRect(side, index) {
  const total = BOARD.w + BOARD.step * (BOARD.limit - 1);
  const start = BOARD.centerX - total / 2;
  return {
    x: start + index * BOARD.step,
    y: side === 'enemy' ? BOARD.yEnemy : BOARD.yPlayer,
    w: BOARD.w,
    h: BOARD.h,
  };
}

export function boardCenter(side, index) {
  const rect = boardRect(side, index);
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

export function heroRect(side) {
  return side === 'enemy' ? { x: 26, y: 30, w: 112, h: 112 } : { x: 26, y: 636, w: 112, h: 112 };
}

export function heroCenter(side) {
  const rect = heroRect(side);
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

export function energyGemPositions(count) {
  const gems = [];
  for (let i = 0; i < count; i += 1) {
    gems.push({ x: ENERGY.x + 84 + i * 14, y: ENERGY.y + 28, size: 13 });
  }
  return gems;
}

export function titleDifficultyRect(index) {
  const w = 156;
  const gap = 18;
  const total = w * 3 + gap * 2;
  const start = 640 - total / 2;
  return { x: start + index * (w + gap), y: 520, w, h: 50 };
}

export function titlePlayRect() {
  return TITLE.play;
}

export function titleShowcaseLayout() {
  const count = 5;
  const total = TITLE.showcaseW + TITLE.showcaseStep * (count - 1);
  const start = 640 - total / 2;
  const middle = (count - 1) / 2;
  const items = [];
  for (let i = 0; i < count; i += 1) {
    const offset = i - middle;
    items.push({
      x: start + i * TITLE.showcaseStep,
      y: TITLE.showcaseY + Math.abs(offset) * 4,
      rot: offset * 0.025,
      index: i,
    });
  }
  return items;
}

export function pauseButtonRect(index) {
  return { x: 490, y: 352 + index * 76, w: 300, h: 56 };
}

export function helpCloseRect() {
  return { x: 866, y: 88, w: 130, h: 42 };
}

export function endTurnRect() {
  return END_TURN;
}

export function logRect() {
  return LOG;
}

export function deckRect(side) {
  return side === 'enemy' ? DECK_ENEMY : DECK_PLAYER;
}
