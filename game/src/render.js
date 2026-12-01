// All canvas drawing for NOVA SALVAGE: background, sprites, particles, HUD, title
// screen and game-over screen. Nothing here changes the simulation.
import { FIELD, PLAYER, COLORS } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './world.js';

let nebula = null;

function buildNebula() {
  const off = document.createElement('canvas');
  off.width = FIELD.width;
  off.height = FIELD.height;
  const g = off.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, FIELD.height);
  bg.addColorStop(0, COLORS.bgTop);
  bg.addColorStop(1, COLORS.bgBottom);
  g.fillStyle = bg;
  g.fillRect(0, 0, FIELD.width, FIELD.height);
  const blobs = [
    [240, 150, 260, 'rgba(88, 80, 236, 0.20)'],
    [1050, 110, 220, 'rgba(236, 72, 153, 0.14)'],
    [880, 620, 300, 'rgba(34, 211, 238, 0.12)'],
    [180, 600, 240, 'rgba(255, 209, 102, 0.08)'],
    [640, 360, 420, 'rgba(99, 102, 241, 0.10)'],
  ];
  for (const [x, y, r, color] of blobs) {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return off;
}

function heart(ctx, x, y, size, color, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 10, size / 10);
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-7, -4, -11, 2, 0, 9);
  ctx.bezierCurveTo(11, 2, 7, -4, 0, 3);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = color;
    ctx.fill();
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255, 93, 122, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawShard(ctx, x, y, t) {
  const pulse = 1 + Math.sin(t * 4 + x) * 0.12;
  const s = 9 * pulse;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4 + Math.sin(t * 2 + y) * 0.15);
  ctx.shadowColor = COLORS.shard;
  ctx.shadowBlur = 14;
  ctx.fillStyle = COLORS.shard;
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.fillStyle = '#fffbe6';
  ctx.fillRect(-s / 4, -s / 4, s / 2, s / 2);
  ctx.restore();
}

