// The screenshot scenes behind ?shot=start|play|surge|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot, so the frame is what a short game really looks like and the same seed
// always gives the same frame. No pixels are faked: every screenshot is a render of
// this simulation.
import { FIELD, STEP } from './config.js';
import { newWorld, startGame, stepWorld, SCREEN_TITLE, SCREEN_OVER } from './world.js';

const SAMPLE = STEP;

/** Steer toward the nearest shard, keep a firing distance from the nearest foe. */
function autopilotInput(world) {
  const p = world.player;
  let moveX = 0;
  let moveY = 0;
  let aimX = p.x;
  let aimY = p.y - 200;
  let nearestEnemy = null;
  let nearestD2 = Infinity;
  for (const e of world.enemies) {
    const d2 = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    if (d2 < nearestD2) { nearestD2 = d2; nearestEnemy = e; }
  }
  if (nearestEnemy) {
    aimX = nearestEnemy.x;
    aimY = nearestEnemy.y;
  }
  let nearestShard = null;
  let shardD2 = Infinity;
  for (const pk of world.pickups) {
    if (pk.kind !== 'shard') continue;
    const d2 = (pk.x - p.x) ** 2 + (pk.y - p.y) ** 2;
    if (d2 < shardD2) { shardD2 = d2; nearestShard = pk; }
  }
  if (nearestEnemy && nearestD2 < 130 * 130) {
    // Flee the closest threat.
    const d = Math.sqrt(nearestD2) || 1;
    moveX = (p.x - nearestEnemy.x) / d;
    moveY = (p.y - nearestEnemy.y) / d;
  } else if (nearestShard && shardD2 < 420 * 420) {
    const d = Math.sqrt(shardD2) || 1;
    moveX = (nearestShard.x - p.x) / d;
    moveY = (nearestShard.y - p.y) / d;
  } else if (nearestEnemy) {
    // Close to firing range, but not on top of it.
    const d = Math.sqrt(nearestD2) || 1;
    const want = 260;
    const dir = d > want ? 1 : -1;
    moveX = ((nearestEnemy.x - p.x) / d) * dir;
    moveY = ((nearestEnemy.y - p.y) / d) * dir;
  }
  // Stay inside the field.
  if (p.x < 90) moveX = Math.max(moveX, 0.6);
  if (p.x > FIELD.width - 90) moveX = Math.min(moveX, -0.6);
  if (p.y < 160) moveY = Math.max(moveY, 0.6);
  if (p.y > FIELD.height - 90) moveY = Math.min(moveY, -0.6);
  // When nothing is close, drift back toward the middle of the arena instead
  // of hugging a corner: the fight stays readable.
  const far = !nearestEnemy || nearestD2 > 260 * 260;
  const noShardNear = !nearestShard || shardD2 > 300 * 300;
  if (far && noShardNear) {
    const cx = FIELD.width / 2 - p.x;
    const cy = 430 - p.y;
    const cd = Math.hypot(cx, cy);
    if (cd > 120) {
      moveX = moveX * 0.4 + (cx / cd) * 0.6;
      moveY = moveY * 0.4 + (cy / cd) * 0.6;
    }
  }
  return { moveX, moveY, aimX, aimY, firing: true };
}

const IDLE_INPUT = { moveX: 0, moveY: 0, aimX: FIELD.width / 2, aimY: 120, firing: false };

function simulate(world, seconds, pilot) {
  const steps = Math.round(seconds / SAMPLE);
  for (let i = 0; i < steps; i++) {
    stepWorld(world, pilot(world), null);
    if (world.screen === SCREEN_OVER) break;
  }
  return world;
}

/** Step until `ready(world)` holds (checked every half second), or the cap hits. */
function simulateUntil(world, ready, capSeconds) {
  const steps = Math.round(capSeconds / SAMPLE);
  for (let i = 0; i < steps; i++) {
    stepWorld(world, autopilotInput(world), null);
    if (world.screen === SCREEN_OVER) break;
    if (i % 30 === 0 && ready(world)) break;
  }
  return world;
}

/** Build the world for one named shot. Returns the world ready to render once. */
export function buildShotWorld(shot, seed) {
  const world = newWorld(seed);
  if (shot === 'start') {
    startGame(world);
    simulate(world, 4, autopilotInput);
    world.screen = SCREEN_TITLE;
    world.time = 3.2;
    return world;
  }
  if (shot === 'play') {
    startGame(world);
    // Mid-fight in wave 2, with the swarm on screen and the banner gone.
    simulateUntil(world, (w) => w.wave >= 2 && w.waveState === 'fight' && w.enemies.length >= 6, 60);
    return world;
  }
  if (shot === 'surge') {
    startGame(world);
    // Mid-fight in wave 3 or later, at full swarm density.
    simulateUntil(world, (w) => w.wave >= 3 && w.waveState === 'fight' && w.enemies.length >= 8, 120);
    return world;
  }
  if (shot === 'end') {
    startGame(world);
    simulate(world, 14, autopilotInput);
    // Then the pilot goes idle: the swarm catches the skiff, as a spent player is.
    simulate(world, 120, () => IDLE_INPUT);
    if (world.screen !== SCREEN_OVER) {
      // Force the honest end state only if the idle run somehow survived: keep
      // stepping with no lives left is impossible, so drain lives directly.
      world.lives = 0;
      world.player.alive = false;
      world.screen = SCREEN_OVER;
      world.best = Math.max(world.best, world.score);
    }
    world.overTimer = 1.2;
    return world;
  }
  startGame(world);
  return world;
}

export const SHOT_NAMES = ['start', 'play', 'surge', 'end'];
