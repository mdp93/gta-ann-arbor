// Zero-dependency procedural WebAudio engine: vehicle RPM rumble, police sirens, crashes, and A2 Radio stations!

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// Classic public-domain University of Michigan fight songs.
// "The Victors" (Louis Elbel, 1898) — exact 189-note transcription from uploaded MIDI (F major, 186 BPM).
// Format: [startSec, durSec, midiNote, voice] (voice: 0 = square lead, 1 = triangle harmony/bass).
const VICTORS_LOOP_DUR = 37.11;
const VICTORS_MIDI_EVENTS = [
  [0.0, 0.323, 76, 0], [0.323, 0.484, 77, 0], [0.323, 0.484, 72, 1], [0.968, 0.323, 76, 0], [0.968, 0.323, 72, 1], [1.29, 0.323, 75, 0],
  [1.29, 0.323, 72, 1], [1.613, 0.323, 74, 0], [1.613, 0.323, 69, 1], [1.935, 0.323, 73, 0], [1.935, 0.323, 69, 1], [2.258, 0.323, 72, 0],
  [2.258, 0.323, 69, 1], [2.581, 0.242, 65, 0], [2.581, 0.242, 60, 1], [2.823, 0.081, 67, 0], [2.823, 0.081, 60, 1], [2.903, 0.484, 69, 0],
  [2.903, 0.484, 65, 1], [3.548, 0.323, 72, 0], [3.548, 0.323, 69, 1], [3.871, 0.323, 74, 0], [3.871, 0.323, 70, 1], [4.194, 0.645, 69, 0],
  [4.194, 0.645, 65, 1], [5.484, 0.484, 77, 0], [5.484, 0.484, 72, 1], [6.129, 0.323, 76, 0], [6.129, 0.323, 72, 1], [6.452, 0.323, 75, 0],
  [6.452, 0.323, 72, 1], [6.774, 0.323, 74, 0], [6.774, 0.323, 69, 1], [7.097, 0.323, 73, 0], [7.097, 0.323, 69, 1], [7.419, 0.323, 72, 0],
  [7.419, 0.323, 69, 1], [7.742, 0.242, 65, 0], [7.742, 0.242, 60, 1], [7.984, 0.081, 67, 0], [7.984, 0.081, 60, 1], [8.064, 0.484, 69, 0],
  [8.064, 0.484, 65, 1], [8.71, 0.323, 72, 0], [8.71, 0.323, 69, 1], [9.032, 0.323, 74, 0], [9.032, 0.323, 70, 1], [9.355, 0.645, 69, 0],
  [9.355, 0.645, 65, 1], [10.645, 0.484, 81, 0], [10.645, 0.484, 76, 1], [11.29, 0.323, 80, 0], [11.29, 0.323, 76, 1], [11.613, 0.323, 79, 0],
  [11.613, 0.323, 76, 1], [11.935, 0.323, 77, 0], [11.935, 0.323, 74, 1], [12.258, 0.323, 76, 0], [12.258, 0.323, 73, 1], [12.581, 0.323, 74, 0],
  [12.581, 0.323, 69, 1], [12.903, 0.242, 72, 0], [12.903, 0.242, 72, 1], [13.145, 0.081, 74, 0], [13.226, 0.161, 72, 0], [13.226, 0.161, 64, 1],
  [13.387, 0.081, 72, 0], [13.387, 0.081, 64, 1], [13.468, 0.081, 74, 0], [13.468, 0.081, 64, 1], [13.548, 0.161, 72, 0], [13.548, 0.161, 64, 1],
  [13.71, 0.081, 72, 0], [13.71, 0.081, 64, 1], [13.79, 0.081, 74, 0], [13.79, 0.081, 64, 1], [13.871, 0.323, 72, 0], [13.871, 0.323, 64, 1],
  [14.194, 0.242, 81, 0], [14.194, 0.242, 76, 1], [14.435, 0.081, 79, 0], [14.435, 0.081, 76, 1], [14.516, 0.645, 77, 0], [14.516, 0.645, 72, 1],
  [15.806, 0.484, 69, 0], [15.806, 0.484, 65, 1], [16.452, 0.323, 65, 0], [16.452, 0.323, 60, 1], [16.774, 0.323, 67, 0], [16.774, 0.323, 64, 1],
  [17.097, 0.323, 69, 0], [17.097, 0.323, 65, 1], [17.419, 0.323, 65, 0], [17.419, 0.323, 60, 1], [17.742, 0.323, 67, 0], [17.742, 0.323, 64, 1],
  [18.064, 0.323, 69, 0], [18.064, 0.323, 65, 1], [18.387, 0.484, 70, 0], [18.387, 0.484, 67, 1], [19.032, 0.323, 67, 0], [19.032, 0.323, 64, 1],
  [19.355, 0.323, 69, 0], [19.355, 0.323, 65, 1], [19.677, 0.323, 70, 0], [19.677, 0.323, 67, 1], [20.0, 0.323, 67, 0], [20.0, 0.323, 64, 1],
  [20.323, 0.323, 69, 0], [20.323, 0.323, 65, 1], [20.645, 0.323, 70, 0], [20.645, 0.323, 67, 1], [20.968, 0.484, 72, 0], [20.968, 0.484, 69, 1],
  [21.613, 0.484, 74, 0], [21.613, 0.484, 72, 1], [22.097, 0.161, 69, 0], [22.097, 0.161, 66, 1], [22.258, 0.323, 69, 0], [22.258, 0.323, 65, 1],
  [22.581, 0.323, 70, 0], [22.581, 0.323, 67, 1], [22.903, 0.323, 65, 0], [22.903, 0.323, 62, 1], [23.226, 0.323, 67, 0], [23.226, 0.323, 62, 1],
  [23.548, 0.484, 69, 0], [23.548, 0.484, 65, 1], [24.193, 0.323, 67, 0], [24.193, 0.323, 64, 1], [24.516, 0.323, 65, 0], [24.516, 0.323, 60, 1],
  [24.839, 0.968, 72, 0], [24.839, 0.968, 70, 1], [24.839, 0.968, 67, 1], [26.129, 0.484, 69, 0], [26.129, 0.484, 65, 1], [26.774, 0.323, 65, 0],
  [26.774, 0.323, 60, 1], [27.097, 0.323, 67, 0], [27.097, 0.323, 64, 1], [27.419, 0.323, 69, 0], [27.419, 0.323, 65, 1], [27.742, 0.323, 65, 0],
  [27.742, 0.323, 60, 1], [28.064, 0.323, 67, 0], [28.064, 0.323, 64, 1], [28.387, 0.323, 69, 0], [28.387, 0.323, 65, 1], [28.71, 0.484, 70, 0],
  [28.71, 0.484, 67, 1], [29.355, 0.323, 67, 0], [29.355, 0.323, 64, 1], [29.677, 0.323, 69, 0], [29.677, 0.323, 65, 1], [30.0, 0.323, 70, 0],
  [30.0, 0.323, 67, 1], [30.323, 0.323, 67, 0], [30.323, 0.323, 64, 1], [30.645, 0.323, 69, 0], [30.645, 0.323, 65, 1], [30.968, 0.323, 70, 0],
  [30.968, 0.323, 67, 1], [31.29, 0.484, 72, 0], [31.29, 0.484, 69, 1], [31.935, 0.484, 74, 0], [31.935, 0.484, 72, 1], [32.419, 0.161, 69, 0],
  [32.419, 0.161, 62, 1], [32.581, 0.323, 69, 0], [32.581, 0.323, 65, 1], [32.903, 0.323, 70, 0], [32.903, 0.323, 67, 1], [33.226, 0.323, 65, 0],
  [33.226, 0.323, 62, 1], [33.548, 0.323, 67, 0], [33.548, 0.323, 65, 1], [33.871, 0.323, 69, 0], [33.871, 0.323, 65, 1], [34.193, 0.323, 72, 0],
  [34.193, 0.323, 69, 1], [34.516, 0.484, 69, 0], [34.516, 0.484, 65, 1], [35.0, 0.161, 67, 0], [35.0, 0.161, 64, 1], [35.161, 0.968, 65, 0],
  [35.161, 0.968, 60, 1], [36.452, 0.161, 77, 0], [36.452, 0.161, 65, 1]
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

const RADIO_STATIONS = [
  {
    name: '8-BIT MAIZE & BLUE FM — THE VICTORS',
    midiEvents: VICTORS_MIDI_EVENTS,
    loopDur: VICTORS_LOOP_DUR,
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

    this.propOsc1 = null;
    this.propOsc2 = null;
    this.propLfo = null;
    this.propLfoGain = null;
    this.propFilter = null;
    this.propGain = null;

    this.sirenOsc = null;
    this.sirenGain = null;
    this.sirenPhase = 0;
    this.sirenTarget = 0;

    this.stationIdx = 0;
    this.radioStep = 0;
    this.nextBeatTime = 0;
    this.midiTime = 0;
    this.midiCursor = 0;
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

    // Continuous Aircraft Piston-Propeller Drone & Blade-Chop Synth
    this.propOsc1 = this.ctx.createOscillator();
    this.propOsc1.type = 'sawtooth';
    this.propOsc1.frequency.value = 60;

    this.propOsc2 = this.ctx.createOscillator();
    this.propOsc2.type = 'triangle';
    this.propOsc2.frequency.value = 119;

    this.propFilter = this.ctx.createBiquadFilter();
    this.propFilter.type = 'lowpass';
    this.propFilter.frequency.value = 240;
    this.propFilter.Q.value = 2.2;

    this.propLfo = this.ctx.createOscillator();
    this.propLfo.type = 'sine';
    this.propLfo.frequency.value = 16;
    this.propLfoGain = this.ctx.createGain();
    this.propLfoGain.gain.value = 75;
    this.propLfo.connect(this.propLfoGain);
    this.propLfoGain.connect(this.propFilter.frequency);

    this.propGain = this.ctx.createGain();
    this.propGain.gain.value = 0;

    this.propOsc1.connect(this.propFilter);
    this.propOsc2.connect(this.propFilter);
    this.propFilter.connect(this.propGain);
    this.propGain.connect(this.master);

    this.propOsc1.start();
    this.propOsc2.start();
    this.propLfo.start();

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
    this.midiTime = 0;
    this.midiCursor = 0;
    this.playClick();
    return RADIO_STATIONS[this.stationIdx].name;
  }

  get currentStationName() {
    return RADIO_STATIONS[this.stationIdx].name;
  }

  getCurrentStationInfo() {
    const station = RADIO_STATIONS[this.stationIdx];
    const parts = station.name.split(' — ');
    return {
      name: station.name,
      title: parts[0] || station.name,
      subtitle: parts[1] || (station.off ? 'SILENCE' : 'ANN ARBOR FM'),
      off: Boolean(station.off),
      index: this.stationIdx,
      total: RADIO_STATIONS.length,
    };
  }

  update(dt, inVehicle, speedRatio = 0, pitchMult = 1.0, aircraftState = null) {
    if (!this.ready) return;
    const inAircraft = Boolean(aircraftState && aircraftState.active);
    this.inVehicle = inVehicle || inAircraft;
    const now = this.ctx.currentTime;

    // Ground car engine pitch & gain (muted while piloting aircraft)
    const targetCarGain = (inVehicle && !inAircraft) ? 0.16 + speedRatio * 0.12 : 0;
    this.engineGain.gain.setTargetAtTime(targetCarGain, now, 0.06);
    if (inVehicle && !inAircraft) {
      const freq = (46 + speedRatio * 105) * pitchMult;
      this.engineOsc.frequency.setTargetAtTime(freq, now, 0.05);
    }

    // Procedural Propeller Engine Drone (scales smoothly with throttle & airspeed)
    if (this.propGain) {
      if (inAircraft) {
        const thr = Math.max(0, Math.min(1.1, aircraftState.throttle || 0));
        const air = Math.max(0, Math.min(1.2, aircraftState.airspeedRatio || 0));
        const targetPropGain = 0.13 + thr * 0.13 + air * 0.05;
        const baseFreq = 56 + thr * 62 + air * 26;
        const chopFreq = 13 + thr * 24 + air * 9;
        const cutoff = 215 + thr * 360 + air * 130;

        this.propGain.gain.setTargetAtTime(targetPropGain, now, 0.07);
        this.propOsc1.frequency.setTargetAtTime(baseFreq, now, 0.06);
        this.propOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.06);
        this.propLfo.frequency.setTargetAtTime(chopFreq, now, 0.06);
        this.propLfoGain.gain.setTargetAtTime(55 + thr * 65, now, 0.07);
        this.propFilter.frequency.setTargetAtTime(cutoff, now, 0.07);
      } else {
        this.propGain.gain.setTargetAtTime(0, now, 0.07);
      }
    }

    // Police siren wail
    this.sirenPhase += dt * 4.5;
    this.sirenGain.gain.setTargetAtTime(this.sirenTarget * 0.14, now, 0.1);
    if (this.sirenTarget > 0.01) {
      const sFreq = 690 + Math.sin(this.sirenPhase) * 230;
      this.sirenOsc.frequency.setTargetAtTime(sFreq, now, 0.04);
    }

    // Procedural Radio Sequencer while inside a vehicle or aircraft cockpit!
    const station = RADIO_STATIONS[this.stationIdx];
    if (this.inVehicle && !station.off) {
      if (station.midiEvents) {
        const events = station.midiEvents;
        this.midiTime += dt;
        if (this.midiTime >= station.loopDur) {
          this.midiTime %= station.loopDur;
          this.midiCursor = 0;
        }
        while (this.midiCursor < events.length && events[this.midiCursor][0] <= this.midiTime) {
          const [, durSec, midi, voice] = events[this.midiCursor++];
          if (voice === 0) {
            this.tone(hz(midi), durSec * 0.94, 'square', 0.06, now);
          } else {
            this.tone(hz(midi), durSec * 0.9, 'triangle', 0.08, now);
          }
        }
      } else {
        const stepDur = 60 / station.tempo / 2;
        if (now >= this.nextBeatTime) {
          this.nextBeatTime = Math.max(now + stepDur, this.nextBeatTime + stepDur);
          this.triggerRadioStep(station, this.radioStep++);
        }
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

  playSignClang(intensity = 0.6) {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime;
    const vol = Math.min(0.32, 0.12 + intensity * 0.18);
    // Hollow metallic post clang with resonant ring overtones
    this.tone(420, 0.16, 'triangle', vol * 0.9, t0);
    this.tone(980, 0.22, 'sine', vol * 0.55, t0);
    this.tone(1520, 0.14, 'sine', vol * 0.3, t0 + 0.01);
    this.noise(0.08, vol * 0.65, 1850);
  }

  playCurbThump(intensity = 0.5) {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime;
    const vol = Math.min(0.26, 0.09 + intensity * 0.14);
    // Short low rubbery suspension thump
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, t0);
    osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.085);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.095);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + 0.11);
    this.noise(0.055, vol * 0.35, 340);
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

  playHustlePickup() {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime;
    this.tone(440.0, 0.08, 'triangle', 0.18, t0);
    this.tone(659.25, 0.14, 'triangle', 0.2, t0 + 0.07);
  }

  playHustleDropoff() {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime;
    this.tone(523.25, 0.09, 'triangle', 0.2, t0);
    this.tone(659.25, 0.09, 'triangle', 0.2, t0 + 0.08);
    this.tone(783.99, 0.22, 'triangle', 0.22, t0 + 0.16);
  }

  playHustleStreak() {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime;
    this.tone(587.33, 0.08, 'sine', 0.18, t0);
    this.tone(783.99, 0.08, 'sine', 0.18, t0 + 0.07);
    this.tone(1046.5, 0.24, 'sine', 0.22, t0 + 0.14);
  }
}
