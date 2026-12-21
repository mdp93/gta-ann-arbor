// Zero-dependency procedural WebAudio engine: vehicle RPM rumble, police sirens, crashes, and A2 Radio stations!

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// Classic public-domain University of Michigan fight songs.
// "The Victors" TRIO chorus (Louis Elbel, 1898) transcribed from the Bentley PDF (page 3) in Ab major.
// Format: [midiNote, durationInBeats] (0 = rest).
const VICTORS_MELODY = [
  // First half: Hail to the victors valiant! Hail to the conq'ring heroes!
  [72, 4],                    // Hail! (C5)
  [68, 2], [70, 2],           // to the (Ab4, Bb4)
  [72, 2], [75, 2],           // vic-tors (C5, Eb5)
  [73, 2], [72, 2],           // val-iant! (Db5, C5)
  [77, 4],                    // Hail! (F5)
  [75, 2], [73, 2],           // to the (Eb5, Db5)
  [72, 2], [70, 2],           // con-q'ring (C5, Bb4)
  [68, 2], [70, 2],           // he-roes! (Ab4, Bb4)
  // Hail! Hail! to Michigan, the leaders and best!
  [75, 4],                    // Hail! (Eb5)
  [77, 3], [75, 1],           // Hail! (F5 -> Eb5)
  [73, 2], [72, 2],           // to Mich- (Db5, C5)
  [70, 2], [68, 2],           // i-gan, (Bb4, Ab4)
  [65, 2], [70, 2],           // the lead- (F4, Bb4)
  [73, 2], [72, 2],           // ers and (Db5, C5)
  [75, 6], [0, 2],            // best! (Eb5)

  // Second half: Hail to the victors valiant! ... champions of the West!
  [72, 4],                    // Hail! (C5)
  [68, 2], [70, 2],           // to the (Ab4, Bb4)
  [72, 2], [75, 2],           // vic-tors (C5, Eb5)
  [73, 2], [72, 2],           // val-iant! (Db5, C5)
  [77, 4],                    // Hail! (F5)
  [75, 2], [73, 2],           // to the (Eb5, Db5)
  [72, 2], [70, 2],           // con-q'ring (C5, Bb4)
  [68, 2], [70, 2],           // he-roes! (Ab4, Bb4)
  [75, 4],                    // Hail! (Eb5)
  [77, 3], [75, 1],           // Hail! (F5 -> Eb5)
  [73, 2], [72, 2],           // to Mich- (Db5, C5)
  [70, 2], [68, 2],           // i-gan, (Bb4, Ab4)
  [65, 2], [70, 2],           // the cham- (F4, Bb4)
  [72, 2], [70, 2],           // pions of the (C5, Bb4)
  [68, 6], [0, 2],            // West! (Ab4)
];
const VICTORS_BASS_NOTES = [
  // Walking march bass in Ab major (2 beats per note)
  [56, 2], [51, 2], [56, 2], [51, 2],
  [56, 2], [51, 2], [56, 2], [51, 2],
  [56, 2], [51, 2], [56, 2], [51, 2],
  [56, 2], [51, 2], [56, 2], [51, 2],
  [58, 2], [53, 2], [58, 2], [53, 2],
  [51, 2], [56, 2], [51, 2], [56, 2],
  [53, 2], [58, 2], [51, 2], [56, 2],
  [51, 2], [51, 2], [51, 2], [0, 2],

  [56, 2], [51, 2], [56, 2], [51, 2],
  [56, 2], [51, 2], [56, 2], [51, 2],
  [56, 2], [51, 2], [56, 2], [51, 2],
  [56, 2], [51, 2], [56, 2], [51, 2],
  [58, 2], [53, 2], [58, 2], [53, 2],
  [51, 2], [56, 2], [51, 2], [56, 2],
  [53, 2], [51, 2], [56, 2], [51, 2],
  [56, 2], [51, 2], [56, 2], [0, 2],
];

// "Varsity" chorus (Earl V. Moore, 1911) in F major (8th-note grid, 0 = rest).
const VARSITY_LEAD = [
  65, 69, 72, 0, 72, 0, 74, 0,
  72, 0, 69, 0, 65, 0, 0, 0,
  67, 70, 74, 0, 74, 0, 76, 0,
  74, 0, 72, 0, 70, 0, 0, 0,
  77, 0, 76, 0, 74, 0, 72, 0,
  70, 0, 69, 0, 67, 0, 65, 0,
  67, 0, 69, 0, 70, 0, 72, 0,
  77, 0, 0, 0, 0, 0, 0, 0,
];
const VARSITY_BASS = [
  53, 0, 57, 0, 53, 0, 60, 0,
  53, 0, 57, 0, 53, 0, 48, 0,
  48, 0, 52, 0, 55, 0, 48, 0,
  55, 0, 52, 0, 48, 0, 52, 0,
  53, 0, 57, 0, 58, 0, 53, 0,
  48, 0, 55, 0, 48, 0, 53, 0,
  55, 0, 48, 0, 55, 0, 48, 0,
  53, 0, 48, 0, 53, 0, 0, 0,
];

