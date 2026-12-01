import * as THREE from 'three';

/**
 * CORSA MOTORHAUS — Continuous WebGL Chiaroscuro Studio Atmosphere
 * Plus Multi-Architecture Web Audio Engine Synthesizer (V12 / W16 / Flat-6 / V8TT)
 */
export function createStudioAtmosphere(canvas) {
  if (!canvas) return null;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    console.warn('WebGL atmosphere disabled:', err);
    return null;
  }

  const getDpr = () => Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(getDpr());
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const pointer = new THREE.Vector2(0.5, 0.5);
  const targetPointer = new THREE.Vector2(0.5, 0.5);

  const uniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    uPointer: { value: pointer },
  };

  const vertexShader = /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  const fragmentShader = /* glsl */ `
    precision highp float;
    varying vec2 vUv;

    uniform float uTime;
    uniform vec2 uResolution;
    uniform vec2 uPointer;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float amp = 0.5;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += amp * noise(p);
        p = rot * p * 2.02;
        amp *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
      vec2 uv = (vUv - 0.5) * aspect;
      vec2 mouse = (uPointer - 0.5) * aspect;

      float t = uTime * 0.14;
      vec2 diff = uv - mouse;
      float dist = length(diff);
      vec2 lens = diff * exp(-dist * dist * 5.5) * 0.35;

      float n1 = fbm(uv * 1.85 + vec2(t * 0.45, -t * 0.28) + lens);
      float n2 = fbm(uv * 2.4 + vec2(-t * 0.35, t * 0.4) + n1 * 1.15);

      float smoke = smoothstep(0.28, 0.88, n2);
      float crimsonSweep = smoothstep(0.55, 0.98, sin(n2 * 5.2 + t * 1.5) * 0.5 + 0.5);

      vec3 obsidian = vec3(0.039, 0.043, 0.051);   // #0A0B0D
      vec3 titaniumFog = vec3(0.11, 0.125, 0.148);
      vec3 corsaGlow = vec3(0.68, 0.11, 0.12);

      vec3 col = mix(obsidian, titaniumFog, smoke * 0.62);
      col += corsaGlow * crimsonSweep * 0.15;
      col += vec3(0.85, 0.16, 0.16) * exp(-dist * 3.8) * 0.11;

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthWrite: false, depthTest: false })
  );
  scene.add(mesh);

  let rafId = null;
  let isPaused = false;
  const clock = new THREE.Clock();
  let elapsed = 0;

  function tick() {
    if (isPaused) {
      rafId = null;
      return;
    }
    elapsed += Math.min(clock.getDelta(), 0.05);
    pointer.lerp(targetPointer, 0.06);
    uniforms.uTime.value = elapsed;
    renderer.render(scene, camera);
    if (!prefersReducedMotion) rafId = requestAnimationFrame(tick);
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      targetPointer.x = e.clientX / Math.max(window.innerWidth, 1);
      targetPointer.y = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
    },
    { passive: true }
  );

  window.addEventListener(
    'resize',
    () => {
      renderer.setPixelRatio(getDpr());
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
    },
    { passive: true }
  );

  document.addEventListener('visibilitychange', () => {
    isPaused = document.hidden;
    if (!isPaused && !prefersReducedMotion && !rafId) {
      clock.start();
      tick();
    }
  });

  if (prefersReducedMotion) {
    renderer.render(scene, camera);
  } else {
    rafId = requestAnimationFrame(tick);
  }

  return {
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      renderer.dispose();
    },
  };
}

// ==========================================================================
// Multi-Architecture Web Audio Engine Synthesizer
// ==========================================================================
let audioCtx = null;

export function playEngineNote(profile = 'v12') {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const now = audioCtx.currentTime;
  const master = audioCtx.createGain();
  master.gain.setValueAtTime(0.001, now);
  master.gain.exponentialRampToValueAtTime(0.22, now + 0.14);
  master.gain.exponentialRampToValueAtTime(0.14, now + 0.72);
  master.gain.exponentialRampToValueAtTime(0.001, now + 1.85);

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = profile === 'flat6' ? 4.8 : 3.4;

  filter.connect(master);
  master.connect(audioCtx.destination);

  const profiles = {
    w16:   { freqs: [36, 54, 72, 108], peakMult: 2.4, cutoffStart: 220, cutoffPeak: 1100 },
    v12:   { freqs: [52, 78, 104, 156], peakMult: 3.1, cutoffStart: 320, cutoffPeak: 1850 },
    flat6: { freqs: [58, 87, 116, 174], peakMult: 3.4, cutoffStart: 380, cutoffPeak: 2200 },
    v8tt:  { freqs: [42, 63, 84, 126], peakMult: 2.7, cutoffStart: 260, cutoffPeak: 1450 },
  };

  const cfg = profiles[profile] || profiles.v12;
  filter.frequency.setValueAtTime(cfg.cutoffStart, now);
  filter.frequency.exponentialRampToValueAtTime(cfg.cutoffPeak, now + 0.42);
  filter.frequency.exponentialRampToValueAtTime(cfg.cutoffStart * 1.15, now + 1.8);

  cfg.freqs.forEach((base, idx) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * cfg.peakMult, now + 0.42);
    osc.frequency.exponentialRampToValueAtTime(base * 1.05, now + 1.8);
    g.gain.value = 0.36 / (idx + 1);
    osc.connect(g);
    g.connect(filter);
    osc.start(now);
    osc.stop(now + 1.88);
  });
}
