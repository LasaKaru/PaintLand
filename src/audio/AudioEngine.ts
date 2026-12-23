import { SCALES, type DistrictDef } from '../world/Districts';
import { Ambience, type AmbienceParams } from './Ambience';
import { ENGINE_PROFILES, HORN_PROFILES, type EngineSound, type EngineProfile, type HornSound } from './VehicleSounds';
import { SampleBank, type PlayOpts, type SampleLoop } from './Samples';

/** Radio stations (docs/07 §4). Each is a procedural arrangement style. */
export interface Station {
  freq: string;
  name: string;
  style: 'lofi' | 'acoustic' | 'ambient' | 'island' | 'baila' | 'chip' | 'jazz' | 'raga' | 'studio';
  tracks: number;
}

export const STATIONS: Station[] = [
  { freq: '88.3', name: 'Paper Kite FM', style: 'lofi', tracks: 8 },
  { freq: '92.1', name: 'Harbour Hum', style: 'acoustic', tracks: 8 },
  { freq: '97.7', name: 'Midnight Ink', style: 'ambient', tracks: 8 },
  { freq: '101.4', name: 'Serendib Beat', style: 'island', tracks: 8 },
  { freq: '94.5', name: 'Baila Nights', style: 'baila', tracks: 8 },
  { freq: '99.9', name: '8-Bit Brush', style: 'chip', tracks: 8 },
  { freq: '104.2', name: 'Blue Hour Jazz', style: 'jazz', tracks: 8 },
  { freq: '107.1', name: 'Monsoon Raga', style: 'raga', tracks: 8 },
];

/** A recorded track for the Inkroads Studio station (public/music/manifest.json). */
export interface StudioTrack {
  title: string;
  artist: string;
  /** Who may use it and how (shown in the credits). */
  license: string;
  /** Path under the game, e.g. music/harbour-morning.webm. */
  file: string;
  /** Length in seconds, when the file itself doesn't say (recorded WebM). */
  seconds?: number;
}

const TRACK_FILE = /^music\/[a-z0-9][a-z0-9-]{0,60}\.(webm|ogg|opus|mp3|m4a)$/;

/** Only well-formed tracks with a file inside music/ (never another site). */
export function cleanSoundtrack(manifest: unknown): StudioTrack[] {
  const list = (manifest as { tracks?: unknown })?.tracks;
  if (!Array.isArray(list)) return [];
  const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/[<>]/g, '').trim().slice(0, max) : '');
  return list
    .map((t: Record<string, unknown>) => ({ title: str(t?.title, 80), artist: str(t?.artist, 80), license: str(t?.license, 160), file: str(t?.file, 80), seconds: typeof t?.seconds === 'number' && t.seconds > 0 && t.seconds < 3600 ? t.seconds : undefined }))
    .filter((t) => t.title && t.license && TRACK_FILE.test(t.file))
    .slice(0, 100);
}

/** The recorded-music station (only when the soundtrack has tracks). */
export const STUDIO_STATION: Station = { freq: '109.5', name: 'Inkroads Studio', style: 'studio', tracks: 0 };

/** Every station's tracks added up (the radio has 8 stations × 8 tracks). */
export const TRACK_COUNT = STATIONS.reduce((n, s) => n + s.tracks, 0);

/** Arpeggio shapes (chord-tone indexes); each track on a station picks its own. */
const ARPS = [
  [0, 1, 2, 3, 2, 1, 2, 3],
  [0, 2, 1, 3, 0, 2, 1, 3],
  [3, 2, 1, 0, 1, 2, 3, 2],
  [0, 1, 2, 1, 3, 1, 2, 1],
  [0, 0, 2, 2, 1, 1, 3, 3],
  [0, 3, 2, 3, 1, 3, 2, 3],
  [2, 1, 0, 1, 2, 3, 2, 1],
  [0, 2, 3, 2, 1, 2, 3, 1],
];

const midiToHz = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

/** Chord roots as scale degrees; one chord per bar. Several progressions = "tracks". */
const PROGRESSIONS = [
  [0, 5, 3, 4],
  [0, 3, 5, 4],
  [5, 3, 0, 4],
  [0, 4, 5, 3],
  [3, 4, 0, 0],
  [0, 2, 3, 4],
  [5, 4, 3, 4],
  [0, 5, 1, 4],
  [0, 6, 5, 4],
  [1, 4, 0, 5],
  [0, 3, 1, 4],
  [5, 1, 4, 0],
];

/**
 * All sound: a beat clock, the procedural radio (backing band in the
 * district's key), music-box notes quantised to the beat, engine, wind, rain
 * and UI/SFX blips (docs/07). Pure Web Audio; starts on the first user gesture.
 */
export class AudioEngine {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private noteBus!: GainNode;
  private sfxBus!: GainNode;
  private reverb!: ConvolverNode;
  private noise!: AudioBuffer;
  private engineOsc!: OscillatorNode;
  private engineOsc2!: OscillatorNode;
  private engineGain!: GainNode;
  private engineFilter!: BiquadFilterNode;
  private windGain!: GainNode;
  private windFilter!: BiquadFilterNode;
  /** Tyres rolling on the road: a low rumble that rises with speed. */
  private rollGain!: GainNode;
  private rollFilter!: BiquadFilterNode;
  private rainGain!: GainNode;
  private musicFilter!: BiquadFilterNode;
  /** DJ effects on the music: a high-pass for sweeps, an echo send. */
  private djHigh!: BiquadFilterNode;
  private djEcho!: DelayNode;
  private djEchoGain!: GainNode;
  /** DJ controls: filter −1 (muffled) … 0 (open) … 1 (thin); echo 0..1. */
  dj = { filter: 0, echo: 0 };
  private fillSteps = 0;
  private engineSub!: OscillatorNode;
  private engineSubGain!: GainNode;
  private engineProfile: EngineProfile = ENGINE_PROFILES.classic;
  private engineName: EngineSound = 'classic';
  private hornSound: HornSound = 'toot';
  private intakeFilter!: BiquadFilterNode;
  private intakeGain!: GainNode;
  private screechGain!: GainNode;
  private screechFilter!: BiquadFilterNode;
  private ambience: Ambience | null = null;
  /** Recorded effects, beds and voices (public/sfx); each method falls back to its synth version until loaded. */
  samples: SampleBank | null = null;
  private beds: Partial<Record<'windrush' | 'tyres' | 'rain' | 'screech', SampleLoop>> = {};
  private engineLoop: SampleLoop | null = null;
  private engineLoopKey = '';
  private throttle = 0;
  /** Voices (radio idents, greetings) skip the music filter and duck the music a little. */
  private voiceBus!: GainNode;
  private voiceSrc: AudioBufferSourceNode | null = null;
  private duckUntil = 0;
  private lastGreet = 0;
  /** 0..1 how intense the music plays (speed, races, boosts). */
  intensity = 0;
  /** 1 = full, lower = muffled (menus, pause, under bridges). */
  musicOpen = 1;
  ambienceVolume = 0.7;

  radioOn = true;
  stationIndex = 0;
  /** The player (or a party/record) picked a station; until then the radio opens on the soundtrack. */
  private stationPicked = false;
  /** Recorded tracks (the Inkroads Studio station). */
  studio: StudioTrack[] = [];
  private studioEl: HTMLAudioElement | null = null;
  /** The recorded tracks' level (the Radio volume slider; the live stations scale each note instead). */
  private studioGain: GainNode | null = null;
  /** The ending's score ("The Last Page"), its fade, and a duck under the narrator. */
  private finaleEl: HTMLAudioElement | null = null;
  private finaleGain: GainNode | null = null;
  private finaleDuck: GainNode | null = null;
  private finaleStop: number | null = null;
  private radioBeforeFinale: boolean | null = null;
  private narration: AudioBufferSourceNode | null = null;
  private studioTrack = -1;
  trackIndex = 0;
  private def: DistrictDef | null = null;
  private pendingDef: DistrictDef | null = null;
  private bpm = 90;
  private step = 0; // 16th notes since start
  private nextStepTime = 0;
  private timer: number | null = null;
  private lastNoteSlot = -1;
  /** 0..1 progress through the current "track" (for the radio card). */
  trackProgress = 0;
  /** Beat pulse 0..1 (for the gramophone horn). */
  beatPulse = 0;
  private lastBeatTime = 0;

