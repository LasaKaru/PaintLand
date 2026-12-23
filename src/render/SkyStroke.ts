/**
 * The finale's brushstroke: eight watercolour ribbons, one per colour of the
 * Lost Palette, painted across the sky in front of the Edge of the World.
 *
 * Each ribbon is a band on a wide arc around the bench (so it faces the
 * viewer), drawn with a shader that reveals it from left to right behind a
 * glowing "wet" head, with ragged edges, bristle streaks, a darker pigment
 * rim and a dry-brush tail. After the ending the stroke stays in the sky,
 * a little fainter, as a keepsake.
 */
import * as THREE from 'three';

/** How long the whole stroke takes to cross the sky (seconds), and the stagger between colours. */
export const STROKE_SECONDS = 7.5;
const STAGGER = 0.32;
const SEGMENTS = 140;
/** Half the arc the stroke spans around the bench (radians). */
export const STROKE_HALF_ARC = 0.78;

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// The game draws into a G-buffer (colour + glow, normal + object id): write both like the sky does,
// so the stroke is lit as sky (no outlines or shadow) and only glows a little at its wet head.
const fragment = /* glsl */ `
  layout(location = 0) out highp vec4 gColor;
  layout(location = 1) out highp vec4 gNormal;
  uniform vec3 uColor;
  uniform float uProgress;
  uniform float uOpacity;
  uniform float uSeed;
  uniform float uTime;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  void main() {
    float u = vUv.x;
    float side = abs(vUv.y - 0.5) * 2.0;
    // The wet head: a wobbly front edge that sweeps from left to right.
    float head = uProgress * 1.12 - 0.06 + (noise(vec2(vUv.y * 7.0, uSeed)) - 0.5) * 0.05;
    float reveal = 1.0 - smoothstep(head - 0.035, head, u);
    // The stroke is thin where the brush lands and lifts, full in the middle.
    float taper = smoothstep(0.0, 0.08, u) * (1.0 - 0.55 * smoothstep(0.86, 1.0, u));
    // Ragged sides and bristle streaks.
    float rag = (0.78 + (noise(vec2(u * 22.0, uSeed * 3.1)) - 0.5) * 0.28) * mix(0.55, 1.0, taper);
    float body = 1.0 - smoothstep(rag - 0.2, rag, side);
    float bristle = 0.68 + 0.32 * noise(vec2(u * 2.5 + uSeed, vUv.y * 46.0));
    // Dry brush: gaps open up towards the tail.
    float dry = smoothstep(0.75, 1.0, u) * smoothstep(0.45, 0.75, noise(vec2(u * 9.0, vUv.y * 30.0 + uSeed)));
    float a = reveal * body * bristle * (1.0 - dry) * uOpacity;
    // Pigment pools at the edges (watercolour dries darker at its rim).
    float rim = smoothstep(rag - 0.32, rag - 0.05, side) * body;
    vec3 col = uColor * (1.0 - rim * 0.35) + vec3(0.05);
    // The wet head glows as it paints, and the stroke shimmers faintly after.
    float glow = exp(-pow((u - head) * 26.0, 2.0)) * body * step(0.001, uProgress) * (1.0 - step(1.0, uProgress));
    col += glow * 0.85;
    col += 0.06 * sin(uTime * 0.7 + u * 12.0 + uSeed) * body;
    gColor = vec4(col, clamp(a * 0.92 + glow * 0.5 * body, 0.0, 1.0));
    // Alpha 0 here leaves the normal buffer (sky) untouched under the blend.
    gNormal = vec4(0.5, 0.5, 0.5, 0.0);
  }
`;

export class SkyStroke {
  readonly group = new THREE.Group();
  private readonly ribbons: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = [];
  private centre = { x: 0, y: 0, z: 0, yaw: 0, radius: 380 };

