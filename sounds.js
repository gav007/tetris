const audioContext = new (window.AudioContext || window.webkitAudioContext)();
let bgm = { lead: null, bass: null, drums: null, nextBeat: 0, beat: 0, currentBPM: 150, targetBPM: 150, tempoRampInterval: null, lineClearBoost: 0, masterGain: null };

// --- SFX --- General sound playing function
function playSound(type) {
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    let freq = 0, duration = 0, wave = 'sine', volume = 0.5;

    switch (type) {
        case 'move':
            freq = 100; duration = 0.05; wave = 'square'; volume = 0.1;
            break;
        case 'rotate':
            freq = 150; duration = 0.05; wave = 'triangle'; volume = 0.1;
            break;
        case 'lineClear':
            freq = 440; duration = 0.2; wave = 'sine'; volume = 0.3;
            break;
        case 'gameOver':
            freq = 200; duration = 0.5; wave = 'sawtooth'; volume = 0.4;
            break;
        case 'drop':
            freq = 80; duration = 0.1; wave = 'square'; volume = 0.2;
            break;
    }

    // Duck BGM when SFX plays
    if (bgm.masterGain) {
        bgm.masterGain.gain.setValueAtTime(0.05, audioContext.currentTime);
        bgm.masterGain.gain.linearRampToValueAtTime(0.1, audioContext.currentTime + 0.120); // Duck for 120ms
    }

    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);
    gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
}

// --- BGM Notes and Frequencies ---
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
    { f: noteFrequencies._E5, d: 1.0 }, { f: noteFrequencies._B4, d: 0.5 }, { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._D5, d: 1.0 }, { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._B4, d: 0.5 }, { f: noteFrequencies._A4, d: 1.0 }, { f: noteFrequencies._A4, d: 0.5 }, { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._E5, d: 1.0 }, { f: noteFrequencies._D5, d: 0.5 }, { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._B4, d: 1.0 }, { f: noteFrequencies._B4, d: 0.5 }, { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._D5, d: 1.0 }, { f: noteFrequencies._E5, d: 1.0 }, { f: noteFrequencies._C5, d: 1.0 }, { f: noteFrequencies._A4, d: 1.0 }, { f: noteFrequencies._A4, d: 1.0 }, { f: noteFrequencies._R, d: 1.0 },
    { f: noteFrequencies._D5, d: 1.5 }, { f: noteFrequencies._F5, d: 0.5 }, { f: noteFrequencies._A5, d: 1.0 }, { f: noteFrequencies._G5, d: 0.5 }, { f: noteFrequencies._F5, d: 0.5 }, { f: noteFrequencies._E5, d: 1.5 }, { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._E5, d: 1.0 }, { f: noteFrequencies._D5, d: 0.5 }, { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._B4, d: 1.0 }, { f: noteFrequencies._B4, d: 0.5 }, { f: noteFrequencies._C5, d: 0.5 }, { f: noteFrequencies._D5, d: 1.0 }, { f: noteFrequencies._E5, d: 1.0 }, { f: noteFrequencies._C5, d: 1.0 }, { f: noteFrequencies._A4, d: 1.0 }, { f: noteFrequencies._A4, d: 1.0 }, { f: noteFrequencies._R, d: 1.0 },
    { f: noteFrequencies._E4, d: 2.0 }, { f: noteFrequencies._C4, d: 2.0 }, { f: noteFrequencies._D4, d: 2.0 }, { f: noteFrequencies._B3, d: 2.0 }, { f: noteFrequencies._C4, d: 2.0 }, { f: noteFrequencies._A3, d: 2.0 }, { f: noteFrequencies._GS3, d: 2.0 }, { f: noteFrequencies._B3, d: 2.0 }, { f: noteFrequencies._E4, d: 2.0 }, { f: noteFrequencies._C4, d: 2.0 }, { f: noteFrequencies._D4, d: 2.0 }, { f: noteFrequencies._B3, d: 2.0 }, { f: noteFrequencies._C4, d: 1.0 }, { f: noteFrequencies._E4, d: 1.0 }, { f: noteFrequencies._A4, d: 1.0 }, { f: noteFrequencies._A4, d: 1.0 }, { f: noteFrequencies._GS4, d: 3.0 }, { f: noteFrequencies._R, d: 1.0 }
];

