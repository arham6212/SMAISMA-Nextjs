export type BrewMood = "chill" | "milk" | "espresso" | "fold" | "v60";

export type LiquidSimulationState = {
  fill: number;
  pour: "milk" | "espresso" | null;
  pourEnergy: number;
  pourProgress?: number;
  stirEnergy: number;
  fizz?: number;
  fizzColor?: string;
  mode?: "glass" | "ambient";
  mood?: BrewMood;
  impulse?: number;
  pointerX?: number;
  pointerY?: number;
};

type SimulationController = {
  isWebGL?: boolean;
  update: (next: LiquidSimulationState) => void;
  destroy: () => void;
};

type Particle = {
  kind: "drop" | "plume" | "swirl" | "fizz";
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  phase: number;
  color: string;
};

const WAVE_NODES = 36;
const TENSION = 0.032;
const DAMPING = 0.048;
const SPREAD = 0.22;

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const NOISE_GLSL = `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}
`;

const FRAGMENT_SHADER = `
precision highp float;

varying vec2 v_uv;

uniform vec2 u_res;
uniform float u_time;
uniform float u_mode;       // 0.0 = glass overlay, 1.0 = ambient caustic stage
uniform float u_fill;
uniform float u_pourEnergy;
uniform float u_pourProgress;
uniform float u_stirEnergy;
uniform float u_pourType;   // 0.0 = milk, 1.0 = espresso
uniform float u_fizz;
uniform float u_mood;       // 0.0 = chill, 1.0 = milk, 2.0 = espresso, 3.0 = fold, 4.0 = v60
uniform float u_impulse;    // 0..1 smooth surge on step change or pointer interaction
uniform vec3 u_accent;      // normalized RGB (0..1)
uniform vec2 u_pointer;     // normalized 0..1 cursor position

${NOISE_GLSL}

// Sparkling micro-effervescence lattice in upward flow
float bubbles(vec2 uv, float speed, float density, float seed) {
  vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
  vec2 q = (uv - vec2(0.5)) * aspect;
  q.y -= u_time * speed;
  q *= density;

  vec2 cell = floor(q);
  vec2 local = fract(q) - 0.5;
  float rnd = hash21(cell + seed);
  if (rnd < 0.62) return 0.0;

  vec2 jitter = vec2(sin(rnd * 43.1 + u_time * 2.1), cos(rnd * 19.7)) * 0.24;
  float dist = length(local - jitter);
  float r = mix(0.04, 0.12, fract(rnd * 13.7));
  float ring = smoothstep(r, r - 0.04, dist);
  float spec = smoothstep(r * 0.45, 0.0, length(local - jitter - vec2(-r * 0.28, r * 0.28)));
  return clamp(ring * 0.48 + spec * 0.85, 0.0, 1.0);
}

vec3 moodPrimary(float mood) {
  vec3 c0 = vec3(0.45, 0.41, 0.38); // chilled glass slate-warmth
  vec3 c1 = vec3(0.95, 0.87, 0.74); // sweet condensed cream ivory
  vec3 c2 = vec3(0.76, 0.42, 0.19); // dark roasted espresso amber
  vec3 c3 = vec3(0.86, 0.62, 0.40); // folded caramel silk
  vec3 c4 = vec3(0.82, 0.49, 0.24); // v60 bloom copper
  vec3 col = mix(c0, c1, clamp(mood, 0.0, 1.0));
  col = mix(col, c2, clamp(mood - 1.0, 0.0, 1.0));
  col = mix(col, c3, clamp(mood - 2.0, 0.0, 1.0));
  col = mix(col, c4, clamp(mood - 3.0, 0.0, 1.0));
  return col;
}

vec3 moodSecondary(float mood) {
  vec3 s0 = vec3(0.19, 0.16, 0.14);
  vec3 s1 = vec3(0.62, 0.50, 0.39);
  vec3 s2 = vec3(0.28, 0.13, 0.06);
  vec3 s3 = vec3(0.46, 0.25, 0.12);
  vec3 s4 = vec3(0.34, 0.18, 0.09);
  vec3 col = mix(s0, s1, clamp(mood, 0.0, 1.0));
  col = mix(col, s2, clamp(mood - 1.0, 0.0, 1.0));
  col = mix(col, s3, clamp(mood - 2.0, 0.0, 1.0));
  col = mix(col, s4, clamp(mood - 3.0, 0.0, 1.0));
  return col;
}

vec4 renderAmbient(vec2 uv) {
  vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
  vec2 p = (uv - 0.5) * aspect;
  vec2 ptr = (u_pointer - 0.5) * aspect;

  // Sparkling bright caustics for Mojitos when fizz is active; velvet silk atmosphere for coffee craft
  if (u_fizz > 0.04) {
    float t = u_time * 0.22;
    vec2 warp = vec2(
      fbm(p * 1.45 + vec2(t * 0.7, -t * 0.5)),
      fbm(p * 1.45 + vec2(-t * 0.6, t * 0.8) + 4.1)
    );
    float flow = fbm(p * 1.9 + warp * (1.35 + u_stirEnergy * 0.8) + ptr * 0.18);
    float causticWave = pow(clamp(1.0 - abs(flow - 0.52) * 3.1, 0.0, 1.0), 2.2);

    float lightShaft = smoothstep(0.95, 0.15, length((p - ptr * 0.45) * vec2(0.85, 1.15)));
    float mist = bubbles(uv, 0.12, 16.0, 3.1) * 0.28 + bubbles(uv, 0.07, 9.5, 11.4) * 0.22;

    vec3 highlight = mix(u_accent, vec3(1.0, 0.96, 0.92), 0.35);
    vec3 auraCol = mix(u_accent * 0.38, highlight, causticWave * 0.75) * (0.42 + lightShaft * 0.58);
    vec3 bubbleCol = mix(u_accent, vec3(1.0, 0.97, 0.94), 0.72) * mist;

    float radialMask = smoothstep(0.92, 0.12, length((uv - 0.5) * vec2(1.05, 1.25)));
    float alpha = clamp((causticWave * 0.42 + mist * 0.5 + lightShaft * 0.16) * radialMask, 0.0, 0.78);
    return vec4((auraCol + bubbleCol) * alpha, alpha);
  }

  // Minimal Coffee Atelier: serene wide-wavelength silk luminance around vessel & stage
  float speed = 0.08 + u_impulse * 0.1 + u_stirEnergy * 0.12;
  float t = u_time * speed;
  float ptrDist = length(p - ptr);
  vec2 ptrPush = (p - ptr) * exp(-ptrDist * 2.2) * (0.06 + u_impulse * 0.12);

  vec2 q = p * 0.52 - ptrPush;
  vec2 warp1 = vec2(
    fbm(q + vec2(t * 0.35, -t * 0.25)),
    fbm(q + vec2(-t * 0.28, t * 0.32) + 3.7)
  );
  float silk = fbm(q * 0.72 + warp1 * (0.65 + u_stirEnergy * 0.45 + u_impulse * 0.35));
  float veil = smoothstep(0.28, 0.82, silk);

  float cursorHalo = exp(-ptrDist * 2.0) * (0.09 + u_impulse * 0.16);
  float glassFocus = exp(-length((uv - vec2(0.38, 0.52)) * vec2(1.15, 1.45)) * 1.9);
  float stageAura = smoothstep(1.15, 0.12, length((uv - vec2(0.45, 0.50)) * vec2(0.85, 1.05)));

  vec3 primary = moodPrimary(u_mood);
  vec3 secondary = moodSecondary(u_mood);
  vec3 tint = mix(secondary, primary, veil * 0.7 + glassFocus * 0.3);
  float intensity = mix(0.14, 0.26, clamp(u_fill * 0.65 + u_mood * 0.1, 0.0, 1.0)) + u_impulse * 0.12;
  float alpha = clamp((veil * 0.42 + glassFocus * 0.55 + cursorHalo * 0.5) * stageAura * intensity, 0.0, 0.34);
  return vec4(tint * alpha, alpha);
}

vec4 renderGlass(vec2 uv) {
  // Taller silhouette when shimmering Mojito carbonation is active vs rocks tumbler pour guide
  float y = 1.0 - uv.y;
  float fizzBlend = clamp(u_fizz, 0.0, 1.0);
  float topY = mix(0.34, 0.16, fizzBlend);
  float botY = mix(0.865, 0.90, fizzBlend);
  float t = clamp((y - topY) / (botY - topY), 0.0, 1.0);
  float halfW = mix(mix(0.248, 0.195, fizzBlend), mix(0.204, 0.175, fizzBlend), t);
  float dx = abs(uv.x - 0.5) - halfW;
  float dy = max(topY - y, y - botY);
  float glassMask = smoothstep(0.014, -0.008, max(dx, dy));

  float fill = clamp(u_fill, 0.0, 1.0);
  float pourActiveVis = clamp(u_pourEnergy * 1.4, 0.0, 1.0) * (1.0 - fizzBlend);
  if (glassMask <= 0.001 && pourActiveVis <= 0.01) return vec4(0.0);
  if (fill <= 0.02 && fizzBlend <= 0.02 && u_impulse <= 0.02 && pourActiveVis <= 0.01) return vec4(0.0);

  float surfaceY = mix(0.84 - max(fill, 0.08) * 0.40, 0.18, fizzBlend);
  vec2 ptrLocal = vec2(uv.x - u_pointer.x, y - (1.0 - u_pointer.y));
  float ptrNear = exp(-length(ptrLocal) * 6.5) * (1.0 - fizzBlend);

  // Volumetric pouring fluid ribbon above and meeting the surface
  float pourProg = clamp(u_pourProgress, 0.0, 1.0);
  float clampSurface = clamp(surfaceY, 0.36, 0.84);
  float streamBot = smoothstep(0.0, 0.22, pourProg) * (clampSurface + 0.035);
  float streamTop = smoothstep(0.68, 0.98, pourProg) * (clampSurface + 0.035);

  float nx = (uv.x - 0.5) * 4.2;
  float idleBreath = step(0.08, fill) * (1.0 - fizzBlend) * 0.0018;
  float waveAmp = idleBreath + 0.003 + u_pourEnergy * 0.020 + u_stirEnergy * 0.015 + u_impulse * 0.011;
  float wave = sin(nx * 2.8 + u_time * 5.2 + ptrNear * 3.0) * 0.55
             + sin(nx * 5.3 - u_time * 7.8) * 0.30
             + cos(nx * 1.4 + u_time * 2.9) * 0.15;
  float crestY = surfaceY + wave * waveAmp;
  float belowSurface = smoothstep(crestY - 0.012, crestY + 0.016, y);

  vec3 milkCol = vec3(0.98, 0.92, 0.80);
  vec3 milkSpec = vec3(1.0, 0.98, 0.93);
  vec3 espressoCore = vec3(0.24, 0.10, 0.04);
  vec3 espressoCol = vec3(0.56, 0.27, 0.11);
  vec3 cremaCol = vec3(0.90, 0.62, 0.34);

  float streamAlpha = 0.0;
  vec3 streamCol = vec3(0.0);
  float streamCenter = 0.525;
  if (pourActiveVis > 0.015) {
    float rippleFlow = fbm(vec2(y * 3.8 - u_time * 4.6, u_time * 0.45));
    streamCenter = 0.525 + (rippleFlow - 0.5) * 0.016 + sin(y * 14.0 - u_time * 11.0) * 0.004;
    float pourPower = pow(clamp(u_pourEnergy * 1.15, 0.0, 1.0), 0.48);
    float baseHalf = mix(0.035, 0.029, u_pourType);
    float gravityTaper = mix(1.04, 0.72, clamp(y / max(crestY, 0.25), 0.0, 1.0));
    float belly = 0.92 + 0.14 * sin(y * 24.0 - u_time * 15.0);
    float halfStreamW = baseHalf * pourPower * gravityTaper * belly;

    float inSpan = smoothstep(streamTop - 0.045, streamTop + 0.02, y)
                 * smoothstep(streamBot + 0.02, streamBot - 0.04, y)
                 * smoothstep(0.03, 0.15, y);
    float distStream = abs(uv.x - streamCenter);
    float cylMask = smoothstep(halfStreamW * 1.15, halfStreamW * 0.42, distStream) * inSpan;
    float cylX = clamp((uv.x - streamCenter) / max(halfStreamW, 0.0001), -1.0, 1.0);
    float cylSpec = exp(-pow((cylX + 0.22) * 2.4, 2.0));
    float streak = fbm(vec2(cylX * 2.4, y * 7.2 - u_time * 8.2));

    vec3 milkStream = mix(milkCol, milkSpec, cylSpec * 0.75 + streak * 0.2);
    vec3 espStream = mix(espressoCore, mix(espressoCol, cremaCol, cylSpec * 0.7 + streak * 0.35), clamp(0.45 + cylSpec * 0.55, 0.0, 1.0));
    streamCol = mix(milkStream, espStream, u_pourType);
    // Taper fade gently just after plunging below crestY
    float plungeFade = smoothstep(crestY + 0.055, crestY - 0.01, y);
    streamAlpha = cylMask * plungeFade * clamp(0.76 + pourPower * 0.20, 0.0, 0.94);
  }

  // Domain-warped organic plumes for espresso/milk pouring, stirring, and subtle convection at rest
  float swirlRate = 0.28 + u_stirEnergy * 1.45 + u_impulse * 0.85;
  vec2 flowUv = vec2(uv.x - streamCenter, y - surfaceY) * vec2(3.6, 4.4);
  float curl = fbm(flowUv + vec2(sin(u_time * swirlRate) * 0.45, -u_time * (0.22 + u_pourEnergy * 0.85)) + ptrLocal * 1.2);
  float plungeMask = exp(-abs(uv.x - streamCenter) * 7.5) * smoothstep(crestY - 0.02, crestY + 0.06, y);
  float idleDrift = step(0.12, fill) * (1.0 - fizzBlend) * (0.14 + ptrNear * 0.36);
  float pourActive = clamp(u_pourEnergy * 1.35 + plungeMask * pourActiveVis * 1.1 + u_stirEnergy * (1.0 - fizzBlend) * 1.15 + u_impulse * 0.55 + idleDrift, 0.0, 1.0);
  float plume = smoothstep(0.28, 0.78, curl) * pourActive;

  vec3 stageTone = moodPrimary(u_mood);
  vec3 pourTint = mix(milkCol, mix(espressoCore, cremaCol, curl), u_pourType);
  vec3 stirTint = mix(mix(cremaCol, stageTone, 0.35), milkCol, curl);
  vec3 liquidTint = mix(pourTint, stirTint, clamp(max(u_stirEnergy, idleDrift), 0.0, 0.85));

  // Soft broad splash glow & localized meniscus rim around pour impact
  float impactDist = length(vec2((uv.x - streamCenter) * 1.05, (y - crestY) * 2.6));
  float splash = exp(-impactDist * 8.5) * pourActiveVis * smoothstep(0.14, 0.28, pourProg) * (1.0 - smoothstep(0.74, 0.96, pourProg)) * 0.44;
  float streamFocus = mix(0.28, 0.85, exp(-abs(uv.x - streamCenter) * 4.2));
  float meniscusDist = abs(y - crestY);
  float meniscusBase = step(0.08, fill) * (0.08 + (u_pourEnergy * 0.42 * streamFocus) + u_stirEnergy * 0.36 + u_impulse * 0.28 + ptrNear * 0.20);
  float meniscus = exp(-meniscusDist * 155.0) * meniscusBase * (1.0 - fizzBlend);
  vec3 meniscusCol = mix(milkCol, cremaCol, u_pourType * 0.72);

  // Fizzy sparkle inside mojito glasses only
  float effervescence = 0.0;
  if (u_fizz > 0.02) {
    float b1 = bubbles(uv, 0.28, 18.0, 5.2);
    float b2 = bubbles(uv, 0.18, 28.0, 14.8);
    effervescence = (b1 * 0.65 + b2 * 0.55) * u_fizz;
  }

  float swirlAlpha = belowSurface * plume * 0.44;
  float fizzAlpha = belowSurface * effervescence * 0.72;
  float interiorAlpha = clamp((swirlAlpha + meniscus + splash + fizzAlpha) * glassMask, 0.0, 0.90);

  vec3 interiorRgb = liquidTint * swirlAlpha
                   + meniscusCol * (meniscus + splash) * 1.15
                   + mix(u_accent, vec3(1.0, 0.98, 0.95), 0.65) * fizzAlpha;

  vec3 combinedRgb = interiorRgb * glassMask + streamCol * streamAlpha * (1.0 - interiorAlpha * 0.35);
  float combinedAlpha = clamp(interiorAlpha + streamAlpha * (1.0 - interiorAlpha * 0.35), 0.0, 0.96);
  return vec4(combinedRgb, combinedAlpha);
}

void main() {
  if (u_mode > 0.5) {
    gl_FragColor = renderAmbient(v_uv);
  } else {
    gl_FragColor = renderGlass(v_uv);
  }
}
`;

