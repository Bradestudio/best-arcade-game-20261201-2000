// Keyboard + mouse input for NOVA SALVAGE. The game reads one plain object per frame,
// which is also how the autopilot drives the screenshot scenes.
import { FIELD } from './config.js';

export function makeInput(canvas) {
  const keys = new Set();
  const state = {
    moveX: 0,
    moveY: 0,
    aimX: FIELD.width / 2,
    aimY: FIELD.height / 2 - 120,
    firing: false,
    pressed: new Set(),
  };

  function refreshMove() {
    const left = keys.has('ArrowLeft') || keys.has('a') || keys.has('A');
    const right = keys.has('ArrowRight') || keys.has('d') || keys.has('D');
    const up = keys.has('ArrowUp') || keys.has('w') || keys.has('W');
    const down = keys.has('ArrowDown') || keys.has('s') || keys.has('S');
    state.moveX = (right ? 1 : 0) - (left ? 1 : 0);
    state.moveY = (down ? 1 : 0) - (up ? 1 : 0);
    if (state.moveX !== 0 && state.moveY !== 0) {
      state.moveX *= Math.SQRT1_2;
      state.moveY *= Math.SQRT1_2;
    }
  }

  function aimFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    state.aimX = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    state.aimY = ((event.clientY - rect.top) / rect.height) * FIELD.height;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) state.pressed.add(event.key.toLowerCase());
    keys.add(event.key);
    if (event.key === ' ') state.firing = true;
    refreshMove();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key);
    if (event.key === ' ') state.firing = false;
    refreshMove();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    state.firing = false;
    refreshMove();
  });
  canvas.addEventListener('mousemove', aimFromEvent);
  canvas.addEventListener('mousedown', (event) => {
    aimFromEvent(event);
    state.firing = true;
  });
  window.addEventListener('mouseup', () => { state.firing = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return state;
}

/** Take the keys pressed since the last call (edge-triggered actions like restart). */
export function takePressed(input) {
  const out = input.pressed;
  input.pressed = new Set();
  return out;
}