const bassMelody = [
    { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._E3, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._E3, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._E3, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._E3, d: 0.5 },
    { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 },
    { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._GS2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._GS2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._GS2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._GS2, d: 0.5 },
    { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._B2, d: 0.5 }, { f: noteFrequencies._C3, d: 0.5 }, { f: noteFrequencies._E3, d: 0.5 },
    { f: noteFrequencies._D2, d: 0.5 }, { f: noteFrequencies._D3, d: 0.5 }, { f: noteFrequencies._D2, d: 0.5 }, { f: noteFrequencies._D3, d: 0.5 }, { f: noteFrequencies._D2, d: 0.5 }, { f: noteFrequencies._D3, d: 0.5 }, { f: noteFrequencies._D2, d: 0.5 }, { f: noteFrequencies._D3, d: 0.5 },
    { f: noteFrequencies._C2, d: 0.5 }, { f: noteFrequencies._C3, d: 0.5 }, { f: noteFrequencies._C2, d: 0.5 }, { f: noteFrequencies._C3, d: 0.5 }, { f: noteFrequencies._C2, d: 0.5 }, { f: noteFrequencies._C3, d: 0.5 }, { f: noteFrequencies._C2, d: 0.5 }, { f: noteFrequencies._C3, d: 0.5 },
    { f: noteFrequencies._B1, d: 0.5 }, { f: noteFrequencies._B2, d: 0.5 }, { f: noteFrequencies._B1, d: 0.5 }, { f: noteFrequencies._B2, d: 0.5 }, { f: noteFrequencies._B1, d: 0.5 }, { f: noteFrequencies._B2, d: 0.5 }, { f: noteFrequencies._B1, d: 0.5 }, { f: noteFrequencies._B2, d: 0.5 },
    { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._A2, d: 0.5 },
    { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 },
    { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 },
    { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 },
    { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 },
    { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 },
    { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 },
    { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._A1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 },
    { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }, { f: noteFrequencies._GS1, d: 0.5 }, { f: noteFrequencies._E2, d: 0.5 }
];

let bgm = { lead: null, bass: null, drums: null, nextBeat: 0, beat: 0, currentBPM: 150, targetBPM: 150, tempoRampInterval: null, lineClearBoost: 0, masterGain: null };

function playBgm() {
  if (!audioContext || (bgm.lead && !bgm.lead.paused)) return;
  const now = audioContext.currentTime;
  
  // Master Gain Node for BGM
  if (!bgm.masterGain) {
      bgm.masterGain = audioContext.createGain();
      bgm.masterGain.gain.value = 0.1; // Initial master volume
      bgm.masterGain.connect(audioContext.destination);
  }

  // Lead Oscillator
  if (!bgm.lead) {
    bgm.lead = audioContext.createOscillator();
    bgm.lead.type = 'square';
    const leadGain = audioContext.createGain();
    leadGain.gain.value = 0.15;
    bgm.lead.connect(leadGain).connect(bgm.masterGain);
    bgm.lead.start(now);
  }
  // Bass Oscillator
  if (!bgm.bass) {
    bgm.bass = audioContext.createOscillator();
    bgm.bass.type = 'sawtooth';
    const bassGain = audioContext.createGain();
    bassGain.gain.value = 0.2;
    bgm.bass.connect(bassGain).connect(bgm.masterGain);
    bgm.bass.start(now);
  }
  
  bgm.lead.paused = false;
  bgm.bass.paused = false;
  bgm.nextBeat = now;
  
  function schedule() {
    if (bgm.nextBeat > audioContext.currentTime + 1) return;
    
    const leadNote = leadMelody[bgm.beat % leadMelody.length];
    bgm.lead.frequency.setValueAtTime(leadNote.f, bgm.nextBeat);
    
    const bassNote = bassMelody[Math.floor(bgm.beat / 2) % bassMelody.length];
    bgm.bass.frequency.setValueAtTime(bassNote.f, bgm.nextBeat);
    
    // Drums
    const beatInBar = bgm.beat % 8; // Assuming 8 beats per bar for simplicity
    if (beatInBar === 0 || beatInBar === 4) { // Kick on 1 and 3
        const kick = audioContext.createOscillator();
        kick.type = 'triangle';
        const kickGain = audioContext.createGain();
        kickGain.gain.setValueAtTime(0.8, bgm.nextBeat);
        kickGain.gain.exponentialRampToValueAtTime(0.01, bgm.nextBeat + 0.05);
        kick.connect(kickGain).connect(bgm.masterGain);
        kick.frequency.setValueAtTime(60, bgm.nextBeat);
        kick.start(bgm.nextBeat);
        kick.stop(bgm.nextBeat + 0.05);
    }
    if (beatInBar === 2 || beatInBar === 6) { // Snare/Noise on 2 and 4
        const snare = audioContext.createOscillator();
        snare.type = 'square';
        const snareGain = audioContext.createGain();
        snareGain.gain.setValueAtTime(0.5, bgm.nextBeat);
        snareGain.gain.exponentialRampToValueAtTime(0.01, bgm.nextBeat + 0.05);
        snare.connect(snareGain).connect(bgm.masterGain);
        snare.frequency.setValueAtTime(200, bgm.nextBeat);
        snare.start(bgm.nextBeat);
        snare.stop(bgm.nextBeat + 0.05);
    }
    // Hi-hats on every 8th (double-time when level >= 5 - this needs level from script.js)
    // For now, just simple hi-hats
    const hiHat = audioContext.createOscillator();
    hiHat.type = 'square';
    const hiHatGain = audioContext.createGain();
    hiHatGain.gain.setValueAtTime(0.1, bgm.nextBeat);
    hiHatGain.gain.exponentialRampToValueAtTime(0.001, bgm.nextBeat + 0.02);
    hiHat.connect(hiHatGain).connect(bgm.masterGain);
    hiHat.frequency.setValueAtTime(8000, bgm.nextBeat);
    hiHat.start(bgm.nextBeat);
    hiHat.stop(bgm.nextBeat + 0.02);

    // Calculate next beat time based on current BPM
    const secondsPerBeat = 60 / bgm.currentBPM;
    bgm.nextBeat += secondsPerBeat * leadNote.d; // Use lead note duration for overall rhythm
    bgm.beat++;

    // Tempo ramping logic (simplified for now, will integrate with script.js level later)
    if (bgm.currentBPM < bgm.targetBPM) {
        bgm.currentBPM = Math.min(bgm.currentBPM + 0.1, bgm.targetBPM); // Smooth ramp
    }

    if (!bgm.lead.paused) {
      bgm.drums = setTimeout(schedule, (bgm.nextBeat - audioContext.currentTime - 0.1) * 1000);
    }
  }
  schedule();
}

