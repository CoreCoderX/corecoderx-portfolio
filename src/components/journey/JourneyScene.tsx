import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GRAPHITE_COLORS } from '../../data/profile';
import { JOURNEY, JOURNEY_NODE_T } from '../../data/journey';

export interface JourneySceneProps {
  /** Live scroll progress 0..1, read every frame (no React re-render). */
  progress: { current: number };
  isDark: boolean;
  reducedMotion?: boolean;
  className?: string;
  /** Fires only when the active chapter changes. */
  onActiveChange?: (index: number) => void;
}

/* ------------------------------------------------------------------ */
/* Path definition — a serpentine ribbon: centre → right → left → …    */
/* ------------------------------------------------------------------ */
const RIBBON_POINTS = [
  new THREE.Vector3(0, 0, 6),
  new THREE.Vector3(3.4, 0.35, -6),
  new THREE.Vector3(-3.4, 0.8, -17),
  new THREE.Vector3(3.4, 1.25, -29),
  new THREE.Vector3(-3.4, 1.7, -41),
  new THREE.Vector3(0, 2.1, -53),
  new THREE.Vector3(0, 2.5, -64),
];

const RIBBON_HALF_WIDTH = 0.62;
const RIBBON_THICKNESS = 0.06;
const RING_RADIUS = 1.5;
const CAMERA_HEIGHT = 1.12;

const BASE_COLOR = new THREE.Color(GRAPHITE_COLORS.primary);
const ACCENT_COLOR = new THREE.Color(GRAPHITE_COLORS.secondary);

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Arc-length parameter `u` whose curve point is closest to `target`. */
function findU(curve: THREE.CatmullRomCurve3, target: THREE.Vector3, samples = 4000): number {
  const p = new THREE.Vector3();
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i <= samples; i += 1) {
    const u = i / samples;
    curve.getPointAt(u, p);
    const d = p.distanceToSquared(target);
    if (d < bestD) {
      bestD = d;
      best = u;
    }
  }
  return best;
}

/** Builds a closed, thin box-strip ribbon that follows the curve. */
function buildRibbon(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  halfWidth: number,
  thickness: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3();
  const norm = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const ht = thickness / 2;

  for (let i = 0; i <= segments; i += 1) {
    const u = i / segments;
    curve.getPointAt(u, pt);
    curve.getTangentAt(u, tan);
    side.crossVectors(up, tan);
    if (side.lengthSq() < 1e-8) side.set(1, 0, 0);
    side.normalize();
    norm.crossVectors(tan, side).normalize();

    // 0 top-left, 1 top-right, 2 bottom-right, 3 bottom-left
    positions.push(
      pt.x + side.x * halfWidth + norm.x * ht,
      pt.y + side.y * halfWidth + norm.y * ht,
      pt.z + side.z * halfWidth + norm.z * ht,
      pt.x - side.x * halfWidth + norm.x * ht,
      pt.y - side.y * halfWidth + norm.y * ht,
      pt.z - side.z * halfWidth + norm.z * ht,
      pt.x - side.x * halfWidth - norm.x * ht,
      pt.y - side.y * halfWidth - norm.y * ht,
      pt.z - side.z * halfWidth - norm.z * ht,
      pt.x + side.x * halfWidth - norm.x * ht,
      pt.y + side.y * halfWidth - norm.y * ht,
      pt.z + side.z * halfWidth - norm.z * ht,
    );
    for (let k = 0; k < 4; k += 1) {
      const s = k < 2 ? 1 : -1;
      normals.push(norm.x * s, norm.y * s, norm.z * s);
    }
    uvs.push(0, u, 1, u, 1, u, 0, u);
  }

  for (let i = 0; i < segments; i += 1) {
    const a = i * 4;
    const b = (i + 1) * 4;
    // top
    indices.push(a, a + 1, b + 1, a, b + 1, b);
    // bottom
    indices.push(a + 3, a + 2, b + 2, a + 3, b + 2, b + 3);
    // left wall
    indices.push(a, a + 3, b + 3, a, b + 3, b);
    // right wall
    indices.push(a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, -26), 80);
  return geo;
}

