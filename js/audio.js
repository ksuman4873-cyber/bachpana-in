/**
 * बचपना.इन — Nostalgic Sound Engine (Pure Web Audio API, zero external MP3 needed!)
 * Unlocks cleanly on first user gesture and respects saved mute setting.
 */
(function () {
  const MUTE_KEY = 'bachpana_muted';
  let ctx = null;
  let muted = localStorage.getItem(MUTE_KEY) === '1';

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Unlock on first touch/click/key
  ['pointerdown', 'keydown'].forEach((ev) => {
    window.addEventListener(ev, () => { if (!muted) ensureCtx(); }, { once: false, passive: true });
  });

  function tone(freq, dur, type = 'sine', vol = 0.14, delay = 0, endFreq = null) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noiseBurst(dur, vol = 0.12, filterFreq = 1800, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const bufLen = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, bufLen, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.1, now);
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(now);
  }

  const SFX = {
    isMuted() { return muted; },
    toggleMute() {
      muted = !muted;
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      if (!muted) SFX.click();
      return muted;
    },
    click() {
      tone(560, 0.06, 'triangle', 0.12, 0, 740);
    },
    paperFlip() {
      noiseBurst(0.14, 0.16, 2100);
      tone(290, 0.08, 'sine', 0.06, 0.02, 520);
    },
    shuffle() {
      for (let i = 0; i < 4; i++) {
        noiseBurst(0.08, 0.12, 1600 + i * 250, i * 0.09);
      }
    },
    schoolBell() {
      // Classic school brass bell chime
      [0, 0.16, 0.32].forEach((d) => {
        tone(1180, 0.42, 'sine', 0.11, d);
        tone(1760, 0.32, 'triangle', 0.06, d);
      });
    },
    tick() {
      tone(880, 0.04, 'square', 0.045, 0, 620);
    },
    urgentTick() {
      tone(1120, 0.07, 'square', 0.085, 0, 840);
    },
    whistle() {
      tone(1950, 0.16, 'sine', 0.1, 0, 2320);
      tone(2280, 0.24, 'sine', 0.09, 0.14, 1900);
    },
    wrong() {
      tone(240, 0.22, 'sawtooth', 0.11, 0, 140);
      tone(175, 0.3, 'sawtooth', 0.1, 0.16, 110);
    },
    correct() {
      tone(523.25, 0.11, 'triangle', 0.14, 0);
      tone(659.25, 0.12, 'triangle', 0.14, 0.09);
      tone(783.99, 0.24, 'triangle', 0.15, 0.18);
    },
    batHit() {
      noiseBurst(0.07, 0.22, 900);
      tone(220, 0.1, 'triangle', 0.16, 0, 120);
    },
    six() {
      tone(523.25, 0.1, 'triangle', 0.14, 0);
      tone(659.25, 0.1, 'triangle', 0.14, 0.08);
      tone(783.99, 0.12, 'triangle', 0.15, 0.16);
      tone(1046.5, 0.34, 'triangle', 0.16, 0.24);
      noiseBurst(0.35, 0.06, 2600, 0.22);
    },
    out() {
      tone(300, 0.18, 'sawtooth', 0.12, 0, 110);
      tone(150, 0.34, 'square', 0.08, 0.14, 70);
    },
    whoosh() {
      noiseBurst(0.2, 0.12, 900);
      tone(360, 0.18, 'sine', 0.07, 0, 920);
    },
    react() {
      tone(680, 0.07, 'sine', 0.09, 0, 940);
    },
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => tone(n, 0.24, 'triangle', 0.14, i * 0.11));
      noiseBurst(0.5, 0.08, 2200, 0.38);
      noiseBurst(0.45, 0.07, 1700, 0.56);
    },
    clap() {
      for (let i = 0; i < 4; i++) {
        noiseBurst(0.06, 0.12, 1600, i * 0.11);
      }
    }
  };

  window.BACHPANA_AUDIO = SFX;
})();
