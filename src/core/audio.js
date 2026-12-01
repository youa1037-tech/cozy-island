'use strict';

// ============================================================================
// 1. AUDIO SYNTHESIZER (Web Audio API - Cozy ACWW-inspired chimes)
// ============================================================================
const SFX = (() => {
  let ctx = null;
  let muted = false;
  // 볼륨: 효과음·음악(턴테이블)을 따로 (ui/settings.js에서 조절)
  let master = null, musicBus = null, ambBus = null, sfxVol = 1, musicVol = 1, ambVol = 0.8;
  function sfxOut(c) { if (!master) { master = c.createGain(); master.gain.value = sfxVol; master.connect(c.destination); } return master; }
  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slide) {
    const c = ensure();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(sfxOut(c));
    o.start(); o.stop(c.currentTime + dur);
  }
  return {
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    audioCtx() { return ensure(); },
    musicOut() { const c = ensure(); if (!c) return null; if (!musicBus) { musicBus = c.createGain(); musicBus.gain.value = musicVol; musicBus.connect(c.destination); } return musicBus; },
    ambOut() { const c = ensure(); if (!c) return null; if (!ambBus) { ambBus = c.createGain(); ambBus.gain.value = ambVol; ambBus.connect(c.destination); } return ambBus; }, // 섬 소리 (core/ambience.js)
    setVolume(kind, v) { v = Math.max(0, Math.min(1, +v || 0)); if (kind === 'amb') { ambVol = v; if (ambBus) ambBus.gain.value = v; return; } if (kind === 'music') { musicVol = v; if (musicBus) musicBus.gain.value = v; } else { sfxVol = v; if (master) master.gain.value = v; } },
    getVolume(kind) { return kind === 'music' ? musicVol : kind === 'amb' ? ambVol : sfxVol; }, // 턴테이블 음악용 (systems/yard-deco.js)
    step() { tone(160 + Math.random() * 35, 0.045, 'triangle', 0.04, 95); },
    till() { tone(180, 0.09, 'square', 0.07, 85); },
    plant() { tone(440, 0.08, 'sine', 0.1, 660); },
    water() { tone(520, 0.12, 'sine', 0.09, 320); setTimeout(() => tone(680, 0.1, 'sine', 0.07, 420), 55); },
    harvest() { tone(523, 0.1, 'triangle', 0.12); setTimeout(() => tone(659, 0.1, 'triangle', 0.12), 75); setTimeout(() => tone(784, 0.16, 'triangle', 0.14), 150); },
    pickup() { tone(587, 0.07, 'sine', 0.11, 880); },
    drop() { tone(390, 0.09, 'triangle', 0.1, 210); },
    cast() { tone(360, 0.14, 'sine', 0.09, 190); },
    bite() { tone(880, 0.09, 'square', 0.11); setTimeout(() => tone(1174, 0.14, 'square', 0.11), 80); },
    catchFish() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'triangle', 0.12), i * 75)); },
    place() { tone(240, 0.09, 'triangle', 0.12, 140); },
    coin() { tone(987, 0.08, 'sine', 0.11); setTimeout(() => tone(1318, 0.14, 'sine', 0.11), 70); },
    ui() { tone(580, 0.05, 'sine', 0.07, 680); },
    shake() { for (let i = 0; i < 4; i++) setTimeout(() => tone(300 + Math.random() * 200, 0.05, 'triangle', 0.05, 180), i * 45); },
    rock() { tone(140, 0.09, 'square', 0.13, 70); setTimeout(() => tone(95, 0.08, 'square', 0.08), 40); },
    splash() { tone(900 + Math.random() * 200, 0.05, 'sine', 0.05, 420); },
    mail() { tone(660, 0.07, 'triangle', 0.09, 880); setTimeout(() => tone(990, 0.12, 'sine', 0.09), 90); },
    bell() { [1046, 1318, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sine', 0.09), i * 140)); },
    nibble() { tone(1250, 0.03, 'sine', 0.05, 950); },
    pluck() { tone(700, 0.05, 'sine', 0.08, 1100); },
    whoosh() { tone(420, 0.12, 'triangle', 0.05, 160); },
    bonk() { setTimeout(() => { tone(620, 0.07, 'square', 0.09, 300); tone(1240, 0.18, 'sine', 0.07, 700); setTimeout(() => tone(880, 0.12, 'sine', 0.06, 1320), 90); }, 160); }
  };
})();