/** Tiny gradient environment so the metallic rings read as graphite, not plastic. */
function makeEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const w = 64;
  const h = 32;
  const data = new Uint8Array(w * h * 4);
  const top = new THREE.Color('#ffffff');
  const mid = new THREE.Color('#b9bcc2');
  const bot = new THREE.Color(GRAPHITE_COLORS.primary);
  const c = new THREE.Color();
  for (let y = 0; y < h; y += 1) {
    const v = y / (h - 1);
    if (v < 0.5) c.copy(top).lerp(mid, v / 0.5);
    else c.copy(mid).lerp(bot, (v - 0.5) / 0.5);
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      data[i] = Math.round(c.r * 255);
      data[i + 1] = Math.round(c.g * 255);
      data[i + 2] = Math.round(c.b * 255);
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, w, h);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  tex.dispose();
  pmrem.dispose();
  return env;
}

/** Fine brushed-metal streaks so the bead catches light instead of reading as a flat ball. */
function makeBrushedTexture(): THREE.CanvasTexture {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (!ctx) return tex;

  ctx.fillStyle = '#7a7a7a';
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 3200; i += 1) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    const len = 6 + Math.random() * 42;
    const g = 80 + Math.floor(Math.random() * 120);
    ctx.strokeStyle = `rgba(${g},${g},${g},0.32)`;
    ctx.lineWidth = Math.random() < 0.5 ? 1 : 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 2, y + len);
    ctx.stroke();
  }
  tex.needsUpdate = true;
  return tex;
}

function makeGlowTexture(): THREE.CanvasTexture {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.42)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Draws `year ✦ title` around a circle — the in-world chapter marker. */
function makeCircularTextTexture(year: string, title: string): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (!ctx) return tex;

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.4;
  const SEP = '@';
  const cycle = `${year}  ${SEP}  ${title}   `;
  const cycleTokens = Array.from(cycle);
  const tokens: string[] = [];
  for (let p = 0; p < 2; p += 1) tokens.push(...cycleTokens);
  const total = tokens.length;
  const step = (Math.PI * 2) / total;
  // Pin the diamond to the top of the ring: the year reads to its left and the
  // title to its right.
  const sepIndex = Array.from(`${year}  `).length;
  const start = -Math.PI / 2 - sepIndex * step;

  // drawn white — the material color supplies the theme tint
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 50px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < total; i += 1) {
    const angle = start + i * step;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.rotate(angle + Math.PI / 2);
    if (tokens[i] === SEP) {
      const s = 10;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillText(tokens[i], 0, 0);
    }
    ctx.restore();
  }
  tex.needsUpdate = true;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Shaders                                                             */
/* ------------------------------------------------------------------ */

