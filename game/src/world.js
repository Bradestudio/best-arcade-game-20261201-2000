// The simulation for NOVA SALVAGE: player, enemies, bullets, pickups, particles,
// waves, combo scoring and lives. Pure state + step function; rendering lives in
// render.js and the autopilot in shots.js, both driving this same step.
import {
  FIELD, STEP, PLAYER, ENEMY, PICKUP, COMBO, WAVES, waveMix,
} from './config.js';
import { makeRng, pickWeighted, range, clamp, dist2 } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function newWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      r: range(rng, 0.6, 2.2),
      tw: range(rng, 0.5, 2.5),
      ph: range(rng, 0, Math.PI * 2),
    });
  }
  return {
    seed,
    rng,
    time: 0,
    screen: SCREEN_TITLE,
    paused: false,
    score: 0,
    best: 0,
    wave: 1,
    lives: PLAYER.startLives,
    combo: 1,
    comboTimer: 0,
    kills: 0,
    shards: 0,
    player: {
      x: FIELD.width / 2, y: FIELD.height - 110,
      vx: 0, vy: 0, angle: -Math.PI / 2,
      fireTimer: 0, invuln: 0, shield: 0, rapid: 0, magnet: 0,
      alive: true, thrust: 0,
    },
    bullets: [],
    enemyBullets: [],
    enemies: [],
    pickups: [],
    particles: [],
    floats: [],
    stars,
    spawnQueue: 0,
    spawnTimer: 0,
    waveState: 'intro',
    waveTimer: 2.2,
    banner: 'WAVE 1',
    bannerTimer: 2.2,
    shake: 0,
    flash: 0,
    overTimer: 0,
    stats: { shots: 0, hits: 0 },
  };
}

function spawnEdgePosition(world) {
  const { rng } = world;
  const side = Math.floor(rng() * 4);
  const m = 30;
  if (side === 0) return { x: range(rng, m, FIELD.width - m), y: -m };
  if (side === 1) return { x: range(rng, m, FIELD.width - m), y: FIELD.height + m };
  if (side === 2) return { x: -m, y: range(rng, m, FIELD.height - m) };
  return { x: FIELD.width + m, y: range(rng, m, FIELD.height - m) };
}

export function spawnEnemy(world, kind) {
  const cfg = ENEMY[kind];
  const pos = spawnEdgePosition(world);
  const speedBoost = 1 + (world.wave - 1) * WAVES.speedGrowth;
  const hpBonus = world.wave >= WAVES.hpWave && kind !== 'mini' ? 1 : 0;
  world.enemies.push({
    kind,
    x: pos.x, y: pos.y,
    vx: 0, vy: 0,
    radius: cfg.radius,
    hp: cfg.hp + hpBonus,
    maxHp: cfg.hp + hpBonus,
    speed: cfg.speed * speedBoost * range(world.rng, 0.9, 1.15),
    score: cfg.score,
    color: cfg.color,
    shootTimer: range(world.rng, 1.2, 2.4),
    spin: range(world.rng, 0, Math.PI * 2),
    wobble: range(world.rng, 0, Math.PI * 2),
  });
}

function pickEnemyKind(world) {
  const kinds = ['mite', 'spinner', 'splitter'];
  return kinds[pickWeighted(world.rng, waveMix(world.wave))];
}

export function startWave(world) {
  const count = WAVES.baseCount + (world.wave - 1) * WAVES.perWave;
  world.spawnQueue = count;
  world.spawnTimer = 0.4;
  world.waveState = 'fight';
  world.banner = `WAVE ${world.wave}`;
  world.bannerTimer = 1.8;
  // Scatter a few shards so there is always something to scoop.
  for (let i = 0; i < 4; i++) {
    world.pickups.push({
      kind: 'shard',
      x: range(world.rng, 80, FIELD.width - 80),
      y: range(world.rng, 140, FIELD.height - 120),
      vx: 0, vy: 0, t: 0,
    });
  }
}

function dropPickup(world, x, y) {
  // Every kill drops a shard; sometimes a bonus cell rides along with it.
  world.pickups.push({ kind: 'shard', x, y, vx: range(world.rng, -30, 30), vy: range(world.rng, 10, 50), t: 0 });
  const roll = world.rng();
  if (roll < PICKUP.heartChance && world.lives < PLAYER.maxLives) {
    world.pickups.push({ kind: 'heart', x: x + 16, y, vx: 0, vy: 40, t: 0 });
    return;
  }
  if (roll < PICKUP.heartChance + PICKUP.powerChance) {
    const kinds = ['rapid', 'shield', 'magnet'];
    world.pickups.push({
      kind: kinds[Math.floor(world.rng() * kinds.length)],
      x: x + 16, y, vx: 0, vy: 40, t: 0,
    });
  }
}

