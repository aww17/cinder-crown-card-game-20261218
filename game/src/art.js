// Every pixel of Cinder & Crown is drawn here with Canvas primitives: the
// candle-lit tavern table, the two hero portraits, faction emblems, cards,
// badges and buttons. No images, fonts or network assets are used.

import {
  COLORS,
  COST_COLORS,
  FACTIONS,
  FONT_DISPLAY,
  FONT_UI,
  costColor,
} from './config.js';

export function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function fillRoundRect(ctx, x, y, w, h, r, fill) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeRoundRect(ctx, x, y, w, h, r, stroke, width = 1) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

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

function fitLabel(ctx, text, maxWidth, startSize, minSize, font = FONT_DISPLAY, weight = 'bold') {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${font}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  return size;
}

function wrapLines(ctx, text, maxWidth, maxLines) {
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
      if (lines.length === maxLines) break;
    }
  }
  if (lines.length < maxLines && line !== '') lines.push(line);
  if (lines.length === maxLines && line !== '' && lines[maxLines - 1] !== line) {
    let last = lines[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last}…`;
  }
  return lines;
}

export function drawHeart(ctx, x, y, size, color = COLORS.red) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.beginPath();
  ctx.moveTo(0, 9);
  ctx.bezierCurveTo(-14, -2, -10, -13, 0, -6);
  ctx.bezierCurveTo(10, -13, 14, -2, 0, 9);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawSword(ctx, x, y, size, color = '#f6e7bd') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(4, -4);
  ctx.lineTo(3, 5);
  ctx.lineTo(-3, 5);
  ctx.lineTo(-4, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-8, 5, 16, 3);
  ctx.fillRect(-2, 8, 4, 6);
  ctx.beginPath();
  ctx.arc(0, 15, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawShield(ctx, x, y, size, color = '#7fd6a0') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(10, -8);
  ctx.lineTo(9, 3);
  ctx.quadraticCurveTo(6, 10, 0, 14);
  ctx.quadraticCurveTo(-6, 10, -9, 3);
  ctx.lineTo(-10, -8);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,20,16,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function drawCrown(ctx, cx, cy, size, color = COLORS.gold, glow = false) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 100;
  ctx.scale(s, s);
  if (glow) {
    ctx.shadowColor = 'rgba(255,220,120,0.8)';
    ctx.shadowBlur = 28;
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-46, 30);
  ctx.lineTo(-52, -22);
  ctx.lineTo(-22, 4);
  ctx.lineTo(0, -34);
  ctx.lineTo(22, 4);
  ctx.lineTo(52, -22);
  ctx.lineTo(46, 30);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillRect(-48, 31, 96, 13);
  ctx.fillStyle = '#a9782b';
  ctx.fillRect(-48, 40, 96, 5);
  const gems = ['#e5544b', '#7fd6ff', '#9a62cf', '#58c46f'];
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = gems[i];
    ctx.beginPath();
    ctx.arc(-33 + i * 22, 36, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff0bd';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(-48 + i * 48, -23 + (i === 1 ? -11 : 0), 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawBrokenCrown(ctx, cx, cy, size, color = '#b99558') {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 100;
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-48, 26);
  ctx.lineTo(-54, -20);
  ctx.lineTo(-25, 5);
  ctx.lineTo(-10, -30);
  ctx.lineTo(-3, -2);
  ctx.lineTo(-8, 30);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(52, 22);
  ctx.lineTo(54, -16);
  ctx.lineTo(30, 3);
  ctx.lineTo(14, -26);
  ctx.lineTo(9, 2);
  ctx.lineTo(15, 32);
  ctx.lineTo(48, 33);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e5128';
  ctx.fillRect(-50, 32, 100, 5);
  ctx.save();
  ctx.rotate(0.08);
  ctx.fillRect(-4, -6, 7, 34);
  ctx.restore();
  ctx.fillStyle = '#e5544b';
  ctx.beginPath();
  ctx.arc(-31, 22, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fd6ff';
  ctx.beginPath();
  ctx.arc(34, 20, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStar(ctx, cx, cy, outer, inner, points = 5, color = COLORS.gold) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    const radius = i % 2 === 0 ? outer : inner;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawDiamond(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = color;
  ctx.fillRect(-size / 2, -size / 2, size, size);
  ctx.restore();
}

export function drawMoon(ctx, cx, cy, r, color = '#dfe8ff', cutout = '#141428') {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + r * 0.45, cy - r * 0.2, r * 0.82, 0, Math.PI * 2);
  ctx.fillStyle = cutout;
  ctx.fill();
  ctx.restore();
}

export function drawFactionIcon(ctx, faction, cx, cy, size, color = null) {
  const info = FACTIONS[faction] ?? FACTIONS.Star;
  const tint = color ?? info.light;
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.fillStyle = tint;
  ctx.strokeStyle = tint;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  if (faction === 'Flame') {
    ctx.beginPath();
    ctx.moveTo(0, 11);
    ctx.bezierCurveTo(-11, 5, -8, -4, -2, -11);
    ctx.bezierCurveTo(-1, -4, 3, -6, 4, -10);
    ctx.bezierCurveTo(10, -2, 9, 6, 0, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,220,0.75)';
    ctx.beginPath();
    ctx.ellipse(1, 5, 3, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (faction === 'Wave') {
    ctx.beginPath();
    ctx.moveTo(-11, 5);
    ctx.quadraticCurveTo(-5, -7, 0, 1);
    ctx.quadraticCurveTo(5, 9, 11, -3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10, 10);
    ctx.quadraticCurveTo(-4, 2, 1, 9);
    ctx.quadraticCurveTo(6, 15, 11, 5);
    ctx.stroke();
  } else if (faction === 'Leaf') {
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(-13, 2, -2, -12);
    ctx.quadraticCurveTo(12, -3, 0, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,25,0.6)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 11);
    ctx.lineTo(0, -8);
    ctx.stroke();
  } else {
    drawStar(ctx, 0, 0, 12, 5.2, 5, tint);
  }
  ctx.restore();
}

export function drawCoin(ctx, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#c99a3c';
  ctx.fill();
  ctx.strokeStyle = '#f2d27d';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(90,55,15,0.55)';
  ctx.stroke();
  ctx.restore();
}

export function drawGemPile(ctx, x, y, color) {
  drawDiamond(ctx, x, y, 12, color);
  drawDiamond(ctx, x + 10, y + 4, 8, color);
  drawDiamond(ctx, x - 8, y + 5, 6, color);
}

// ---------------------------------------------------------------- the table

export function drawTable(ctx, time = 0) {
  const W = 1280;
  const H = 800;
  ctx.save();
  ctx.fillStyle = '#160d0a';
  ctx.fillRect(0, 0, W, H);

  // Wooden planks with deterministic grain.
  for (let p = 0; p < 8; p += 1) {
    const x = p * 160;
    const shade = p % 2 === 0 ? '#22130d' : '#1c0f0b';
    ctx.fillStyle = shade;
    ctx.fillRect(x, 0, 160, H);
    ctx.strokeStyle = 'rgba(0,0,0,0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(140,86,45,0.14)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 9; g += 1) {
      const gx = x + 16 + g * 16;
      ctx.beginPath();
      for (let y = 0; y <= H; y += 24) {
        const wobble = Math.sin(y * 0.021 + g * 1.7 + p) * 5;
        if (y === 0) ctx.moveTo(gx + wobble, y);
        else ctx.lineTo(gx + wobble, y);
      }
      ctx.stroke();
    }
  }

  // Deep felt play mat, burgundy edge, gold trim.
  fillRoundRect(ctx, 18, 18, 1244, 764, 30, COLORS.feltBurgundy);
  const felt = ctx.createLinearGradient(0, 20, 0, 780);
  felt.addColorStop(0, '#174234');
  felt.addColorStop(0.55, '#103327');
  felt.addColorStop(1, '#0b281f');
  fillRoundRect(ctx, 30, 30, 1220, 740, 24, felt);
  strokeRoundRect(ctx, 30, 30, 1220, 740, 24, 'rgba(232,189,92,0.72)', 3);
  strokeRoundRect(ctx, 42, 42, 1196, 716, 18, 'rgba(232,189,92,0.22)', 1.5);
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(54, 76 + i * 112);
    ctx.bezierCurveTo(360, 50 + i * 112, 920, 102 + i * 112, 1226, 70 + i * 112);
    ctx.stroke();
  }

  // Huge crown watermark at the centre of the mat.
  ctx.save();
  ctx.globalAlpha = 0.075;
  drawCrown(ctx, 640, 394, 300, '#f2d27d', false);
  ctx.restore();

  // Corner candle glow.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glowAt = (x, y, radius, alpha) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, `rgba(255,190,95,${alpha})`);
    g.addColorStop(0.45, `rgba(220,120,45,${alpha * 0.4})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  glowAt(52, 62, 230, 0.24 + Math.sin(time * 2.1) * 0.015);
  glowAt(1228, 742, 260, 0.2 + Math.sin(time * 1.7 + 2) * 0.015);
  glowAt(1240, 60, 180, 0.15);
  glowAt(40, 750, 180, 0.14);
  ctx.restore();

  // Hanging banners at the far edges.
  for (const side of [0, 1]) {
    const x = side === 0 ? 4 : 1210;
    ctx.save();
    ctx.fillStyle = side === 0 ? '#4a1620' : '#3d1220';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 66, 0);
    ctx.lineTo(x + 66, 208);
    ctx.lineTo(x + 33, 188);
    ctx.lineTo(x, 208);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,189,92,0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.globalAlpha = 0.8;
    drawCrown(ctx, x + 33, 82, 36, '#d9b35e', false);
    ctx.globalAlpha = 0.4;
    drawDiamond(ctx, x + 33, 132, 10, '#e8bd5c');
    drawDiamond(ctx, x + 33, 158, 7, '#e8bd5c');
    ctx.restore();
  }

  // Scattered coins and gems around the mat edge.
  const coins = [
    [252, 776, 7], [281, 786, 5], [318, 772, 4], [1002, 782, 6],
    [1040, 772, 4], [1218, 386, 6], [1244, 410, 4], [36, 360, 5],
    [64, 386, 4], [894, 790, 4], [938, 780, 6], [1206, 770, 5],
  ];
  for (const [x, y, r] of coins) drawCoin(ctx, x, y, r);
  drawGemPile(ctx, 1188, 340, '#b47bd8');
  drawGemPile(ctx, 92, 476, '#4aa9d8');
  drawGemPile(ctx, 1044, 750, '#d8a24a');

  // Soft vignette.
  const vignette = ctx.createRadialGradient(640, 400, 280, 640, 400, 760);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.58)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

