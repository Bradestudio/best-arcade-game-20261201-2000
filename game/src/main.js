// Entry point for NOVA SALVAGE: the frame loop, screen transitions and the
// ?shot= screenshot mode. The simulation itself lives in world.js.
import { FIELD, STEP } from './config.js';
import { makeAudio } from './audio.js';
import { makeInput, takePressed } from './input.js';
import {
  newWorld, startGame, stepWorld, toTitle,
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER,
} from './world.js';
import { render } from './render.js';
import { buildShotWorld } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const audio = makeAudio();

const seedParam = Number.parseInt(params.get('seed') || '1', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 1;
const shot = params.get('shot');

if (shot) {
  // Screenshot mode: simulate deterministically, render one frame, stop.
  const world = buildShotWorld(shot, seed);
  render(ctx, world);
  document.title = `NOVA SALVAGE — shot ${shot}`;
  window.__shotReady = true;
  window.__shotState = {
    shot, seed, screen: world.screen, score: world.score,
    wave: world.wave, lives: world.lives, kills: world.kills, shards: world.shards,
  };
} else {
  const world = newWorld((Date.now() % 2147483647) | 0);
  const input = makeInput(canvas);
  window.__novaWorld = world;
  window.__novaInput = input;
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    const pressed = takePressed(input);

    if (pressed.has('m')) {
      const muted = audio.toggleMute();
      world.floats.push({
        x: FIELD.width / 2, y: 120, text: muted ? 'MUTED' : 'SOUND ON',
        label: '', t: 0, life: 1.0,
      });
    }

    if (world.screen === SCREEN_TITLE) {
      stepWorld(world, input, null);
      if (pressed.has('enter') || pressed.has(' ') || input.firing) {
        audio.unlock();
        startGame(world);
        input.firing = false;
      }
    } else if (world.screen === SCREEN_PLAY) {
      if (pressed.has('p') || pressed.has('escape')) world.paused = !world.paused;
      if (!world.paused) {
        acc += dt;
        while (acc >= STEP) {
          stepWorld(world, input, audio);
          acc -= STEP;
        }
      }
    } else if (world.screen === SCREEN_OVER) {
      stepWorld(world, input, null);
      if (world.overTimer > 0.8 && (pressed.has('r') || pressed.has('enter') || pressed.has(' '))) {
        audio.unlock();
        startGame(world);
      }
      if (pressed.has('t')) toTitle(world);
    }

    render(ctx, world);
  }

  canvas.addEventListener('mousedown', () => {
    audio.unlock();
    if (world.screen === SCREEN_TITLE) startGame(world);
  });
  requestAnimationFrame(frame);
}