export function addScore(world, base, x, y, label) {
  const gained = base * world.combo;
  world.score += gained;
  world.floats.push({ x, y, text: `+${gained}`, label: label || '', t: 0, life: 0.9 });
  world.comboTimer = COMBO.windowSeconds;
}

function bumpCombo(world) {
  world.combo = Math.min(COMBO.maxMultiplier, world.combo + 1);
  world.comboTimer = COMBO.windowSeconds;
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const s = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      t: 0, life: range(world.rng, 0.3, 0.8), color,
      r: range(world.rng, 1.5, 4),
    });
  }
}

function killEnemy(world, enemy, index, audio) {
  world.enemies.splice(index, 1);
  world.kills += 1;
  addScore(world, enemy.score, enemy.x, enemy.y);
  bumpCombo(world);
  burst(world, enemy.x, enemy.y, enemy.color, enemy.kind === 'mini' ? 8 : 18, 220);
  burst(world, enemy.x, enemy.y, '#ffffff', 5, 140);
  world.shake = Math.max(world.shake, 5);
  if (audio) audio.enemyDown();
  if (enemy.kind === 'splitter') {
    for (let i = 0; i < 2; i++) {
      world.enemies.push({
        kind: 'mini', x: enemy.x + (i === 0 ? -14 : 14), y: enemy.y,
        vx: 0, vy: 0, radius: ENEMY.mini.radius, hp: 1, maxHp: 1,
        speed: ENEMY.mini.speed, score: ENEMY.mini.score, color: ENEMY.mini.color,
        shootTimer: 0, spin: 0, wobble: range(world.rng, 0, Math.PI * 2),
      });
    }
  } else {
    dropPickup(world, enemy.x, enemy.y);
  }
}

function hurtPlayer(world, audio) {
  const p = world.player;
  if (p.invuln > 0 || p.shield > 0 || !p.alive) return;
  world.lives -= 1;
  world.combo = 1;
  world.comboTimer = 0;
  world.flash = 0.35;
  world.shake = 12;
  burst(world, p.x, p.y, '#ff5d7a', 26, 300);
  if (audio) audio.hurt();
  if (world.lives <= 0) {
    p.alive = false;
    world.screen = SCREEN_OVER;
    world.overTimer = 0;
    world.best = Math.max(world.best, world.score);
    burst(world, p.x, p.y, '#9df2ff', 60, 380);
    if (audio) audio.gameOver();
  } else {
    p.invuln = PLAYER.invulnerableSeconds;
    p.x = FIELD.width / 2;
    p.y = FIELD.height - 110;
    p.vx = 0;
    p.vy = 0;
  }
}

function fireBullet(world, audio) {
  const p = world.player;
  const dx = world.aimX - p.x;
  const dy = world.aimY - p.y;
  const len = Math.hypot(dx, dy) || 1;
  const spread = world.rapid > 0 ? 0.05 : 0.02;
  const a = Math.atan2(dy, dx) + (world.rng() - 0.5) * spread;
  world.bullets.push({
    x: p.x + Math.cos(a) * 22,
    y: p.y + Math.sin(a) * 22,
    vx: Math.cos(a) * PLAYER.bulletSpeed,
    vy: Math.sin(a) * PLAYER.bulletSpeed,
    r: 4, t: 0,
  });
  world.stats.shots += 1;
  p.fireTimer = p.rapid > 0 ? PLAYER.rapidFireInterval : PLAYER.fireInterval;
  if (audio) audio.shoot();
}