  constructor(colours: string[]) {
    this.group.name = 'sky-stroke';
    this.group.visible = false;
    colours.forEach((hex, k) => {
      const material = new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        uniforms: {
          uColor: { value: new THREE.Color(hex) },
          uProgress: { value: 0 },
          uOpacity: { value: 1 },
          uSeed: { value: k * 1.7 + 0.3 },
          uTime: { value: 0 },
        },
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
        // Colour blends by coverage; the glow channel (colour alpha) fades under the stroke so it doesn't bloom.
        blending: THREE.CustomBlending,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
        side: THREE.DoubleSide,
        fog: false,
      });
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
      mesh.frustumCulled = false;
      mesh.renderOrder = 2;
      this.ribbons.push(mesh);
      this.group.add(mesh);
    });
  }

  /** Lay the stroke out in the sky in front of a bench at (x, y, z), looking along yaw. */
  place(x: number, y: number, z: number, yaw: number, radius = 380): void {
    this.centre = { x, y, z, yaw, radius };
    const n = this.ribbons.length;
    this.ribbons.forEach((mesh, k) => {
      mesh.geometry.dispose();
      mesh.geometry = ribbonGeometry(this.centre, (k - (n - 1) / 2) * 9, 11 + (k % 3) * 1.6, k);
    });
  }

  /** A point on the stroke's centre line at t ∈ [0, 1] (where the brush is). */
  pointAt(t: number, out: THREE.Vector3): THREE.Vector3 {
    return arcPoint(this.centre, t, 0, out);
  }

  /** Paint the stroke `seconds` after the brush first touches the sky. */
  paint(seconds: number, time: number): void {
    this.group.visible = true;
    const n = this.ribbons.length;
    const each = STROKE_SECONDS - STAGGER * (n - 1);
    this.ribbons.forEach((mesh, k) => {
      const u = mesh.material.uniforms;
      u.uProgress.value = Math.min(1, Math.max(0, (seconds - k * STAGGER) / each));
      u.uOpacity.value = 1;
      u.uTime.value = time;
    });
  }

  /** The finished stroke (after the ending), at the given strength. */
  painted(opacity: number, time: number): void {
    this.group.visible = opacity > 0;
    for (const mesh of this.ribbons) {
      const u = mesh.material.uniforms;
      u.uProgress.value = 1;
      u.uOpacity.value = opacity;
      u.uTime.value = time;
    }
  }

  hide(): void {
    this.group.visible = false;
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const m of this.ribbons) {
      m.geometry.dispose();
      m.material.dispose();
    }
  }
}

type Centre = { x: number; y: number; z: number; yaw: number; radius: number };

/** The stroke's arc: left to right across the view, rising in the middle with a painterly wave. */
function arcPoint(c: Centre, t: number, lift: number, out: THREE.Vector3): THREE.Vector3 {
  const fx = -Math.sin(c.yaw);
  const fz = -Math.cos(c.yaw);
  // Right as the viewer sees it.
  const rx = -fz;
  const rz = fx;
  const a = (t * 2 - 1) * STROKE_HALF_ARC;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const y = c.y + c.radius * 0.24 + c.radius * 0.14 * Math.sin(Math.PI * t) + c.radius * 0.018 * Math.sin(t * Math.PI * 3.2 + 0.6) + lift;
  return out.set(c.x + (fx * ca + rx * sa) * c.radius, y, c.z + (fz * ca + rz * sa) * c.radius);
}

function ribbonGeometry(c: Centre, offset: number, width: number, k: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= SEGMENTS; i++) {
    const t = i / SEGMENTS;
    // Each colour wavers a little on its own, like bristles of one brush.
    const wobble = Math.sin(t * 9 + k * 1.3) * 2.2 + Math.sin(t * 23 + k * 2.9) * 0.8;
    arcPoint(c, t, offset + wobble, p);
    pos.push(p.x, p.y - width / 2, p.z, p.x, p.y + width / 2, p.z);
    uv.push(t, 0, t, 1);
    if (i < SEGMENTS) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
