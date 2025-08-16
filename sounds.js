// Audio context
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

// Single BGM state object (no duplicates)
let bgm = {
  lead: null,    // Oscillator
  bass: null,    // Oscillator
  timer: null,   // setTimeout id for scheduler
  nextBeat: 0,   // seconds
  beat: 0,
  currentBPM: 150,
  targetBPM: 150,
  tempoRampInterval: null,
  masterGain: null
};

// ---------- SFX ----------
function playSound(type) {
  if (!audioContext) return;

  const o = audioContext.createOscillator();
  const g = audioContext.createGain();
  o.connect(g).connect(audioContext.destination);

  let freq=0, dur=0, wave='sine', vol=0.5;
  switch (type) {
    case 'move':   freq=100; dur=0.05; wave='square';   vol=0.10; break;
    case 'rotate': freq=150; dur=0.05; wave='triangle'; vol=0.10; break;
    case 'lineClear': freq=440; dur=0.20; wave='sine';  vol=0.30; break;
    case 'gameOver':  freq=200; dur=0.50; wave='sawtooth'; vol=0.40; break;
    case 'drop':   freq= 80; dur=0.10; wave='square';   vol=0.20; break;
  }

  if (bgm.masterGain) {  // duck bgm briefly
    const t = audioContext.currentTime;
    bgm.masterGain.gain.setValueAtTime(bgm.masterGain.gain.value, t);
    bgm.masterGain.gain.linearRampToValueAtTime(0.05, t + 0.01);
    bgm.masterGain.gain.linearRampToValueAtTime(0.10, t + 0.13);
  }

  o.type = wave;
  o.frequency.setValueAtTime(freq, audioContext.currentTime);
  g.gain.setValueAtTime(vol, audioContext.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + dur);
  o.start();
  o.stop(audioContext.currentTime + dur);
}

// ---------- Melody (Korobeiniki) ----------
const noteFrequencies = {
  _C0: 16.35, _CS0: 17.32, _D0: 18.35, _DS0: 19.45, _E0: 20.60, _F0: 21.83, _FS0: 23.12, _G0: 24.50, _GS0: 25.96, _A0: 27.50, _AS0: 29.14, _B0: 30.87,
  _C1: 32.70, _CS1: 34.65, _D1: 36.71, _DS1: 38.89, _E1: 41.20, _F1: 43.65, _FS1: 46.25, _G1: 49.00, _GS1: 51.91, _A1: 55.00, _AS1: 58.27, _B1: 61.74,
  _C2: 65.41, _CS2: 69.30, _D2: 73.42, _DS2: 77.78, _E2: 82.41, _F2: 87.31, _FS2: 92.50, _G2: 98.00, _GS2: 103.83, _A2: 110.00, _AS2: 116.54, _B2: 123.47,
  _C3: 130.81, _CS3: 138.59, _D3: 146.83, _DS3: 155.56, _E3: 164.81, _F3: 174.61, _FS3: 185.00, _G3: 196.00, _GS3: 207.65, _A3: 220.00, _AS3: 233.08, _B3: 246.94,
  _C4: 261.63, _CS4: 277.18, _D4: 293.66, _DS4: 311.13, _E4: 329.63, _F4: 349.23, _FS4: 369.99, _G4: 392.00, _GS4: 415.30, _A4: 440.00, _AS4: 466.16, _B4: 493.88,
  _C5: 523.25, _CS5: 554.37, _D5: 587.33, _DS5: 622.25, _E5: 659.25, _F5: 698.46, _FS5: 739.99, _G5: 783.99, _GS5: 830.61, _A5: 880.00, _AS5: 932.33, _B5: 987.77,
  _C6: 1046.50, _CS6: 1108.73, _D6: 1174.66, _DS6: 1244.51, _E6: 1318.51, _F6: 1396.91, _FS6: 1479.98, _G6: 1567.98, _GS6: 1661.22, _A6: 1760.00, _AS6: 1864.66, _B6: 1975.53,
  _C7: 2093.00, _CS7: 2217.46, _D7: 2349.32, _DS7: 2489.02, _E7: 2637.02, _F7: 2793.83, _FS7: 2959.96, _G7: 3135.96, _GS7: 3322.44, _A7: 3520.00, _AS7: 3729.31, _B7: 3951.07,
  _C8: 4186.01, _CS8: 4434.92, _D8: 4698.63, _DS8: 4978.03, _E8: 5274.04, _F8: 5587.65, _FS8: 5919.91, _G8: 6271.93, _GS8: 6644.88, _A8: 7040.00, _AS8: 7458.62, _B8: 7902.13,
  _R: 0
};