  musicVolume = 0.7;
  noteVolume = 0.8;
  engineVolume = 0.35;
  windVolume = 0.5;

  get started(): boolean {
    return this.ctx !== null;
  }

  /** Must be called from a user gesture (browser autoplay rules). */
  start(): void {
    if (this.ctx) {
      void this.ctx.resume();
      this.syncStudio();
      return;
    }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0.85;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.ratio.value = 12;
    this.master.connect(limiter).connect(ctx.destination);

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = makeImpulse(ctx, 2.4);
    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.35;
    this.reverb.connect(reverbGain).connect(this.master);

    this.musicBus = ctx.createGain();
    // Music goes through a low-pass that opens with intensity (and closes in menus).
    this.musicFilter = ctx.createBiquadFilter();
    this.musicFilter.type = 'lowpass';
    this.musicFilter.frequency.value = 9000;
    this.djHigh = ctx.createBiquadFilter();
    this.djHigh.type = 'highpass';
    this.djHigh.frequency.value = 10;
    this.musicBus.connect(this.djHigh).connect(this.musicFilter).connect(this.master);
    // The DJ's echo: a dotted-eighth delay with feedback (silent until turned up).
    this.djEcho = ctx.createDelay(2);
    this.djEchoGain = ctx.createGain();
    this.djEchoGain.gain.value = 0;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.42;
    this.musicFilter.connect(this.djEchoGain).connect(this.djEcho);
    this.djEcho.connect(feedback).connect(this.djEcho);
    this.djEcho.connect(this.master);
    this.musicBus.connect(this.reverb);
    this.noteBus = ctx.createGain();
    this.noteBus.connect(this.master);
    this.noteBus.connect(this.reverb);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.7;
    this.sfxBus.connect(this.master);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // Engine: two detuned saws through a low-pass.
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 380;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc2 = ctx.createOscillator();
    this.engineOsc2.type = 'square';
    this.engineOsc.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain).connect(this.sfxBus);
    this.engineOsc.start();
    this.engineOsc2.start();
    // A sub-octave for weight and a noisy intake that opens up with throttle.
    this.engineSub = ctx.createOscillator();
    this.engineSub.type = 'sine';
    const subGain = (this.engineSubGain = ctx.createGain());
    subGain.gain.value = 0.6;
    this.engineSub.connect(subGain).connect(this.engineFilter);
    this.engineSub.start();
    this.setVehicleSounds(this.engineName, this.hornSound);
    const intake = ctx.createBufferSource();
    intake.buffer = this.noise;
    intake.loop = true;
    this.intakeFilter = ctx.createBiquadFilter();
    this.intakeFilter.type = 'bandpass';
    this.intakeFilter.Q.value = 4;
    this.intakeGain = ctx.createGain();
    this.intakeGain.gain.value = 0;
    intake.connect(this.intakeFilter).connect(this.intakeGain).connect(this.sfxBus);
    intake.start();
    // Tyre screech: squeezed noise with a warble, only while sliding.
    const screech = ctx.createBufferSource();
    screech.buffer = this.noise;
    screech.loop = true;
    this.screechFilter = ctx.createBiquadFilter();
    this.screechFilter.type = 'bandpass';
    this.screechFilter.frequency.value = 1500;
    this.screechFilter.Q.value = 9;
    this.screechGain = ctx.createGain();
    this.screechGain.gain.value = 0;
    screech.connect(this.screechFilter).connect(this.screechGain).connect(this.sfxBus);
    screech.start();

    // Wind and rain beds from looped noise.
    const wind = ctx.createBufferSource();
    wind.buffer = this.noise;
    wind.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 500;
    this.windFilter.Q.value = 0.6;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    wind.connect(this.windFilter).connect(this.windGain).connect(this.sfxBus);
    wind.start();

    const roll = ctx.createBufferSource();
    roll.buffer = this.noise;
    roll.loop = true;
    roll.playbackRate.value = 0.3;
    this.rollFilter = ctx.createBiquadFilter();
    this.rollFilter.type = 'lowpass';
    this.rollFilter.frequency.value = 160;
    this.rollGain = ctx.createGain();
    this.rollGain.gain.value = 0;
    roll.connect(this.rollFilter).connect(this.rollGain).connect(this.sfxBus);
    roll.start();

    const rain = ctx.createBufferSource();
    rain.buffer = this.noise;
    rain.loop = true;
    rain.playbackRate.value = 0.7;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 2500;
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;
    rain.connect(rainFilter).connect(this.rainGain).connect(this.sfxBus);
    rain.start();

    // The living world: birds, crickets, sea, city.
    const ambBus = ctx.createGain();
    ambBus.connect(this.master);
    this.ambience = new Ambience(ctx, ambBus, this.noise, this.reverb);

    this.voiceBus = ctx.createGain();
    this.voiceBus.gain.value = 0.9;
    this.voiceBus.connect(this.master);
    this.voiceBus.connect(this.reverb);
    const bank = (this.samples = new SampleBank(ctx));
    this.ambience.samples = bank;
    bank.onReady((key) => {
      if (key === 'loop-windrush' || key === 'loop-tyres' || key === 'loop-rain' || key === 'loop-screech') {
        const loop = bank.loop(key, this.sfxBus);
        if (loop) this.beds[key.slice(5) as 'windrush' | 'tyres' | 'rain' | 'screech'] = loop;
      }
      if (key === `eng-${this.engineName}`) this.fitEngineLoop();
      this.ambience?.sampleReady(key);
    });
    void bank.load(import.meta.env?.BASE_URL ?? '/');