function stopBgm() {
  if (bgm.lead) bgm.lead.paused = true;
  if (bgm.bass) bgm.bass.paused = true;
  if (bgm.drums) clearTimeout(bgm.drums);
  if (bgm.tempoRampInterval) clearInterval(bgm.tempoRampInterval);
  
  if (bgm.lead) bgm.lead.frequency.cancelScheduledValues(audioContext.currentTime);
  if (bgm.bass) bgm.bass.frequency.cancelScheduledValues(audioContext.currentTime);
  if (bgm.lead) bgm.lead.frequency.setValueAtTime(0, audioContext.currentTime);
  if (bgm.bass) bgm.bass.frequency.setValueAtTime(0, audioContext.currentTime);
}

// Function to update BPM from script.js
window.updateBPM = function(level, lineClearBoost = 0) {
    const baseBPM = 150; // Starting BPM
    const bpmPerLevel = 8; // +8 BPM per level
    bgm.targetBPM = baseBPM + (level - 1) * bpmPerLevel + lineClearBoost;
    bgm.targetBPM = Math.min(bgm.targetBPM, 200); // Cap at 200 BPM

    // Start smooth tempo ramp if not already ramping
    if (!bgm.tempoRampInterval) {
        bgm.tempoRampInterval = setInterval(() => {
            if (bgm.currentBPM < bgm.targetBPM) {
                bgm.currentBPM = Math.min(bgm.currentBPM + 1, bgm.targetBPM); // Ramp up by 1 BPM every interval
            } else if (bgm.currentBPM > bgm.targetBPM) {
                bgm.currentBPM = Math.max(bgm.currentBPM - 1, bgm.targetBPM); // Ramp down
            } else {
                clearInterval(bgm.tempoRampInterval);
                bgm.tempoRampInterval = null;
            }
        }, 100); // Update BPM every 100ms
    }
}

// Function to apply line clear boost (call from script.js)
window.applyLineClearBoost = function() {
    bgm.lineClearBoost = 20; // +20 BPM for line clear (example value)
    setTimeout(() => {
        bgm.lineClearBoost = 0; // Decay after 2 bars (adjust timing as needed)
    }, (60 / bgm.currentBPM) * 8 * 1000); // 2 bars duration
}
