// Paints the whole game: title, table, HUD, cards, hand fan, combat log, pause
// and help overlays, and the victory/defeat panels. All geometry comes from
// layout.js so input hit-tests the same pixels.

import {
  COLORS,
  DIFFICULTIES,
  FACTIONS,
  FONT_DISPLAY,
  FONT_UI,
  HEIGHT,
  HERO_NAMES,
  SCREEN_LOSS,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  SCREEN_WIN,
  START_LIFE,
  WIDTH,
  costColor,
} from './config.js';
import { cardById, SHOWCASE_CARDS } from './cards.js';
import {
  BANNER,
  DECK_ENEMY,
  DECK_PLAYER,
  ENEMY_HAND,
  END_TURN,
  ENERGY,
  HAND,
  HELP_PANEL,
  LOG,
  OVERLAY,
  PAUSE_PANEL,
  TITLE,
  boardCenter,
  boardRect,
  deckRect,
  endTurnRect,
  enemyHandLayout,
  energyGemPositions,
  handLayout,
  heroCenter,
  heroRect,
  pauseButtonRect,
  pointInCircle,
  pointInRect,
  titleDifficultyRect,
  titlePlayRect,
  titleShowcaseLayout,
} from './layout.js';
import {
  drawBrokenCrown,
  drawButton,
  drawCard,
  drawCardBack,
  drawCrown,
  drawDiamond,
  drawFactionIcon,
  drawHeart,
  drawPanel,
  drawPortrait,
  drawSword,
  drawStar,
  drawTable,
  fillRoundRect,
  roundRectPath,
  strokeRoundRect,
} from './art.js';
import { canAttack, canPlayCard, getStarsForLife, otherSide, validTargetsFor } from './state.js';
import { drawEffects, getLungeOffset, getShakeOffset } from './effects.js';

function label(ctx, text, x, y, size, color, options = {}) {
  const {
    align = 'center',
    baseline = 'middle',
    font = FONT_DISPLAY,
    weight = 'bold',
  } = options;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(text, x, y);
}

function truncate(ctx, text, maxWidth) {
  let value = String(text);
  if (ctx.measureText(value).width <= maxWidth) return value;
  while (value.length > 2 && ctx.measureText(`${value}…`).width > maxWidth) value = value.slice(0, -1);
  return `${value}…`;
}

function wrap(ctx, text, maxWidth, maxLines) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const attempt = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(attempt).width <= maxWidth || line === '') {
      line = attempt;
    } else {
      lines.push(line);
      line = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (lines.length < maxLines && line !== '') lines.push(line);
  return lines;
}

