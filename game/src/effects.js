// Tiny deterministic particles, floating damage numbers, lunges and card flights.
// All of it lives on game.effects so a screenshot can pose a single frozen frame.

import { cardById } from './cards.js';
import { drawCard } from './art.js';

function rng(game) {
  return game.rng ?? Math.random;
}

export function spawnFloater(game, text, x, y, color = '#ffd27a', size = 34) {
  game.effects.push({
    type: 'float',
    text: String(text),
    x,
    y,
    vy: -34,
    life: 1.15,
    maxLife: 1.15,
    color,
    size,
  });
}

export function spawnParticles(game, x, y, color, count = 10, opts = {}) {
  const random = rng(game);
  for (let i = 0; i < count; i += 1) {
    const angle = random() * Math.PI * 2;
    const speed = (opts.speed ?? 80) + random() * (opts.spread ?? 120);
    game.effects.push({
      type: 'particle',
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (opts.lift ?? 20),
      gravity: opts.gravity ?? 150,
      life: 0.45 + random() * 0.55,
      maxLife: 1,
      color,
      size: (opts.size ?? 3) + random() * (opts.sizeSpread ?? 3),
      shape: opts.shape ?? 'spark',
    });
  }
}

export function spawnAsh(game, x, y, color = '#c9b08a') {
  const random = rng(game);
  for (let i = 0; i < 16; i += 1) {
    game.effects.push({
      type: 'particle',
      x: x + (random() - 0.5) * 46,
      y: y + (random() - 0.5) * 46,
      vx: (random() - 0.5) * 60,
      vy: -30 - random() * 70,
      gravity: 45,
      life: 0.7 + random() * 0.7,
      maxLife: 1.4,
      color,
      size: 2 + random() * 4,
      shape: 'ash',
    });
  }
}

export function spawnHeal(game, x, y) {
  const random = rng(game);
  for (let i = 0; i < 18; i += 1) {
    game.effects.push({
      type: 'particle',
      x: x + (random() - 0.5) * 54,
      y: y + (random() - 0.5) * 30,
      vx: (random() - 0.5) * 20,
      vy: -40 - random() * 55,
      gravity: -12,
      life: 0.6 + random() * 0.7,
      maxLife: 1.3,
      color: i % 3 === 0 ? '#d8ffe0' : '#68e88a',
      size: 2 + random() * 3,
      shape: 'spark',
    });
  }
}

export function spawnLunge(game, side, uid) {
  game.effects.push({
    type: 'lunge',
    uid,
    side,
    dx: side === 'player' ? 0 : 0,
    dy: side === 'player' ? -1 : 1,
    distance: 20,
    life: 0.34,
    maxLife: 0.34,
  });
}

export function spawnShake(game, amount = 8) {
  game.effects.push({ type: 'shake', amount, life: 0.3, maxLife: 0.3 });
}

export function spawnRing(game, x, y, color = '#ffe49a') {
  game.effects.push({ type: 'ring', x, y, color, life: 0.55, maxLife: 0.55 });
}

export function spawnCardFlight(game, cardId, x, y, toX, toY, scale = 1) {
  game.effects.push({
    type: 'card',
    cardId,
    x,
    y,
    fromX: x,
    fromY: y,
    toX,
    toY,
    scale,
    life: 0.42,
    maxLife: 0.42,
  });
}

export function updateEffects(game, dt) {
  const effects = game.effects;
  for (let i = effects.length - 1; i >= 0; i -= 1) {
    const e = effects[i];
    e.life -= dt;
    if (e.life <= 0) {
      effects.splice(i, 1);
      continue;
    }
    if (e.type === 'float') {
      e.y += e.vy * dt;
      e.vy *= 0.96;
    } else if (e.type === 'particle') {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vy += e.gravity * dt;
      e.vx *= 0.99;
    } else if (e.type === 'card') {
      const progress = 1 - e.life / e.maxLife;
      const ease = 1 - (1 - progress) * (1 - progress);
      e.x = e.fromX + (e.toX - e.fromX) * ease;
      e.y = e.fromY + (e.toY - e.fromY) * ease;
    }
  }
}

export function getLungeOffset(game, uid) {
  for (const e of game.effects) {
    if (e.type !== 'lunge' || e.uid !== uid) continue;
    const progress = 1 - e.life / e.maxLife;
    const amount = Math.sin(Math.PI * progress) * e.distance;
    return { x: e.dx * amount, y: e.dy * amount };
  }
  return { x: 0, y: 0 };
}

export function getShakeOffset(game) {
  for (const e of game.effects) {
    if (e.type !== 'shake') continue;
    const progress = 1 - e.life / e.maxLife;
    const falloff = e.life / e.maxLife;
    return {
      x: Math.sin(progress * 46) * e.amount * falloff,
      y: Math.cos(progress * 39) * e.amount * 0.55 * falloff,
    };
  }
  return { x: 0, y: 0 };
}

export function drawEffects(ctx, game) {
  for (const e of game.effects) {
    const alpha = Math.max(0, Math.min(1, e.life / e.maxLife));
    if (e.type === 'float') {
      ctx.save();
      ctx.globalAlpha = Math.min(1, alpha * 1.6);
      ctx.font = `bold ${e.size}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(20,10,6,0.85)';
      ctx.strokeText(e.text, e.x, e.y);
      ctx.fillStyle = e.color;
      ctx.fillText(e.text, e.x, e.y);
      ctx.restore();
    } else if (e.type === 'particle') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = e.color;
      if (e.shape === 'ash') {
        ctx.translate(e.x, e.y);
        ctx.rotate(e.life * 7);
        ctx.fillRect(-e.size / 2, -e.size / 2, e.size, e.size * 0.7);
      } else {
        ctx.beginPath();
        ctx.arc(e.x, e.y, Math.max(0.5, e.size * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (e.type === 'ring') {
      const progress = 1 - e.life / e.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 12 + progress * 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (e.type === 'card') {
      const def = cardById(e.cardId);
      const progress = 1 - e.life / e.maxLife;
      const scale = e.scale * (1 - progress * 0.12);
      ctx.save();
      ctx.globalAlpha = Math.min(1, alpha * 1.4);
      ctx.translate(e.x, e.y);
      ctx.scale(scale, scale);
      drawCard(ctx, def, -73, -101, 146, 202, { playable: false });
      ctx.restore();
    }
  }
}