const RIBBON_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const RIBBON_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uActiveT;
  uniform float uLightMode;
  uniform float uOpacity;
  uniform vec3 uBase;
  uniform vec3 uAccent;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndv = abs(dot(N, V));
    float fresnel = pow(1.0 - ndv, 2.6);

    vec3 L = normalize(vec3(0.42, 0.82, 0.4));
    float diff = max(dot(N, L), 0.0);

    // body: graphite, gently shifting toward the accent as we travel
    vec3 body = mix(uBase, uAccent, smoothstep(0.0, 1.0, vUv.y) * 0.32);

    // flowing centre lane + a faint always-on spine so the path reads at a glance
    float lane = smoothstep(0.5, 0.0, abs(vUv.x - 0.5));
    float dash = smoothstep(0.42, 0.0, abs(fract(vUv.y * 24.0 - uTime * 0.2) - 0.5));
    float flow = lane * dash;
    float spine = smoothstep(0.05, 0.0, abs(vUv.x - 0.5));

    // glow around the active chapter
    float d = abs(vUv.y - uActiveT);
    float activeGlow = exp(-d * d * 820.0);

    // bright ribbon edges
    float edge = smoothstep(0.07, 0.0, min(vUv.x, 1.0 - vUv.x));

    vec3 darkColor = body * (0.4 + 0.6 * diff);
    // light mode keeps the ribbon a pale graphite glass so type stays dominant
    vec3 lightColor = mix(body, vec3(1.0), mix(0.3, 0.62, diff)) * (0.66 + 0.34 * diff);
    vec3 color = mix(darkColor, lightColor, uLightMode);

    vec3 glowTint = mix(uAccent, vec3(1.0), 0.28);
    float glowAmt = spine * 0.16 + flow * 0.8 + edge * 0.22 + activeGlow * 0.85 + fresnel * 0.5;
    color += glowTint * glowAmt * mix(1.0, 0.3, uLightMode);

    float alpha = clamp(uOpacity + flow * 0.22 + activeGlow * 0.4 + fresnel * 0.3, 0.0, 1.0);
    alpha = mix(alpha, min(alpha, 0.86), uLightMode);

    // distance haze so the far ribbon dissolves into the page
    float dist = length(cameraPosition - vWorldPos);
    float haze = smoothstep(20.0, 62.0, dist);
    vec3 hazeColor = mix(uBase, vec3(1.0), mix(0.32, 0.78, uLightMode));
    color = mix(color, hazeColor, haze * 0.85);
    alpha = mix(alpha, 0.0, haze * 0.7);

    gl_FragColor = vec4(color, alpha);
  }
`;

const PARTICLE_VERT = /* glsl */ `
  attribute vec3 aNext;
  attribute float aSeed;
  attribute float aSpeed;
  attribute float aSize;

  uniform float uTime;
  varying float vFade;

  void main() {
    float t = fract(uTime * aSpeed + aSeed);
    vec3 pos = mix(position, aNext, t);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * (130.0 / max(0.1, -mv.z));
    vFade = smoothstep(0.0, 0.18, t) * (1.0 - smoothstep(0.62, 1.0, t));
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vFade;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.06, d) * vFade * uOpacity;
    if (a < 0.01) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

interface JourneyNode {
  group: THREE.Group;
  ringMat: THREE.MeshPhysicalMaterial;
  orb: THREE.Mesh<THREE.SphereGeometry, THREE.MeshPhysicalMaterial>;
  glow: THREE.Sprite;
  textMat: THREE.MeshBasicMaterial;
  u: number;
}