function parseRgb(input?: string): [number, number, number] {
  if (!input) return [0.95, 0.86, 0.78];
  const parts = input.split(",").map((v) => Number.parseFloat(v.trim()));
  if (parts.length >= 3 && parts.every((n) => Number.isFinite(n))) {
    return [parts[0] / 255, parts[1] / 255, parts[2] / 255];
  }
  return [0.95, 0.86, 0.78];
}

function moodToIndex(mood?: BrewMood): number {
  switch (mood) {
    case "milk": return 1;
    case "espresso": return 2;
    case "fold": return 3;
    case "v60": return 4;
    case "chill":
    default: return 0;
  }
}

function compileShader(gl: WebGLRenderingContext | WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createWebGLRenderer(canvas: HTMLCanvasElement): SimulationController | null {
  const attrs: WebGLContextAttributes = {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    powerPreference: "high-performance",
  };
  const gl = (canvas.getContext("webgl2", attrs) || canvas.getContext("webgl", attrs)) as
    | WebGL2RenderingContext
    | WebGLRenderingContext
    | null;
  if (!gl) return null;

  let program: WebGLProgram | null = null;
  let buffer: WebGLBuffer | null = null;
  let uniforms: Record<string, WebGLUniformLocation | null> = {};

  function setupProgram() {
    if (!gl) return false;
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return false;

    program = gl.createProgram();
    if (!program) return false;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      program = null;
      return false;
    }

    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    uniforms = {
      u_res: gl.getUniformLocation(program, "u_res"),
      u_time: gl.getUniformLocation(program, "u_time"),
      u_mode: gl.getUniformLocation(program, "u_mode"),
      u_fill: gl.getUniformLocation(program, "u_fill"),
      u_pourEnergy: gl.getUniformLocation(program, "u_pourEnergy"),
      u_pourProgress: gl.getUniformLocation(program, "u_pourProgress"),
      u_stirEnergy: gl.getUniformLocation(program, "u_stirEnergy"),
      u_pourType: gl.getUniformLocation(program, "u_pourType"),
      u_fizz: gl.getUniformLocation(program, "u_fizz"),
      u_mood: gl.getUniformLocation(program, "u_mood"),
      u_impulse: gl.getUniformLocation(program, "u_impulse"),
      u_accent: gl.getUniformLocation(program, "u_accent"),
      u_pointer: gl.getUniformLocation(program, "u_pointer"),
    };

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  }

  if (!setupProgram()) return null;

  let state: LiquidSimulationState = { fill: 0, pour: null, pourEnergy: 0, stirEnergy: 0 };
  let targetAccent: [number, number, number] = [0.95, 0.86, 0.78];
  const smoothAccent: [number, number, number] = [0.95, 0.86, 0.78];
  let smoothPtrX = 0.5;
  let smoothPtrY = 0.5;
  let smoothPourType = 0;
  let smoothMood = 0;
  let smoothImpulse = 0;
  let lastImpulseToken = 0;
  let pointerEnergy = 0;

  let width = 1;
  let height = 1;
  let rafId = 0;
  let lastTime = 0;
  let elapsed = 0;
  let destroyed = false;
  let inView = true;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, Math.round(rect.width * dpr));
    height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl?.viewport(0, 0, width, height);
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();

  const intersectionObserver = typeof IntersectionObserver !== "undefined"
    ? new IntersectionObserver(([entry]) => {
        inView = entry?.isIntersecting ?? true;
        if (inView) wake();
        else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      }, { threshold: 0.01 })
    : null;
  intersectionObserver?.observe(canvas);

  function isActive() {
    return state.mode === "ambient"
      || state.fill > 0.05
      || state.pourEnergy > 0.015
      || state.stirEnergy > 0.015
      || smoothImpulse > 0.015
      || pointerEnergy > 0.015
      || (state.fizz ?? 0) > 0.015;
  }

  function wake() {
    if (destroyed || rafId || !inView || document.visibilityState === "hidden") return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function onVisibilityChange() {
    if (document.visibilityState === "visible") wake();
    else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }
  document.addEventListener("visibilitychange", onVisibilityChange);

  function onContextLost(event: Event) {
    event.preventDefault();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }
  function onContextRestored() {
    if (setupProgram()) wake();
  }
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  function tick(now: number) {
    rafId = 0;
    if (destroyed || !gl || !program || gl.isContextLost()) return;

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    const lerpRate = Math.min(1, dt * 6);
    for (let i = 0; i < 3; i++) {
      smoothAccent[i] += (targetAccent[i] - smoothAccent[i]) * lerpRate;
    }
    const ptrX = state.pointerX ?? 0.5;
    const ptrY = state.pointerY ?? 0.5;
    smoothPtrX += (ptrX - smoothPtrX) * Math.min(1, dt * 5);
    smoothPtrY += (ptrY - smoothPtrY) * Math.min(1, dt * 5);
    const pourTarget = state.pour === "espresso" ? 1 : 0;
    smoothPourType += (pourTarget - smoothPourType) * Math.min(1, dt * 8);
    smoothMood += (moodToIndex(state.mood) - smoothMood) * Math.min(1, dt * 4.5);
    smoothImpulse *= Math.exp(-dt * 1.45);
    pointerEnergy *= Math.exp(-dt * 2.2);
    const effectiveImpulse = Math.min(1.2, smoothImpulse + pointerEnergy);

    gl.useProgram(program);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform2f(uniforms.u_res, width, height);
    gl.uniform1f(uniforms.u_time, elapsed);
    gl.uniform1f(uniforms.u_mode, state.mode === "ambient" ? 1 : 0);
    gl.uniform1f(uniforms.u_fill, state.fill);
    gl.uniform1f(uniforms.u_pourEnergy, state.pourEnergy);
    gl.uniform1f(uniforms.u_pourProgress, state.pourProgress ?? 0.5);
    gl.uniform1f(uniforms.u_stirEnergy, state.stirEnergy);
    gl.uniform1f(uniforms.u_pourType, smoothPourType);
    gl.uniform1f(uniforms.u_fizz, state.fizz ?? 0);
    gl.uniform1f(uniforms.u_mood, smoothMood);
    gl.uniform1f(uniforms.u_impulse, effectiveImpulse);
    gl.uniform3f(uniforms.u_accent, smoothAccent[0], smoothAccent[1], smoothAccent[2]);
    gl.uniform2f(uniforms.u_pointer, smoothPtrX, 1.0 - smoothPtrY);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (isActive()) rafId = requestAnimationFrame(tick);
  }

  return {
    isWebGL: false,
    update(next: LiquidSimulationState) {
      if (
        next.pointerX !== undefined && next.pointerY !== undefined &&
        (Math.abs(next.pointerX - (state.pointerX ?? 0.5)) > 0.012 || Math.abs(next.pointerY - (state.pointerY ?? 0.5)) > 0.012)
      ) {
        pointerEnergy = Math.min(0.45, pointerEnergy + 0.12);
      }
      if (next.impulse !== undefined && next.impulse !== lastImpulseToken) {
        lastImpulseToken = next.impulse;
        smoothImpulse = 1.0;
      }
      state = next;
      if (next.fizzColor) targetAccent = parseRgb(next.fizzColor);
      wake();
    },
    destroy() {
      destroyed = true;
      resizeObserver.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      if (rafId) cancelAnimationFrame(rafId);
      if (buffer) gl?.deleteBuffer(buffer);
      if (program) gl?.deleteProgram(program);
    },
  };
}

