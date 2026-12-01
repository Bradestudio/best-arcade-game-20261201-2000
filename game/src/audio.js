// Synthesised sound effects for NOVA SALVAGE. No audio files: every sound is built
// with the Web Audio API at play time, so the game ships no media at all.
export function makeAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), c.currentTime + dur);
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(c.currentTime + dur + 0.02);
    } catch { /* sound is decoration; never break the game */ }
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = c.createGain();
      gain.gain.value = vol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start();
    } catch { /* ignore */ }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    shoot() { tone(720, 0.08, 'square', 0.10, 240); },
    enemyHit() { tone(220, 0.06, 'triangle', 0.12, 140); },
    enemyDown() { noise(0.22, 0.5, 900); tone(160, 0.18, 'sawtooth', 0.10, 50); },
    shard() { tone(880, 0.09, 'sine', 0.14, 1320); },
    power() { tone(523, 0.1, 'sine', 0.16); setTimeout(() => tone(784, 0.14, 'sine', 0.16), 70); },
    hurt() { noise(0.3, 0.6, 600); tone(110, 0.3, 'sawtooth', 0.16, 40); },
    wave() { tone(392, 0.12, 'triangle', 0.16); setTimeout(() => tone(587, 0.2, 'triangle', 0.16), 110); },
    gameOver() {
      tone(330, 0.25, 'triangle', 0.18, 220);
      setTimeout(() => tone(247, 0.3, 'triangle', 0.18, 165), 220);
      setTimeout(() => tone(165, 0.5, 'triangle', 0.18, 110), 480);
    },
  };
}