function expandNotesToSteps(noteList) {
  const out = [];
  for (const [midi, beats] of noteList) {
    out.push({ midi, durBeats: beats });
    for (let i = 1; i < beats; i++) out.push(null);
  }
  return out;
}

const VICTORS_LEAD = expandNotesToSteps(VICTORS_MELODY);
const VICTORS_BASS = expandNotesToSteps(VICTORS_BASS_NOTES);

const RADIO_STATIONS = [
  {
    name: '8-BIT MAIZE & BLUE FM — THE VICTORS',
    tempo: 132,
    chiptune: true,
    noteTuples: true,
    lead: VICTORS_LEAD,
    bass: VICTORS_BASS,
    wave: 'square',
  },
  {
    name: 'VARSITY 8-BIT FM — MICHIGAN CLASSICS',
    tempo: 136,
    chiptune: true,
    lead: VARSITY_LEAD,
    bass: VARSITY_BASS,
    wave: 'square',
  },
  {
    name: 'WCBN 88.3 FM — STUDENT UNDERGROUND SYNTH',
    tempo: 122,
    scale: [220, 261.63, 293.66, 329.63, 392.0, 440],
    bass: [110, 110, 146.83, 130.81],
    wave: 'sawtooth',
  },
  {
    name: 'STATE ST 107.1 — MIDNIGHT OUTRUN',
    tempo: 136,
    scale: [261.63, 311.13, 349.23, 392.0, 466.16, 523.25],
    bass: [130.81, 155.56, 174.61, 196.0],
    wave: 'square',
  },
  {
    name: 'BIG HOUSE BRASS — GAME DAY HYPE',
    tempo: 148,
    scale: [293.66, 369.99, 440.0, 493.88, 587.33, 440.0], // Hail-inspired triumphant fanfare motif!
    bass: [146.83, 146.83, 220.0, 185.0],
    wave: 'triangle',
  },
  {
    name: 'RADIO OFF',
    off: true,
  },
];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.ready = false;

    this.engineOsc = null;
    this.engineGain = null;

    this.sirenOsc = null;
    this.sirenGain = null;
    this.sirenPhase = 0;
    this.sirenTarget = 0;

    this.stationIdx = 0;
    this.radioStep = 0;
    this.nextBeatTime = 0;
    this.inVehicle = false;
    this.lastScreech = 0;
  }

  init() {
    if (this.ready) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);

    // Continuous Engine Rumble Synth
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;
    const engineFilter = this.ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 260;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(engineFilter);
    engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineOsc.start();

    // Police Wail Siren Synth
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenOsc.frequency.value = 680;
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.master);
    this.sirenOsc.start();

    this.nextBeatTime = this.ctx.currentTime + 0.1;
    this.ready = true;
  }

  cycleRadioStation() {
    this.stationIdx = (this.stationIdx + 1) % RADIO_STATIONS.length;
    this.playClick();
    return RADIO_STATIONS[this.stationIdx].name;
  }

  get currentStationName() {
    return RADIO_STATIONS[this.stationIdx].name;
  }

  update(dt, inVehicle, speedRatio = 0, pitchMult = 1.0) {
    if (!this.ready) return;
    this.inVehicle = inVehicle;
    const now = this.ctx.currentTime;

    // Engine pitch & gain
    const targetEngineGain = inVehicle ? 0.16 + speedRatio * 0.12 : 0;
    this.engineGain.gain.setTargetAtTime(targetEngineGain, now, 0.06);
    if (inVehicle) {
      const freq = (46 + speedRatio * 105) * pitchMult;
      this.engineOsc.frequency.setTargetAtTime(freq, now, 0.05);
    }

    // Police siren wail
    this.sirenPhase += dt * 4.5;
    this.sirenGain.gain.setTargetAtTime(this.sirenTarget * 0.14, now, 0.1);
    if (this.sirenTarget > 0.01) {
      const sFreq = 690 + Math.sin(this.sirenPhase) * 230;
      this.sirenOsc.frequency.setTargetAtTime(sFreq, now, 0.04);
    }

    // Procedural Radio Sequencer while inside a vehicle!
    const station = RADIO_STATIONS[this.stationIdx];
    if (inVehicle && !station.off) {
      const stepDur = 60 / station.tempo / 2;
      if (now >= this.nextBeatTime) {
        this.nextBeatTime = Math.max(now + stepDur, this.nextBeatTime + stepDur);
        this.triggerRadioStep(station, this.radioStep++);
      }
    } else {
      this.nextBeatTime = now + 0.12;
    }
  }

  triggerRadioStep(station, step) {
    const now = this.ctx.currentTime;
    if (station.noteTuples) {
      const beatSec = 60 / station.tempo / 2;
      const idx = step % station.lead.length;
      const leadNote = station.lead[idx];
      const bassNote = station.bass[idx];
      if (leadNote && leadNote.midi > 0) {
        this.tone(hz(leadNote.midi), Math.max(0.14, leadNote.durBeats * beatSec * 0.92), 'square', 0.06, now);
      }
      if (bassNote && bassNote.midi > 0) {
        this.tone(hz(bassNote.midi), Math.max(0.14, bassNote.durBeats * beatSec * 0.85), 'triangle', 0.095, now);
      }
      if (step % 2 === 1) {
        this.noise(0.03, 0.022, 3200);
      }
      return;
    }
    if (station.chiptune) {
      const idx = step % station.lead.length;
      const leadMidi = station.lead[idx];
      const bassMidi = station.bass[idx];
      // Square wave 8-bit melody lead
      if (leadMidi > 0) {
        this.tone(hz(leadMidi), 0.16, 'square', 0.055, now);
      }
      // Triangle wave chiptune bassline
      if (bassMidi > 0) {
        this.tone(hz(bassMidi), 0.18, 'triangle', 0.095, now);
      }
      // Crisp 8-bit percussion tick on off-beats
      if (step % 2 === 1) {
        this.noise(0.03, 0.025, 3200);
      }
      return;
    }
    // Bassline on even steps
    if (step % 2 === 0) {
      const bFreq = station.bass[Math.floor(step / 4) % station.bass.length];
      this.tone(bFreq, 0.16, 'triangle', 0.09, now);
    }
    // Lead arpeggio / melody
    if (step % 3 !== 2) {
      const idx = (step * 7 + Math.floor(step / 8)) % station.scale.length;
      this.tone(station.scale[idx], 0.11, station.wave, 0.055, now);
    }
  }

  setSirenIntensity(val) {
    this.sirenTarget = Math.max(0, Math.min(1, val));
  }

  tone(freq, dur, type = 'sine', gainVal = 0.2, startTime = null) {
    if (!this.ready) return;
    const t0 = startTime ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gainVal, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, gainVal = 0.25, filterFreq = 900) {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  playCrash(intensity = 0.6) {
    this.noise(0.22, Math.min(0.45, 0.18 + intensity * 0.3), 480);
    this.tone(85, 0.16, 'sawtooth', 0.2 * intensity);
  }

  playExplosion() {
    this.noise(0.65, 0.55, 240);
    this.tone(55, 0.48, 'sawtooth', 0.35);
  }

  playScreech() {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    if (now - this.lastScreech < 0.14) return;
    this.lastScreech = now;
    this.noise(0.14, 0.12, 2100);
  }

  playDoor() {
    this.tone(150, 0.09, 'square', 0.18);
    this.noise(0.08, 0.15, 700);
  }

  playHorn(isPolice = false) {
    if (isPolice) {
      this.tone(880, 0.1, 'sawtooth', 0.22);
      setTimeout(() => this.tone(1180, 0.12, 'sawtooth', 0.22), 90);
    } else {
      this.tone(370, 0.22, 'sawtooth', 0.18);
      this.tone(466, 0.22, 'sawtooth', 0.16);
    }
  }

  playShot(explosive = false) {
    if (explosive) {
      this.noise(0.26, 0.32, 400);
      this.tone(120, 0.22, 'sawtooth', 0.26);
    } else {
      this.noise(0.07, 0.16, 1500);
      this.tone(290, 0.06, 'square', 0.14);
    }
  }

  playSwing() {
    this.noise(0.1, 0.14, 1100);
  }

  playJump() {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, t0);
    osc.frequency.exponentialRampToValueAtTime(420, t0 + 0.16);
    g.gain.setValueAtTime(0.16, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + 0.2);
  }

  playCash() {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime;
    this.tone(587.33, 0.1, 'triangle', 0.22, t0);
    this.tone(880.0, 0.2, 'triangle', 0.24, t0 + 0.08);
  }

  playClick() {
    this.tone(720, 0.04, 'sine', 0.12);
  }

  playWantedUp() {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime;
    this.tone(440, 0.11, 'sawtooth', 0.2, t0);
    this.tone(659.25, 0.18, 'sawtooth', 0.22, t0 + 0.11);
  }

  playMissionPassed() {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this.tone(n, 0.26, 'triangle', 0.25, t0 + idx * 0.13);
    });
  }

  playFail() {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime;
    this.tone(293.66, 0.22, 'sawtooth', 0.22, t0);
    this.tone(207.65, 0.4, 'sawtooth', 0.24, t0 + 0.2);
  }
}