/**
 * Fallback lightweight 2D shallow-water wave, droplet, and espresso-diffusion simulation
 * when WebGL is unavailable in the user's environment.
 */
function createCanvas2DSimulation(canvas: HTMLCanvasElement): SimulationController {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { update: () => {}, destroy: () => {} };

  const heights = new Float32Array(WAVE_NODES);
  const velocities = new Float32Array(WAVE_NODES);
  const leftDeltas = new Float32Array(WAVE_NODES);
  const rightDeltas = new Float32Array(WAVE_NODES);
  const particles: Particle[] = [];

  let state: LiquidSimulationState = { fill: 0, pour: null, pourEnergy: 0, stirEnergy: 0 };
  let prevFill = 0;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = 0;
  let lastTime = 0;
  let elapsed = 0;
  let destroyed = false;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function wake() {
    if (destroyed || rafId || document.visibilityState === "hidden") return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function onVisibilityChange() {
    if (document.visibilityState === "visible") wake();
    else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }
  document.addEventListener("visibilitychange", onVisibilityChange);

  function clipGlassPath() {
    const topY = height * 0.36;
    const bottomY = height * 0.855;
    const topHalf = width * 0.245;
    const bottomHalf = width * 0.205;
    const cx = width * 0.5;
    const r = width * 0.035;

    ctx!.beginPath();
    ctx!.moveTo(cx - topHalf, topY);
    ctx!.lineTo(cx + topHalf, topY);
    ctx!.lineTo(cx + bottomHalf, bottomY - r);
    ctx!.quadraticCurveTo(cx + bottomHalf, bottomY, cx + bottomHalf - r, bottomY);
    ctx!.lineTo(cx - bottomHalf + r, bottomY);
    ctx!.quadraticCurveTo(cx - bottomHalf, bottomY, cx - bottomHalf, bottomY - r);
    ctx!.closePath();
    ctx!.clip();
  }

  function spawnParticles(dt: number, surfaceY: number) {
    const streamX = width * 0.53;
    if (state.pour && state.pourEnergy > 0.06 && particles.length < 48) {
      const rate = state.pourEnergy * 26 * dt;
      if (Math.random() < rate) {
        const isEspresso = state.pour === "espresso";
        particles.push({
          kind: "drop",
          x: streamX + (Math.random() - 0.5) * (width * 0.03),
          y: surfaceY - height * 0.01,
          vx: (Math.random() - 0.5) * width * 0.22,
          vy: -(height * (0.08 + Math.random() * 0.14)),
          radius: (isEspresso ? 1.2 : 1.4) + Math.random() * 1.6,
          alpha: 0.55 + Math.random() * 0.25,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.25,
          phase: Math.random() * Math.PI * 2,
          color: isEspresso ? "189, 117, 57" : "255, 243, 212",
        });
      }

      if (state.pour === "espresso" && Math.random() < state.pourEnergy * 15 * dt) {
        particles.push({
          kind: "plume",
          x: streamX + (Math.random() - 0.5) * (width * 0.12),
          y: surfaceY + height * 0.015,
          vx: (Math.random() - 0.5) * width * 0.04,
          vy: height * (0.06 + Math.random() * 0.07),
          radius: width * (0.025 + Math.random() * 0.035),
          alpha: 0.22 + Math.random() * 0.12,
          life: 0,
          maxLife: 1.0 + Math.random() * 0.7,
          phase: Math.random() * Math.PI * 2,
          color: Math.random() > 0.35 ? "78, 35, 14" : "164, 93, 40",
        });
      }
    }

    if (state.stirEnergy > 0.06 && particles.length < 48 && Math.random() < state.stirEnergy * 22 * dt) {
      const angle = Math.random() * Math.PI * 2;
      const orbit = width * (0.04 + Math.random() * 0.12);
      particles.push({
        kind: "swirl",
        x: width * 0.5 + Math.cos(angle) * orbit,
        y: height * (0.58 + Math.random() * 0.18),
        vx: -Math.sin(angle) * width * 0.18 * state.stirEnergy,
        vy: Math.cos(angle) * height * 0.03 * state.stirEnergy,
        radius: 1.4 + Math.random() * 2.2,
        alpha: 0.32 + Math.random() * 0.18,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.45,
        phase: angle,
        color: Math.random() > 0.45 ? "238, 206, 162" : "152, 80, 31",
      });
    }
    if (state.fizz && state.fizz > 0.05 && particles.length < 56 && Math.random() < state.fizz * 20 * dt) {
      particles.push({
        kind: "fizz",
        x: width * (0.33 + Math.random() * 0.34),
        y: height * (0.76 + Math.random() * 0.08),
        vx: 0,
        vy: -(height * (0.09 + Math.random() * 0.11)),
        radius: 1.0 + Math.random() * 1.7,
        alpha: 0.35 + Math.random() * 0.28,
        life: 0,
        maxLife: 1.1 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        color: state.fizzColor ?? "255, 246, 236",
      });
    }
  }

  function stepWaves(dt: number) {
    const scale = Math.min(dt * 60, 2);
    const streamIdx = Math.round(WAVE_NODES * 0.54);
    const fillDelta = Math.abs(state.fill - prevFill);
    prevFill = state.fill;

    if (state.pourEnergy > 0.04) {
      velocities[streamIdx] += (Math.sin(elapsed * 18) * 0.4 + 0.5) * state.pourEnergy * 1.4 * scale;
    }
    if (fillDelta > 0.002) {
      velocities[streamIdx] += Math.min(fillDelta * 26, 1.5);
    }
    if (state.stirEnergy > 0.04) {
      for (let i = 0; i < WAVE_NODES; i++) {
        const norm = (i / (WAVE_NODES - 1)) * 2 - 1;
        velocities[i] += Math.sin(elapsed * 8.5 + norm * 2.4) * state.stirEnergy * 0.34 * scale;
      }
    }

    for (let i = 0; i < WAVE_NODES; i++) {
      const accel = -TENSION * heights[i] - velocities[i] * DAMPING;
      velocities[i] += accel * scale;
      heights[i] += velocities[i] * scale;
    }

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < WAVE_NODES; i++) {
        if (i > 0) {
          leftDeltas[i] = SPREAD * (heights[i] - heights[i - 1]);
          velocities[i - 1] += leftDeltas[i] * scale;
        }
        if (i < WAVE_NODES - 1) {
          rightDeltas[i] = SPREAD * (heights[i] - heights[i + 1]);
          velocities[i + 1] += rightDeltas[i] * scale;
        }
      }
      for (let i = 0; i < WAVE_NODES; i++) {
        if (i > 0) heights[i - 1] += leftDeltas[i];
        if (i < WAVE_NODES - 1) heights[i + 1] += rightDeltas[i];
      }
    }
  }

  function tick(now: number) {
    rafId = 0;
    if (destroyed) return;

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    stepWaves(dt);

    const clampedFill = Math.max(0.08, Math.min(1, state.fill));
    const surfaceY = height * (0.83 - clampedFill * 0.39);
    spawnParticles(dt, surfaceY);

    ctx!.save();
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.clearRect(0, 0, width, height);
    if (state.mode !== "ambient") clipGlassPath();

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }

      const progress = p.life / p.maxLife;
      const fade = Math.sin(progress * Math.PI);

      if (p.kind === "drop") {
        p.vy += height * 0.95 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx!.fillStyle = `rgba(${p.color}, ${(p.alpha * fade).toFixed(3)})`;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx!.fill();
      } else if (p.kind === "plume") {
        p.x += (p.vx + Math.sin(elapsed * 3 + p.phase) * width * 0.025) * dt;
        p.y += p.vy * dt;
        const r = p.radius * (0.75 + progress * 0.65);
        const grad = ctx!.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        grad.addColorStop(0, `rgba(${p.color}, ${(p.alpha * fade).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${p.color}, 0)`);
        ctx!.fillStyle = grad;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx!.fill();
      } else if (p.kind === "fizz") {
        p.x += Math.sin(elapsed * 4.5 + p.phase) * width * 0.018 * dt;
        p.y += p.vy * dt;
        ctx!.strokeStyle = `rgba(${p.color}, ${(p.alpha * fade).toFixed(3)})`;
        ctx!.fillStyle = `rgba(${p.color}, ${(p.alpha * 0.45 * fade).toFixed(3)})`;
        ctx!.lineWidth = 0.8;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.stroke();
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx!.fillStyle = `rgba(${p.color}, ${(p.alpha * fade).toFixed(3)})`;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx!.fill();
      }
    }

    let waveEnergy = 0;
    for (let i = 0; i < WAVE_NODES; i++) {
      waveEnergy += Math.abs(heights[i]) + Math.abs(velocities[i]);
    }

    if (state.mode !== "ambient" && (waveEnergy > 0.015 || state.pourEnergy > 0.03 || state.stirEnergy > 0.03)) {
      const leftX = width * 0.25;
      const rightX = width * 0.75;
      const stepX = (rightX - leftX) / (WAVE_NODES - 1);
      const amp = height * 0.016;

      ctx!.beginPath();
      for (let i = 0; i < WAVE_NODES; i++) {
        const x = leftX + i * stepX;
        const y = surfaceY + Math.max(-amp, Math.min(amp, heights[i] * 2.2));
        if (i === 0) ctx!.moveTo(x, y);
        else {
          const prevX = leftX + (i - 1) * stepX;
          const prevY = surfaceY + Math.max(-amp, Math.min(amp, heights[i - 1] * 2.2));
          ctx!.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
        }
      }
      const lineAlpha = Math.min(0.42, 0.14 + state.pourEnergy * 0.22 + state.stirEnergy * 0.16);
      ctx!.strokeStyle = state.pour === "espresso"
        ? `rgba(217, 146, 83, ${lineAlpha.toFixed(3)})`
        : `rgba(255, 243, 212, ${lineAlpha.toFixed(3)})`;
      ctx!.lineWidth = 1.5;
      ctx!.stroke();
    }

    ctx!.restore();

    const active = state.pourEnergy > 0.02 || state.stirEnergy > 0.02 || (state.fizz ?? 0) > 0.02 || particles.length > 0 || waveEnergy > 0.012;
    if (active) rafId = requestAnimationFrame(tick);
  }

  return {
    isWebGL: false,
    update(next: LiquidSimulationState) {
      state = next;
      wake();
    },
    destroy() {
      destroyed = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (rafId) cancelAnimationFrame(rafId);
    },
  };
}

