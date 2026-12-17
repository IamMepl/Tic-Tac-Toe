// ---------- Lo-fi BGM (Web Audio API, tanpa file eksternal) ----------
const bgm = (() => {
  let ctx = null;
  let master = null;
  let vinylGain = null;
  let vinylNode = null;
  let timer = null;
  let step = 0;
  let current = null;
  let enabled = true;
  let vinylOn = true;
  let volume = 0.3;

  function ensureCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = enabled ? volume : 0;
      master.connect(ctx.destination);

      vinylGain = ctx.createGain();
      vinylGain.gain.value = 0;
      vinylGain.connect(master);
      startVinyl();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }

  function startVinyl() {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      // Hiss lembut + letupan vinyl tipis
      const crackle = Math.random() > 0.9985 ? (Math.random() * 0.45 - 0.225) : 0;
      data[i] = (Math.random() * 2 - 1) * 0.015 + crackle;
    }
    vinylNode = ctx.createBufferSource();
    vinylNode.buffer = buffer;
    vinylNode.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;

    vinylNode.connect(filter).connect(vinylGain);
    vinylNode.start();
  }

  function tone(freq, dur, { type = 'sine', vol = 0.14, delay = 0, cutoff = 1400 } = {}) {
    if (!freq || !ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, t);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter).connect(g).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  const TRACKS = {
    // 1. Warm Rainy Desk (hangat, tenang, cocok untuk Classic / Lobby)
    rainyDesk: {
      stepMs: 520,
      chords: [
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 349.23], // G7
        [164.81, 196.0, 246.94, 293.66]  // Em7
      ],
      melody: [523.25, 0, 493.88, 0, 440.0, 0, 392.0, 0, 329.63, 0, 392.0, 0, 440.0, 0, 0, 0],
      play(i) {
        if (i % 4 === 0) {
          const c = this.chords[Math.floor(i / 4) % this.chords.length];
          c.forEach((f, idx) => tone(f, 2.1, { type: 'sine', vol: 0.06, delay: idx * 0.04, cutoff: 900 }));
          tone(c[0] / 2, 2.0, { type: 'triangle', vol: 0.08, cutoff: 420 });
        }
        const m = this.melody[i % this.melody.length];
        if (m) tone(m, 0.55, { type: 'triangle', vol: 0.075, cutoff: 1200 });
      }
    },

    // 2. Coffee & Sketchbook (santai, sedikit lebih ringan & akrab)
    coffeeSketch: {
      stepMs: 460,
      chords: [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0],  // Am7
        [146.83, 220.0, 261.63, 349.23], // Dm7
        [196.0, 246.94, 293.66, 349.23]  // G7
      ],
      melody: [659.25, 0, 587.33, 523.25, 0, 440.0, 523.25, 0, 587.33, 0, 523.25, 493.88, 0, 392.0, 440.0, 0],
      play(i) {
        if (i % 4 === 0) {
          const c = this.chords[Math.floor(i / 4) % this.chords.length];
          c.forEach((f, idx) => tone(f, 1.75, { type: 'triangle', vol: 0.045, delay: idx * 0.03, cutoff: 950 }));
          tone(c[0] / 2, 1.6, { type: 'sine', vol: 0.09, cutoff: 380 });
        }
        const m = this.melody[i % this.melody.length];
        if (m) tone(m, 0.42, { type: 'sine', vol: 0.085, cutoff: 1500 });
      }
    },

    // 3. Late Night Ink (lembut, dalam, cocok untuk papan besar / mode Ultimate)
    lateNightInk: {
      stepMs: 600,
      chords: [
        [196.0, 233.08, 293.66, 349.23], // Gm7
        [155.56, 196.0, 233.08, 293.66], // Ebmaj7
        [130.81, 155.56, 196.0, 233.08], // Cm7
        [146.83, 174.61, 220.0, 261.63]  // Dm7
      ],
      melody: [392.0, 0, 0, 466.16, 440.0, 0, 392.0, 0, 349.23, 0, 293.66, 0, 349.23, 0, 0, 0],
      play(i) {
        if (i % 4 === 0) {
          const c = this.chords[Math.floor(i / 4) % this.chords.length];
          c.forEach((f, idx) => tone(f, 2.5, { type: 'sine', vol: 0.06, delay: idx * 0.06, cutoff: 750 }));
          tone(c[0] / 2, 2.4, { type: 'triangle', vol: 0.075, cutoff: 350 });
        }
        const m = this.melody[i % this.melody.length];
        if (m) tone(m, 0.8, { type: 'sine', vol: 0.07, cutoff: 1100 });
      }
    }
  };

  function stop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    current = null;
    if (vinylGain && ctx) {
      vinylGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    }
  }

  function play(name) {
    if (!TRACKS[name] || !ensureCtx()) return;
    if (current === name && timer) return;
    stop();
    current = name;
    step = 0;

    if (vinylGain) {
      vinylGain.gain.setTargetAtTime(enabled && vinylOn ? 0.35 : 0, ctx.currentTime, 0.3);
    }
    TRACKS[name].play(step++);
    timer = setInterval(() => {
      if (enabled) TRACKS[name].play(step++);
    }, TRACKS[name].stepMs);
  }

  function setEnabled(on) {
    enabled = Boolean(on);
    if (!ctx) return;
    master.gain.setTargetAtTime(enabled ? volume : 0, ctx.currentTime, 0.08);
    if (vinylGain) {
      vinylGain.gain.setTargetAtTime(enabled && vinylOn && current ? 0.35 : 0, ctx.currentTime, 0.15);
    }
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, Number(v)));
    if (ctx && enabled) {
      master.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
    }
  }

  function setVinyl(on) {
    vinylOn = Boolean(on);
    if (ctx && vinylGain) {
      vinylGain.gain.setTargetAtTime(enabled && vinylOn && current ? 0.35 : 0, ctx.currentTime, 0.15);
    }
  }

  return { play, stop, setEnabled, setVolume, setVinyl, get current() { return current; } };
})();
