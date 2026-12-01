// Tunable numbers for NOVA SALVAGE. One file, one job: every balance knob lives here
// so a wave or a weapon can be retuned without touching the simulation or the art.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  accel: 2400,
  maxSpeed: 340,
  drag: 0.86,
  fireInterval: 0.16,
  rapidFireInterval: 0.07,
  bulletSpeed: 640,
  startLives: 3,
  maxLives: 5,
  invulnerableSeconds: 2.0,
  shieldSeconds: 8,
  magnetSeconds: 10,
  rapidSeconds: 8,
};

export const ENEMY = {
  mite: { radius: 15, speed: 95, hp: 1, score: 50, color: '#ff5d7a' },
  spinner: { radius: 18, speed: 62, hp: 2, score: 120, color: '#c77dff' },
  splitter: { radius: 24, speed: 70, hp: 2, score: 100, color: '#ffb347' },
  mini: { radius: 10, speed: 150, hp: 1, score: 30, color: '#ff8c42' },
};

export const PICKUP = {
  shardScore: 10,
  shardRadius: 9,
  magnetRadius: 240,
  powerRadius: 13,
  heartChance: 0.04,
  powerChance: 0.16,
};

export const COMBO = { windowSeconds: 3.0, maxMultiplier: 5 };

export const WAVES = {
  baseCount: 9,
  perWave: 4,
  spawnInterval: 0.4,
  speedGrowth: 0.07,
  hpWave: 6,
  clearBonus: 150,
};

/** Enemy mix per wave: weights for [mite, spinner, splitter]. */
export function waveMix(wave) {
  if (wave <= 1) return [1, 0, 0];
  if (wave === 2) return [0.75, 0.1, 0.15];
  if (wave === 3) return [0.6, 0.2, 0.2];
  if (wave === 4) return [0.5, 0.25, 0.25];
  return [0.42, 0.3, 0.28];
}

export const COLORS = {
  bgTop: '#0a0e28',
  bgBottom: '#05060f',
  hud: '#eaf2ff',
  hudDim: '#8fa3d4',
  accent: '#ffd166',
  shard: '#ffe066',
  bullet: '#9df2ff',
};