const leadMelody = [
  { f: noteFrequencies._E5, d: 1.0 }, { f: noteFrequencies._B4, d: 0.5 }, { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._D5, d: 1.0 },
  { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._B4, d: 0.5 }, { f: noteFrequencies._A4, d: 1.0 }, { f: noteFrequencies._A4, d: 0.5 },
  { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._E5, d: 1.0 }, { f: noteFrequencies._D5, d: 0.5 }, { f: noteFrequencies._C5, d: 0.5 },
  { f: noteFrequencies._B4, d: 1.0 }, { f: noteFrequencies._B4, d: 0.5 }, { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._D5, d: 1.0 },
  { f: noteFrequencies._E5, d: 1.0 }, { f: noteFrequencies._C5, d: 1.0 }, { f: noteFrequencies._A4, d: 1.0 }, { f: noteFrequencies._A4, d: 1.0 }, { f: noteFrequencies._R, d: 1.0 },
  { f: noteFrequencies._D5, d: 1.5 }, { f: noteFrequencies._F5, d: 0.5 }, { f: noteFrequencies._A5, d: 1.0 }, { f: noteFrequencies._G5, d: 0.5 },
  { f: noteFrequencies._F5, d: 0.5 }, { f: noteFrequencies._E5, d: 1.5 }, { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._E5, d: 1.0 },
  { f: noteFrequencies._D5, d: 0.5 }, { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._B4, d: 1.0 }, { f: noteFrequencies._B4, d: 0.5 },
  { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._D5, d: 1.0 }, { f: noteFrequencies._E5, d: 1.0 }, { f: noteFrequencies._C5, d: 1.0 },
  { f: noteFrequencies._A4, d: 1.0 }, { f: noteFrequencies._A4, d: 1.0 }, { f: noteFrequencies._R, d: 1.0 },
  { f: noteFrequencies._E4, d: 2.0 }, { f: noteFrequencies._C4, d: 2.0 }, { f: noteFrequencies._D4, d: 2.0 }, { f: noteFrequencies._B3, d: 2.0 },
  { f: noteFrequencies._C4, d: 2.0 }, { f: noteFrequencies._A3, d: 2.0 }, { f: noteFrequencies._GS3, d: 2.0 }, { f: noteFrequencies._B3, d: 2.0 },
  { f: noteFrequencies._E4, d: 2.0 }, { f: noteFrequencies._C4, d: 2.0 }, { f: noteFrequencies._D4, d: 2.0 }, { f: noteFrequencies._B3, d: 2.0 },
  { f: noteFrequencies._C4, d: 1.0 }, { f: noteFrequencies._E4, d: 1.0 }, { f: noteFrequencies._A4, d: 1.0 }, { f: noteFrequencies._A4, d: 1.0 },
  { f: noteFrequencies._GS4, d: 3.0 }, { f: noteFrequencies._R, d: 1.0 }
];

const bassMelody = [
  { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._E3, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._E3, d: 0.5 },
  { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._E3, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._E3, d: 0.5 },
  { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 },
  { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 },
  { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._GS2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._GS2, d: 0.5 },
  { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._GS2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._GS2, d: 0.5 },
  { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 },
  { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._B2, d: 0.5 }, { f: noteFrequencies._C3, d: 0.5 }, { f: noteFrequencies._E3, d: 0.5 },
  { f: noteFrequencies._D2, d: 0.5 }, { f: noteFrequencies._D3, d: 0.5 }, { f: noteFrequencies._D2, d: 0.5 }, { f: noteFrequencies._D3, d: 0.5 },
  { f: noteFrequencies._D2, d: 0.5 }, { f: noteFrequencies._D3, d: 0.5 }, { f: noteFrequencies._D2, d: 0.5 }, { f: noteFrequencies._D3, d: 0.5 },
  { f: noteFrequencies._C2, d: 0.5 }, { f: noteFrequencies._C3, d: 0.5 }, { f: noteFrequencies._C2, d: 0.5 }, { f: noteFrequencies._C3, d: 0.5 },
  { f: noteFrequencies._C2, d: 0.5 }, { f: noteFrequencies._C3, d: 0.5 }, { f: noteFrequencies._C2, d: 0.5 }, { f: noteFrequencies._C3, d: 0.5 }
];

