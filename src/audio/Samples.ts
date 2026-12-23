/**
 * Recorded sound effects, ambience loops and voices (public/sfx/manifest.json,
 * made with ElevenLabs). Everything here is optional: until a sound has loaded
 * (or if the browser can't decode it) the engine plays its procedural version.
 */

export interface SampleEntry {
  files: string[];
  /** Seamless loop region in seconds (the file has loop content on both sides). */
  loop?: [number, number];
  /** MIDI note of the recording, for pitched playback (music box, guitar). */
  root?: number;
}

const FILE = /^[a-z0-9][a-z0-9-]{0,60}\.(webm|ogg|opus|mp3|m4a|wav)$/;
const KEY = /^[a-z0-9][a-z0-9-]{0,40}$/;

/** Only well-formed entries with plain file names inside sfx/ (never another site). */
export function cleanSampleManifest(manifest: unknown): Record<string, SampleEntry> {
  const sounds = (manifest as { sounds?: unknown })?.sounds;
  const out: Record<string, SampleEntry> = {};
  if (!sounds || typeof sounds !== 'object') return out;
  for (const [key, v] of Object.entries(sounds as Record<string, unknown>).slice(0, 400)) {
    const e = v as Record<string, unknown>;
    if (!KEY.test(key) || !Array.isArray(e?.files)) continue;
    const files = e.files.filter((f): f is string => typeof f === 'string' && FILE.test(f)).slice(0, 8);
    if (!files.length) continue;
    const entry: SampleEntry = { files };
    const l = e.loop;
    if (Array.isArray(l) && l.length === 2 && l.every((n) => typeof n === 'number' && Number.isFinite(n)) && l[0] >= 0 && l[1] > l[0] + 0.05) entry.loop = [l[0], l[1]];
    if (typeof e.root === 'number' && e.root > 0 && e.root < 128) entry.root = e.root;
    out[key] = entry;
  }
  return out;
}

export interface PlayOpts {
  /** Linear gain (1 = as recorded). */
  gain?: number;
  /** Playback rate (pitch and speed). */
  rate?: number;
  /** Random ± spread on the rate, so repeats don't sound identical. */
  jitter?: number;
  /** Stereo position −1..1. */
  pan?: number;
  /** AudioContext time to start (default now). */
  when?: number;
  /** Which take (default a random one, never the same twice in a row). */
  take?: number;
}

/** A sample looping forever through its own gain (starts silent). */
export interface SampleLoop {
  src: AudioBufferSourceNode;
  gain: GainNode;
}

export class SampleBank {
  private readonly buffers = new Map<string, AudioBuffer[]>();
  private readonly entries = new Map<string, SampleEntry>();
  private readonly last = new Map<string, number>();
  private readonly ready = new Set<(key: string) => void>();
  /** Every sound that has finished loading. */
  loaded = 0;
  total = 0;

  constructor(private readonly ctx: AudioContext) {}

  /** Fetch and decode every sound (a few at a time). Missing or undecodable files are skipped. */
  async load(base: string, fetcher: typeof fetch = fetch): Promise<void> {
    let manifest: Record<string, SampleEntry>;
    try {
      const res = await fetcher(`${base}sfx/manifest.json`, { cache: 'no-cache' });
      if (!res.ok) return;
      manifest = cleanSampleManifest(await res.json());
    } catch {
      return;
    }
    const keys = Object.keys(manifest);
    this.total = keys.length;
    // Beds and the commonest effects first, so the world sounds right soonest.
    const first = (k: string): number => (k.startsWith('loop-') || k.startsWith('eng-') ? 0 : k.startsWith('dj-') || k.startsWith('hello-') ? 2 : 1);
    keys.sort((a, b) => first(a) - first(b));
    let next = 0;
    const worker = async (): Promise<void> => {
      while (next < keys.length) {
        const key = keys[next++];
        const e = manifest[key];
        const bufs: AudioBuffer[] = [];
        for (const f of e.files) {
          try {
            const res = await fetcher(`${base}sfx/${f}`);
            if (!res.ok) continue;
            bufs.push(await this.ctx.decodeAudioData(await res.arrayBuffer()));
          } catch {
            /* this browser can't play it: the synth stands in */
          }
        }
        if (!bufs.length) continue;
        this.entries.set(key, e);
        this.buffers.set(key, bufs);
        this.loaded++;
        for (const cb of this.ready) cb(key);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
  }

  /** Called as each sound becomes playable. */
  onReady(cb: (key: string) => void): void {
    this.ready.add(cb);
    for (const k of this.buffers.keys()) cb(k);
  }

  has(key: string): boolean {
    return this.buffers.has(key);
  }

  entry(key: string): SampleEntry | undefined {
    return this.entries.get(key);
  }

  /** Length of a take in seconds (0 if not loaded). */
  duration(key: string, take = 0): number {
    return this.buffers.get(key)?.[take]?.duration ?? 0;
  }

  private pick(key: string, bufs: AudioBuffer[], take?: number): AudioBuffer {
    if (take !== undefined) return bufs[Math.abs(take) % bufs.length];
    let i = Math.floor(Math.random() * bufs.length);
    if (bufs.length > 1 && i === this.last.get(key)) i = (i + 1) % bufs.length;
    this.last.set(key, i);
    return bufs[i];
  }

  /** Play a one-shot into `out`. Returns false (and plays nothing) if it isn't loaded. */
  play(key: string, out: AudioNode, o: PlayOpts = {}): AudioBufferSourceNode | null {
    const bufs = this.buffers.get(key);
    if (!bufs) return null;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.pick(key, bufs, o.take);
    const j = o.jitter ?? 0.04;
    src.playbackRate.value = Math.max(0.25, Math.min(4, (o.rate ?? 1) * (1 + (Math.random() * 2 - 1) * j)));
    const g = ctx.createGain();
    g.gain.value = o.gain ?? 1;
    let node: AudioNode = src.connect(g);
    if (o.pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      node = node.connect(p);
    }
    node.connect(out);
    src.start(Math.max(ctx.currentTime, o.when ?? 0));
    return src;
  }

  /** Start a seamless loop into `out`, silent until its gain is raised. */
  loop(key: string, out: AudioNode): SampleLoop | null {
    const bufs = this.buffers.get(key);
    if (!bufs) return null;
    const ctx = this.ctx;
    const buf = bufs[0];
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const [a, b] = this.entries.get(key)?.loop ?? [0, buf.duration];
    src.loopStart = Math.min(a, buf.duration);
    src.loopEnd = Math.min(b, buf.duration);
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(gain).connect(out);
    // Start somewhere random inside the loop so beds don't line up.
    src.start(ctx.currentTime, src.loopStart + Math.random() * Math.max(0, src.loopEnd - src.loopStart));
    return { src, gain };
  }
}
