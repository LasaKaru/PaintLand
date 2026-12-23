import { describe, expect, it } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { FALLBACK_LINE_SECONDS, endingShot, planEnding, type Bench, type Shot } from '../src/gameplay/Ending';
import { STORY_ENDING, STORY_ENDING_LINES } from '../src/gameplay/Story';

const bench: Bench = { x: 0, y: 10, z: 88, yaw: Math.PI, radius: 380 };
const from: Shot = { pos: { x: 0, y: 12, z: 84 }, look: { x: 0, y: 6, z: 128 } };
const dist = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe('the ending', () => {
  it('has one subtitle per narrated line, together making the story ending', () => {
    expect(STORY_ENDING_LINES).toHaveLength(FALLBACK_LINE_SECONDS.length);
    expect(STORY_ENDING_LINES.join(' ')).toBe(STORY_ENDING);
    expect(STORY_ENDING_LINES[1]).toContain('friends,” she says');
  });

  it('times the lines from the recordings, in order and without overlap, then the card', () => {
    const p = planEnding([10.9, 7.9, 1.8, 3.5]);
    for (let i = 1; i < p.lines.length; i++) expect(p.lines[i].at).toBeGreaterThan(p.lines[i - 1].at + p.lines[i - 1].dur);
    expect(p.lines[0].dur).toBeCloseTo(10.9);
    expect(p.paintTo).toBeGreaterThan(p.paintFrom);
    expect(p.bloomAt).toBeLessThan(p.lines[1].at);
    expect(p.signAt).toBeGreaterThan(p.lines[3].at + p.lines[3].dur);
    expect(p.cardAt).toBeGreaterThan(p.signAt);
    expect(p.shots[0]).toBeLessThan(p.shots[1]);
    expect(p.shots[1]).toBeLessThan(p.shots[2]);
    expect(p.cardAt).toBeLessThan(60);
  });

  it('falls back to reading time when the narration is missing', () => {
    const p = planEnding([0, 0, 0, 0]);
    expect(p.lines.map((l) => l.dur)).toEqual(FALLBACK_LINE_SECONDS);
  });

  it('starts from the bench view and moves smoothly, staying above ground', () => {
    const p = planEnding([10.9, 7.9, 1.8, 3.5]);
    const first = endingShot(0, p, bench, from);
    expect(dist(first.pos, from.pos)).toBeLessThan(0.01);
    let prev = first;
    for (let t = 0.05; t < p.cardAt + 30; t += 0.05) {
      const s = endingShot(t, p, bench, from);
      expect(dist(s.pos, prev.pos), `jump at ${t.toFixed(2)} s`).toBeLessThan(1.2);
      expect(s.pos.y).toBeGreaterThan(bench.y);
      expect(Number.isFinite(s.look.x + s.look.y + s.look.z)).toBe(true);
      prev = s;
    }
  });

  it('looks up at the sky while the brush paints, and cranes up over the island at the end', () => {
    const p = planEnding([10.9, 7.9, 1.8, 3.5]);
    const painting = endingShot((p.paintFrom + p.paintTo) / 2, p, bench, from);
    expect(painting.look.y - painting.pos.y).toBeGreaterThan(50);
    expect(painting.look.z).toBeGreaterThan(bench.z);
    const crane = endingShot(p.cardAt + 10, p, bench, from);
    expect(crane.pos.y - bench.y).toBeGreaterThan(10);
    expect(crane.pos.z).toBeLessThan(bench.z);
  });

  it('keeps still with reduced motion (just eases back and looks up)', () => {
    const p = planEnding([10.9, 7.9, 1.8, 3.5]);
    const a = endingShot(p.shots[1] + 1, p, bench, from, true);
    const b = endingShot(p.cardAt + 10, p, bench, from, true);
    expect(dist(a.pos, b.pos)).toBeLessThan(0.5);
  });

  it('ships its score', () => {
    const f = 'public/music/the-last-page.webm';
    expect(existsSync(f)).toBe(true);
    expect(statSync(f).size).toBeGreaterThan(200_000);
  });
});