function drawEnergyGem(ctx, cx, cy, size, filled) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  const half = size / 2;
  ctx.fillStyle = filled ? COLORS.gold : 'rgba(10,8,14,0.6)';
  ctx.fillRect(-half, -half, size, size);
  ctx.strokeStyle = filled ? COLORS.goldBright : 'rgba(232,189,92,0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-half, -half, size, size);
  if (filled) {
    ctx.fillStyle = 'rgba(255,255,220,0.6)';
    ctx.fillRect(-half + 2, -half + 2, size * 0.28, size * 0.28);
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(window.innerWidth * ratio));
    const height = Math.max(1, Math.round(window.innerHeight * ratio));
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / WIDTH, height / HEIGHT);
    view.x = (width - WIDTH * view.scale) / 2;
    view.y = (height - HEIGHT * view.scale) / 2;
  }

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * (canvas.width / Math.max(1, rect.width));
    const py = (clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
    return {
      x: (px - view.x) / view.scale,
      y: (py - view.y) / view.scale,
    };
  }

  function beginFrame() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0d0908';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
  }

  function drawHeroHud(game, side, time) {
    const center = heroCenter(side);
    const isEnemy = side === 'enemy';
    drawPortrait(ctx, side, center.x, center.y, 48);

    const nameX = 142;
    const nameY = isEnemy ? 38 : 638;
    const lifeY = isEnemy ? 98 : 698;
    const heartY = isEnemy ? 86 : 686;
    if (!isEnemy) {
      label(ctx, 'YOU', nameX, nameY - 18, 10, COLORS.muted, { align: 'left', font: FONT_UI, weight: '700' });
    }
    label(ctx, isEnemy ? 'VEXALIA' : 'EMBER KNIGHT', nameX, nameY, 15, isEnemy ? '#e3c3ff' : '#ffcf9a', {
      align: 'left',
      font: FONT_DISPLAY,
    });
    label(ctx, 'LIFE', nameX, nameY + 22, 10, COLORS.muted, { align: 'left', font: FONT_UI, weight: '700' });
    drawHeart(ctx, 143, heartY, 27, game.life[side] <= 6 ? '#ff5b52' : '#e5544b');
    const lifeColor = game.life[side] <= 6 ? '#ff9a8a' : '#fff1c7';
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    label(ctx, String(game.life[side]), 166, lifeY, 56, lifeColor, { align: 'left' });
    ctx.restore();

    // Opponent energy pips, small but visible.
    if (isEnemy) {
      label(ctx, 'ENERGY', nameX, 150, 9, COLORS.muted, { align: 'left', font: FONT_UI, weight: '700' });
      for (let i = 0; i < game.maxEnergy.enemy; i += 1) {
        drawEnergyGem(ctx, nameX + 52 + i * 15, 152, 10, i < game.energy.enemy);
      }
    }
  }

  function drawDeck(side, game) {
    const rect = deckRect(side);
    drawCardBack(ctx, rect.x, rect.y, rect.w, rect.h);
    const count = game.deck[side].length;
    ctx.save();
    ctx.beginPath();
    ctx.arc(rect.x + rect.w - 4, rect.y + rect.h - 4, 15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20,12,26,0.95)';
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    label(ctx, String(count), rect.x + rect.w - 4, rect.y + rect.h - 3, 16, '#fff0c4');
    ctx.restore();
    label(ctx, side === 'enemy' ? 'HER DECK' : 'YOUR DECK', rect.x + rect.w / 2, rect.y - 10, 10, COLORS.muted, {
      font: FONT_UI,
      weight: '700',
    });
  }

  function drawEnemyHand(game) {
    const items = enemyHandLayout(game.hand.enemy.length);
    for (const item of items) {
      drawCardBack(ctx, item.x, item.y, ENEMY_HAND.w, ENEMY_HAND.h, { rotation: item.rot });
    }
    if (game.hand.enemy.length > 0) {
      const pill = { x: ENEMY_HAND.centerX - 60, y: ENEMY_HAND.topY + ENEMY_HAND.h + 20, w: 120, h: 24 };
      fillRoundRect(ctx, pill.x, pill.y, pill.w, pill.h, 12, 'rgba(20,12,26,0.78)');
      strokeRoundRect(ctx, pill.x, pill.y, pill.w, pill.h, 12, 'rgba(232,189,92,0.45)', 1);
      label(ctx, `${game.hand.enemy.length} CARDS`, pill.x + pill.w / 2, pill.y + 12, 11, '#e9d7b0', {
        font: FONT_UI,
        weight: '700',
      });
    }
  }

  function drawEmptySlots(side) {
    for (let i = 0; i < 5; i += 1) {
      const rect = boardRect(side, i);
      fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8, 'rgba(0,0,0,0.16)');
      strokeRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8, 'rgba(232,189,92,0.12)', 1);
    }
  }

  function drawBoardCard(game, side, creature, index, ui, time) {
    const rect = boardRect(side, index);
    const offset = getLungeOffset(game, creature.uid);
    const def = cardById(creature.id);
    const ready = side === 'player' ? canAttack(game, 'player', creature) : canAttack(game, 'enemy', creature);
    const selected = ui.attackerUid === creature.uid;
    drawCard(ctx, def, rect.x + offset.x, rect.y + offset.y, rect.w, rect.h, {
      ready,
      sick: creature.sick,
      attack: creature.attack,
      health: creature.health,
      maxHealth: creature.maxHealth,
      selected,
    });
  }

  function drawPlayerHand(game, ui, time) {
    const hand = game.hand.player;
    const items = handLayout(hand.length);
    const hovered = ui.hoverHand;
    for (const item of items) {
      if (item.index === hovered) continue;
      const inst = hand[item.index];
      const def = cardById(inst.id);
      const playable = game.phase === 'player' && canPlayCard(game, 'player', inst);
      drawCard(ctx, def, item.x, item.y, HAND.w, HAND.h, {
        rotation: item.rot,
        playable,
        dim: game.phase !== 'player',
      });
    }
    if (hovered >= 0 && hovered < items.length) {
      const item = items[hovered];
      const inst = hand[hovered];
      const def = cardById(inst.id);
      const playable = game.phase === 'player' && canPlayCard(game, 'player', inst);
      drawCard(ctx, def, item.x, item.y - HAND.hoverLift, HAND.w, HAND.h, {
        rotation: item.rot,
        scale: HAND.hoverScale,
        playable,
        hovered: true,
        dim: game.phase !== 'player',
      });
    }
  }

  function drawEnergy(game) {
    label(ctx, 'ENERGY', ENERGY.x + 6, ENERGY.y + 7, 10, COLORS.muted, {
      align: 'left',
      font: FONT_UI,
      weight: '700',
    });
    label(ctx, `${game.energy.player} / ${game.maxEnergy.player}`, ENERGY.x + 6, ENERGY.y + 28, 25, '#ffe6a4', {
      align: 'left',
    });
    const gems = energyGemPositions(game.maxEnergy.player);
    for (let i = 0; i < gems.length; i += 1) {
      const gem = gems[i];
      drawEnergyGem(ctx, gem.x, gem.y, gem.size, i < game.energy.player);
    }
    if (game.maxEnergy.player === 0) {
      label(ctx, '—', ENERGY.x + 96, ENERGY.y + 28, 16, COLORS.muted, { align: 'left' });
    }
  }

  function drawBanner(game, ui, time) {
    // Ornate centre divider.
    ctx.save();
    ctx.strokeStyle = 'rgba(232,189,92,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(230, 366);
    ctx.lineTo(390, 366);
    ctx.moveTo(800, 366);
    ctx.lineTo(950, 366);
    ctx.stroke();
    drawDiamond(ctx, 222, 366, 8, 'rgba(232,189,92,0.5)');
    drawDiamond(ctx, 958, 366, 8, 'rgba(232,189,92,0.5)');
    ctx.restore();

    const active = game.phase === 'player';
    drawPanel(ctx, BANNER, {
      fill: active ? 'rgba(38,25,22,0.94)' : 'rgba(26,18,34,0.94)',
      border: active ? 'rgba(232,189,92,0.8)' : 'rgba(180,123,216,0.65)',
      radius: 12,
      glow: active,
    });
    const gradient = ctx.createLinearGradient(BANNER.x, 0, BANNER.x + BANNER.w, 0);
    const sweep = (Math.sin(time * 1.7) + 1) / 2;
    gradient.addColorStop(0, 'rgba(255,255,255,0)');
    gradient.addColorStop(0.35 + sweep * 0.3, 'rgba(255,240,190,0.18)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    roundRectPath(ctx, BANNER.x, BANNER.y, BANNER.w, BANNER.h, 12);
    ctx.clip();
    ctx.fillStyle = gradient;
    ctx.fillRect(BANNER.x, BANNER.y, BANNER.w, BANNER.h);
    ctx.restore();
    label(ctx, active ? 'YOUR TURN' : "VEXALIA'S TURN", BANNER.x + BANNER.w / 2, BANNER.y + 23, 25, active ? '#ffe6a4' : '#e3c3ff');
    label(ctx, `TURN ${game.turn}`, BANNER.x + BANNER.w / 2, BANNER.y + 46, 11, COLORS.muted, { font: FONT_UI, weight: '700' });

    const hovered = ui.pointer && pointInRect(ui.pointer.x, ui.pointer.y, END_TURN);
    drawButton(ctx, END_TURN, active ? 'END TURN' : 'HER TURN', {
      variant: active ? 'gold' : 'dark',
      hovered,
      disabled: !active,
      sublabel: active ? 'E' : 'WAIT',
      size: 22,
    });
  }

  function drawLog(game) {
    drawPanel(ctx, LOG, { fill: 'rgba(17,12,16,0.93)', border: 'rgba(232,189,92,0.45)', radius: 12 });
    label(ctx, 'COMBAT LOG', LOG.x + 16, LOG.y + 22, 14, COLORS.gold, { align: 'left', font: FONT_DISPLAY });
    ctx.strokeStyle = 'rgba(232,189,92,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(LOG.x + 14, LOG.y + 38);
    ctx.lineTo(LOG.x + LOG.w - 14, LOG.y + 38);
    ctx.stroke();

    const entries = game.log.slice(-4);
    ctx.font = `600 12px ${FONT_UI}`;
    let y = LOG.y + 56;
    for (let i = 0; i < entries.length; i += 1) {
      const lines = wrap(ctx, entries[i], LOG.w - 38, 2);
      const newest = i === entries.length - 1;
      drawDiamond(ctx, LOG.x + 18, y - 4, 4, newest ? COLORS.gold : 'rgba(232,189,92,0.35)');
      for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
        ctx.font = `${newest ? '700' : '500'} 12px ${FONT_UI}`;
        ctx.fillStyle = newest ? '#fff0c4' : '#b9a98b';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(lines[lineIndex], LOG.x + 28, y);
        y += 17;
      }
      y += 6;
      if (y > LOG.y + LOG.h - 12) break;
    }

    ctx.strokeStyle = 'rgba(232,189,92,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(LOG.x + 14, LOG.y + LOG.h - 28);
    ctx.lineTo(LOG.x + LOG.w - 14, LOG.y + LOG.h - 28);
    ctx.stroke();
    const footer = game.phase === 'over'
      ? 'THE DUEL IS DECIDED'
      : `TURN ${game.turn} · ${game.phase === 'player' ? 'YOUR MOVE' : 'VEXALIA MOVES'}`;
    label(ctx, footer, LOG.x + LOG.w / 2, LOG.y + LOG.h - 15, 9.5, 'rgba(232,189,92,0.66)', {
      font: FONT_UI,
      weight: '700',
    });
  }

  function drawTargetRing(cx, cy, radius, color, dashed = false) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    if (dashed) ctx.setLineDash([7, 5]);
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawBoardTargetRing(side, index, color, dashed = false) {
    const rect = boardRect(side, index);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    if (dashed) ctx.setLineDash([7, 5]);
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    roundRectPath(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 10);
    ctx.stroke();
    ctx.restore();
  }

  function drawHighlights(game, ui) {
    if (ui.pending) {
      const def = ui.pending.def;
      const targets = validTargetsFor(game, 'player', def);
      for (const target of targets) {
        if (target.type === 'hero') {
          const center = heroCenter(target.side);
          drawTargetRing(center.x, center.y, 58, '#ffe49a');
        } else {
          const index = game.board[target.side].findIndex((creature) => creature.uid === target.uid);
          if (index >= 0) drawBoardTargetRing(target.side, index, '#ffe49a');
        }
      }
    }

    if (ui.attackerUid !== null && ui.attackerUid !== undefined) {
      const found = game.board.player.findIndex((creature) => creature.uid === ui.attackerUid);
      if (found >= 0) {
        drawBoardTargetRing('player', found, '#ffe49a');
        const enemy = 'enemy';
        const center = heroCenter(enemy);
        drawTargetRing(center.x, center.y, 58, 'rgba(255,125,104,0.95)', true);
        for (let i = 0; i < game.board.enemy.length; i += 1) {
          drawBoardTargetRing('enemy', i, 'rgba(255,125,104,0.95)', true);
        }
      }
    }

    const navItem = ui.nav?.[ui.selIndex];
    if (!navItem) return;
    if (navItem.kind === 'hand') {
      const items = handLayout(game.hand.player.length);
      const item = items[navItem.index];
      if (item) {
        ctx.save();
        ctx.shadowColor = 'rgba(255,220,120,0.9)';
        ctx.shadowBlur = 16;
        strokeRoundRect(ctx, item.x - 3, item.y - 3, HAND.w + 6, HAND.h + 6, 10, '#ffe49a', 3);
        ctx.restore();
      }
    } else if (navItem.kind === 'ownCreature') {
      const index = game.board.player.findIndex((creature) => creature.uid === navItem.uid);
      if (index >= 0) drawBoardTargetRing('player', index, '#ffe49a');
    } else if (navItem.kind === 'enemyCreature') {
      const index = game.board.enemy.findIndex((creature) => creature.uid === navItem.uid);
      if (index >= 0) drawBoardTargetRing('enemy', index, '#ffe49a');
    } else if (navItem.kind === 'enemyHero') {
      const center = heroCenter('enemy');
      drawTargetRing(center.x, center.y, 58, '#ffe49a');
    } else if (navItem.kind === 'endTurn') {
      ctx.save();
      ctx.shadowColor = 'rgba(255,220,120,0.9)';
      ctx.shadowBlur = 16;
      strokeRoundRect(ctx, END_TURN.x - 3, END_TURN.y - 3, END_TURN.w + 6, END_TURN.h + 6, 12, '#ffe49a', 3);
      ctx.restore();
    } else if (navItem.kind === 'target' && navItem.target) {
      const target = navItem.target;
      if (target.type === 'hero') {
        const center = heroCenter(target.side);
        drawTargetRing(center.x, center.y, 58, '#ffe49a');
      } else {
        const index = game.board[target.side].findIndex((creature) => creature.uid === target.uid);
        if (index >= 0) drawBoardTargetRing(target.side, index, '#ffe49a');
      }
    }
  }

  function drawPlayScene(game, ui, time, options = {}) {
    const shake = getShakeOffset(game);
    ctx.save();
    ctx.translate(shake.x, shake.y);

    drawHeroHud(game, 'enemy', time);
    drawEnemyHand(game);
    drawDeck('enemy', game);
    drawEmptySlots('enemy');
    for (let i = 0; i < game.board.enemy.length; i += 1) {
      drawBoardCard(game, 'enemy', game.board.enemy[i], i, ui, time);
    }

    drawBanner(game, ui, time);
    drawLog(game);

    drawEmptySlots('player');
    for (let i = 0; i < game.board.player.length; i += 1) {
      drawBoardCard(game, 'player', game.board.player[i], i, ui, time);
    }

    drawHeroHud(game, 'player', time);
    drawDeck('player', game);
    drawEnergy(game);

    drawPlayerHand(game, ui, time);
    drawHighlights(game, ui);
    drawEffects(ctx, game);
    ctx.restore();

    if (ui.pending) {
      const def = ui.pending.def;
      const text = def.target === 'friendlyCreature' ? 'Choose a friendly creature' : 'Choose an enemy target';
      const pill = { x: 420, y: 556, w: 360, h: 20 };
      fillRoundRect(ctx, pill.x, pill.y, pill.w, pill.h, 10, 'rgba(20,14,10,0.92)');
      strokeRoundRect(ctx, pill.x, pill.y, pill.w, pill.h, 10, 'rgba(255,228,154,0.7)', 1.5);
      label(ctx, `${def.name}: ${text}`, pill.x + pill.w / 2, pill.y + 10, 11, '#ffe6a4', { font: FONT_UI, weight: '700' });
    } else if (ui.attackerUid !== null && ui.attackerUid !== undefined) {
      const pill = { x: 440, y: 556, w: 320, h: 20 };
      fillRoundRect(ctx, pill.x, pill.y, pill.w, pill.h, 10, 'rgba(20,14,10,0.92)');
      strokeRoundRect(ctx, pill.x, pill.y, pill.w, pill.h, 10, 'rgba(255,125,104,0.75)', 1.5);
      label(ctx, 'Choose an enemy to attack', pill.x + pill.w / 2, pill.y + 10, 11, '#ffb39a', { font: FONT_UI, weight: '700' });
    }
  }

  function drawTitle(game, ui, time, options) {
    // Title lockup.
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 82px ${FONT_DISPLAY}`;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    const titleGradient = ctx.createLinearGradient(0, 56, 0, 132);
    titleGradient.addColorStop(0, '#fff2c0');
    titleGradient.addColorStop(0.45, '#e8bd5c');
    titleGradient.addColorStop(1, '#9a6b25');
    ctx.fillStyle = titleGradient;
    ctx.fillText('CINDER & CROWN', 640, 104);
    ctx.restore();

    drawDiamond(ctx, 170, 104, 12, 'rgba(232,189,92,0.8)');
    drawDiamond(ctx, 1110, 104, 12, 'rgba(232,189,92,0.8)');
    ctx.strokeStyle = 'rgba(232,189,92,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(190, 104);
    ctx.lineTo(240, 104);
    ctx.moveTo(1040, 104);
    ctx.lineTo(1090, 104);
    ctx.stroke();

    label(ctx, 'A candle-lit duel for the Ashen Crown', 640, 154, 22, '#e9d7b0', { font: FONT_DISPLAY, weight: '600' });

    drawPortrait(ctx, 'player', 178, 276, 72);
    drawPortrait(ctx, 'enemy', 1102, 276, 72);
    label(ctx, 'EMBER KNIGHT', 178, 370, 15, '#ffcf9a');
    label(ctx, 'VEXALIA', 1102, 370, 15, '#e3c3ff');
    label(ctx, 'the Ashen Courtier', 1102, 390, 11, COLORS.muted, { font: FONT_UI, weight: '600' });
    label(ctx, 'You', 178, 390, 11, COLORS.muted, { font: FONT_UI, weight: '600' });

    const showcase = titleShowcaseLayout();
    for (let i = 0; i < showcase.length; i += 1) {
      const item = showcase[i];
      const def = cardById(SHOWCASE_CARDS[i]);
      const bob = Math.sin(time * 1.4 + i * 0.8) * 2;
      drawCard(ctx, def, item.x, item.y + bob, TITLE.showcaseW, TITLE.showcaseH, {
        rotation: item.rot,
        playable: false,
      });
    }

    label(ctx, 'CHOOSE YOUR FOE', 640, 506, 12, COLORS.muted, { font: FONT_UI, weight: '700' });
    for (let i = 0; i < DIFFICULTIES.length; i += 1) {
      const rect = titleDifficultyRect(i);
      const hovered = ui.pointer && pointInRect(ui.pointer.x, ui.pointer.y, rect);
      drawButton(ctx, rect, DIFFICULTIES[i].name, {
        variant: 'dark',
        hovered,
        selected: ui.difficulty === DIFFICULTIES[i].id,
        sublabel: DIFFICULTIES[i].blurb,
        size: 19,
      });
    }

    const playRect = titlePlayRect();
    const playHovered = ui.pointer && pointInRect(ui.pointer.x, ui.pointer.y, playRect);
    drawButton(ctx, playRect, 'PLAY', { variant: 'gold', hovered: playHovered, sublabel: 'ENTER', size: 28 });

    drawPanel(ctx, TITLE.leftPanel, { fill: 'rgba(17,12,16,0.92)', border: 'rgba(232,189,92,0.45)', radius: 14 });
    label(ctx, 'HOW TO PLAY', TITLE.leftPanel.x + 20, TITLE.leftPanel.y + 24, 15, COLORS.gold, { align: 'left' });
    const rules = [
      'Draw a card and refill energy each turn.',
      'Play creatures (max 5) and spells.',
      'New creatures are sleepy: they attack next turn.',
      'Click a ready creature, then an enemy.',
      'Reduce Vexalia to 0 life to win.',
      'An empty deck deals fatigue damage.',
    ];
    ctx.font = `600 12px ${FONT_UI}`;
    let ry = TITLE.leftPanel.y + 48;
    for (const rule of rules) {
      drawDiamond(ctx, TITLE.leftPanel.x + 18, ry - 4, 4, 'rgba(232,189,92,0.6)');
      ctx.fillStyle = '#cbbb9a';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const lines = wrap(ctx, rule, TITLE.leftPanel.w - 42, 2);
      for (const line of lines) {
        ctx.fillText(line, TITLE.leftPanel.x + 28, ry);
        ry += 17;
      }
      ry += 5;
    }

    drawPanel(ctx, TITLE.rightPanel, { fill: 'rgba(17,12,16,0.92)', border: 'rgba(232,189,92,0.45)', radius: 14 });
    label(ctx, 'CONTROLS', TITLE.rightPanel.x + 20, TITLE.rightPanel.y + 24, 15, COLORS.gold, { align: 'left' });
    const controls = [
      ['Mouse', 'hover / click cards and buttons'],
      ['1-7', 'play that hand card'],
      ['Arrows', 'move the gold selection ring'],
      ['Enter', 'confirm selection'],
      ['E', 'end turn'],
      ['P / Esc', 'pause'],
      ['H', 'help'],
      ['M', 'mute sound'],
      ['R', 'restart duel'],
    ];
    let cy = TITLE.rightPanel.y + 54;
    for (const [key, text] of controls) {
      label(ctx, key, TITLE.rightPanel.x + 20, cy, 11, '#ffe0a0', { align: 'left', font: FONT_UI, weight: '700' });
      label(ctx, text, TITLE.rightPanel.x + 92, cy, 11, '#cbbb9a', { align: 'left', font: FONT_UI, weight: '600' });
      cy += 19;
    }

    const best = options.best;
    if (best) {
      label(ctx, `Best duel: ${best.turns} turns · ${best.life} life remaining`, 640, 712, 15, '#e9d7b0', {
        font: FONT_UI,
        weight: '600',
      });
    } else {
      label(ctx, 'No victory recorded yet. The crown waits.', 640, 712, 15, COLORS.muted, {
        font: FONT_UI,
        weight: '600',
      });
    }
  }

  function drawPause(game, ui, time) {
    ctx.fillStyle = 'rgba(7,5,10,0.68)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawPanel(ctx, PAUSE_PANEL, { fill: 'rgba(22,15,20,0.97)', border: 'rgba(232,189,92,0.75)', radius: 18, glow: true });
    drawCrown(ctx, 640, 236, 66, COLORS.gold, true);
    label(ctx, 'PAUSED', 640, 298, 44, '#ffe6a4');
    label(ctx, 'The candles will wait.', 640, 330, 14, COLORS.muted, { font: FONT_UI, weight: '600' });
    const labels = ['RESUME', 'RESTART', 'MENU'];
    for (let i = 0; i < labels.length; i += 1) {
      const rect = pauseButtonRect(i);
      const hovered = ui.pointer && pointInRect(ui.pointer.x, ui.pointer.y, rect);
      drawButton(ctx, rect, labels[i], { variant: i === 0 ? 'gold' : 'dark', hovered, size: 20 });
    }
    label(ctx, 'P / Esc to resume · M mute · H help', 640, 584, 11, COLORS.muted, { font: FONT_UI, weight: '600' });
  }

  function drawHelp(game, ui, time) {
    ctx.fillStyle = 'rgba(7,5,10,0.76)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawPanel(ctx, HELP_PANEL, { fill: 'rgba(20,14,20,0.98)', border: 'rgba(232,189,92,0.8)', radius: 18, glow: true });
    label(ctx, 'HOW TO PLAY', 290, 112, 30, '#ffe6a4', { align: 'left' });
    label(ctx, 'A complete duel in ten lines.', 290, 142, 13, COLORS.muted, { align: 'left', font: FONT_UI, weight: '600' });

    const left = [
      'Each hero starts at 20 life and draws 4 cards.',
      'At the start of your turn draw 1 and gain 1 max energy (cap 8).',
      'Creatures cost energy and fill one of your 5 board slots.',
      'A creature cannot attack the turn it is played (moon badge).',
      'On a later turn it glows green: click it, then click an enemy.',
      'Combat is simultaneous: both creatures deal their attack.',
      'Spells damage, heal, draw, buff or chill the enemy board.',
      'When your deck is empty, each draw deals growing fatigue damage.',
      'Reduce Vexalia to 0 life to win. At 0 life, you lose.',
      'The crown goes to the first hero left standing.',
    ];
    ctx.font = `600 13px ${FONT_UI}`;
    let y = 190;
    for (const text of left) {
      drawDiamond(ctx, 312, y - 4, 4, 'rgba(232,189,92,0.7)');
      ctx.fillStyle = '#d4c3a0';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const lines = wrap(ctx, text, 340, 2);
      for (const line of lines) {
        ctx.fillText(line, 324, y);
        y += 18;
      }
      y += 12;
    }

    drawPanel(ctx, { x: 700, y: 174, w: 286, h: 430 }, { fill: 'rgba(12,10,14,0.7)', border: 'rgba(232,189,92,0.3)', radius: 12 });
    label(ctx, 'CONTROLS', 722, 202, 15, COLORS.gold, { align: 'left' });
    const controls = [
      ['Mouse', 'hover to enlarge; click to play'],
      ['1-7', 'play hand card by index'],
      ['Arrows', 'move gold selection ring'],
      ['Enter / Space', 'confirm'],
      ['E', 'end turn'],
      ['P / Esc', 'pause / close'],
      ['R', 'restart'],
      ['M', 'mute'],
      ['H', 'this help'],
    ];
    let cy = 238;
    for (const [key, text] of controls) {
      label(ctx, key, 722, cy, 11.5, '#ffe0a0', { align: 'left', font: FONT_UI, weight: '700' });
      label(ctx, text, 800, cy, 11, '#cbbb9a', { align: 'left', font: FONT_UI, weight: '600' });
      cy += 30;
    }
    drawButton(ctx, { x: 866, y: 88, w: 130, h: 42 }, 'CLOSE', {
      variant: 'dark',
      hovered: ui.pointer && pointInRect(ui.pointer.x, ui.pointer.y, { x: 866, y: 88, w: 130, h: 42 }),
      size: 15,
    });
  }

  function drawResult(game, ui, screen, options) {
    const win = screen === SCREEN_WIN;
    const best = options.best;
    ctx.fillStyle = 'rgba(7,5,10,0.76)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawPanel(ctx, OVERLAY.panel, {
      fill: win ? 'rgba(30,22,16,0.97)' : 'rgba(22,15,24,0.97)',
      border: win ? 'rgba(232,189,92,0.85)' : 'rgba(196,86,96,0.75)',
      radius: 20,
      glow: true,
    });

    if (win) {
      drawCrown(ctx, 640, 208, 118, COLORS.gold, true);
    } else {
      drawBrokenCrown(ctx, 640, 208, 118, '#b99558');
    }
    label(ctx, win ? 'VICTORY' : 'DEFEAT', 640, 126, 64, win ? '#ffe6a4' : '#ff9a8a');
    label(ctx, win ? 'The Ashen Crown is yours.' : 'Your ember gutters out.', 640, 292, 16, win ? '#e9d7b0' : '#d4a0a0', {
      font: FONT_DISPLAY,
      weight: '600',
    });

    const stars = win ? getStarsForLife(game.life.player) : 0;
    for (let i = 0; i < 3; i += 1) {
      drawStar(ctx, 566 + i * 74, 338, 25, 10, 5, i < stars ? '#ffd873' : 'rgba(80,60,40,0.65)');
    }

    const lines = [
      ['Turns', String(game.stats.turns)],
      ['Damage dealt', String(game.stats.damageDealt)],
      ['Cards played', String(game.stats.cardsPlayed)],
      ['Creatures lost', String(game.stats.creaturesLost)],
    ];
    let y = 386;
    for (const [name, value] of lines) {
      label(ctx, name, 470, y, 15, '#cbbb9a', { align: 'left', font: FONT_UI, weight: '600' });
      label(ctx, value, 810, y, 17, '#fff0c4', { align: 'right' });
      y += 30;
    }

    // Final life totals, huge and readable.
    drawHeart(ctx, 500, 548, 26, '#e5544b');
    label(ctx, 'YOU', 528, 526, 11, COLORS.muted, { align: 'left', font: FONT_UI, weight: '700' });
    label(ctx, String(game.life.player), 528, 554, 42, '#fff1c7', { align: 'left' });
    drawHeart(ctx, 730, 548, 26, '#e5544b');
    label(ctx, 'VEXALIA', 758, 526, 11, COLORS.muted, { align: 'left', font: FONT_UI, weight: '700' });
    label(ctx, String(game.life.enemy), 758, 554, 42, '#fff1c7', { align: 'left' });

    if (best) {
      const isNew = win && best.newBest;
      label(ctx, isNew ? 'NEW BEST RESULT!' : `Best: ${best.turns} turns · ${best.life} life`, 640, 584, 13, isNew ? '#ffe49a' : COLORS.muted, {
        font: FONT_UI,
        weight: '700',
      });
    }

    const primaryHovered = ui.pointer && pointInRect(ui.pointer.x, ui.pointer.y, OVERLAY.primary);
    const menuHovered = ui.pointer && pointInRect(ui.pointer.x, ui.pointer.y, OVERLAY.menu);
    drawButton(ctx, OVERLAY.primary, win ? 'PLAY AGAIN' : 'TRY AGAIN', {
      variant: 'gold',
      hovered: primaryHovered,
      sublabel: 'ENTER',
      size: 21,
    });
    drawButton(ctx, OVERLAY.menu, 'MENU', {
      variant: 'dark',
      hovered: menuHovered,
      sublabel: 'ESC',
      size: 20,
    });
    label(ctx, win ? 'Three stars for a near-perfect duel.' : 'The court remembers every defeat.', 640, 696, 11, 'rgba(185,169,139,0.7)', {
      font: FONT_UI,
      weight: '600',
    });
  }

  function draw(screen, game, ui, options = {}) {
    beginFrame();
    const time = options.time ?? 0;
    if (screen === SCREEN_TITLE) {
      drawTable(ctx, time);
      drawTitle(game, ui, time, options);
      if (ui.showHelp) drawHelp(game, ui, time);
      return;
    }

    drawTable(ctx, time);
    drawPlayScene(game, ui, time, options);

    if (screen === SCREEN_PAUSED) drawPause(game, ui, time);
    else if (screen === SCREEN_WIN || screen === SCREEN_LOSS) drawResult(game, ui, screen, options);
    if (ui.showHelp) drawHelp(game, ui, time);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize, toLogical, view };
}
