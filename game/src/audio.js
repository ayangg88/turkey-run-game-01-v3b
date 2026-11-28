// All sound is synthesised with WebAudio: no audio files, no network.
// The context is created lazily on the first user gesture (browsers
// refuse audio before one), every call is guarded, and M toggles mute.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    const c = ensure();
    if (!c || !master) return;
    try {
      const t0 = c.currentTime + (delay || 0);
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch { /* sound is decoration; never break the game */ }
  }

  function noise(dur, vol, filterFreq, delay) {
    if (muted) return;
    const c = ensure();
    if (!c || !master) return;
    try {
      const t0 = c.currentTime + (delay || 0);
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq || 1200;
      const gain = c.createGain();
      gain.gain.setValueAtTime(vol || 0.15, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(t0);
    } catch { /* decoration only */ }
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    click() { tone(660, 0.07, 'triangle', 0.18); },
    step() { noise(0.05, 0.05, 900); },
    rustle() { noise(0.18, 0.12, 2400); },
    gobble() {
      tone(320, 0.09, 'square', 0.16, 180);
      tone(300, 0.09, 'square', 0.16, 170, 0.1);
      tone(360, 0.12, 'square', 0.16, 200, 0.2);
    },
    gate() { tone(392, 0.12, 'triangle', 0.2); tone(523, 0.16, 'triangle', 0.2, null, 0.1); tone(659, 0.2, 'triangle', 0.2, null, 0.2); },
    suspicious() { tone(220, 0.35, 'sawtooth', 0.12, 330); },
    chase() {
      tone(180, 0.16, 'sawtooth', 0.2, 260);
      tone(260, 0.16, 'sawtooth', 0.2, 180, 0.16);
      tone(180, 0.16, 'sawtooth', 0.2, 260, 0.32);
    },
    hurt() { tone(160, 0.3, 'sawtooth', 0.25, 60); noise(0.2, 0.2, 700); },
    oven() { noise(0.7, 0.25, 500); tone(90, 0.6, 'sawtooth', 0.12, 50); },
    win() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.22, null, i * 0.14));
      tone(1319, 0.5, 'triangle', 0.2, null, 0.6);
    },
    lose() {
      const notes = [392, 370, 349, 311];
      notes.forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, null, i * 0.22));
    },
  };
}

// Every sound is a few oscillators: nothing to download, nothing to
// license, and the mute key silences all of it at once.