    this.nextStepTime = ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 25);
    this.syncStudio();
  }

  /** Where the player is, for the ambience beds (see Ambience). */
  setAmbience(p: Omit<AmbienceParams, 'volume'>): void {
    this.ambience?.set({ ...p, volume: this.ambienceVolume });
  }

  /** Engine load and tyre screech, every frame while driving. */
  vehicleExtras(throttle: number, screech: number, speed: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    // Intake noise; a burner roars with the throttle, a bicycle only whirrs with speed.
    const ep = this.engineProfile;
    this.throttle = throttle;
    const screechBed = this.beds.screech;
    if (screechBed) {
      screechBed.gain.gain.setTargetAtTime(this.engineVolume * 0.55 * screech, t, 0.05);
      screechBed.src.playbackRate.setTargetAtTime(0.9 + Math.min(speed, 60) / 300, t, 0.1);
    }
    if (this.engineLoop) {
      // The recording already has the engine's breath and roar.
      this.intakeGain.gain.setTargetAtTime(0, t, 0.08);
      this.screechGain.gain.setTargetAtTime(screechBed ? 0 : this.engineVolume * 0.09 * screech, t, 0.05);
      return;
    }
    const intake = 0.05 * throttle * Math.min(1, 0.3 + speed / 40) * Math.min(1, ep.level) + ep.hiss * 0.05 * (ep.level > 0 ? throttle : Math.min(1, speed / 25));
    this.intakeGain.gain.setTargetAtTime(this.engineVolume * intake, t, 0.08);
    this.screechGain.gain.setTargetAtTime(screechBed ? 0 : this.engineVolume * 0.09 * screech, t, 0.05);
    this.screechFilter.frequency.setTargetAtTime(1300 + Math.sin(t * 23) * 180 + speed * 6, t, 0.03);
  }

  /** Change key and tempo at the next bar line (docs/07 §2). */
  setDistrict(def: DistrictDef): void {
    if (!this.def) {
      this.def = def;
      this.bpm = def.bpm;
    } else this.pendingDef = def;
  }

  toggleRadio(): void {
    this.radioOn = !this.radioOn;
    this.syncStudio();
  }

  nextTrack(): void {
    this.trackIndex = (this.trackIndex + 1) % Math.max(1, this.station.tracks);
    this.step = Math.ceil(this.step / 16) * 16;
    this.syncStudio();
  }

  nextStation(): void {
    this.stationPicked = true;
    this.stationIndex = (this.stationIndex + 1) % (STATIONS.length + (this.studio.length ? 1 : 0));
    this.trackIndex = 0;
    this.radioOn = true;
    if (!this.sample('radio', { gain: 0.22, jitter: 0.06 })) this.blip(880, 0.05, 'triangle', 0.08);
    this.ident();
    this.syncStudio();
  }

  /** The station's DJ says hello (a recorded ident), over the music. */
  private ident(): void {
    const ctx = this.ctx;
    if (!ctx || !this.samples) return;
    this.voiceSrc?.stop();
    const key = this.studioActive ? 'dj-studio' : `dj-${this.stationIndex}`;
    this.voiceSrc = this.samples.play(key, this.voiceBus, { gain: 0.55, jitter: 0, when: ctx.currentTime + 0.25 });
    if (this.voiceSrc) this.duckUntil = ctx.currentTime + 0.25 + this.samples.duration(key);
  }

  /** A townsperson says hello, in the local way (when you talk to them). */
  greet(region: string): void {
    const ctx = this.ctx;
    if (!ctx || ctx.currentTime - this.lastGreet < 2.5) return;
    this.lastGreet = ctx.currentTime;
    const key = region === 'lanka' || region === 'india' ? 'hello-lanka' : region === 'japan' ? 'hello-japan' : 'hello-mixed';
    this.sample(key, { gain: 0.5 * Math.max(0.4, this.ambienceVolume), jitter: 0.02, pan: Math.random() * 0.4 - 0.2 }, this.voiceBus);
  }

  /**
   * The ending's score, "The Last Page" (public/music/the-last-page.webm): it replaces the radio
   * while the ending plays, then fades out and the radio comes back as it was.
   */
  finaleMusic(on: boolean, base = import.meta.env?.BASE_URL ?? '/'): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    if (on) {
      if (!this.finaleEl) {
        const el = new Audio();
        el.preload = 'auto';
        el.src = `${base}music/the-last-page.webm`;
        this.finaleGain = ctx.createGain();
        this.finaleDuck = ctx.createGain();
        ctx.createMediaElementSource(el).connect(this.finaleGain).connect(this.finaleDuck).connect(this.master);
        this.finaleEl = el;
      }
      if (this.finaleStop !== null) clearTimeout(this.finaleStop);
      this.finaleStop = null;
      if (this.radioBeforeFinale === null) this.radioBeforeFinale = this.radioOn;
      this.radioOn = false;
      this.syncStudio();
      const g = this.finaleGain!.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(0, t);
      g.linearRampToValueAtTime(Math.max(0.25, this.musicVolume) * 1.1, t + 1.2);
      this.finaleEl.currentTime = 0;
      void this.finaleEl.play().catch(() => undefined);
      return;
    }
    if (this.finaleEl && this.finaleGain && this.finaleStop === null) {
      this.finaleGain.gain.cancelScheduledValues(t);
      this.finaleGain.gain.setTargetAtTime(0, t, 0.9);
      const el = this.finaleEl;
      this.finaleStop = window.setTimeout(() => {
        el.pause();
        this.finaleStop = null;
      }, 4500);
    }
    if (this.radioBeforeFinale !== null) {
      this.radioOn = this.radioBeforeFinale;
      this.radioBeforeFinale = null;
      this.syncStudio();
    }
  }

  /** One of the ending's narrated lines (0–3); returns its length in seconds, or 0 if it isn't loaded. */
  narrate(line: number): number {
    const ctx = this.ctx;
    const key = `end-${line + 1}`;
    if (!ctx || !this.samples?.has(key)) return 0;
    this.stopNarration();
    this.voiceSrc?.stop();
    this.narration = this.samples.play(key, this.voiceBus, { gain: 0.7, jitter: 0 });
    if (!this.narration) return 0;
    const dur = this.samples.duration(key);
    this.duckUntil = ctx.currentTime + dur + 0.3;
    return dur;
  }

  /** How long a narrated line is (0 if not loaded), for timing the ending before it plays. */
  narrationSeconds(line: number): number {
    return this.samples?.duration(`end-${line + 1}`) ?? 0;
  }

  stopNarration(): void {
    try {
      this.narration?.stop();
    } catch {
      /* already stopped */
    }
    this.narration = null;
    if (this.ctx) this.duckUntil = Math.min(this.duckUntil, this.ctx.currentTime);
  }

  /** The ending's moments: the brush crossing the sky, the colours blooming, the pen signing your name. */
  endingSound(kind: 'brush' | 'bloom' | 'sign'): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (kind === 'brush') {
      if (this.sample('sky-brush', { gain: 0.55, jitter: 0.02 })) return;
      this.whoosh();
      [72, 76, 79, 84, 88].forEach((n, i) => setTimeout(() => this.playNote(n, 0.25), 400 + i * 260));
    } else if (kind === 'bloom') {
      if (this.sample('colour-bloom', { gain: 0.6, jitter: 0.01 })) return;
      [60, 64, 67, 72, 76, 79].forEach((n, i) => setTimeout(() => this.playNote(n, 0.35), i * 90));
    } else {
      if (this.sample('sign-book', { gain: 0.5, jitter: 0.02 })) return;
      this.noiseHit(ctx.currentTime, 'bandpass', 3200, 0.04, 0.5);
      setTimeout(() => this.thud(), 900);
    }
  }

  /** Named one-off effects around the game (each with the old beep as its fallback). */
  effect(name: 'shutter' | 'camera' | 'throw' | 'splat' | 'fail' | 'tea' | 'cook-hit' | 'cook-miss' | 'warmer' | 'pot-smash' | 'pot-miss' | 'lantern' | 'paper-tap', strength = 1): void {
    if (!this.ctx) return;
    const s = (key: string, gain: number, o: PlayOpts = {}): boolean => this.sample(key, { gain: gain * strength, ...o });
    switch (name) {
      case 'shutter':
        if (!s('shutter', 0.35)) this.blip(1800, 0.05, 'square', 0.05);
        break;
      case 'camera':
        if (!s('camera', 0.3)) this.blip(880, 0.06, 'triangle', 0.05);
        break;
      case 'throw':
        if (!s('throw', 0.35, { jitter: 0.1 })) this.blip(520, 0.06, 'triangle', 0.05);
        break;
      case 'splat':
        if (!s('splat', 0.35, { jitter: 0.12 })) this.blip(160 + Math.random() * 60, 0.08, 'sine', 0.05);
        break;
      case 'fail':
        if (!s('fail', 0.4, { jitter: 0 })) this.blip(220, 0.3, 'triangle', 0.08);
        break;
      case 'tea':
        if (!s('tea', 0.4)) this.blip(660, 0.25, 'sine', 0.04);
        break;
      case 'cook-hit':
        if (!s('sizzle', 0.4)) this.blip(880, 0.12, 'triangle', 0.05);
        break;
      case 'cook-miss':
        if (!s('clank', 0.35)) this.blip(220, 0.12, 'square', 0.05);
        break;
      case 'warmer':
        // The crowd calls out, rising as you get warmer.
        if (!s('paper-tap', 0.3, { rate: 0.8 + strength * 0.6, jitter: 0 })) this.blip(300 + strength * 500, 0.06, 'triangle', 0.05);
        break;
      case 'pot-smash':
        if (!s('pot-smash', 0.5)) this.blip(880, 0.25, 'triangle', 0.05);
        break;
      case 'pot-miss':
        if (!s('whoosh', 0.3)) this.blip(160, 0.12, 'triangle', 0.05);
        break;
      case 'lantern':
        if (!s('lantern', 0.45)) this.blip(660, 0.2, 'triangle', 0.05);
        break;
      case 'paper-tap':
        if (!s('paper-tap', 0.35, { rate: 0.85 + strength * 0.3, jitter: 0 })) this.blip(520 + strength * 280, 0.05, 'triangle', 0.05);
        break;
    }
  }

  get station(): Station {
    return this.studioActive ? { ...STUDIO_STATION, tracks: this.studio.length } : STATIONS[this.stationIndex];
  }

  /** Is the recorded-music station tuned in? */
  get studioActive(): boolean {
    return this.stationIndex === STATIONS.length && this.studio.length > 0;
  }

  /** What the radio card shows under the station name. */
  get trackLabel(): string {
    if (this.studioActive) {
      const tr = this.studio[this.trackIndex % this.studio.length];
      return tr.artist ? `${tr.title} · ${tr.artist}` : tr.title;
    }
    return `track ${String(this.trackIndex + 1).padStart(2, '0')} / ${String(this.station.tracks).padStart(2, '0')}`;
  }

  /** Record what the game plays for a while (tools/render-music.mjs uses this to render tracks). */
  record(seconds: number, mime = 'audio/webm;codecs=opus'): Promise<Blob | null> {
    const ctx = this.ctx;
    if (!ctx || typeof MediaRecorder === 'undefined') return Promise.resolve(null);
    const dest = ctx.createMediaStreamDestination();
    // Music only (effects off), lifted to a healthy level for a file.
    const lift = ctx.createGain();
    lift.gain.value = 1.6;
    const sfx = this.sfxBus.gain.value;
    this.sfxBus.gain.value = 0;
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -4;
    limit.ratio.value = 20;
    limit.attack.value = 0.002;
    this.master.connect(lift).connect(limit).connect(dest);
    const rec = new MediaRecorder(dest.stream, { mimeType: mime, audioBitsPerSecond: 96_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    return new Promise((resolve) => {
      rec.onstop = () => {
        this.master.disconnect(lift);
        this.sfxBus.gain.value = sfx;
        resolve(new Blob(chunks, { type: mime }));
      };
      rec.start(1000);
      setTimeout(() => rec.stop(), seconds * 1000);
    });
  }

  /** Load the recorded soundtrack (public/music/manifest.json); none is fine. */
  async loadSoundtrack(base = import.meta.env?.BASE_URL ?? '/'): Promise<void> {
    try {
      const res = await fetch(`${base}music/manifest.json`, { cache: 'no-cache' });
      if (!res.ok) return;
      this.studio = cleanSoundtrack(await res.json()).map((t) => ({ ...t, file: `${base}${t.file}` }));
      // The recorded soundtrack is what the game opens with (B still tunes through the live stations).
      if (this.studio.length && !this.stationPicked) {
        this.stationIndex = STATIONS.length;
        this.trackIndex = 0;
        this.syncStudio();
      }
    } catch {
      this.studio = [];
    }
  }

  /** Play or pause the recorded track to match the radio (through the music bus, so volume and muffling apply). */
  private syncStudio(): void {
    const ctx = this.ctx;
    const want = this.studioActive && this.radioOn && !!ctx;
    if (!want) {
      this.studioEl?.pause();
      return;
    }
    if (!this.studioEl) {
      const el = new Audio();
      el.preload = 'auto';
      el.addEventListener('ended', () => this.nextTrack());
      this.studioGain = ctx!.createGain();
      this.studioGain.gain.value = this.musicVolume;
      ctx!.createMediaElementSource(el).connect(this.studioGain).connect(this.musicBus);
      this.studioEl = el;
    }
    const i = this.trackIndex % this.studio.length;
    if (this.studioTrack !== i) {
      this.studioTrack = i;
      this.studioEl.src = this.studio[i].file;
    }
    void this.studioEl.play().catch(() => undefined);
  }

  private get sixteenth(): number {
    return 60 / this.bpm / 4;
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || !this.def) return;
    while (this.nextStepTime < ctx.currentTime + 0.12) {
      if (this.step % 16 === 0 && this.pendingDef) {
        this.def = this.pendingDef;
        this.bpm = this.def.bpm;
        this.pendingDef = null;
      }
      this.playStep(this.step, this.nextStepTime);
      const swung = this.station.style === 'lofi' || this.station.style === 'jazz';
      const swing = swung && this.step % 2 === 0 ? 1.16 : swung ? 0.84 : 1;
      this.nextStepTime += this.sixteenth * swing;
      this.step++;
    }
    const barsPerTrack = 32;
    if (this.studioActive) {
      const el = this.studioEl;
      const len = el && Number.isFinite(el.duration) && el.duration > 0 ? el.duration : this.studio[this.trackIndex % this.studio.length]?.seconds ?? 0;
      this.trackProgress = el && len ? Math.min(1, el.currentTime / len) : 0;
      return;
    }
    this.trackProgress = (this.step % (barsPerTrack * 16)) / (barsPerTrack * 16);
    if (this.step % (barsPerTrack * 16) === 0 && this.step > 0) this.trackIndex = (this.trackIndex + 1) % this.station.tracks;
  }

  private chordDegrees(bar: number): number[] {
    const prog = PROGRESSIONS[(this.trackIndex + this.stationIndex * 5) % PROGRESSIONS.length];
    const root = prog[bar % prog.length];
    return [root, root + 2, root + 4, root + 6];
  }

  private degreeMidi(degree: number, octaveShift = 0): number {
    const def = this.def!;
    const scale = SCALES[def.scale];
    const oct = Math.floor(degree / 7);
    const idx = ((degree % 7) + 7) % 7;
    return def.root + (oct + octaveShift) * 12 + scale[idx];
  }

  private playStep(step: number, t: number): void {
    const bar = Math.floor(step / 16);
    const s16 = step % 16;
    const chord = this.chordDegrees(bar);
    if (s16 % 4 === 0) this.lastBeatTime = t;
    // A DJ's drum fill: a snare roll that builds over the last beat before the bar.
    if (this.fillSteps > 0) {
      this.fillSteps--;
      this.snare(t);
      if (this.fillSteps % 2 === 0) this.kick(t);
    }

    // A street musician nearby plays along live: the song's chords, in its tempo.
    if (this.busker.level > 0.02) this.buskerStep(s16, chord, t);
    // A recorded track is playing: the band and pad sit out (the picked-up notes still ring).
    if (this.studioActive && this.radioOn) return;
    // The pad always plays (quietly with the radio off) so notes have a bed.
    if (s16 === 0) {
      const padLevel = this.radioOn ? 0.05 : 0.025;
      for (const d of chord.slice(0, 3)) this.pad(midiToHz(this.degreeMidi(d, -1)), t, (60 / this.bpm) * 4, padLevel);
    }
    if (!this.radioOn) return;
    const style = this.station.style;
    const arpShape = ARPS[(this.trackIndex * 3 + this.stationIndex) % ARPS.length];

    if (style === 'lofi') {
      if (s16 === 0 || s16 === 10) this.kick(t);
      if (s16 === 4 || s16 === 12) this.snare(t);
      if (s16 % 2 === 0) this.hat(t, s16 % 4 === 2 ? 0.05 : 0.03);
      if (s16 === 0 || s16 === 8) this.bass(midiToHz(this.degreeMidi(chord[0], -2)), t, 0.45);
      if (s16 % 4 === 2) this.pluck(midiToHz(this.degreeMidi(chord[arpShape[(s16 / 2 + bar) % 8]], 0)), t, 0.035, 'sine');
    } else if (style === 'acoustic') {
      if (s16 % 2 === 0) this.pluck(midiToHz(this.degreeMidi(chord[[0, 2, 1, 2, 3, 2, 1, 2][s16 / 2]], 0)), t, 0.05, 'triangle');
      if (s16 === 0) this.bass(midiToHz(this.degreeMidi(chord[0], -2)), t, 0.8);
      if (s16 % 4 === 2) this.shaker(t);
    } else if (style === 'island') {
      // Serendib Beat: a four-on-the-floor with rabana-style hand drums and a bright arpeggio.
      if (s16 % 4 === 0) this.kick(t);
      if (s16 === 4 || s16 === 12) this.clap(t);
      if (s16 % 2 === 1) this.hat(t, 0.04);
      if ([0, 3, 6, 10, 13].includes(s16)) this.handDrum(t, s16 === 0 || s16 === 10 ? 'low' : 'high');
      if (s16 % 4 === 0 || s16 === 7 || s16 === 14) this.bass(midiToHz(this.degreeMidi(chord[s16 === 14 ? 2 : 0], -2)), t, 0.22);
      if (s16 % 2 === 0) this.pluck(midiToHz(this.degreeMidi(chord[arpShape[(s16 / 2 + bar) % 8]], 1)), t, 0.03, 'square', 0.25);
    } else if (style === 'baila') {
      // Baila: a bouncy 6/8 feel — bass on the one and the "and", strummed chords on the offbeats, a hand-drum shuffle.
      if (s16 % 8 === 0) this.kick(t);
      if (s16 % 8 === 0 || s16 % 8 === 6) this.bass(midiToHz(this.degreeMidi(chord[s16 % 8 === 6 ? 2 : 0], -2)), t, 0.25);
      if (s16 % 4 === 2) for (const d of chord.slice(0, 3)) this.pluck(midiToHz(this.degreeMidi(d, 0)), t, 0.022, 'triangle', 0.3);
      if ([0, 3, 6, 8, 11, 14].includes(s16)) this.handDrum(t, s16 % 8 === 0 ? 'low' : 'high');
      if (s16 % 4 === 0 && bar % 2 === 1) this.pluck(midiToHz(this.degreeMidi(chord[arpShape[s16 / 4]], 1)), t, 0.03, 'sawtooth', 0.35);
    } else if (style === 'chip') {
      // 8-Bit Brush: fast square-wave arpeggios, a triangle bass and noise-hat ticks.
      this.pluck(midiToHz(this.degreeMidi(chord[arpShape[s16 % 8]], 1)), t, 0.018, 'square', 0.12);
      if (s16 % 4 === 0) this.bass(midiToHz(this.degreeMidi(chord[0], -1)), t, 0.18);
      if (s16 === 0 || s16 === 8) this.kick(t);
      if (s16 === 4 || s16 === 12) this.snare(t);
      if (s16 % 2 === 1) this.hat(t, 0.02);
    } else if (style === 'jazz') {
      // Blue Hour Jazz: walking bass, ride-cymbal swing and soft seventh-chord comping.
      if (s16 % 4 === 0) this.bass(midiToHz(this.degreeMidi(chord[arpShape[s16 / 4 + (bar % 2) * 4]], -2)), t, 0.3);
      if (s16 % 4 === 0 || s16 % 8 === 6) this.hat(t, 0.035);
      if (s16 === 6 || s16 === 14) for (const d of chord) this.pluck(midiToHz(this.degreeMidi(d, 0)), t, 0.014, 'sine', 0.9);
      if (s16 === 4 || s16 === 12) this.snare(t);
    } else if (style === 'raga') {
      // Monsoon Raga: a drone on the tonic and fifth, tabla-style hand drums and a slow melodic line.
      if (s16 === 0) for (const d of [0, 4]) this.pad(midiToHz(this.degreeMidi(d, -1)), t, (60 / this.bpm) * 4, 0.03);
      if ([0, 3, 6, 8, 10, 12, 14].includes(s16)) this.handDrum(t, s16 === 0 || s16 === 8 ? 'low' : 'high');
      if (s16 % 4 === 0) this.pluck(midiToHz(this.degreeMidi(arpShape[(s16 / 4 + bar) % 8] + (bar % 4 === 3 ? 4 : 0), 1)), t, 0.035, 'sawtooth', 1.4);
    } else {
      if (s16 === 0 || s16 === 8) this.pluck(midiToHz(this.degreeMidi(chord[bar % 4] + 7, 0)), t, 0.03, 'sine', 2.5);
    }
    // Intensity layers: extra drive when the ride gets fast (any station).
    if (this.intensity > 0.55 && style !== 'island' && style !== 'chip') {
      if (s16 % 2 === 1) this.hat(t, 0.025 * this.intensity);
      if (s16 % 8 === 4) this.handDrum(t, 'high');
    }
    if (this.intensity > 0.8 && s16 % 4 === 0 && style === 'ambient') this.kick(t);
  }

  /** Time of the next 1/8 beat (with 1/16 fallback when the slot is taken). */
  private quantised(): number {
    const ctx = this.ctx!;
    const now = ctx.currentTime + 0.01;
    const eighth = this.sixteenth * 2;
    const base = this.nextStepTime - (this.step % 2) * this.sixteenth;
    let slot = Math.ceil((now - base) / eighth);
    let when = base + slot * eighth;
    if (slot === this.lastNoteSlot) {
      slot += 0.5;
      when = base + slot * eighth;
    }
    this.lastNoteSlot = slot;
    return Math.max(when, now);
  }

  // ————— DJ party mode —————

  /** Tempo and where we are in the beat (0..1), for lights that pulse with the music. */
  get beat(): { bpm: number; phase: number; bar: number } {
    const ctx = this.ctx;
    if (!ctx) return { bpm: this.bpm, phase: 0, bar: 0 };
    const len = 60 / this.bpm;
    const since = ctx.currentTime - this.lastBeatTime;
    const phase = ((since / len) % 1 + 1) % 1;
    return { bpm: this.bpm, phase, bar: Math.floor(this.step / 16) };
  }

  /** A drum fill over the next beat. */
  djFill(): void {
    this.fillSteps = 4;
  }

  /** The party air horn: three rising blasts. */
  airHorn(): void {
    const ctx = this.ctx;
    if (!ctx || this.sample('airhorn', { gain: 0.45, jitter: 0.02 })) return;
    const t0 = ctx.currentTime;
    [0, 0.18, 0.36].forEach((d, i) => {
      const t = t0 + d;
      for (const mul of [1, 1.5, 2.01]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(330 * mul * (i === 2 ? 1.12 : 1), t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.05, t + 0.02);
        g.gain.setValueAtTime(0.05, t + (i === 2 ? 0.4 : 0.12));
        g.gain.linearRampToValueAtTime(0, t + (i === 2 ? 0.5 : 0.16));
        o.connect(g).connect(this.sfxBus);
        o.start(t);
        o.stop(t + 0.6);
      }
    });
  }

  /** A record scratch: noise swept up and down. */
  scratch(): void {
    const ctx = this.ctx;
    if (!ctx || this.sample('scratch', { gain: 0.4 })) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 6;
    f.frequency.setValueAtTime(600, t);
    f.frequency.exponentialRampToValueAtTime(2600, t + 0.09);
    f.frequency.exponentialRampToValueAtTime(500, t + 0.2);
    f.frequency.exponentialRampToValueAtTime(2200, t + 0.28);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    src.connect(f).connect(g).connect(this.sfxBus);
    src.start(t);
    src.stop(t + 0.36);
  }

  /** Tune to a station and track (a record at home, or the DJ's choice). */
  tune(station: number, track: number): void {
    this.stationPicked = true;
    const count = STATIONS.length + (this.studio.length ? 1 : 0);
    this.stationIndex = ((station % count) + count) % count;
    this.trackIndex = Math.max(0, track) % Math.max(1, this.station.tracks);
    this.radioOn = true;
    this.syncStudio();
  }

  /** Stations the DJ can pick from (names, in order). */
  get stationNames(): string[] {
    return [...STATIONS.map((s) => s.name), ...(this.studio.length ? [STUDIO_STATION.name] : [])];
  }

  // ————— fishing —————

  /** The float plops into the water. */
  plop(): void {
    if (!this.ctx || this.sample('plop', { gain: 0.35, jitter: 0.08 })) return;
    const t = this.ctx.currentTime;
    this.noiseHit(t, 'lowpass', 900, 0.12, 0.12, this.sfxBus);
    this.blip(420, 0.08, 'sine', 0.05);
  }

  /** A fish on the line: a quick splash. */
  splash(): void {
    if (!this.ctx || this.sample('splash', { gain: 0.4 })) return;
    const t = this.ctx.currentTime;
    this.noiseHit(t, 'bandpass', 1800, 0.18, 0.25, this.sfxBus);
    this.noiseHit(t + 0.05, 'lowpass', 500, 0.14, 0.2, this.sfxBus);
  }

  /** The reel clicking while you wind in. */
  reelClick(): void {
    if (!this.ctx || this.sample('reel', { gain: 0.14, jitter: 0.1 })) return;
    this.noiseHit(this.ctx.currentTime, 'highpass', 4200, 0.03, 0.015, this.sfxBus);
  }

  /** A collected note: music box, pitch in key, on the beat (docs/07 §3). */
  playNote(midi: number, velocity = 1): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = this.quantised();
    const box = this.samples?.entry('musicbox');
    if (box?.root && this.sample('musicbox', { gain: 0.42 * this.noteVolume * velocity, rate: Math.pow(2, (midi + 12 - box.root) / 12), jitter: 0, when: t }, this.noteBus)) return;
    const f = midiToHz(midi + 12);
    const out = ctx.createGain();
    out.gain.value = 0.16 * this.noteVolume * velocity;
    out.connect(this.noteBus);
    const partials: [number, number, number][] = [
      [1, 1, 1.4],
      [2.0, 0.35, 0.8],
      [3.0, 0.14, 0.5],
      [4.16, 0.08, 0.3],
    ];
    for (const [mul, gain, decay] of partials) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f * mul;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + decay + 0.05);
    }
  }

  /** Phrase sealed: a little rising arpeggio. */
  chime(rootMidi: number): void {
    [0, 4, 7, 12].forEach((iv, i) => setTimeout(() => this.playNote(rootMidi + iv, 0.8), i * 70));
  }

  // ————— instruments —————

  private pad(freq: number, t: number, dur: number, level: number): void {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1100;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level * this.musicVolume, t + 0.4);
    g.gain.setValueAtTime(level * this.musicVolume, t + dur - 0.3);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.4);
    filter.connect(g).connect(this.musicBus);
    for (const detune of [-7, 7]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      o.detune.value = detune;
      o.connect(filter);
      o.start(t);
      o.stop(t + dur + 0.5);
    }
  }

  /** A street musician close by (0..1 by distance), playing guitar or a geta bera drum along with the radio's song. */
  busker: { level: number; kind: 'guitar' | 'drum' } = { level: 0, kind: 'guitar' };

  private buskerStep(s16: number, chord: number[], t: number): void {
    const ctx = this.ctx!;
    const lv = this.busker.level * this.ambienceVolume;
    if (this.busker.kind === 'guitar') {
      // A strummed acoustic: down-strums on the beat, a lighter up-strum on the "and".
      if (![0, 6, 8, 12, 14].includes(s16)) return;
      const up = s16 === 6 || s16 === 14;
      // A recorded strum, retuned to the chord (a major or a minor take).
      const minor = this.degreeMidi(chord[0] + 2) - this.degreeMidi(chord[0]) === 3;
      const take = this.samples?.entry(minor ? 'guitar-minor' : 'guitar-major');
      if (take?.root) {
        let root = this.degreeMidi(chord[0], -1);
        while (root - take.root > 6) root -= 12;
        while (take.root - root > 6) root += 12;
        if (this.sample(minor ? 'guitar-minor' : 'guitar-major', { gain: (up ? 0.12 : 0.22) * lv, rate: Math.pow(2, (root - take.root) / 12), jitter: 0.003, when: t })) return;
      }
      const notes = [0, 1, 2, 3].map((i) => midiToHz(this.degreeMidi(chord[i % chord.length], i === 0 ? -1 : 0)));
      (up ? [...notes].reverse() : notes).forEach((f, i) => {
        const at = t + i * 0.014;
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2600, at);
        lp.frequency.exponentialRampToValueAtTime(700, at + 0.3);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime((up ? 0.012 : 0.02) * lv, at + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.7);
        o.connect(lp).connect(g).connect(this.sfxBus);
        o.start(at);
        o.stop(at + 0.75);
      });
    } else {
      // A geta bera: deep strokes on one end, sharp slaps on the other.
      const low = [0, 6, 8].includes(s16);
      const high = [3, 10, 12, 14].includes(s16);
      if (!low && !high) return;
      if (this.sample(low ? 'drum-low' : 'drum-high', { gain: (low ? 0.45 : 0.32) * lv, when: t })) return;
      const o = ctx.createOscillator();
      const f0 = low ? 95 : 240;
      o.frequency.setValueAtTime(f0 * 1.7, t);
      o.frequency.exponentialRampToValueAtTime(f0, t + 0.05);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16 * lv, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (low ? 0.4 : 0.14));
      o.connect(g).connect(this.sfxBus);
      o.start(t);
      o.stop(t + 0.45);
      if (high) this.noiseHit(t, 'bandpass', 2400, 0.05 * lv, 0.05, this.sfxBus);
    }
  }

  private pluck(freq: number, t: number, level: number, type: OscillatorType, decay = 0.6): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level * this.musicVolume, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g).connect(this.musicBus);
    o.start(t);
    o.stop(t + decay + 0.05);
  }

  private bass(freq: number, t: number, dur: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16 * this.musicVolume, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.musicBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private kick(t: number): void {
    if (this.sample('kick', { gain: 0.55 * this.musicVolume, jitter: 0.01, when: t }, this.musicBus)) return;
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32 * this.musicVolume, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g).connect(this.musicBus);
    o.start(t);
    o.stop(t + 0.3);
  }

  private clap(t: number): void {
    if (this.sample('clap', { gain: 0.3 * this.musicVolume, when: t }, this.musicBus)) return;
    for (const d of [0, 0.012, 0.024]) this.noiseHit(t + d, 'bandpass', 1400, 0.09 * this.musicVolume, 0.12);
  }

  /** A rabana / tabla-like hand drum: a pitched thump with a skin slap. */
  private handDrum(t: number, kind: 'low' | 'high'): void {
    if (this.sample(kind === 'low' ? 'drum-low' : 'drum-high', { gain: (kind === 'low' ? 0.42 : 0.3) * this.musicVolume, when: t }, this.musicBus)) return;
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const f0 = kind === 'low' ? 110 : 260;
    o.frequency.setValueAtTime(f0 * 1.6, t);
    o.frequency.exponentialRampToValueAtTime(f0, t + 0.04);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18 * this.musicVolume, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'low' ? 0.35 : 0.16));
    o.connect(g).connect(this.musicBus);
    o.start(t);
    o.stop(t + 0.4);
    this.noiseHit(t, 'highpass', 3000, 0.03 * this.musicVolume, 0.04);
  }

  // ————— game SFX (milestone 7) —————

  /** Car door: a latch click and a thud. */
  door(): void {
    if (!this.ctx || this.sample('door', { gain: 0.4 })) return;
    const t = this.ctx.currentTime;
    this.noiseHit(t, 'highpass', 2500, 0.06, 0.03, this.sfxBus);
    this.noiseHit(t + 0.03, 'lowpass', 280, 0.22, 0.18, this.sfxBus);
  }

  /** Loot chest: a sparkle that grows with rarity (0 common … 3 legendary). */
  loot(rarity: number): void {
    if (this.sample('loot', { gain: 0.3 + rarity * 0.05, rate: 1 + rarity * 0.04, jitter: 0.01 })) return;
    const base = [72, 74, 76, 79][rarity] ?? 72;
    const steps = [0, 4, 7, 12, 16, 19].slice(0, 3 + rarity);
    steps.forEach((iv, i) => setTimeout(() => this.playNote(base + iv, 0.7 + rarity * 0.1), i * (rarity >= 3 ? 90 : 70)));
    if (rarity >= 2 && this.ctx) this.noiseHit(this.ctx.currentTime + 0.3, 'highpass', 6000, 0.05, 0.8, this.sfxBus);
  }

  /** A secret found: a little mysterious motif. */
  secret(): void {
    if (this.sample('secret', { gain: 0.4, jitter: 0.01 })) return;
    [0, 3, 7, 10, 14].forEach((iv, i) => setTimeout(() => this.playNote(69 + iv, 0.8), i * 110));
  }

  /** Checkpoint passed. */
  checkpoint(): void {
    if (this.sample('checkpoint', { gain: 0.32, jitter: 0.01 })) return;
    this.blip(988, 0.07, 'square', 0.05);
    setTimeout(() => this.blip(1319, 0.1, 'square', 0.05), 70);
  }

  /** Boost ignition: whoosh plus a rising tone. */
  boostStart(): void {
    const ctx = this.ctx;
    if (!ctx || this.sample('boost', { gain: 0.38 })) return;
    const t = ctx.currentTime;
    this.noiseHit(t, 'bandpass', 1200, 0.15, 0.6, this.sfxBus);
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(200, t);
    o.frequency.exponentialRampToValueAtTime(900, t + 0.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.03, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + 0.5);
  }

  /** An animal nearby (0..1 by distance). */
  animal(call: 'bark' | 'meow' | 'caw' | 'moo' | 'trumpet', level: number): void {
    this.ambience?.animal(call, level * this.ambienceVolume);
  }

  /** A child giggling from a hiding place (0..1 by distance). */
  giggle(level: number): void {
    this.ambience?.giggle(level * this.ambienceVolume);
  }

  /** A crowd-ish burst of claps (stunts). */
  cheer(): void {
    if (!this.ctx || this.sample('cheer', { gain: 0.4 })) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 14; i++) this.noiseHit(t + Math.random() * 0.6, 'bandpass', 1200 + Math.random() * 900, 0.05, 0.1, this.sfxBus);
  }

  /** Bumping into something solid. */
  bump(): void {
    if (!this.ctx || this.sample('bump', { gain: 0.45, jitter: 0.08 })) return;
    const t = this.ctx.currentTime;
    this.noiseHit(t, 'lowpass', 220, 0.3, 0.25, this.sfxBus);
    this.noiseHit(t, 'bandpass', 2400, 0.05, 0.08, this.sfxBus);
  }

  /** Mission complete: a short rising fanfare. */
  fanfare(): void {
    if (this.sample('win', { gain: 0.42, jitter: 0 })) return;
    [[60, 0], [64, 120], [67, 240], [72, 380], [76, 380], [79, 380]].forEach(([n, d]) => setTimeout(() => this.playNote(n, 0.9), d));
  }

  /** Festival drums nearby (0..1): the perahera's davul and thammattama. */
  festival = 0;
  private festivalNext = 0;
  private festivalStep = 0;

  private festivalDrums(t: number): void {
    const level = this.festival * this.ambienceVolume;
    const bed = this.ambience?.bed('festival');
    if (bed) bed.gain.setTargetAtTime(level * 0.55, t, 0.4);
    if (level < 0.02 || bed) {
      this.festivalNext = t;
      return;
    }
    // A driving 12/8 pattern: deep davul, sharp thammattama, a cymbal on the off-beats.
    const step = 60 / 132 / 3;
    if (this.festivalNext < t) this.festivalNext = t + 0.02;
    while (this.festivalNext < t + 0.12) {
      const at = this.festivalNext;
      const i = this.festivalStep % 12;
      if (i === 0 || i === 6 || i === 9) this.drumHit(at, 95, 0.32 * level, 0.35);
      if (i === 3 || i === 5 || i === 8 || i === 11) this.drumHit(at, 330, 0.18 * level, 0.09);
      if (i % 3 === 2) this.noiseHit(at, 'highpass', 6500, 0.05 * level, 0.18, this.sfxBus);
      this.festivalNext += step;
      this.festivalStep++;
    }
  }

  private drumHit(t: number, f0: number, level: number, decay: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(f0 * 1.7, t);
    o.frequency.exponentialRampToValueAtTime(f0, t + 0.05);
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + decay + 0.05);
    this.noiseHit(t, 'bandpass', f0 * 8, level * 0.25, 0.04, this.sfxBus);
  }

  /** Firework: a rising whistle, then a boom and crackle `delay` seconds later. */
  firework(delay = 1.1): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    if (this.samples?.has('fw-launch') && this.samples.has('fw-boom')) {
      this.sample('fw-launch', { gain: 0.3, rate: Math.min(1.4, Math.max(0.8, 1 / delay)) });
      this.sample('fw-boom', { gain: 0.5, jitter: 0.1, when: t + delay, pan: Math.random() * 0.8 - 0.4 });
      return;
    }
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(900, t);
    o.frequency.exponentialRampToValueAtTime(2600, t + delay * 0.9);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.03, t + 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + delay);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + delay + 0.05);
    this.noiseHit(t + delay, 'lowpass', 180, 0.4, 0.9, this.sfxBus);
    for (let i = 0; i < 16; i++) this.noiseHit(t + delay + 0.15 + Math.random() * 0.9, 'highpass', 4000 + Math.random() * 3000, 0.04, 0.05, this.sfxBus);
  }

  /** Soft click for menus. */
  uiClick(): void {
    if (this.sample('click', { gain: 0.16, jitter: 0.05 })) return;
    this.blip(1500, 0.025, 'triangle', 0.03);
  }

  private noiseHit(t: number, type: BiquadFilterType, freq: number, level: number, dur: number, bus?: GainNode): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(bus ?? this.musicBus);
    src.start(t, Math.random());
    src.stop(t + dur + 0.02);
  }

  private snare(t: number): void {
    if (this.sample('snare', { gain: 0.3 * this.musicVolume, when: t }, this.musicBus)) return;
    this.noiseHit(t, 'bandpass', 1800, 0.12 * this.musicVolume, 0.16);
  }

  private hat(t: number, level: number): void {
    if (this.sample('hat', { gain: level * 5 * this.musicVolume, jitter: 0.06, when: t }, this.musicBus)) return;
    this.noiseHit(t, 'highpass', 7000, level * this.musicVolume, 0.05);
  }

  private shaker(t: number): void {
    if (this.sample('shaker', { gain: 0.16 * this.musicVolume, when: t }, this.musicBus)) return;
    this.noiseHit(t, 'highpass', 5000, 0.04 * this.musicVolume, 0.09);
  }

  // ————— effects —————

  /** Play a recorded one-shot if it has loaded; false means "use the synth". */
  private sample(key: string, o: PlayOpts = {}, bus: AudioNode = this.sfxBus): boolean {
    return !!(this.ctx && this.samples?.play(key, bus, o));
  }

  blip(freq: number, dur: number, type: OscillatorType = 'sine', level = 0.1): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  hop(): void {
    const ctx = this.ctx;
    if (!ctx || this.sample('hop', { gain: 0.28, jitter: 0.08 })) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(520, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + 0.2);
  }

  land(strength: number): void {
    if (!this.ctx || this.sample('land', { gain: 0.4 * strength, rate: 1.15 - strength * 0.25 })) return;
    this.noiseHit(this.ctx.currentTime, 'lowpass', 300, 0.15 * strength, 0.2, this.sfxBus);
  }

  thud(): void {
    if (!this.ctx || this.sample('thud', { gain: 0.38 })) return;
    this.noiseHit(this.ctx.currentTime, 'lowpass', 600, 0.2, 0.25, this.sfxBus);
  }

  whoosh(): void {
    if (!this.ctx || this.sample('whoosh', { gain: 0.32, jitter: 0.08 })) return;
    this.noiseHit(this.ctx.currentTime, 'bandpass', 900, 0.18, 0.5, this.sfxBus);
  }

  /** Rolling thunder: low noise with a long tail, quieter and later when far away. */
  thunder(distance: number): void {
    const ctx = this.ctx;
    if (!ctx || this.sample(distance < 1.2 ? 'thunder-near' : 'thunder-far', { gain: 0.75 / (0.6 + distance), rate: 1.05 - distance * 0.05, jitter: 0.03, pan: Math.random() * 0.6 - 0.3 })) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(900 / (1 + distance), t);
    f.frequency.exponentialRampToValueAtTime(90, t + 2.5);
    const g = ctx.createGain();
    const level = 0.45 / (0.6 + distance);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.05 + distance * 0.1);
    g.gain.exponentialRampToValueAtTime(level * 0.4, t + 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3 + distance);
    src.connect(f).connect(g).connect(this.sfxBus);
    src.start(t, Math.random());
    src.stop(t + 3.2 + distance);
  }

  /** A short clunk on a gear change (realistic handling). */
  gearShift(): void {
    if (!this.ctx || this.sample('gear', { gain: 0.16, jitter: 0.06 })) return;
    this.noiseHit(this.ctx.currentTime, 'bandpass', 400, 0.05, 0.08, this.sfxBus);
  }

  /** Fit the current vehicle's engine sound and horn. */
  setVehicleSounds(engine: EngineSound, horn: HornSound): void {
    this.engineName = ENGINE_PROFILES[engine] ? engine : 'classic';
    this.engineProfile = ENGINE_PROFILES[this.engineName];
    this.hornSound = HORN_PROFILES[horn] ? horn : 'toot';
    if (!this.ctx) return;
    this.engineOsc.type = this.engineProfile.wave;
    this.engineOsc2.type = this.engineProfile.wave2;
    this.engineSubGain.gain.value = this.engineProfile.sub;
    this.fitEngineLoop();
  }

  /** Swap in the recorded engine loop for the fitted engine (if it has loaded). */
  private fitEngineLoop(): void {
    const key = `eng-${this.engineName}`;
    if (!this.samples || this.engineLoopKey === key) return;
    const loop = this.samples.loop(key, this.sfxBus);
    if (!loop) return;
    if (this.engineLoop) {
      const old = this.engineLoop;
      old.gain.gain.setTargetAtTime(0, this.ctx!.currentTime, 0.05);
      setTimeout(() => old.src.stop(), 400);
    }
    this.engineLoop = loop;
    this.engineLoopKey = key;
  }

  honk(midi: number, horn: HornSound = this.hornSound): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const h = HORN_PROFILES[horn] ?? HORN_PROFILES.toot;
    const name = HORN_PROFILES[horn] ? horn : 'toot';
    if (this.sample(`horn-${name}`, { gain: 0.38, rate: Math.min(1.2, Math.max(0.85, Math.pow(2, (midi - 60) / 12))), jitter: 0.01 })) return;
    const t0 = ctx.currentTime;
    const root = midi + h.octave * 12;
    for (const n of h.notes) {
      const t = t0 + n.t;
      const o = ctx.createOscillator();
      o.type = h.wave;
      o.frequency.setValueAtTime(midiToHz(root + n.at), t);
      if (h.bend) o.frequency.linearRampToValueAtTime(midiToHz(root + n.at + h.bend), t + n.len);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = h.cut;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(h.level, t + 0.02);
      if (h.ring) g.gain.exponentialRampToValueAtTime(0.0005, t + n.len);
      else {
        g.gain.setValueAtTime(h.level, t + n.len * 0.8);
        g.gain.linearRampToValueAtTime(0, t + n.len);
      }
      o.connect(f).connect(g).connect(this.sfxBus);
      o.start(t);
      o.stop(t + n.len + 0.05);
    }
  }

  /**
   * A footstep: walking is a soft scuff, running a heavier heel-and-toe pair.
   * `soft` for grass and earth (duller), otherwise stone and boards.
   */
  footstep(run = false, soft = false): void {
    if (!this.ctx || this.sample(`${run ? 'run' : 'step'}-${soft ? 'soft' : 'hard'}`, { gain: run ? 0.3 : 0.22, jitter: 0.08 })) return;
    const t = this.ctx.currentTime;
    const f = (soft ? 650 : 1200) + Math.random() * 400;
    const level = run ? 0.085 : 0.05;
    this.noiseHit(t, 'bandpass', f, level, run ? 0.05 : 0.06, this.sfxBus);
    this.noiseHit(t, 'lowpass', soft ? 180 : 260, level * (run ? 1.4 : 0.8), 0.07, this.sfxBus);
    if (run) this.noiseHit(t + 0.045, 'bandpass', f * 1.3, level * 0.6, 0.035, this.sfxBus);
  }

  /** A quiet moment (0..1): the radio steps back and the calm pad comes in (see Ambience). */
  calm = 0;

  /** Reaching a checkpoint: a paper "slap" and a bright rising three-note arpeggio. */
  stamp(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (!this.sample('stamp', { gain: 0.38 })) {
      this.noiseHit(t, 'lowpass', 320, 0.16, 0.12, this.sfxBus);
      this.noiseHit(t, 'bandpass', 2400, 0.05, 0.05, this.sfxBus);
    }
    [79, 83, 86, 91].forEach((n, i) => setTimeout(() => this.playNote(n, 0.75), 90 + i * 85));
  }

  /** Sitting down at a viewpoint: a soft open chord, like a deep breath. */
  settle(): void {
    [60, 67, 72, 76, 79].forEach((n, i) => setTimeout(() => this.playNote(n, 0.45), i * 140));
  }

  /** Continuous beds, called every frame. */
  update(speed: number, boosting: boolean, driving: boolean, rain: number, height: number, rpm?: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const ep = this.engineProfile;
    const hum = driving ? this.engineVolume * 0.06 * ep.level : 0;
    // Realistic handling drives the pitch from engine rpm (gear changes drop it).
    const base = rpm !== undefined ? 28 + rpm * 0.013 + (boosting ? 20 : 0) : 38 + speed * 1.6 + (boosting ? 30 : 0);
    const f = ep.pitch * base;
    const eng = this.engineLoop;
    if (eng) {
      // The recorded engine: pitched up with revs, louder with speed (a bicycle only whirrs when moving, a burner roars with the throttle).
      const name = this.engineName;
      const level = name === 'pedal' ? Math.min(1, speed / 12) : name === 'burner' ? 0.25 + 0.75 * this.throttle : 0.45 + Math.min(1, speed / 50) * 0.75;
      const loud = ep.level > 0 ? Math.sqrt(ep.level) : 1;
      eng.gain.gain.setTargetAtTime(driving ? this.engineVolume * 0.7 * loud * level : 0, t, 0.1);
      const rate = name === 'pedal' ? 0.8 + Math.min(speed, 40) / 40 * 0.6 : name === 'burner' ? 0.9 + this.throttle * 0.2 : 0.7 + Math.max(0, base - 38) / 96 * 0.9;
      eng.src.playbackRate.setTargetAtTime(Math.min(2, Math.max(0.5, rate)), t, 0.08);
      this.engineGain.gain.setTargetAtTime(0, t, 0.1);
    } else this.engineGain.gain.setTargetAtTime(hum * (0.5 + Math.min(1, speed / 50) * 0.7), t, 0.1);
    this.engineOsc.frequency.setTargetAtTime(f, t, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(f * 0.5 + 1.5, t, 0.08);
    this.engineSub.frequency.setTargetAtTime(f * 0.25, t, 0.08);
    this.intakeFilter.frequency.setTargetAtTime(f * 6, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime((300 + speed * 12 + (boosting ? 500 : 0)) * ep.bright, t, 0.1);
    const windLevel = this.windVolume * (Math.min(1, speed / 60) * 0.12 + Math.min(1, height / 250) * 0.05);
    const rollLevel = driving ? this.engineVolume * Math.min(1, speed / 35) * 0.07 : 0;
    const { windrush, tyres, rain: rainBed } = this.beds;
    if (windrush) {
      windrush.gain.gain.setTargetAtTime(windLevel * 2.4, t, 0.3);
      windrush.src.playbackRate.setTargetAtTime(0.85 + Math.min(speed, 80) / 200, t, 0.3);
    }
    if (tyres) {
      tyres.gain.gain.setTargetAtTime(rollLevel * 2.2, t, 0.15);
      tyres.src.playbackRate.setTargetAtTime(0.8 + Math.min(speed, 60) / 120, t, 0.2);
    }
    rainBed?.gain.gain.setTargetAtTime(rain * 0.32, t, 0.5);
    this.windGain.gain.setTargetAtTime(windrush ? 0 : windLevel, t, 0.3);
    this.rollGain.gain.setTargetAtTime(tyres ? 0 : rollLevel, t, 0.15);
    this.rollFilter.frequency.setTargetAtTime(120 + Math.min(speed, 60) * 5, t, 0.2);
    this.windFilter.frequency.setTargetAtTime(300 + speed * 18, t, 0.3);
    this.rainGain.gain.setTargetAtTime(rainBed ? 0 : rain * 0.06, t, 0.5);
    // The music steps back while a DJ talks.
    const duck = t < this.duckUntil ? 0.5 : 1;
    this.musicBus.gain.setTargetAtTime((1 - this.calm * 0.65) * duck, t, t < this.duckUntil ? 0.15 : 1.2);
    this.studioGain?.gain.setTargetAtTime(this.musicVolume, t, 0.1);
    this.finaleDuck?.gain.setTargetAtTime(t < this.duckUntil ? 0.6 : 1, t, t < this.duckUntil ? 0.2 : 0.9);
    this.noteBus.gain.setTargetAtTime(1, t, 0.3);
    // Music opens up as the ride gets intense; muffled when musicOpen drops (menus, pause).
    // A DJ's low-pass sweep closes the music filter further; a high-pass sweep thins it out.
    const lowDj = this.dj.filter < 0 ? Math.pow(1 + this.dj.filter, 2) * 0.97 + 0.03 : 1;
    this.musicFilter.frequency.setTargetAtTime(((1200 + this.intensity * 9000) * this.musicOpen + 250) * lowDj, t, 0.12);
    this.djHigh.frequency.setTargetAtTime(this.dj.filter > 0 ? 10 + Math.pow(this.dj.filter, 2) * 2600 : 10, t, 0.12);
    this.djEchoGain.gain.setTargetAtTime(this.dj.echo * 0.55, t, 0.1);
    this.djEcho.delayTime.setTargetAtTime(this.sixteenth * 3, t, 0.2);
    this.ambience?.update(1 / 60);
    this.festivalDrums(t);
    if (!driving) {
      this.intakeGain.gain.setTargetAtTime(0, t, 0.1);
      this.screechGain.gain.setTargetAtTime(0, t, 0.05);
      this.beds.screech?.gain.gain.setTargetAtTime(0, t, 0.05);
    }

    // Beat pulse for the gramophone horn.
    const beat = 60 / this.bpm;
    const since = t - this.lastBeatTime;
    this.beatPulse = this.radioOn ? Math.max(0, 1 - Math.abs(since) / (beat * 0.5)) : 0;
  }

  dispose(): void {
    if (this.timer !== null) clearInterval(this.timer);
    void this.ctx?.close();
  }
}

function makeImpulse(ctx: AudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  return buf;
}