/**
 * Modern GPU WebGL fluid caustic, meniscus wave, swirl dispersion, and
 * effervescence simulation with automatic 2D fallback.
 */
export function createLiquidSimulation(canvas: HTMLCanvasElement): SimulationController {
  return createWebGLRenderer(canvas) ?? createCanvas2DSimulation(canvas);
}

export type FluidMorphState = {
  fromImg: HTMLImageElement | null;
  toImg: HTMLImageElement | null;
  morph: number;
};

export type FluidMorphController = {
  isWebGL: boolean;
  update: (next: FluidMorphState) => void;
  destroy: () => void;
};

const MORPH_FRAGMENT_SHADER = `
precision highp float;

varying vec2 v_uv;

uniform sampler2D u_texFrom;
uniform sampler2D u_texTo;
uniform vec2 u_res;
uniform float u_fromAspect;
uniform float u_toAspect;
uniform float u_morph;

vec2 coverUv(vec2 uv, float viewAspect, float texAspect) {
  vec2 ratio = viewAspect > texAspect
    ? vec2(1.0, texAspect / max(viewAspect, 0.001))
    : vec2(viewAspect / max(texAspect, 0.001), 1.0);
  return clamp((uv - 0.5) * ratio + 0.5, 0.002, 0.998);
}

void main() {
  float viewAspect = u_res.x / max(u_res.y, 1.0);
  float m = smoothstep(0.0, 1.0, clamp(u_morph, 0.0, 1.0));
  vec3 colFrom = texture2D(u_texFrom, coverUv(v_uv, viewAspect, u_fromAspect)).rgb;
  vec3 colTo = texture2D(u_texTo, coverUv(v_uv, viewAspect, u_toAspect)).rgb;
  gl_FragColor = vec4(mix(colFrom, colTo, m), 1.0);
}
`;