export function stepWorld(world, input, audio) {
  world.time += STEP;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - STEP * 30);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - STEP);
  if (world.bannerTimer > 0) world.bannerTimer -= STEP;

  for (const s of world.stars) s.ph += STEP * s.tw;
  for (const pt of world.particles) {
    pt.t += STEP;
    pt.x += pt.vx * STEP;
    pt.y += pt.vy * STEP;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
  }
  world.particles = world.particles.filter((pt) => pt.t < pt.life);
  for (const f of world.floats) { f.t += STEP; f.y -= 34 * STEP; }
  world.floats = world.floats.filter((f) => f.t < f.life);

  if (world.screen !== SCREEN_PLAY) {
    if (world.screen === SCREEN_OVER) world.overTimer += STEP;
    return;
  }
  if (world.paused) return;

  const p = world.player;
  world.aimX = input.aimX;
  world.aimY = input.aimY;

  if (world.comboTimer > 0) {
    world.comboTimer -= STEP;
    if (world.comboTimer <= 0) world.combo = 1;
  }
  if (p.invuln > 0) p.invuln -= STEP;
  if (p.shield > 0) p.shield -= STEP;
  if (p.rapid > 0) p.rapid -= STEP;
  if (p.magnet > 0) p.magnet -= STEP;

  // Wave flow.
  if (world.waveState === 'intro') {
    world.waveTimer -= STEP;
    if (world.waveTimer <= 0) startWave(world);
  } else if (world.waveState === 'fight') {
    if (world.spawnQueue > 0) {
      world.spawnTimer -= STEP;
      if (world.spawnTimer <= 0) {
        spawnEnemy(world, pickEnemyKind(world));
        world.spawnQueue -= 1;
        world.spawnTimer = WAVES.spawnInterval;
      }
    } else if (world.enemies.length === 0) {
      world.waveState = 'clear';
      world.waveTimer = 2.4;
      const bonus = WAVES.clearBonus + world.wave * 25;
      addScore(world, bonus, FIELD.width / 2, FIELD.height / 2 - 60, 'WAVE BONUS');
      if (audio) audio.wave();
    }
  } else if (world.waveState === 'clear') {
    world.waveTimer -= STEP;
    if (world.waveTimer <= 0) {
      world.wave += 1;
      world.waveState = 'intro';
      world.waveTimer = 1.6;
      world.banner = `WAVE ${world.wave}`;
      world.bannerTimer = 1.6;
    }
  }

  // Player movement.
  p.vx += input.moveX * PLAYER.accel * STEP;
  p.vy += input.moveY * PLAYER.accel * STEP;
  p.vx *= Math.pow(PLAYER.drag, STEP * 60);
  p.vy *= Math.pow(PLAYER.drag, STEP * 60);
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > PLAYER.maxSpeed) {
    p.vx = (p.vx / speed) * PLAYER.maxSpeed;
    p.vy = (p.vy / speed) * PLAYER.maxSpeed;
  }
  p.x = clamp(p.x + p.vx * STEP, 24, FIELD.width - 24);
  p.y = clamp(p.y + p.vy * STEP, 90, FIELD.height - 24);
  p.angle = Math.atan2(world.aimY - p.y, world.aimX - p.x);
  p.thrust = Math.min(1, speed / PLAYER.maxSpeed);
  if (speed > 40 && world.rng() < 0.5) {
    world.particles.push({
      x: p.x - Math.cos(p.angle) * 18, y: p.y - Math.sin(p.angle) * 18,
      vx: -p.vx * 0.2, vy: -p.vy * 0.2, t: 0, life: 0.35,
      color: '#ffb347', r: 2.5,
    });
  }

  // Firing.
  p.fireTimer -= STEP;
  if (input.firing && p.fireTimer <= 0 && p.alive) fireBullet(world, audio);

  // Bullets.
  for (const b of world.bullets) {
    b.t += STEP;
    b.x += b.vx * STEP;
    b.y += b.vy * STEP;
  }
  world.bullets = world.bullets.filter(
    (b) => b.x > -20 && b.x < FIELD.width + 20 && b.y > -20 && b.y < FIELD.height + 20,
  );

  // Enemies: chase, wobble, spinners shoot.
  for (const e of world.enemies) {
    e.wobble += STEP * 3;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    let mx = dx / d;
    let my = dy / d;
    if (e.kind === 'spinner') {
      const wob = Math.sin(e.wobble) * 0.7;
      mx = (dx / d) * 0.8 + Math.cos(e.wobble) * wob * 0.4;
      my = (dy / d) * 0.8 + Math.sin(e.wobble) * wob * 0.4;
      e.shootTimer -= STEP;
      if (e.shootTimer <= 0 && d < 560 && p.alive) {
        e.shootTimer = range(world.rng, 1.6, 2.4);
        world.enemyBullets.push({
          x: e.x, y: e.y,
          vx: (dx / d) * 170, vy: (dy / d) * 170,
          r: 6, t: 0,
        });
      }
    }
    if (e.kind === 'mini') {
      mx += Math.cos(e.wobble) * 0.5;
      my += Math.sin(e.wobble) * 0.5;
    }
    const ml = Math.hypot(mx, my) || 1;
    e.vx = (mx / ml) * e.speed;
    e.vy = (my / ml) * e.speed;
    e.x += e.vx * STEP;
    e.y += e.vy * STEP;
    e.spin += STEP * 2;
  }
  for (const b of world.enemyBullets) {
    b.t += STEP;
    b.x += b.vx * STEP;
    b.y += b.vy * STEP;
  }
  world.enemyBullets = world.enemyBullets.filter(
    (b) => b.x > -20 && b.x < FIELD.width + 20 && b.y > -20 && b.y < FIELD.height + 20,
  );

  // Pickups drift, sparkle, magnetise.
  for (const pk of world.pickups) {
    pk.t += STEP;
    if (p.magnet > 0 && p.alive) {
      const d2 = dist2(pk.x, pk.y, p.x, p.y);
      if (d2 < PICKUP.magnetRadius * PICKUP.magnetRadius) {
        const d = Math.sqrt(d2) || 1;
        pk.x += ((p.x - pk.x) / d) * 420 * STEP;
        pk.y += ((p.y - pk.y) / d) * 420 * STEP;
      }
    }
    pk.x += pk.vx * STEP;
    pk.y += pk.vy * STEP;
    pk.vx *= 0.98;
    pk.vy *= 0.98;
  }
  world.pickups = world.pickups.filter((pk) => pk.y < FIELD.height + 30 && pk.t < 14);

  // Bullets vs enemies.
  for (let bi = world.bullets.length - 1; bi >= 0; bi--) {
    const b = world.bullets[bi];
    let consumed = false;
    for (let ei = world.enemies.length - 1; ei >= 0; ei--) {
      const e = world.enemies[ei];
      const rr = e.radius + b.r;
      if (dist2(b.x, b.y, e.x, e.y) < rr * rr) {
        world.stats.hits += 1;
        e.hp -= 1;
        burst(world, b.x, b.y, '#9df2ff', 4, 120);
        if (audio) audio.enemyHit();
        if (e.hp <= 0) killEnemy(world, e, ei, audio);
        consumed = true;
        break;
      }
    }
    if (consumed) world.bullets.splice(bi, 1);
  }

  // Enemies vs player.
  if (p.alive) {
    for (const e of world.enemies) {
      const rr = e.radius + PLAYER.radius - 4;
      if (dist2(e.x, e.y, p.x, p.y) < rr * rr) {
        if (p.shield > 0) {
          const idx = world.enemies.indexOf(e);
          if (idx >= 0) killEnemy(world, e, idx, audio);
        } else {
          hurtPlayer(world, audio);
        }
        break;
      }
    }
    for (let i = world.enemyBullets.length - 1; i >= 0; i--) {
      const b = world.enemyBullets[i];
      const rr = b.r + PLAYER.radius - 4;
      if (dist2(b.x, b.y, p.x, p.y) < rr * rr) {
        world.enemyBullets.splice(i, 1);
        if (p.shield <= 0) hurtPlayer(world, audio);
        break;
      }
    }
    // Pickups vs player.
    for (let i = world.pickups.length - 1; i >= 0; i--) {
      const pk = world.pickups[i];
      const rr = (pk.kind === 'shard' ? PICKUP.shardRadius : PICKUP.powerRadius) + PLAYER.radius;
      if (dist2(pk.x, pk.y, p.x, p.y) < rr * rr) {
        world.pickups.splice(i, 1);
        if (pk.kind === 'shard') {
          world.shards += 1;
          addScore(world, PICKUP.shardScore, pk.x, pk.y);
          bumpCombo(world);
          burst(world, pk.x, pk.y, COLORS_SHARD, 6, 120);
          if (audio) audio.shard();
        } else if (pk.kind === 'heart') {
          world.lives = Math.min(PLAYER.maxLives, world.lives + 1);
          world.floats.push({ x: pk.x, y: pk.y, text: '+1 LIFE', label: '', t: 0, life: 1.1 });
          if (audio) audio.power();
        } else {
          if (pk.kind === 'rapid') p.rapid = PLAYER.rapidSeconds;
          if (pk.kind === 'shield') p.shield = PLAYER.shieldSeconds;
          if (pk.kind === 'magnet') p.magnet = PLAYER.magnetSeconds;
          world.floats.push({ x: pk.x, y: pk.y, text: pk.kind.toUpperCase() + '!', label: '', t: 0, life: 1.1 });
          if (audio) audio.power();
        }
      }
    }
  }
}

const COLORS_SHARD = '#ffe066';

export function startGame(world) {
  const seed = world.seed;
  const fresh = newWorld(seed);
  fresh.screen = SCREEN_PLAY;
  fresh.best = world.best;
  Object.keys(world).forEach((k) => delete world[k]);
  Object.assign(world, fresh);
}

export function toTitle(world) {
  world.screen = SCREEN_TITLE;
  world.paused = false;
}