function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.shadowColor = e.color;
  ctx.shadowBlur = 16;
  if (e.kind === 'mite') {
    // Spiky void mite: a pulsing dark core with thorns.
    const r = e.radius * (1 + Math.sin(e.wobble * 2) * 0.06);
    ctx.fillStyle = '#1a0b1e';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + e.spin * 0.4;
      const rr = i % 2 === 0 ? r + 7 : r * 0.72;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-r * 0.16, -r * 0.1, 2.4, 0, Math.PI * 2);
    ctx.arc(r * 0.16, -r * 0.1, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'spinner') {
    // Hex spinner: a rotating violet ring that fires orbs.
    ctx.rotate(e.spin);
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * e.radius, Math.sin(a) * e.radius);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = 'rgba(199, 125, 255, 0.25)';
    ctx.fill();
    ctx.rotate(-e.spin);
    ctx.fillStyle = '#f3e8ff';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'splitter') {
    // Amber splitter: a cracked boulder that breaks into minis.
    ctx.fillStyle = '#3a2405';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-e.radius * 0.5, -e.radius * 0.4);
    ctx.lineTo(0, 0);
    ctx.lineTo(e.radius * 0.5, -e.radius * 0.5);
    ctx.moveTo(0, 0);
    ctx.lineTo(-e.radius * 0.2, e.radius * 0.6);
    ctx.stroke();
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.arc(-e.radius * 0.3, -e.radius * 0.2, 3, 0, Math.PI * 2);
    ctx.arc(e.radius * 0.35, e.radius * 0.25, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Mini: small fast ember.
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (e.maxHp > 1) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(-e.radius, -e.radius - 9, e.radius * 2, 4);
    ctx.fillStyle = e.color;
    ctx.fillRect(-e.radius, -e.radius - 9, (e.radius * 2 * e.hp) / e.maxHp, 4);
  }
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const p = world.player;
  if (!p.alive) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.invuln > 0 && Math.floor(world.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  if (p.shield > 0) {
    ctx.strokeStyle = 'rgba(157, 242, 255, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#9df2ff';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER.radius + 10 + Math.sin(world.time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  // Engine flame.
  const flame = 10 + p.thrust * 12 + Math.sin(world.time * 40) * 3;
  ctx.rotate(p.angle);
  ctx.fillStyle = '#ffb347';
  ctx.shadowColor = '#ff8c42';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(-14, -5);
  ctx.lineTo(-14 - flame, 0);
  ctx.lineTo(-14, 5);
  ctx.closePath();
  ctx.fill();
  // Salvage skiff hull: a swept dart with a bright canopy.
  ctx.shadowColor = '#9df2ff';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-6, -7);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  const pad = 18;
  ctx.textBaseline = 'alphabetic';
  // Top bar backing.
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, 'rgba(4, 6, 18, 0.75)');
  grad.addColorStop(1, 'rgba(4, 6, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, 64);

  // Wave, top-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WAVE', pad, 26);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.wave), pad, 54);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`KILLS ${world.kills}`, pad + 64, 26);
  ctx.fillText(`SHARDS ${world.shards}`, pad + 64, 48);

  // Score, top-centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('S C O R E', FIELD.width / 2, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 36px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = 'rgba(157, 242, 255, 0.7)';
  ctx.shadowBlur = 12;
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 56);
  ctx.shadowBlur = 0;
  if (world.combo > 1) {
    ctx.fillStyle = COLORS.accent;
    ctx.font = '800 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`COMBO x${world.combo}`, FIELD.width / 2, 78);
  }
  if (world.best > 0) {
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '700 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST ${world.best}`, FIELD.width / 2 + 170, 50);
  }

  // Lives, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('LIVES', FIELD.width - pad, 26);
  for (let i = 0; i < PLAYER.maxLives; i++) {
    heart(ctx, FIELD.width - pad - i * 30 - 8, 46, 15, '#ff5d7a', i < world.lives);
  }

  // Active power-ups, under the lives.
  let py = 84;
  ctx.textAlign = 'right';
  ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
  const p = world.player;
  const timers = [
    ['RAPID', p.rapid, '#9df2ff'],
    ['SHIELD', p.shield, '#7dd3fc'],
    ['MAGNET', p.magnet, '#f0abfc'],
  ];
  for (const [label, t, color] of timers) {
    if (t > 0) {
      ctx.fillStyle = color;
      ctx.fillText(`${label} ${Math.ceil(t)}s`, FIELD.width - pad, py);
      py += 18;
    }
  }
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0 || !world.banner) return;
  const a = Math.min(1, world.bannerTimer * 2);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 54px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = 'rgba(157, 242, 255, 0.8)';
  ctx.shadowBlur = 24;
  ctx.fillText(world.banner, FIELD.width / 2, FIELD.height / 2 - 40);
  ctx.restore();
  if (world.waveState === 'clear') {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.accent;
    ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('WAVE CLEAR — BONUS BANKED', FIELD.width / 2, FIELD.height / 2 + 4);
    ctx.restore();
  }
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 84px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = 'rgba(255, 209, 102, 0.9)';
  ctx.shadowBlur = 30;
  ctx.fillText('NOVA SALVAGE', FIELD.width / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.accent;
  ctx.font = '700 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('an original arcade salvage run', FIELD.width / 2, 252);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '400 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Pilot the skiff Kestrel. Blast void mites, scoop star-shards,', FIELD.width / 2, 330);
  ctx.fillText('chain combos and survive the waves. Grab RAPID, SHIELD and MAGNET cells.', FIELD.width / 2, 360);
  ctx.fillText('Splitters break into fast minis — mind the swarm.', FIELD.width / 2, 390);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 26px "Trebuchet MS", Verdana, sans-serif';
  const blink = 0.65 + Math.sin(world.time * 4) * 0.35;
  ctx.globalAlpha = blink;
  ctx.fillText('CLICK or press ENTER to launch', FIELD.width / 2, 480);
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '400 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WASD / arrows to fly  ·  mouse to aim  ·  click / SPACE to fire  ·  P pause  ·  M mute', FIELD.width / 2, 530);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 4, 12, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d7a';
  ctx.font = '800 72px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = 'rgba(255, 93, 122, 0.8)';
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', FIELD.width / 2, 220);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = 'rgba(157, 242, 255, 0.7)';
  ctx.shadowBlur = 18;
  ctx.fillText(String(world.score), FIELD.width / 2, 372);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hud;
  ctx.font = '400 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Wave reached: ${world.wave}    ·    Mites blasted: ${world.kills}    ·    Shards scooped: ${world.shards}`, FIELD.width / 2, 430);
  ctx.fillStyle = COLORS.accent;
  ctx.font = '700 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Best this session: ${world.best}`, FIELD.width / 2, 470);
  if (world.overTimer > 0.6) {
    const blink = 0.65 + Math.sin(world.time * 4) * 0.35;
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Press R to fly again', FIELD.width / 2, 540);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function render(ctx, world) {
  if (!nebula) nebula = buildNebula();
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  ctx.drawImage(nebula, 0, 0);
  for (const s of world.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(s.ph));
    ctx.fillStyle = `rgba(234, 242, 255, ${a.toFixed(3)})`;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  // Shards.
  for (const pk of world.pickups) {
    if (pk.kind === 'shard') {
      drawShard(ctx, pk.x, pk.y, world.time + pk.t);
    } else if (pk.kind === 'heart') {
      ctx.save();
      ctx.shadowColor = '#ff5d7a';
      ctx.shadowBlur = 14;
      heart(ctx, pk.x, pk.y, 18, '#ff5d7a', true);
      ctx.restore();
    } else {
      const colors = { rapid: '#9df2ff', shield: '#7dd3fc', magnet: '#f0abfc' };
      const c = colors[pk.kind] || '#ffffff';
      ctx.save();
      ctx.translate(pk.x, pk.y);
      ctx.shadowColor = c;
      ctx.shadowBlur = 14;
      ctx.fillStyle = 'rgba(5, 8, 24, 0.85)';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = c;
      ctx.font = '800 13px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pk.kind === 'rapid' ? 'R' : pk.kind === 'shield' ? 'S' : 'M', 0, 1);
      ctx.restore();
      ctx.textBaseline = 'alphabetic';
    }
  }
  // Enemy bullets.
  for (const b of world.enemyBullets) {
    ctx.save();
    ctx.fillStyle = '#e879f9';
    ctx.shadowColor = '#e879f9';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const e of world.enemies) drawEnemy(ctx, e);
  // Player bullets: bright streaks so a volley reads at a glance.
  for (const b of world.bullets) {
    ctx.save();
    ctx.strokeStyle = COLORS.bullet;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.shadowColor = COLORS.bullet;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.028, b.y - b.vy * 0.028);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Particles.
  for (const pt of world.particles) {
    const a = 1 - pt.t / pt.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawPlayer(ctx, world);
  // Floating score text.
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    const a = 1 - f.t / f.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = f.label ? COLORS.accent : '#ffffff';
    ctx.font = '800 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(f.label ? `${f.label} ${f.text}` : f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  if (world.screen === SCREEN_PLAY) {
    drawHud(ctx, world);
    drawBanner(ctx, world);
    if (world.paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(4, 6, 18, 0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 56px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
      ctx.font = '400 20px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = COLORS.hudDim;
      ctx.fillText('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 44);
      ctx.restore();
    }
  } else if (world.screen === SCREEN_TITLE) {
    drawTitle(ctx, world);
  } else if (world.screen === SCREEN_OVER) {
    drawHud(ctx, world);
    drawGameOver(ctx, world);
  }
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 90, ${(world.flash * 0.7).toFixed(3)})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();
}