/**
 * Clean GPU optical sequence blender for matched studio frame sequences.
 */
export function createFluidMorphSimulation(canvas: HTMLCanvasElement): FluidMorphController {
  const attrs: WebGLContextAttributes = { alpha: false, antialias: true, powerPreference: "high-performance" };
  const gl = (canvas.getContext("webgl2", attrs) || canvas.getContext("webgl", attrs)) as
    | WebGL2RenderingContext
    | WebGLRenderingContext
    | null;

  if (!gl) return { isWebGL: false, update: () => {}, destroy: () => {} };

  let program: WebGLProgram | null = null;
  let buffer: WebGLBuffer | null = null;
  let uniforms: Record<string, WebGLUniformLocation | null> = {};
  const texCache = new Map<string, { tex: WebGLTexture; aspect: number }>();

  function setupProgram() {
    if (!gl) return false;
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, MORPH_FRAGMENT_SHADER);
    if (!vs || !fs) return false;
    program = gl.createProgram();
    if (!program) return false;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      program = null;
      return false;
    }
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    uniforms = {
      u_texFrom: gl.getUniformLocation(program, "u_texFrom"),
      u_texTo: gl.getUniformLocation(program, "u_texTo"),
      u_res: gl.getUniformLocation(program, "u_res"),
      u_fromAspect: gl.getUniformLocation(program, "u_fromAspect"),
      u_toAspect: gl.getUniformLocation(program, "u_toAspect"),
      u_morph: gl.getUniformLocation(program, "u_morph"),
    };
    return true;
  }

  if (!setupProgram()) return { isWebGL: false, update: () => {}, destroy: () => {} };

  function resolveTexture(img: HTMLImageElement | null) {
    if (!gl || !img || !img.complete || img.naturalWidth <= 0) return null;
    const key = img.currentSrc || img.src;
    const cached = texCache.get(key);
    if (cached) return cached;
    const tex = gl.createTexture();
    if (!tex) return null;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    const entry = { tex, aspect: img.naturalWidth / Math.max(1, img.naturalHeight) };
    texCache.set(key, entry);
    return entry;
  }

  let state: FluidMorphState = { fromImg: null, toImg: null, morph: 1 };
  let width = 1;
  let height = 1;
  let destroyed = false;

  function drawFrame() {
    if (destroyed || !gl || !program || gl.isContextLost()) return;
    const texTo = resolveTexture(state.toImg) ?? resolveTexture(state.fromImg);
    if (!texTo) return;
    const texFrom = resolveTexture(state.fromImg) ?? texTo;

    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texFrom.tex);
    gl.uniform1i(uniforms.u_texFrom, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texTo.tex);
    gl.uniform1i(uniforms.u_texTo, 1);

    gl.uniform2f(uniforms.u_res, width, height);
    gl.uniform1f(uniforms.u_fromAspect, texFrom.aspect);
    gl.uniform1f(uniforms.u_toAspect, texTo.aspect);
    gl.uniform1f(uniforms.u_morph, state.morph);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, Math.round(rect.width * dpr));
    height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl?.viewport(0, 0, width, height);
    if (state.toImg || state.fromImg) drawFrame();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();

  return {
    isWebGL: true,
    update(next: FluidMorphState) {
      state = next;
      if (!destroyed) drawFrame();
    },
    destroy() {
      destroyed = true;
      resizeObserver.disconnect();
      for (const { tex } of texCache.values()) gl?.deleteTexture(tex);
      texCache.clear();
      if (buffer) gl?.deleteBuffer(buffer);
      if (program) gl?.deleteProgram(program);
    },
  };
}
