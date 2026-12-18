// All sound is synthesised at runtime with WebAudio: no files, no network.
// The context is created lazily on the first real gesture, so browsers never
// block the game with an autoplay warning.

import { MUTE_KEY } from './config.js';

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  try {
    muted = window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    muted = false;
  }

  function ensure() {
    if (muted) return null;
    try {
      if (context === null) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        context = new Ctor();
        master = context.createGain();
        master.gain.value = 0.16;
        master.connect(context.destination);
      }
      if (context.state === 'suspended') context.resume();
      return context;
    } catch {
      return null;
    }
  }

  function tone(freq, duration, type = 'sine', volume = 0.5, slideTo = null, delay = 0) {
    const ctx = ensure();
    if (ctx === null) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), now);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function noise(duration, volume = 0.4, cutoff = 1400, delay = 0) {
    const ctx = ensure();
    if (ctx === null) return;
    const now = ctx.currentTime + delay;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) {
      const fall = 1 - i / frames;
      data[i] = (Math.random() * 2 - 1) * fall * fall;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  function saveMuted() {
    try {
      window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      // Private mode: the mute still lasts this visit.
    }
  }

  return {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      saveMuted();
      if (!muted) tone(520, 0.1, 'triangle', 0.25);
      return muted;
    },
    unlock() {
      ensure();
    },
    click() {
      tone(680, 0.05, 'square', 0.12, 760);
    },
    flip() {
      noise(0.11, 0.28, 2100);
      tone(300, 0.09, 'triangle', 0.14, 460);
    },
    play() {
      noise(0.09, 0.32, 900);
      tone(150, 0.16, 'sine', 0.4, 95);
    },
    attack() {
      noise(0.13, 0.45, 2600);
      tone(190, 0.14, 'sawtooth', 0.22, 80);
    },
    damage() {
      noise(0.18, 0.42, 700);
      tone(110, 0.24, 'sine', 0.42, 52);
    },
    heal() {
      tone(523, 0.16, 'sine', 0.24);
      tone(659, 0.16, 'sine', 0.22, null, 0.08);
      tone(784, 0.24, 'sine', 0.2, null, 0.16);
    },
    draw() {
      noise(0.07, 0.18, 3000);
      tone(520, 0.06, 'triangle', 0.1, 640);
    },
    turn() {
      tone(330, 0.18, 'triangle', 0.18);
      tone(440, 0.22, 'triangle', 0.16, null, 0.1);
      tone(550, 0.28, 'sine', 0.14, null, 0.2);
    },
    deny() {
      tone(160, 0.12, 'square', 0.16, 120);
    },
    win() {
      tone(523, 0.24, 'triangle', 0.26);
      tone(659, 0.24, 'triangle', 0.24, null, 0.12);
      tone(784, 0.24, 'triangle', 0.22, null, 0.24);
      tone(1047, 0.55, 'sine', 0.24, null, 0.36);
    },
    lose() {
      tone(392, 0.3, 'triangle', 0.22, 330);
      tone(330, 0.34, 'triangle', 0.2, 262, 0.22);
      tone(196, 0.7, 'sine', 0.26, 130, 0.48);
    },
  };
}