// ---------- BGM engine ----------
function playBgm() {
  if (!audioContext) return;

  audioContext.resume?.();

  // master
  if (!bgm.masterGain) {
    bgm.masterGain = audioContext.createGain();
    bgm.masterGain.gain.value = 0.10;
    bgm.masterGain.connect(audioContext.destination);
  } else {
    const t = audioContext.currentTime;
    bgm.masterGain.gain.cancelScheduledValues(t);
    bgm.masterGain.gain.linearRampToValueAtTime(0.10, t + 0.05);
  }

  const now = audioContext.currentTime;

  // oscillators (long-lived)
  if (!bgm.lead) {
    bgm.lead = audioContext.createOscillator();
    bgm.lead.type = 'square';
    const g = audioContext.createGain(); g.gain.value = 0.15;
    bgm.lead.connect(g).connect(bgm.masterGain); bgm.lead.start(now);
  }
  if (!bgm.bass) {
    bgm.bass = audioContext.createOscillator();
    bgm.bass.type = 'sawtooth';
    const g = audioContext.createGain(); g.gain.value = 0.20;
    bgm.bass.connect(g).connect(bgm.masterGain); bgm.bass.start(now);
  }

  // reset schedule
  if (bgm.timer) { clearTimeout(bgm.timer); bgm.timer = null; }
  bgm.beat = 0; bgm.nextBeat = now;

  function schedule() {
    // schedule current beat
    const leadNote = leadMelody[bgm.beat % leadMelody.length];
    const bassNote = bassMelody[Math.floor(bgm.beat/2) % bassMelody.length];
    bgm.lead.frequency.setValueAtTime(leadNote.f || 440, bgm.nextBeat);
    bgm.bass.frequency.setValueAtTime(bassNote.f || 110, bgm.nextBeat);

    // simple drums
    const beatInBar = bgm.beat % 8;
    const t = bgm.nextBeat;

    if (beatInBar === 0 || beatInBar === 4) { // kick
      const k = audioContext.createOscillator(); k.type='triangle';
      const g = audioContext.createGain(); g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.01, t+0.05);
      k.connect(g).connect(bgm.masterGain); k.frequency.setValueAtTime(60, t); k.start(t); k.stop(t+0.05);
    }
    if (beatInBar === 2 || beatInBar === 6) { // snare
      const s = audioContext.createOscillator(); s.type='square';
      const g = audioContext.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.01, t+0.05);
      s.connect(g).connect(bgm.masterGain); s.frequency.setValueAtTime(200, t); s.start(t); s.stop(t+0.05);
    }
    // hat
    const h = audioContext.createOscillator(); h.type='square';
    const hg = audioContext.createGain(); hg.gain.setValueAtTime(0.10, t); hg.gain.exponentialRampToValueAtTime(0.001, t+0.02);
    h.connect(hg).connect(bgm.masterGain); h.frequency.setValueAtTime(8000, t); h.start(t); h.stop(t+0.02);

    // advance beat
    const spb = 60 / bgm.currentBPM;                // seconds per beat
    bgm.nextBeat += spb * (leadNote.d || 1);        // use lead duration
    bgm.beat++;

    // gentle glide to target BPM
    if (bgm.currentBPM < bgm.targetBPM) bgm.currentBPM = Math.min(bgm.currentBPM + 0.5, bgm.targetBPM);
    else if (bgm.currentBPM > bgm.targetBPM) bgm.currentBPM = Math.max(bgm.currentBPM - 0.5, bgm.targetBPM);

    // schedule next
    const delayMs = Math.max(0, (bgm.nextBeat - audioContext.currentTime - 0.02) * 1000);
    bgm.timer = setTimeout(schedule, delayMs);
  }

  schedule();
}

function stopBgm() {
  if (bgm.timer) { clearTimeout(bgm.timer); bgm.timer = null; }
  const t = audioContext.currentTime;
  if (bgm.masterGain) {
    bgm.masterGain.gain.cancelScheduledValues(t);
    bgm.masterGain.gain.linearRampToValueAtTime(0.0001, t + 0.05);
  }
}

// Level-based tempo
window.updateBPM = function(level, boost = 0) {
  const base = 150, perLevel = 8;
  bgm.targetBPM = Math.min(220, base + (level-1)*perLevel + boost);
};

// Line-clear temporary boost (independent of level)
window.applyLineClearBoost = function() {
  const prev = bgm.targetBPM;
  bgm.targetBPM = Math.min(prev + 20, 220);
  const twoBarsMs = (60 / Math.max(60, bgm.currentBPM)) * 8 * 1000;
  setTimeout(() => { bgm.targetBPM = prev; }, twoBarsMs);
};
