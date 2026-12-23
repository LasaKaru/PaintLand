import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { cleanSampleManifest } from '../src/audio/Samples';
import { HORN_PROFILES, ENGINE_PROFILES } from '../src/audio/VehicleSounds';
import { STATIONS } from '../src/audio/AudioEngine';

describe('recorded sound effects', () => {
  it('keeps only plain file names inside sfx/', () => {
    const ok = { files: ['door-1.webm'], loop: [0.1, 4.1], root: 84 };
    expect(cleanSampleManifest({ sounds: { door: ok } })).toEqual({ door: ok });
    for (const f of ['https://evil.example/x.webm', '../secret.webm', '/sfx/a.webm', 'a.exe', 'A B.webm'])
      expect(cleanSampleManifest({ sounds: { door: { files: [f] } } }), f).toEqual({});
    expect(cleanSampleManifest({ sounds: { 'Bad Key': { files: ['a.webm'] } } })).toEqual({});
    expect(cleanSampleManifest({ sounds: { door: { files: ['a.webm'], loop: [3, 1], root: 900 } } })).toEqual({ door: { files: ['a.webm'] } });
    expect(cleanSampleManifest(null)).toEqual({});
  });

  const m = JSON.parse(readFileSync(new URL('../public/sfx/manifest.json', import.meta.url), 'utf8'));
  const sounds = cleanSampleManifest(m);

  it('ships a valid manifest whose files all exist', () => {
    expect(Object.keys(sounds).length).toBe(Object.keys(m.sounds).length);
    for (const [key, e] of Object.entries(sounds)) {
      for (const f of e.files) expect(readFileSync(new URL(`../public/sfx/${f}`, import.meta.url)).length, `${key}/${f}`).toBeGreaterThan(500);
      if (key.startsWith('loop-') || key.startsWith('eng-')) expect(e.loop, key).toBeDefined();
    }
    expect(m.credit).toMatch(/ElevenLabs/);
  });

  it('has a recording for every horn, engine, station ident and game sound the engine asks for', () => {
    const need = [
      ...Object.keys(HORN_PROFILES).map((h) => `horn-${h}`),
      ...Object.keys(ENGINE_PROFILES).map((e) => `eng-${e}`),
      ...STATIONS.map((_, i) => `dj-${i}`),
      'dj-studio', 'hello-lanka', 'hello-japan', 'hello-mixed', 'vendor-kottu',
      'sky-brush', 'colour-bloom', 'sign-book', 'end-1', 'end-2', 'end-3', 'end-4',
      'door', 'loot', 'secret', 'checkpoint', 'boost', 'cheer', 'bump', 'win', 'fail', 'fw-launch', 'fw-boom', 'click', 'hop', 'land', 'thud',
      'whoosh', 'thunder-near', 'thunder-far', 'gear', 'stamp', 'airhorn', 'scratch', 'plop', 'splash', 'reel', 'radio', 'shutter', 'camera',
      'throw', 'splat', 'tea', 'sizzle', 'clank', 'pot-smash', 'lantern', 'paper-tap', 'musicbox', 'guitar-major', 'guitar-minor',
      'kick', 'snare', 'hat', 'clap', 'shaker', 'drum-low', 'drum-high', 'step-hard', 'step-soft', 'run-hard', 'run-soft',
      'bird-song', 'bird-koel', 'gull', 'frog', 'owl', 'far-horn', 'windchime', 'bark', 'meow', 'caw', 'moo', 'trumpet', 'laugh', 'giggle',
      ...['sea', 'leaves', 'crickets', 'city', 'crowd', 'water', 'wind', 'kottu', 'festival', 'windrush', 'tyres', 'rain', 'screech'].map((b) => `loop-${b}`),
    ];
    for (const k of need) expect(sounds[k], k).toBeDefined();
    expect(sounds.musicbox.root).toBeGreaterThan(0);
  });
});
