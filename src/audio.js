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

const RADIO_LOOKAHEAD_SEC = 0.24;
const RADIO_SCHEDULER_MS = 45;

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.muted = false;
    this.radioGain = null;
    this.ambientGain = null;
    this._noiseBuffer = null;
    this._photoPaused = false;

    this.engineOsc = null;
    this.engineGain = null;

    this.propOsc1 = null;
    this.propOsc2 = null;
    this.propLfo = null;
    this.propLfoGain = null;
    this.propFilter = null;
    this.propGain = null;

    this.jetpackNoiseSrc = null;
    this.jetpackFilter = null;
    this.jetpackGain = null;
    this.jetpackOsc = null;
    this.jetpackToneFilter = null;
    this.jetpackToneGain = null;

    this.riverNoiseSrc = null;
    this.riverFilter = null;
    this.riverGain = null;
    this.riverPhase = 0;

    this.stadiumNoiseSrc = null;
    this.stadiumFilter = null;
    this.stadiumGain = null;
    this.crowdPhase = 0;

    this.carillonTimer = 2.0;
    this.carillonPhraseIdx = 0;

    this.sirenOsc = null;
    this.sirenGain = null;
    this.sirenPhase = 0;
    this.sirenTarget = 0;

    this.stationIdx = 0;
    this.radioStep = 0;
    this.nextBeatTime = 0;
    this.midiBaseTime = 0;
    this.midiOffsetSec = 0;
    this.midiCursor = 0;
    this.inVehicle = false;
    this.lastScreech = 0;
    this.lastTrunkThud = 0;
    this.lastPropKnock = 0;
    this.lastPotholeThud = 0;
    this.lastWaterSplash = 0;
    this.lastSwimStroke = 0;

    // Dedicated lookahead timer decoupled from requestAnimationFrame
    this._radioTimerId = null;
    this._radioRunning = false;
    this._activeRadioNodes = new Set();
  }

  init() {
    if (this.ready) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this._syncRadioScheduler();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.35;
    this.master.connect(this.ctx.destination);

    // Dedicated Radio Bus so station switches / OFF / mute cut lookahead notes cleanly
    this.radioGain = this.ctx.createGain();
    this.radioGain.gain.value = 1.0;
    this.radioGain.connect(this.master);

    // Dedicated Ambient Soundscape Bus (Burton Carillon, Huron River, Big House Crowd)
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 1.0;
    this.ambientGain.connect(this.master);

    // Pre-generate one shared 1.0s white-noise buffer (zero per-beat buffer allocations!)
    const noiseLen = Math.max(1, Math.floor(this.ctx.sampleRate * 1.0));
    this._noiseBuffer = this.ctx.createBuffer(1, noiseLen, this.ctx.sampleRate);
    const nData = this._noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) nData[i] = Math.random() * 2 - 1;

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

    // Continuous Jetpack Thruster Whoosh & Turbine Loop
    this.jetpackNoiseSrc = this.ctx.createBufferSource();
    this.jetpackNoiseSrc.buffer = this._noiseBuffer;
    this.jetpackNoiseSrc.loop = true;
    this.jetpackFilter = this.ctx.createBiquadFilter();
    this.jetpackFilter.type = 'bandpass';
    this.jetpackFilter.frequency.value = 420;
    this.jetpackFilter.Q.value = 1.35;
    this.jetpackGain = this.ctx.createGain();
    this.jetpackGain.gain.value = 0;
    this.jetpackNoiseSrc.connect(this.jetpackFilter);
    this.jetpackFilter.connect(this.jetpackGain);
    this.jetpackGain.connect(this.master);
    this.jetpackNoiseSrc.start();

    this.jetpackOsc = this.ctx.createOscillator();
    this.jetpackOsc.type = 'sawtooth';
    this.jetpackOsc.frequency.value = 92;
    this.jetpackToneFilter = this.ctx.createBiquadFilter();
    this.jetpackToneFilter.type = 'lowpass';
    this.jetpackToneFilter.frequency.value = 340;
    this.jetpackToneGain = this.ctx.createGain();
    this.jetpackToneGain.gain.value = 0;
    this.jetpackOsc.connect(this.jetpackToneFilter);
    this.jetpackToneFilter.connect(this.jetpackToneGain);
    this.jetpackToneGain.connect(this.master);
    this.jetpackOsc.start();

    // Continuous Huron River Current & Gentle Rapids Ambient Loop
    this.riverNoiseSrc = this.ctx.createBufferSource();
    this.riverNoiseSrc.buffer = this._noiseBuffer;
    this.riverNoiseSrc.loop = true;
    this.riverFilter = this.ctx.createBiquadFilter();
    this.riverFilter.type = 'bandpass';
    this.riverFilter.frequency.value = 440;
    this.riverFilter.Q.value = 0.85;
    this.riverGain = this.ctx.createGain();
    this.riverGain.gain.value = 0;
    this.riverNoiseSrc.connect(this.riverFilter);
    this.riverFilter.connect(this.riverGain);
    this.riverGain.connect(this.ambientGain);
    this.riverNoiseSrc.start();

    // Continuous Big House Distant Crowd Murmur Ambient Loop
    this.stadiumNoiseSrc = this.ctx.createBufferSource();
    this.stadiumNoiseSrc.buffer = this._noiseBuffer;
    this.stadiumNoiseSrc.loop = true;
    this.stadiumFilter = this.ctx.createBiquadFilter();
    this.stadiumFilter.type = 'bandpass';
    this.stadiumFilter.frequency.value = 580;
    this.stadiumFilter.Q.value = 1.15;
    this.stadiumGain = this.ctx.createGain();
    this.stadiumGain.gain.value = 0;
    this.stadiumNoiseSrc.connect(this.stadiumFilter);
    this.stadiumFilter.connect(this.stadiumGain);
    this.stadiumGain.connect(this.ambientGain);
    this.stadiumNoiseSrc.start();

    // Police Wail Siren Synth
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenOsc.frequency.value = 680;
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.master);
    this.sirenOsc.start();

    this.nextBeatTime = this.ctx.currentTime + 0.05;
    this.midiBaseTime = this.ctx.currentTime + 0.05;
    this.ready = true;
    this._syncRadioScheduler();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.ready && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.35, now, 0.02);
    }
    this._syncRadioScheduler();
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  setPhotoModePaused(paused) {
    this._photoPaused = Boolean(paused);
    if (!this.ready || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (this._photoPaused) {
      this.engineGain?.gain.setTargetAtTime(0, now, 0.04);
      this.propGain?.gain.setTargetAtTime(0, now, 0.04);
      this.jetpackGain?.gain.setTargetAtTime(0, now, 0.04);
      this.jetpackToneGain?.gain.setTargetAtTime(0, now, 0.04);
      this.sirenGain?.gain.setTargetAtTime(0, now, 0.04);
    }
  }

  isRadioSchedulerActive() {
    return Boolean(this._radioRunning && this._radioTimerId !== null);
  }

  _shouldRunRadio() {
    if (!this.ready || this.muted || !this.inVehicle || !this.ctx) return false;
    if (this.ctx.state === 'closed') return false;
    const station = RADIO_STATIONS[this.stationIdx];
    return Boolean(station && !station.off);
  }

  _stopActiveRadioNotes() {
    if (!this._activeRadioNodes.size) return;
    const now = this.ctx ? this.ctx.currentTime : 0;
    for (const node of this._activeRadioNodes) {
      try {
        if (typeof node.stop === 'function') node.stop(now);
      } catch {
        // node may already have stopped
      }
      try {
        if (typeof node.disconnect === 'function') node.disconnect();
      } catch {
        // ignore disconnect errors
      }
    }
    this._activeRadioNodes.clear();
  }

  _startRadioScheduler() {
    if (this._radioRunning || !this.ready || !this.ctx) return;
    this._radioRunning = true;
    const now = this.ctx.currentTime;
    if (this.radioGain) {
      this.radioGain.gain.cancelScheduledValues?.(now);
      this.radioGain.gain.setTargetAtTime(1.0, now, 0.015);
    }
    this.midiBaseTime = now + 0.03 - this.midiOffsetSec;
    this.nextBeatTime = now + 0.03;

    // Schedule first lookahead window immediately so music begins without waiting for interval tick
    this._scheduleRadioLookahead();

    if (typeof setInterval === 'function') {
      this._radioTimerId = setInterval(() => this._scheduleRadioLookahead(), RADIO_SCHEDULER_MS);
    }
  }

  _stopRadioScheduler(preserveOffset = true) {
    if (this._radioTimerId !== null && typeof clearInterval === 'function') {
      clearInterval(this._radioTimerId);
      this._radioTimerId = null;
    }
    if (this._radioRunning && this.ctx) {
      const station = RADIO_STATIONS[this.stationIdx];
      if (preserveOffset && station && station.midiEvents) {
        const elapsed = this.ctx.currentTime - this.midiBaseTime;
        this.midiOffsetSec = ((elapsed % station.loopDur) + station.loopDur) % station.loopDur;
      }
      if (this.radioGain) {
        const now = this.ctx.currentTime;
        this.radioGain.gain.cancelScheduledValues?.(now);
        this.radioGain.gain.setTargetAtTime(0, now, 0.015);
      }
    }
    this._radioRunning = false;
    this._stopActiveRadioNotes();
  }

  _syncRadioScheduler() {
    if (this._shouldRunRadio()) {
      if (!this._radioRunning) {
        this._startRadioScheduler();
      }
    } else if (this._radioRunning || this._radioTimerId !== null) {
      this._stopRadioScheduler(true);
    }
  }

  _scheduleRadioLookahead() {
    if (!this._shouldRunRadio()) {
      this._stopRadioScheduler(true);
      return;
    }
    if (this.ctx.state === 'suspended') return;

    const now = this.ctx.currentTime;
    const horizon = now + RADIO_LOOKAHEAD_SEC;
    const station = RADIO_STATIONS[this.stationIdx];

    if (station.midiEvents) {
      const events = station.midiEvents;
      // Guard against long background tab sleep so we never burst-schedule missed notes
      if (now - this.midiBaseTime > station.loopDur + 2.0) {
        const wrapped = ((now - this.midiBaseTime) % station.loopDur + station.loopDur) % station.loopDur;
        this.midiBaseTime = now - wrapped;
        this.midiCursor = 0;
        while (this.midiCursor < events.length && events[this.midiCursor][0] < wrapped) {
          this.midiCursor++;
        }
      }

      let safety = 0;
      while (safety++ < 48) {
        if (this.midiCursor >= events.length) {
          this.midiBaseTime += station.loopDur;
          this.midiCursor = 0;
        }
        const ev = events[this.midiCursor];
        const evTime = this.midiBaseTime + ev[0];
        if (evTime > horizon) break;
        this.midiCursor++;
        if (evTime < now - 0.06) continue;

        const tPlay = Math.max(now, evTime);
        const [, durSec, midi, voice] = ev;
        if (voice === 0) {
          this.tone(hz(midi), durSec * 0.94, 'square', 0.06, tPlay, true);
        } else {
          this.tone(hz(midi), durSec * 0.9, 'triangle', 0.08, tPlay, true);
        }
      }
    } else {
      const stepDur = 60 / station.tempo / 2;
      if (this.nextBeatTime < now - 0.25) {
        this.nextBeatTime = now + 0.02;
      }
      let safety = 0;
      while (this.nextBeatTime <= horizon && safety++ < 16) {
        this.triggerRadioStep(station, this.radioStep++, Math.max(now, this.nextBeatTime));
        this.nextBeatTime += stepDur;
      }
    }
  }

  cycleRadioStation() {
    this._stopRadioScheduler(false);
    this.stationIdx = (this.stationIdx + 1) % RADIO_STATIONS.length;
    this.midiOffsetSec = 0;
    this.midiCursor = 0;
    this.radioStep = 0;
    const station = RADIO_STATIONS[this.stationIdx];
    this.playStationSwitchJingle(station, this.stationIdx);
    this._syncRadioScheduler();
    if (this.ready && this.ctx && !station.off) {
      // Let the brief FM tuning chime ring cleanly before beat 1 enters
      const now = this.ctx.currentTime;
      this.midiBaseTime = now + 0.18;
      this.nextBeatTime = now + 0.18;
    }
    return station.name;
  }

  playStationSwitchJingle(station, idx = 0) {
    if (!this.ready || this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime;
    if (station?.off) {
      this.tone(520, 0.06, 'sine', 0.11, t0);
      this.tone(310, 0.09, 'triangle', 0.10, t0 + 0.055);
      return;
    }
    // Brief analog FM dial static blip + distinct 3-note station tuning chime
    this.noise(0.036, 0.075, 2400, t0);
    const motifs = [
      [587.33, 739.99, 880.0], // Maize & Blue FM (bright D major triad)
      [523.25, 659.25, 783.99], // Varsity 8-Bit FM (C major chiptune ping)
      [440.0, 523.25, 659.25],  // WCBN 88.3 (indie A minor)
      [466.16, 622.25, 783.99], // State St Outrun (synthwave Bb)
      [587.33, 880.0, 1174.66], // Big House Brass (fanfare fifth/octave)
    ];
    const notes = motifs[idx % motifs.length];
    const wave = idx === 1 ? 'square' : idx === 2 ? 'sawtooth' : 'triangle';
    const gain = wave === 'square' || wave === 'sawtooth' ? 0.065 : 0.105;
    notes.forEach((freq, i) => {
      this.tone(freq, i === 2 ? 0.14 : 0.07, wave, gain, t0 + 0.025 + i * 0.048);
    });
  }

  playBurtonCarillonChime(proximity = 0.5, vehAtten = 1.0) {
    if (!this.ready || this.muted || !this.ctx || !this.ambientGain) return;
    const prox = Math.max(0, Math.min(1, proximity));
    if (prox <= 0.05) return;

    const phrases = [
      [69, 65, 67, 60], // Soft Westminster-style descending motif (A4-F4-G4-C4)
      [60, 67, 69, 65], // Warm ascending response (C4-G4-A4-F4)
      [72, 69, 65],     // Gentle Michigan 3-bell cadence
    ];
    const notes = phrases[this.carillonPhraseIdx % phrases.length];
    this.carillonPhraseIdx++;

    const now = this.ctx.currentTime;
    const baseVol = Math.min(0.036, 0.036 * prox * prox * vehAtten);
    if (baseVol < 0.002) return;

    notes.forEach((midi, i) => {
      const t0 = now + i * 0.62;
      const fundamental = hz(midi);
      // Warm cast-bronze bell synthesis: fundamental + gentle octave & minor-third overtone shimmer
      const partials = [
        { ratio: 1.0, vol: baseVol, dur: 1.85 },
        { ratio: 2.0, vol: baseVol * 0.38, dur: 1.15 },
        { ratio: 2.756, vol: baseVol * 0.16, dur: 0.72 },
      ];
      for (const p of partials) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fundamental * p.ratio, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(p.vol, t0 + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + p.dur);
        osc.connect(g);
        g.connect(this.ambientGain);
        osc.start(t0);
        osc.stop(t0 + p.dur + 0.04);
      }
    });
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

  update(dt, inVehicle, speedRatio = 0, pitchMult = 1.0, aircraftState = null, jetpackState = null, riverState = null, ambientState = null) {
    if (!this.ready) return;
    if (this._photoPaused) return;
    const inAircraft = Boolean(aircraftState && aircraftState.active);
    this.inVehicle = Boolean(inVehicle || inAircraft);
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

    // Procedural Jetpack Thruster Whoosh & Turbine Whine (scaled smoothly by thrust & boost)
    if (this.jetpackGain && this.jetpackToneGain) {
      if (jetpackState && jetpackState.active && !inVehicle && !inAircraft) {
        const thr = Math.max(0, Math.min(1, jetpackState.thrust || 0));
        const boost = Math.max(0, Math.min(1, jetpackState.boost || 0));
        const air = Boolean(jetpackState.airborne);
        const targetNoiseGain = air || thr > 0.05 ? 0.03 + thr * 0.14 + boost * 0.06 : 0.012;
        const targetToneGain = air || thr > 0.05 ? 0.012 + thr * 0.045 + boost * 0.025 : 0.006;
        const filterFreq = 340 + thr * 780 + boost * 360;
        const oscFreq = 86 + thr * 82 + boost * 42;
        const toneCutoff = 260 + thr * 420 + boost * 220;

        this.jetpackGain.gain.setTargetAtTime(targetNoiseGain, now, 0.05);
        this.jetpackFilter.frequency.setTargetAtTime(filterFreq, now, 0.05);
        this.jetpackToneGain.gain.setTargetAtTime(targetToneGain, now, 0.05);
        this.jetpackOsc.frequency.setTargetAtTime(oscFreq, now, 0.05);
        this.jetpackToneFilter.frequency.setTargetAtTime(toneCutoff, now, 0.05);
      } else {
        this.jetpackGain.gain.setTargetAtTime(0, now, 0.06);
        this.jetpackToneGain.gain.setTargetAtTime(0, now, 0.06);
      }
    }

    // Continuous Huron River Current & Gentle Whitewater Rapids Murmur
    if (this.riverGain && this.riverFilter) {
      if (riverState && (riverState.proximity > 0.01 || riverState.inWater || riverState.isTubing)) {
        this.riverPhase += dt * 1.8;
        const prox = Math.max(0, Math.min(1, riverState.proximity || 0));
        const rapids = Math.max(0, Math.min(1, riverState.rapidsFactor || 0));
        const swim = Math.max(0, Math.min(1, riverState.swimSpeedRatio || 0));
        const immersion = (riverState.inWater || riverState.isTubing) ? 1.0 : 0.0;
        const vehAtten = inAircraft ? 0.15 : inVehicle ? 0.55 : 1.0;

        const baseGain = (prox * 0.026 + rapids * prox * 0.018 + immersion * 0.028 + swim * 0.014) * vehAtten;
        const cutoff = 360 + rapids * 260 + immersion * 140 + Math.sin(this.riverPhase) * 45;
        this.riverGain.gain.setTargetAtTime(Math.min(0.088, baseGain), now, 0.12);
        this.riverFilter.frequency.setTargetAtTime(cutoff, now, 0.12);
      } else {
        this.riverGain.gain.setTargetAtTime(0, now, 0.15);
      }
    }

    // Subtle Ann Arbor Landmark Ambience: Big House crowd murmur & Burton Tower carillon chimes
    const ambVehAtten = inAircraft ? 0.18 : inVehicle ? 0.48 : 1.0;
    if (this.stadiumGain && this.stadiumFilter) {
      const stadProx = Math.max(0, Math.min(1, ambientState?.stadiumProximity || 0));
      if (stadProx > 0.02) {
        this.crowdPhase += dt * 0.85;
        const swell = 0.78 + 0.22 * Math.sin(this.crowdPhase) + 0.12 * Math.sin(this.crowdPhase * 2.3 + 1.1);
        const targetCrowdGain = Math.min(0.036, 0.032 * stadProx * stadProx * swell * ambVehAtten);
        const crowdFreq = 520 + stadProx * 170 + Math.sin(this.crowdPhase * 1.4) * 55;
        this.stadiumGain.gain.setTargetAtTime(targetCrowdGain, now, 0.18);
        this.stadiumFilter.frequency.setTargetAtTime(crowdFreq, now, 0.18);
      } else {
        this.stadiumGain.gain.setTargetAtTime(0, now, 0.2);
      }
    }

    const burtonProx = Math.max(0, Math.min(1, ambientState?.burtonProximity || 0));
    if (burtonProx > 0.08 && !this.muted) {
      this.carillonTimer -= dt;
      if (this.carillonTimer <= 0) {
        this.playBurtonCarillonChime(burtonProx, ambVehAtten);
        this.carillonTimer = 7.5 + Math.random() * 4.5;
      }
    } else if (this.carillonTimer > 2.2) {
      // Prime quick gentle chime shortly after walking/driving back into Central Campus
      this.carillonTimer = 2.0;
    }

    // Police siren wail
    this.sirenPhase += dt * 4.5;
    this.sirenGain.gain.setTargetAtTime(this.sirenTarget * 0.14, now, 0.1);
    if (this.sirenTarget > 0.01) {
      const sFreq = 690 + Math.sin(this.sirenPhase) * 230;
      this.sirenOsc.frequency.setTargetAtTime(sFreq, now, 0.04);
    }

    // Radio playback is scheduled independently via setInterval lookahead timer (decoupled from FPS!)
    this._syncRadioScheduler();
  }

  triggerRadioStep(station, step, startTime = null) {
    const t0 = startTime ?? this.ctx.currentTime;
    if (station.noteTuples) {
      const beatSec = 60 / station.tempo / 2;
      const idx = step % station.lead.length;
      const leadNote = station.lead[idx];
      const bassNote = station.bass[idx];
      if (leadNote && leadNote.midi > 0) {
        this.tone(hz(leadNote.midi), Math.max(0.14, leadNote.durBeats * beatSec * 0.92), 'square', 0.06, t0, true);
      }
      if (bassNote && bassNote.midi > 0) {
        this.tone(hz(bassNote.midi), Math.max(0.14, bassNote.durBeats * beatSec * 0.85), 'triangle', 0.095, t0, true);
      }
      if (step % 2 === 1) {
        this.noise(0.03, 0.022, 3200, t0, true);
      }
      return;
    }
    if (station.chiptune) {
      const idx = step % station.lead.length;
      const leadMidi = station.lead[idx];
      const bassMidi = station.bass[idx];
      // Square wave 8-bit melody lead
      if (leadMidi > 0) {
        this.tone(hz(leadMidi), 0.16, 'square', 0.055, t0, true);
      }
      // Triangle wave chiptune bassline
      if (bassMidi > 0) {
        this.tone(hz(bassMidi), 0.18, 'triangle', 0.095, t0, true);
      }
      // Crisp 8-bit percussion tick on off-beats
      if (step % 2 === 1) {
        this.noise(0.03, 0.025, 3200, t0, true);
      }
      return;
    }
    // Bassline on even steps
    if (step % 2 === 0) {
      const bFreq = station.bass[Math.floor(step / 4) % station.bass.length];
      this.tone(bFreq, 0.16, 'triangle', 0.09, t0, true);
    }
    // Lead arpeggio / melody
    if (step % 3 !== 2) {
      const idx = (step * 7 + Math.floor(step / 8)) % station.scale.length;
      this.tone(station.scale[idx], 0.11, station.wave, 0.055, t0, true);
    }
  }

  setSirenIntensity(val) {
    this.sirenTarget = Math.max(0, Math.min(1, val));
  }

  tone(freq, dur, type = 'sine', gainVal = 0.2, startTime = null, isRadio = false) {
    if (!this.ready) return;
    const t0 = startTime ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gainVal, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(isRadio && this.radioGain ? this.radioGain : this.master);
    if (isRadio) {
      this._activeRadioNodes.add(osc);
      osc.onended = () => this._activeRadioNodes.delete(osc);
    }
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, gainVal = 0.25, filterFreq = 900, startTime = null, isRadio = false) {
    if (!this.ready) return;
    const t0 = startTime ?? this.ctx.currentTime;
    let buf = this._noiseBuffer;
    if (!buf || dur > 0.95) {
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }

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
    g.connect(isRadio && this.radioGain ? this.radioGain : this.master);
    if (isRadio) {
      this._activeRadioNodes.add(src);
      src.onended = () => this._activeRadioNodes.delete(src);
    }
    src.start(t0, 0, dur + 0.02);
  }

  playCrash(intensity = 0.6) {
    this.noise(0.22, Math.min(0.45, 0.18 + intensity * 0.3), 480);
    this.tone(85, 0.16, 'sawtooth', 0.2 * intensity);
  }

  playTrunkThud(intensity = 0.7) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    if (now - this.lastTrunkThud < 0.12) return;
    this.lastTrunkThud = now;

    const clamped = Math.max(0.2, Math.min(1.0, intensity));
    const vol = Math.min(0.44, 0.16 + clamped * 0.28);

    // Deep resonant wood/structural impact thud with fast pitch drop
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(132 + clamped * 28, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.16);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.21);

    // Mid-low timber/bumper crunch noise
    this.noise(0.18, vol * 0.85, 360, now);
    if (clamped > 0.55) {
      this.tone(185, 0.08, 'sawtooth', vol * 0.35, now);
    }
  }

  playPropKnock(material = 'clang', intensity = 0.55) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    if (now - this.lastPropKnock < 0.055) return;
    this.lastPropKnock = now;

    const clamped = Math.max(0.18, Math.min(1.0, intensity));
    if (material === 'wood') {
      const vol = Math.min(0.32, 0.11 + clamped * 0.19);
      this.tone(250, 0.075, 'triangle', vol * 0.9, now);
      this.tone(415, 0.065, 'square', vol * 0.35, now + 0.015);
      this.noise(0.11, vol * 0.85, 1180, now);
    } else if (material === 'plastic') {
      const vol = Math.min(0.25, 0.08 + clamped * 0.15);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(290, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.07);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.09);
      this.noise(0.05, vol * 0.5, 1750, now);
    } else {
      this.playSignClang(clamped);
    }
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

  playPotholeThud(intensity = 0.6, isHeavy = false) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    if (now - this.lastPotholeThud < 0.09) return;
    this.lastPotholeThud = now;

    const clamped = Math.max(0.2, Math.min(1.0, intensity));
    const vol = Math.min(0.42, 0.13 + clamped * 0.25);

    // 1. Punchy tire drop & spring compression thud (fast low-frequency pitch dive)
    const thudOsc = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thudOsc.type = 'triangle';
    thudOsc.frequency.setValueAtTime(148 + clamped * 26, now);
    thudOsc.frequency.exponentialRampToValueAtTime(38, now + 0.095);
    thudGain.gain.setValueAtTime(vol, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    thudOsc.connect(thudGain);
    thudGain.connect(this.master);
    thudOsc.start(now);
    thudOsc.stop(now + 0.13);

    // 2. Suspension strut bottom-out metallic clunk + gravel rattle burst
    this.tone(isHeavy ? 195 : 235, isHeavy ? 0.075 : 0.05, 'square', vol * (isHeavy ? 0.34 : 0.2), now + 0.012);
    this.noise(isHeavy ? 0.12 : 0.075, vol * (isHeavy ? 0.72 : 0.46), isHeavy ? 460 : 560, now);
    if (isHeavy) {
      this.tone(410, 0.06, 'triangle', vol * 0.28, now + 0.02);
    }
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

  playJetpackEquip() {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime;
    this.tone(330, 0.08, 'triangle', 0.18, t0);
    this.tone(523.25, 0.1, 'triangle', 0.2, t0 + 0.07);
    this.tone(783.99, 0.18, 'sine', 0.2, t0 + 0.15);
    this.noise(0.18, 0.16, 1100, t0 + 0.06);
  }

  playJetpackDrop() {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime;
    this.tone(420, 0.09, 'triangle', 0.15, t0);
    this.tone(240, 0.14, 'triangle', 0.14, t0 + 0.07);
    this.noise(0.1, 0.1, 600, t0);
  }

  playWaterSplash(intensity = 0.55) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    if (now - this.lastWaterSplash < 0.12) return;
    this.lastWaterSplash = now;

    const clamped = Math.max(0.2, Math.min(1.0, intensity));
    const vol = Math.min(0.32, 0.09 + clamped * 0.21);

    // Layered water spray burst + low buoyant plunge bubble
    this.noise(0.24 + clamped * 0.16, vol, 920 + clamped * 420, now);
    this.noise(0.32 + clamped * 0.18, vol * 0.65, 420, now + 0.03);

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(175 + clamped * 35, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.18);
    g.gain.setValueAtTime(vol * 0.55, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  playSwimStroke(isFast = false) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    const minGap = isFast ? 0.22 : 0.34;
    if (now - this.lastSwimStroke < minGap) return;
    this.lastSwimStroke = now;

    const dur = isFast ? 0.16 : 0.22;
    const vol = isFast ? 0.072 : 0.052;
    this.noise(dur, vol, isFast ? 880 : 660, now);
  }
}