// ---------------------------------------------------------------- portraits

export function drawPortrait(ctx, side, cx, cy, r, options = {}) {
  const isPlayer = side === 'player';
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.fillStyle = '#1a100b';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const bg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  if (isPlayer) {
    bg.addColorStop(0, '#3b1a13');
    bg.addColorStop(0.55, '#7a2d1c');
    bg.addColorStop(1, '#1a0e0b');
  } else {
    bg.addColorStop(0, '#1d1428');
    bg.addColorStop(0.55, '#3a2450');
    bg.addColorStop(1, '#0d0912');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // faint halo
  const halo = ctx.createRadialGradient(cx, cy - r * 0.25, r * 0.1, cx, cy, r);
  halo.addColorStop(0, isPlayer ? 'rgba(255,160,80,0.35)' : 'rgba(160,120,230,0.3)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  const s = r / 50;
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  if (isPlayer) {
    // Shoulders and ember plume.
    ctx.fillStyle = '#35251f';
    ctx.beginPath();
    ctx.ellipse(0, 40, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b94225';
    ctx.beginPath();
    ctx.moveTo(-5, -34);
    ctx.quadraticCurveTo(-22, -54, -9, -62);
    ctx.quadraticCurveTo(-3, -50, 6, -58);
    ctx.quadraticCurveTo(15, -44, 4, -31);
    ctx.closePath();
    ctx.fill();
    // Helm.
    ctx.fillStyle = '#b9c2c9';
    ctx.beginPath();
    ctx.moveTo(-27, -26);
    ctx.quadraticCurveTo(0, -48, 27, -26);
    ctx.lineTo(24, 16);
    ctx.quadraticCurveTo(0, 34, -24, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7c8992';
    ctx.beginPath();
    ctx.moveTo(-27, -26);
    ctx.quadraticCurveTo(0, -48, 27, -26);
    ctx.lineTo(21, -14);
    ctx.quadraticCurveTo(0, -30, -21, -14);
    ctx.closePath();
    ctx.fill();
    // Visor.
    ctx.fillStyle = '#1a1715';
    fillRoundRect(ctx, -22, -10, 44, 13, 5, '#1a1715');
    ctx.fillStyle = '#ff9a3c';
    ctx.fillRect(-17, -7, 13, 5);
    ctx.fillRect(4, -7, 13, 5);
    ctx.fillStyle = '#d8dde2';
    ctx.fillRect(-2, 4, 4, 24);
    ctx.fillStyle = '#e8bd5c';
    ctx.fillRect(-26, 12, 52, 4);
  } else {
    // Hood and shoulders.
    ctx.fillStyle = '#24142f';
    ctx.beginPath();
    ctx.ellipse(0, 42, 36, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d2350';
    ctx.beginPath();
    ctx.moveTo(-32, 34);
    ctx.quadraticCurveTo(-40, -34, 0, -54);
    ctx.quadraticCurveTo(40, -34, 32, 34);
    ctx.quadraticCurveTo(0, 48, -32, 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a0f24';
    ctx.beginPath();
    ctx.moveTo(-25, 20);
    ctx.quadraticCurveTo(-24, -28, 0, -42);
    ctx.quadraticCurveTo(24, -28, 25, 20);
    ctx.quadraticCurveTo(0, 33, -25, 20);
    ctx.closePath();
    ctx.fill();
    // Pale mask.
    ctx.fillStyle = '#d7c9b0';
    ctx.beginPath();
    ctx.moveTo(-17, -20);
    ctx.quadraticCurveTo(0, -28, 17, -20);
    ctx.lineTo(13, 14);
    ctx.quadraticCurveTo(0, 24, -13, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1b1018';
    ctx.beginPath();
    ctx.moveTo(-13, -8);
    ctx.lineTo(-3, -5);
    ctx.lineTo(-13, -1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(13, -8);
    ctx.lineTo(3, -5);
    ctx.lineTo(13, -1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6e5560';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.quadraticCurveTo(0, 13, 6, 10);
    ctx.stroke();
    // Circlet and feather.
    ctx.fillStyle = '#c9a34e';
    ctx.fillRect(-18, -21, 36, 3);
    drawDiamond(ctx, 0, -25, 7, '#b47bd8');
    ctx.fillStyle = '#8b5fbd';
    ctx.beginPath();
    ctx.moveTo(18, -26);
    ctx.quadraticCurveTo(38, -48, 31, -64);
    ctx.quadraticCurveTo(24, -44, 10, -30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Gold frame.
  ctx.beginPath();
  ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
  ctx.strokeStyle = '#8e6526';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.strokeStyle = '#e8bd5c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,240,190,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    drawDiamond(ctx, cx + Math.cos(angle) * (r + 5), cy + Math.sin(angle) * (r + 5), 5, '#f2d27d');
  }
  ctx.restore();
}

// ---------------------------------------------------------------- emblems

function emblemBackdrop(ctx, faction, x, y, w, h) {
  const info = FACTIONS[faction] ?? FACTIONS.Star;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, info.color);
  g.addColorStop(0.65, info.dark);
  g.addColorStop(1, '#120b0a');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,240,190,0.16)';
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y + h * 0.38, h * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(8,6,8,0.42)';
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.72);
  ctx.quadraticCurveTo(x + w * 0.3, y + h * 0.6, x + w * 0.55, y + h * 0.76);
  ctx.quadraticCurveTo(x + w * 0.8, y + h * 0.9, x + w, y + h * 0.68);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  return info;
}

export function drawEmblem(ctx, art, faction, x, y, w, h) {
  const info = emblemBackdrop(ctx, faction, x, y, w, h);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const s = Math.min(w, h) / 100;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const dark = 'rgba(14,9,8,0.9)';
  const mid = 'rgba(30,18,14,0.82)';
  const light = info.light;

  if (art === 'imp') {
    ctx.fillStyle = 'rgba(255,170,60,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 34, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(0, 14, 18, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-13, -8);
    ctx.lineTo(-27, -30);
    ctx.lineTo(-6, -18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(13, -8);
    ctx.lineTo(27, -30);
    ctx.lineTo(6, -18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(14, 26);
    ctx.quadraticCurveTo(34, 30, 28, 6);
    ctx.stroke();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(-7, 6, 3, 0, Math.PI * 2);
    ctx.arc(7, 6, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'serpent') {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(-38, 22);
    ctx.bezierCurveTo(-20, -20, 8, 30, 26, -4);
    ctx.bezierCurveTo(36, -22, 24, -34, 10, -26);
    ctx.stroke();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(8, -27, 12, 9, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(13, -30, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = light;
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(-28 + i * 8, -8 + i * 12, 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (art === 'boar') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(-4, 8, 30, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(24, 6, 16, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-26, 22, 9, 16);
    ctx.fillRect(8, 22, 9, 16);
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(30, 2);
    ctx.lineTo(42, -4);
    ctx.lineTo(32, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = dark;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-24 + i * 10, -12);
      ctx.lineTo(-20 + i * 10, -30);
      ctx.lineTo(-14 + i * 10, -12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(30, 3, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'archer') {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(-2, 0, 32, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = light;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -30);
    ctx.lineTo(20, 0);
    ctx.lineTo(-2, 30);
    ctx.stroke();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-34, 0);
    ctx.stroke();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(-38, 0);
    ctx.lineTo(-28, -6);
    ctx.lineTo(-28, 6);
    ctx.closePath();
    ctx.fill();
    drawStar(ctx, 22, -22, 10, 4, 5, light);
  } else if (art === 'golem') {
    ctx.fillStyle = dark;
    ctx.fillRect(-22, -22, 44, 46);
    ctx.fillRect(-34, -14, 12, 34);
    ctx.fillRect(22, -14, 12, 34);
    ctx.fillRect(-16, 24, 14, 18);
    ctx.fillRect(2, 24, 14, 18);
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-12, 4);
    ctx.lineTo(-2, 18);
    ctx.lineTo(-8, 18);
    ctx.lineTo(-18, 4);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-8, -12, 3, 0, Math.PI * 2);
    ctx.arc(8, -12, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'fox') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-28, -24);
    ctx.lineTo(-10, -4);
    ctx.lineTo(10, -4);
    ctx.lineTo(28, -24);
    ctx.lineTo(24, 12);
    ctx.quadraticCurveTo(0, 34, -24, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(-19, -18);
    ctx.lineTo(-10, -6);
    ctx.lineTo(-22, -4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(19, -18);
    ctx.lineTo(10, -6);
    ctx.lineTo(22, -4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = light;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(24, 8);
    ctx.quadraticCurveTo(46, 12, 34, -8);
    ctx.stroke();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(-8, 4, 2.5, 0, Math.PI * 2);
    ctx.arc(8, 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'warden') {
    ctx.fillStyle = dark;
    ctx.fillRect(-9, -16, 18, 56);
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(-36, -26);
    ctx.lineTo(-10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -8);
    ctx.lineTo(36, -26);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = light;
    for (let i = 0; i < 5; i += 1) {
      const angle = -2.4 + i * 0.7;
      ctx.beginPath();
      ctx.ellipse(Math.cos(angle) * 24, -30 + Math.sin(angle) * 10, 12, 6, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(0, -18, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(-4, -19, 2.5, 0, Math.PI * 2);
    ctx.arc(4, -19, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'herald') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(30, -24, 28, 30);
    ctx.lineTo(-28, 30);
    ctx.quadraticCurveTo(-30, -24, 0, -34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.ellipse(0, -10, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(-5, -12, 2.5, 0, Math.PI * 2);
    ctx.arc(5, -12, 2.5, 0, Math.PI * 2);
    ctx.fill();
    drawStar(ctx, 0, -46, 8, 3, 5, light);
    ctx.strokeStyle = light;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-22, 18);
    ctx.lineTo(-6, 10);
    ctx.moveTo(22, 18);
    ctx.lineTo(6, 10);
    ctx.stroke();
  } else if (art === 'phoenix') {
    ctx.fillStyle = 'rgba(255,150,50,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 38, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(0, 8, 12, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.quadraticCurveTo(-44, -10, -32, -34);
    ctx.quadraticCurveTo(-18, -18, -4, -12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.quadraticCurveTo(44, -10, 32, -34);
    ctx.quadraticCurveTo(18, -18, 4, -12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-5, 24);
    ctx.lineTo(0, 46);
    ctx.lineTo(6, 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(0, -8, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'turtle') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(0, 2, 34, 24, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-34, 2, 68, 12);
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.ellipse(0, 4, 25, 15, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(-14 + i * 14, -2, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(40, 8, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-36, 14, 9, 5, 0.3, 0, Math.PI * 2);
    ctx.ellipse(32, 18, 9, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'sprite') {
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(-24, -8, 16, 24, 0.6, 0, Math.PI * 2);
    ctx.ellipse(24, -8, 16, 24, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(0, 4, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-20, -26);
    ctx.lineTo(-4, -14);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, -6);
    ctx.lineTo(20, -26);
    ctx.lineTo(4, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(-5, 1, 2.5, 0, Math.PI * 2);
    ctx.arc(5, 1, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'knight') {
    ctx.strokeStyle = 'rgba(255,220,130,0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-42, 26);
    ctx.lineTo(-14, -2);
    ctx.stroke();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-18, -18);
    ctx.quadraticCurveTo(0, -36, 18, -18);
    ctx.lineTo(16, 14);
    ctx.quadraticCurveTo(0, 26, -16, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = light;
    fillRoundRect(ctx, -14, -8, 28, 8, 4, light);
    ctx.fillStyle = dark;
    ctx.fillRect(-10, -6, 8, 4);
    ctx.fillRect(2, -6, 8, 4);
    drawStar(ctx, 30, -24, 9, 3.5, 5, light);
  } else if (art === 'firebolt') {
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(-34, 34);
    ctx.lineTo(-2, -8);
    ctx.lineTo(-12, -8);
    ctx.lineTo(34, -36);
    ctx.lineTo(8, 8);
    ctx.lineTo(18, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,210,0.75)';
    ctx.beginPath();
    ctx.moveTo(-22, 22);
    ctx.lineTo(2, -6);
    ctx.lineTo(20, -26);
    ctx.lineTo(2, 6);
    ctx.closePath();
    ctx.fill();
  } else if (art === 'rain') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(-18, -16, 16, 0, Math.PI * 2);
    ctx.arc(2, -24, 20, 0, Math.PI * 2);
    ctx.arc(22, -14, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = light;
    for (let i = 0; i < 5; i += 1) {
      const rx = -30 + i * 15;
      const ry = 4 + (i % 2) * 10;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 3, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (art === 'horn') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-34, 18);
    ctx.quadraticCurveTo(-8, 26, 18, -12);
    ctx.quadraticCurveTo(28, -28, 36, -26);
    ctx.quadraticCurveTo(26, -6, 12, 10);
    ctx.quadraticCurveTo(-8, 36, -34, 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = light;
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(24 + i * 6, -8 + i * 4, 10 + i * 7, -0.8, 0.8);
      ctx.stroke();
    }
    ctx.fillStyle = light;
    ctx.fillRect(-38, 13, 10, 10);
  } else if (art === 'stars') {
    ctx.strokeStyle = 'rgba(255,235,170,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-34, 18);
    ctx.lineTo(-10, -18);
    ctx.lineTo(12, 8);
    ctx.lineTo(34, -20);
    ctx.stroke();
    const pts = [[-34, 18, 6], [-10, -18, 8], [12, 8, 5], [34, -20, 7], [0, 30, 4]];
    for (const [sx, sy, r] of pts) drawStar(ctx, sx, sy, r, r * 0.42, 5, light);
  } else if (art === 'frost') {
    ctx.strokeStyle = light;
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * 36, Math.sin(angle) * 36);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 22, Math.sin(angle) * 22);
      ctx.lineTo(Math.cos(angle + 0.5) * 32, Math.sin(angle + 0.5) * 32);
      ctx.moveTo(Math.cos(angle) * 22, Math.sin(angle) * 22);
      ctx.lineTo(Math.cos(angle - 0.5) * 32, Math.sin(angle - 0.5) * 32);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(180,235,255,0.4)';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // crown / default
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(-32, 22);
    ctx.lineTo(-36, -18);
    ctx.lineTo(-14, 2);
    ctx.lineTo(0, -30);
    ctx.lineTo(14, 2);
    ctx.lineTo(36, -18);
    ctx.lineTo(32, 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-34, 23, 68, 9);
    ctx.strokeStyle = 'rgba(255,245,200,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 36, Math.sin(angle) * 36);
      ctx.lineTo(Math.cos(angle) * 48, Math.sin(angle) * 48);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Inner emblem frame.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,240,190,0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
  ctx.restore();
}

// ---------------------------------------------------------------- cards

export function drawCardBack(ctx, x, y, w, h, options = {}) {
  const { rotation = 0, scale = 1, alpha = 1 } = options;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.translate(-w / 2, -h / 2);

  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  fillRoundRect(ctx, 0, 0, w, h, Math.max(6, w * 0.09), '#2a133f');
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#3b1d58');
  g.addColorStop(0.5, '#251033');
  g.addColorStop(1, '#170a22');
  fillRoundRect(ctx, 2, 2, w - 4, h - 4, Math.max(5, w * 0.08), g);
  strokeRoundRect(ctx, 2, 2, w - 4, h - 4, Math.max(5, w * 0.08), '#8e6526', 3);
  strokeRoundRect(ctx, 6, 6, w - 12, h - 12, Math.max(4, w * 0.07), 'rgba(232,189,92,0.55)', 1.2);

  ctx.save();
  ctx.beginPath();
  roundRectPath(ctx, 7, 7, w - 14, h - 14, Math.max(3, w * 0.06));
  ctx.clip();
  ctx.strokeStyle = 'rgba(232,189,92,0.14)';
  ctx.lineWidth = 1;
  for (let i = -h; i < w + h; i += Math.max(10, w * 0.13)) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + h, 0);
    ctx.lineTo(i, h);
    ctx.stroke();
  }
  ctx.restore();

  drawCrown(ctx, w / 2, h * 0.5, Math.min(w * 0.52, h * 0.4), '#d9b35e', false);
  ctx.globalAlpha = 0.8;
  drawDiamond(ctx, w / 2, h * 0.22, Math.max(3, w * 0.05), '#e8bd5c');
  drawDiamond(ctx, w / 2, h * 0.78, Math.max(3, w * 0.05), '#e8bd5c');
  ctx.restore();
}

function drawCostGem(ctx, cx, cy, r, cost) {
  const color = costColor(cost);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, '#fff2c6');
  g.addColorStop(0.25, color);
  g.addColorStop(1, '#3a2513');
  ctx.fillStyle = g;
  ctx.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
  ctx.strokeStyle = '#f5dfa0';
  ctx.lineWidth = Math.max(1.2, r * 0.09);
  ctx.strokeRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
  ctx.rotate(-Math.PI / 4);
  ctx.font = `bold ${Math.round(r * 1.15)}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, r * 0.12);
  ctx.strokeStyle = 'rgba(20,10,5,0.75)';
  ctx.strokeText(String(cost), 0, 1);
  ctx.fillStyle = '#fff8df';
  ctx.fillText(String(cost), 0, 1);
  ctx.restore();
}

function drawBadge(ctx, cx, cy, r, fill, stroke, text, icon) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.15, cx, cy, r);
  g.addColorStop(0, fill);
  g.addColorStop(1, 'rgba(20,12,8,0.92)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1.5, r * 0.11);
  ctx.stroke();
  icon(ctx, cx, cy, r * 1.15);
  ctx.font = `bold ${Math.round(r * 0.9)}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, r * 0.12);
  ctx.strokeStyle = 'rgba(15,10,6,0.8)';
  const tx = cx + r * 0.42;
  ctx.strokeText(String(text), tx, cy + r * 0.52);
  ctx.fillStyle = '#fff8df';
  ctx.fillText(String(text), tx, cy + r * 0.52);
  ctx.restore();
}

export function drawCard(ctx, def, x, y, w, h, options = {}) {
  const {
    rotation = 0,
    scale = 1,
    alpha = 1,
    playable = false,
    ready = false,
    selected = false,
    sick = false,
    dim = false,
    attack = def.attack,
    health = def.health,
    maxHealth = def.health,
    hovered = false,
  } = options;
  const info = FACTIONS[def.faction] ?? FACTIONS.Star;
  const handSized = h > 170;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.translate(-w / 2, -h / 2);

  // Drop shadow.
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = handSized ? 16 : 10;
  ctx.shadowOffsetY = handSized ? 8 : 5;
  fillRoundRect(ctx, 0, 0, w, h, Math.max(6, w * 0.075), info.dark);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  if (playable || ready || selected) {
    ctx.save();
    ctx.shadowColor = selected ? 'rgba(255,220,110,0.95)' : ready ? 'rgba(110,255,140,0.9)' : 'rgba(255,215,100,0.8)';
    ctx.shadowBlur = 18;
    strokeRoundRect(ctx, -2, -2, w + 4, h + 4, Math.max(7, w * 0.08), selected ? '#ffe49a' : ready ? '#8dff9e' : '#ffd873', 3);
    ctx.restore();
  }

  const border = Math.max(5, w * 0.055);
  fillRoundRect(ctx, 0, 0, w, h, Math.max(6, w * 0.075), info.color);
  fillRoundRect(ctx, border, border, w - border * 2, h - border * 2, Math.max(4, w * 0.05), '#e4cf9e');

  const parchment = ctx.createLinearGradient(0, 0, 0, h);
  parchment.addColorStop(0, COLORS.parchmentLight);
  parchment.addColorStop(0.45, COLORS.parchment);
  parchment.addColorStop(1, COLORS.parchmentDark);
  fillRoundRect(ctx, border + 2, border + 2, w - border * 2 - 4, h - border * 2 - 4, Math.max(3, w * 0.04), parchment);

  // subtle parchment speckles
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#5a4128';
  for (let i = 0; i < 14; i += 1) {
    const sx = border + 8 + ((i * 37 + w) % Math.max(1, w - border * 2 - 16));
    const sy = border + 10 + ((i * 53 + h) % Math.max(1, h - border * 2 - 20));
    ctx.fillRect(sx, sy, 1.5, 1.5);
  }
  ctx.restore();

  // Name banner.
  const nameY = handSized ? 42 : 30;
  const nameH = handSized ? 24 : 16;
  const nameX = handSized ? 9 : 7;
  const nameW = w - nameX * 2;
  const nameGradient = ctx.createLinearGradient(nameX, nameY, nameX, nameY + nameH);
  nameGradient.addColorStop(0, info.dark);
  nameGradient.addColorStop(1, 'rgba(20,12,10,0.92)');
  fillRoundRect(ctx, nameX, nameY, nameW, nameH, 4, nameGradient);
  strokeRoundRect(ctx, nameX, nameY, nameW, nameH, 4, 'rgba(255,236,180,0.5)', 1);
  const nameSize = fitLabel(ctx, def.name, nameW - 8, handSized ? 14.5 : 11, handSized ? 10 : 8);
  label(ctx, def.name, nameX + nameW / 2, nameY + nameH / 2 + 0.5, nameSize, '#fff2cf', { font: FONT_DISPLAY });

  drawCostGem(ctx, handSized ? 22 : 17, handSized ? 22 : 17, handSized ? 18 : 13, def.cost);
  drawFactionIcon(ctx, def.faction, w - (handSized ? 21 : 16), handSized ? 21 : 16, handSized ? 22 : 16, info.light);

  // Art window.
  const artX = handSized ? 9 : 6;
  const artY = handSized ? 70 : 50;
  const artW = w - artX * 2;
  const artH = handSized ? 64 : 40;
  ctx.save();
  roundRectPath(ctx, artX, artY, artW, artH, 4);
  ctx.clip();
  drawEmblem(ctx, def.art, def.faction, artX, artY, artW, artH);
  ctx.restore();
  strokeRoundRect(ctx, artX, artY, artW, artH, 4, 'rgba(60,38,20,0.7)', 1.5);

  // Rules text.
  const rulesX = handSized ? 12 : 7;
  const rulesY = handSized ? 138 : 93;
  const rulesW = w - rulesX * 2;
  const rulesH = handSized ? 26 : 16;
  const rulesSize = handSized ? 10.5 : 8.2;
  ctx.font = `600 ${rulesSize}px ${FONT_UI}`;
  ctx.fillStyle = '#3d2c1c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = wrapLines(ctx, def.rules, rulesW, handSized ? 2 : 2);
  const lineHeight = handSized ? 12 : 9;
  const startY = rulesY + rulesH / 2 - ((lines.length - 1) * lineHeight) / 2;
  for (let i = 0; i < lines.length; i += 1) {
    ctx.fillText(lines[i], w / 2, startY + i * lineHeight);
  }

  // Attack / health badges, or the spell seal.
  if (def.type === 'creature') {
    const r = handSized ? 18 : 14;
    const cy = h - (handSized ? 18 : 16);
    const damaged = health < maxHealth;
    drawBadge(ctx, handSized ? 18 : 16, cy, r, '#b83327', '#ffb07a', attack, drawSword);
    drawBadge(ctx, w - (handSized ? 18 : 16), cy, r, damaged ? '#a41f1f' : '#2f7a42', damaged ? '#ff9a8a' : '#a8ffb4', health, drawShield);
  } else {
    const sealY = h - (handSized ? 18 : 15);
    fillRoundRect(ctx, w / 2 - (handSized ? 38 : 28), sealY - 8, handSized ? 76 : 56, handSized ? 16 : 13, 7, info.dark);
    strokeRoundRect(ctx, w / 2 - (handSized ? 38 : 28), sealY - 8, handSized ? 76 : 56, handSized ? 16 : 13, 7, 'rgba(255,236,180,0.6)', 1);
    label(ctx, 'SPELL', w / 2, sealY + 0.5, handSized ? 9 : 7.5, '#ffe9b8', { font: FONT_UI, weight: 'bold' });
  }

  if (sick) {
    ctx.save();
    ctx.fillStyle = 'rgba(15,12,24,0.42)';
    roundRectPath(ctx, border, border, w - border * 2, h - border * 2, Math.max(4, w * 0.05));
    ctx.fill();
    const mx = w - (handSized ? 28 : 22);
    const my = artY + artH - (handSized ? 16 : 12);
    ctx.beginPath();
    ctx.arc(mx, my, handSized ? 14 : 10, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20,20,40,0.88)';
    ctx.fill();
    ctx.strokeStyle = '#c9d6ff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawMoon(ctx, mx, my, handSized ? 8 : 6, '#dfe8ff');
    ctx.restore();
  }

  if (dim) {
    ctx.save();
    ctx.fillStyle = 'rgba(10,8,12,0.34)';
    roundRectPath(ctx, 0, 0, w, h, Math.max(6, w * 0.075));
    ctx.fill();
    ctx.restore();
  }

  if (hovered) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,246,200,0.85)';
    ctx.lineWidth = 2;
    strokeRoundRect(ctx, 3, 3, w - 6, h - 6, Math.max(5, w * 0.06), 'rgba(255,246,200,0.85)', 2);
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------- buttons

export function drawButton(ctx, rect, text, options = {}) {
  const {
    variant = 'gold',
    hovered = false,
    selected = false,
    disabled = false,
    sublabel = '',
    size = 22,
  } = options;
  const { x, y, w, h } = rect;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = hovered ? 18 : 10;
  ctx.shadowOffsetY = 4;

  let top = '#e8bd5c';
  let bottom = '#8e6526';
  let textColor = '#24170d';
  let border = '#ffe49a';
  if (variant === 'dark') {
    top = '#3a2433';
    bottom = '#1d1018';
    textColor = '#f7e6bd';
    border = 'rgba(232,189,92,0.65)';
  } else if (variant === 'danger') {
    top = '#a83a32';
    bottom = '#5a1817';
    textColor = '#ffe8d8';
    border = '#ff9a7a';
  } else if (variant === 'ghost') {
    top = 'rgba(30,20,30,0.75)';
    bottom = 'rgba(15,10,15,0.85)';
    textColor = '#e9d7b0';
    border = 'rgba(232,189,92,0.4)';
  }
  if (hovered) {
    if (variant === 'gold') {
      top = '#ffd77a';
      bottom = '#a8742d';
      border = '#fff1b0';
    } else if (variant === 'dark') {
      top = '#4a2f43';
      bottom = '#281724';
      border = 'rgba(255,225,150,0.85)';
    } else if (variant === 'danger') {
      top = '#c24a40';
      bottom = '#72201e';
      border = '#ffb39a';
    } else {
      top = 'rgba(46,30,40,0.9)';
      bottom = 'rgba(24,15,22,0.95)';
      border = 'rgba(255,225,150,0.75)';
    }
  }
  if (selected) {
    border = '#fff1b0';
    ctx.shadowColor = 'rgba(255,220,120,0.8)';
    ctx.shadowBlur = 22;
  }
  if (disabled) {
    ctx.globalAlpha = 0.5;
  }
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  fillRoundRect(ctx, x, y, w, h, 10, g);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  strokeRoundRect(ctx, x, y, w, h, 10, border, selected || hovered ? 3 : 2);
  strokeRoundRect(ctx, x + 3, y + 3, w - 6, h - 6, 8, 'rgba(255,255,255,0.15)', 1);

  const mainY = sublabel === '' ? y + h / 2 + 1 : y + h / 2 - 7;
  label(ctx, text, x + w / 2, mainY, size, textColor, { font: FONT_DISPLAY, weight: 'bold' });
  if (sublabel !== '') {
    label(ctx, sublabel, x + w / 2, y + h / 2 + 14, 11, textColor === '#24170d' ? 'rgba(40,24,12,0.72)' : 'rgba(247,230,189,0.7)', { font: FONT_UI, weight: '600' });
  }
  ctx.restore();
}

export function drawPanel(ctx, rect, options = {}) {
  const { fill = 'rgba(24,16,20,0.94)', border = 'rgba(232,189,92,0.72)', radius = 16, glow = false } = options;
  ctx.save();
  ctx.shadowColor = glow ? 'rgba(255,215,120,0.45)' : 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = glow ? 28 : 20;
  ctx.shadowOffsetY = 8;
  fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, fill);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  strokeRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, border, 2);
  strokeRoundRect(ctx, rect.x + 5, rect.y + 5, rect.w - 10, rect.h - 10, Math.max(4, radius - 5), 'rgba(255,240,190,0.18)', 1);
  ctx.restore();
}
