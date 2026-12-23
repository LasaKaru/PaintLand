/**
 * The ending's script: when each narrated line, sound and shot happens, and
 * where the camera is at any moment. Pure (no scene, no audio), so the
 * timing can be tested; Game plays it.
 *
 *   0 s        the music starts; the camera eases back from the bench
 *   ~2.5 s     line 1 (Varna paints one stroke across the sky…)
 *   ~5 s       the brush crosses the sky in eight colours; the camera follows it
 *   ~12.5 s    the colours bloom; fireworks in the palette's colours
 *   then       line 2 (her friends… your name in the corner), over the shoulder
 *   then       line 3 (The storm is over.), the camera cranes up over the island
 *   then       line 4 (The roads are still there, waiting.)
 *   then       a pen signs your name; The End and the credits
 */
import { STROKE_HALF_ARC, STROKE_SECONDS } from '../render/SkyStroke';

export interface EndingPlan {
  /** When each narrated line starts and how long it is (seconds from the start). */
  lines: { at: number; dur: number }[];
  brushAt: number;
  paintFrom: number;
  paintTo: number;
  bloomAt: number;
  signAt: number;
  cardAt: number;
  /** When each camera shot begins: follow the brush, over the shoulder, the crane. */
  shots: [number, number, number];
}

/** Line lengths when the recordings are missing (the subtitles still need time to be read). */
export const FALLBACK_LINE_SECONDS = [9, 7.5, 3, 4];

export function planEnding(lineSeconds: number[]): EndingPlan {
  const dur = FALLBACK_LINE_SECONDS.map((f, i) => (lineSeconds[i] && lineSeconds[i] > 0.5 ? lineSeconds[i] : f));
  const lines: { at: number; dur: number }[] = [];
  lines.push({ at: 2.5, dur: dur[0] });
  const paintFrom = 5;
  const paintTo = paintFrom + STROKE_SECONDS;
  const bloomAt = paintTo;
  lines.push({ at: Math.max(lines[0].at + dur[0] + 1.2, bloomAt + 1.5), dur: dur[1] });
  lines.push({ at: lines[1].at + dur[1] + 1.6, dur: dur[2] });
  lines.push({ at: lines[2].at + dur[2] + 1.4, dur: dur[3] });
  const signAt = lines[3].at + dur[3] + 1.2;
  return {
    lines,
    brushAt: paintFrom - 0.4,
    paintFrom,
    paintTo,
    bloomAt,
    signAt,
    cardAt: signAt + 0.5,
    shots: [2, lines[1].at - 1, lines[2].at - 0.6],
  };
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Shot {
  pos: Vec3;
  look: Vec3;
}

/** The bench the ending is watched from: position (ground level), the view's yaw, and the stroke's radius. */
export interface Bench {
  x: number;
  y: number;
  z: number;
  yaw: number;
  radius: number;
}

const BLEND = 2.6;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function mix(a: Shot, b: Shot, k: number): Shot {
  const l = (p: Vec3, q: Vec3): Vec3 => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, z: p.z + (q.z - p.z) * k });
  return { pos: l(a.pos, b.pos), look: l(a.look, b.look) };
}

/**
 * Where the camera is `t` seconds into the ending. `from` is the shot the
 * ending started from (the bench view), so the first move is seamless.
 * With reduced motion the camera only eases back and looks up at the stroke.
 */
export function endingShot(t: number, plan: EndingPlan, b: Bench, from: Shot, reduced = false): Shot {
  const fx = -Math.sin(b.yaw);
  const fz = -Math.cos(b.yaw);
  const rx = -fz;
  const rz = fx;
  const at = (f: number, r: number, y: number): Vec3 => ({ x: b.x + fx * f + rx * r, y: b.y + y, z: b.z + fz * f + rz * r });
  const sky = b.radius * 0.36;

  // 1. Low behind the bench, looking up and following the brush across the sky.
  const follow = (): Shot => {
    const k = reduced ? 0.5 : smooth(plan.paintFrom, plan.paintTo, t);
    const settle = reduced ? 1 : smooth(plan.paintTo, plan.paintTo + 3, t);
    const a = ((k * 2 - 1) * 0.72 * (1 - settle)) * STROKE_HALF_ARC;
    const d = b.radius;
    return {
      pos: at(-6.5, 0.9, 1.5 + smooth(plan.paintFrom, plan.paintTo, t) * 0.6),
      look: at(Math.cos(a) * d, Math.sin(a) * d, sky * (0.9 + 0.1 * settle)),
    };
  };
  // 2. Over the right shoulder: you, small at the bottom left, under the painted sky.
  const shoulder = (): Shot => {
    const u = smooth(plan.shots[1], plan.shots[2] + BLEND, t);
    return { pos: at(-3.2, 2.4 + u * 0.9, 0.95 + u * 0.3), look: at(60, -4, 17) };
  };
  // 3. The crane: up and back, the bench small at the bottom of the frame at the edge of the world,
  //    the painted sky filling the rest; then a slow drift while the credits roll.
  const crane = (): Shot => {
    const u = smooth(plan.shots[2], plan.shots[2] + 10, t);
    const drift = Math.max(0, t - plan.shots[2] - 10) * 0.02;
    return { pos: at(-12 - u * 18, -3 + Math.sin(drift) * 6, 5 + u * 8), look: at(90, Math.sin(drift) * 14, 14 + u * 4) };
  };

  if (reduced) return mix(from, follow(), smooth(0, BLEND * 1.5, t));
  if (t < plan.shots[1]) return mix(from, follow(), smooth(plan.shots[0] - 2, plan.shots[0] + BLEND, t));
  if (t < plan.shots[2]) return mix(follow(), shoulder(), smooth(plan.shots[1], plan.shots[1] + BLEND, t));
  return mix(shoulder(), crane(), smooth(plan.shots[2], plan.shots[2] + BLEND * 1.6, t));
}