export default function JourneyScene({
  progress,
  isDark,
  reducedMotion = false,
  className,
  onActiveChange,
}: JourneySceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isDarkRef = useRef(isDark);
  const reducedRef = useRef(reducedMotion);
  const onActiveRef = useRef(onActiveChange);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    onActiveRef.current = onActiveChange;
  }, [onActiveChange]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    /* --- renderer ------------------------------------------------- */
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 1, container.clientHeight || 1);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      60,
      (container.clientWidth || 1) / (container.clientHeight || 1),
      0.1,
      240,
    );

    const envTexture = makeEnvironment(renderer);
    scene.environment = envTexture;

    /* --- lights --------------------------------------------------- */
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.9);
    key.position.set(6, 14, 8);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 0.7);
    rim.position.set(-9, 5, -12);
    scene.add(rim);
    const nodeLight = new THREE.PointLight(0xffffff, 26, 20, 2);
    scene.add(nodeLight);

    /* --- path ----------------------------------------------------- */
    const curve = new THREE.CatmullRomCurve3(
      RIBBON_POINTS.map((p) => p.clone()),
      false,
      'centripetal',
      0.5,
    );
    curve.arcLengthDivisions = 900;

    const nodeUs = JOURNEY_NODE_T.map((_, i) => findU(curve, RIBBON_POINTS[i + 1]));

    /* --- ribbon --------------------------------------------------- */
    const ribbonGeo = buildRibbon(curve, 460, RIBBON_HALF_WIDTH, RIBBON_THICKNESS);
    const ribbonMat = new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERT,
      fragmentShader: RIBBON_FRAG,
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uActiveT: { value: 0 },
        uLightMode: { value: isDarkRef.current ? 0 : 1 },
        uOpacity: { value: 0.96 },
        uBase: { value: BASE_COLOR.clone() },
        uAccent: { value: ACCENT_COLOR.clone() },
      },
    });
    const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
    ribbon.frustumCulled = false;
    scene.add(ribbon);

    /* --- chapter gates -------------------------------------------- */
    const glowTexture = makeGlowTexture();
    const ringGeo = new THREE.TorusGeometry(RING_RADIUS, 0.045, 24, 128);
    const orbGeo = new THREE.SphereGeometry(0.12, 32, 32);
    const claspGeo = new THREE.TorusGeometry(0.18, 0.026, 16, 48);
    const textGeo = new THREE.PlaneGeometry(4.4, 4.4);
    const brushedTex = makeBrushedTexture();
    const worldUp = new THREE.Vector3(0, 1, 0);

    // shared bead material — brushed graphite metal, not a raw ball
    const beadMat = new THREE.MeshPhysicalMaterial({
      color: BASE_COLOR.clone(),
      metalness: 1,
      roughness: 1,
      roughnessMap: brushedTex,
      clearcoat: 0.7,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.5,
      emissive: ACCENT_COLOR.clone(),
      emissiveIntensity: 0.07,
    });

    const nodes: JourneyNode[] = JOURNEY.map((entry, i) => {
      const u = nodeUs[i];
      const pos = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).normalize();
      const xAxis = new THREE.Vector3().crossVectors(worldUp, tan).normalize();
      const yAxis = new THREE.Vector3().crossVectors(tan, xAxis).normalize();
      const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, tan);

      const group = new THREE.Group();
      group.position.copy(pos);
      group.quaternion.setFromRotationMatrix(basis);

      const ringMat = new THREE.MeshPhysicalMaterial({
        color: BASE_COLOR.clone(),
        metalness: 1,
        roughness: 0.28,
        clearcoat: 0.6,
        clearcoatRoughness: 0.16,
        envMapIntensity: 1.35,
        emissive: ACCENT_COLOR.clone(),
        emissiveIntensity: 0,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.frustumCulled = false;
      group.add(ring);

      const orb = new THREE.Mesh(orbGeo, beadMat);
      orb.position.set(0, RING_RADIUS, 0);
      group.add(orb);

      const clasp = new THREE.Mesh(claspGeo, beadMat);
      clasp.position.copy(orb.position);
      clasp.rotation.x = Math.PI / 2;
      group.add(clasp);

      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTexture,
          color: ACCENT_COLOR.clone(),
          transparent: true,
          opacity: 0.25,
          depthWrite: false,
        }),
      );
      glow.scale.setScalar(0.75);
      glow.position.copy(orb.position);
      group.add(glow);

      // texture is drawn white and tinted per theme, so it stays legible in both modes
      const textMat = new THREE.MeshBasicMaterial({
        map: makeCircularTextTexture(entry.year, entry.title),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.FrontSide,
        color: new THREE.Color(GRAPHITE_COLORS.primary),
      });
      // two back-to-back planes so the ring text reads correctly from either side
      const textFront = new THREE.Mesh(textGeo, textMat);
      textFront.position.z = 0.04;
      textFront.frustumCulled = false;
      group.add(textFront);
      const textBack = new THREE.Mesh(textGeo, textMat);
      textBack.position.z = -0.04;
      textBack.rotation.y = Math.PI;
      textBack.frustumCulled = false;
      group.add(textBack);

      scene.add(group);
      return { group, ringMat, orb, glow, textMat, u };
    });

    /* --- drifting dust -------------------------------------------- */
    const COUNT = 260;
    const pPos = new Float32Array(COUNT * 3);
    const pNext = new Float32Array(COUNT * 3);
    const pSeed = new Float32Array(COUNT);
    const pSpeed = new Float32Array(COUNT);
    const pSize = new Float32Array(COUNT);
    const scratchP = new THREE.Vector3();
    const scratchT = new THREE.Vector3();
    const scratchSide = new THREE.Vector3();
    const scratchNorm = new THREE.Vector3();
    const scratchOff = new THREE.Vector3();

    for (let i = 0; i < COUNT; i += 1) {
      const u = Math.random();
      curve.getPointAt(u, scratchP);
      curve.getTangentAt(u, scratchT);
      scratchSide.crossVectors(worldUp, scratchT).normalize();
      scratchNorm.crossVectors(scratchT, scratchSide).normalize();
      const r = 0.5 + Math.random() * 2.3;
      const a = Math.random() * Math.PI * 2;
      scratchOff
        .copy(scratchSide)
        .multiplyScalar(Math.cos(a) * r)
        .addScaledVector(scratchNorm, Math.abs(Math.sin(a)) * r * 0.8 + 0.25);

      pPos[i * 3] = scratchP.x + scratchOff.x;
      pPos[i * 3 + 1] = scratchP.y + scratchOff.y;
      pPos[i * 3 + 2] = scratchP.z + scratchOff.z;

      const u2 = Math.min(u + 0.02 + Math.random() * 0.05, 1);
      const q = curve.getPointAt(u2);
      pNext[i * 3] = q.x + scratchOff.x;
      pNext[i * 3 + 1] = q.y + scratchOff.y;
      pNext[i * 3 + 2] = q.z + scratchOff.z;

      pSeed[i] = Math.random();
      pSpeed[i] = 0.02 + Math.random() * 0.05;
      pSize[i] = 0.5 + Math.random() * 1.3;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    particleGeo.setAttribute('aNext', new THREE.BufferAttribute(pNext, 3));
    particleGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1));
    particleGeo.setAttribute('aSpeed', new THREE.BufferAttribute(pSpeed, 1));
    particleGeo.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1));
    particleGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, -26), 80);

    const particleMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: ACCENT_COLOR.clone() },
        uOpacity: { value: 0.5 },
      },
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    particles.frustumCulled = false;
    scene.add(particles);

    /* --- pointer parallax ----------------------------------------- */
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = container.getBoundingClientRect();
      pointer.tx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      pointer.ty = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    };
    container.addEventListener('pointermove', onPointerMove);

    /* --- resize --------------------------------------------------- */
    const resize = () => {
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    /* --- loop ----------------------------------------------------- */
    const clock = new THREE.Clock();
    const tmpPos = new THREE.Vector3();
    const tmpAhead = new THREE.Vector3();
    const tmpTan = new THREE.Vector3();
    const tmpTan2 = new THREE.Vector3();

    let raf = 0;
    let running = true;
    let u = 0;
    let velocity = 0;
    let lastActive = -1;

    const nearestIndex = (value: number) => {
      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < nodes.length; i += 1) {
        const d = Math.abs(value - nodes[i].u);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      return best;
    };

    const tick = () => {
      if (!running) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const time = clock.elapsedTime;
      const reduced = reducedRef.current;

      const target = THREE.MathUtils.clamp(progress.current, 0, 1);

      // spring-damper: this lag/overshoot is the "physics" of the scroll
      const stiffness = reduced ? 150 : 68;
      const damping = reduced ? 20 : 7.2;
      velocity += (target - u) * stiffness * dt;
      velocity *= Math.exp(-damping * dt);
      u = THREE.MathUtils.clamp(u + velocity * dt, 0, 1);

      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 4);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 4);

      const speed = Math.min(Math.abs(velocity) * 14, 1);

      curve.getPointAt(u, tmpPos);
      curve.getPointAt(Math.min(u + 0.065, 1), tmpAhead);
      curve.getTangentAt(u, tmpTan);
      curve.getTangentAt(Math.min(u + 0.02, 1), tmpTan2);

      const sway = reduced ? 0 : 1;
      const swayX = Math.sin(time * 0.5) * 0.05 * sway;
      const swayY = Math.sin(time * 0.73 + 1.1) * 0.04 * sway;

      camera.position.set(
        tmpPos.x + pointer.x * 0.35 + swayX,
        tmpPos.y + CAMERA_HEIGHT - pointer.y * 0.22 + swayY,
        tmpPos.z,
      );
      camera.lookAt(tmpAhead.x, tmpAhead.y - 0.08, tmpAhead.z);

      // bank into the turn
      const turn = tmpTan.x * tmpTan2.z - tmpTan.z * tmpTan2.x;
      camera.rotateZ(THREE.MathUtils.clamp(turn * 6.0, -0.26, 0.26));

      const targetFov = 60 + speed * 9;
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 3);
      camera.updateProjectionMatrix();

      // active chapter (with hysteresis so it does not flicker)
      let active = lastActive;
      if (lastActive < 0) {
        active = nearestIndex(u);
      } else {
        const d = Math.abs(u - nodes[lastActive].u);
        if (d > 0.085) {
          const candidate = nearestIndex(u);
          if (Math.abs(u - nodes[candidate].u) < d) active = candidate;
        }
      }
      if (active !== lastActive) {
        lastActive = active;
        onActiveRef.current?.(active);
      }

      // chapter gates
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        const d = Math.abs(u - n.u);
        const near = Math.exp(-d * d * 380);
        const isActive = i === lastActive;
        n.group.scale.setScalar(1 + near * 0.13);
        // legible from afar, full strength as you arrive
        n.textMat.opacity = 0.42 + near * 0.58;
        n.textMat.color.set(isDarkRef.current ? '#e4e4e7' : GRAPHITE_COLORS.primary);
        // halo only reads at a distance — fade it out as we arrive so the
        // brushed bead itself is what you see up close
        const dist = camera.position.distanceTo(n.group.position);
        const halo = THREE.MathUtils.smoothstep(dist, 0.7, 3.4);
        n.glow.material.opacity = ((isActive ? 0.4 : 0.16) + near * 0.22) * halo;
        n.orb.scale.setScalar(1 + near * (isActive ? 1.1 : 0.5));
        n.ringMat.emissiveIntensity = near * (isDarkRef.current ? 0.55 : 0.22);
      }

      // light that travels to the active gate
      const activeNode = nodes[Math.max(0, lastActive)];
      nodeLight.position
        .copy(activeNode.group.position)
        .add(new THREE.Vector3(0, 0.6, 0));
      nodeLight.intensity = 18 + speed * 14;

      ribbonMat.uniforms.uTime.value = time;
      ribbonMat.uniforms.uProgress.value = u;
      ribbonMat.uniforms.uActiveT.value = activeNode.u;
      ribbonMat.uniforms.uLightMode.value = isDarkRef.current ? 0 : 1;

      particleMat.uniforms.uTime.value = time;
      particleMat.uniforms.uOpacity.value = isDarkRef.current ? 0.62 : 0.42;

      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && !running) {
          running = true;
          clock.getDelta();
          raf = requestAnimationFrame(tick);
        } else if (!entry.isIntersecting && running) {
          running = false;
          cancelAnimationFrame(raf);
        }
      },
      { threshold: 0.02 },
    );
    io.observe(container);

    /* --- cleanup -------------------------------------------------- */
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);

      ribbonGeo.dispose();
      ribbonMat.dispose();
      ringGeo.dispose();
      orbGeo.dispose();
      claspGeo.dispose();
      textGeo.dispose();
      beadMat.dispose();
      brushedTex.dispose();
      glowTexture.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      envTexture.dispose();

      for (const n of nodes) {
        n.ringMat.dispose();
        n.glow.material.dispose();
        if (n.textMat.map) n.textMat.map.dispose();
        n.textMat.dispose();
      }

      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={containerRef} className={className} aria-hidden="true" />;
}
