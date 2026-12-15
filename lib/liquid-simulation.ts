export type LiquidSimulationState = {
  fill: number;
  pour: "milk" | "espresso" | null;
  pourEnergy: number;
  stirEnergy: number;
  fizz?: number;
  fizzColor?: string;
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

/**
 * Lightweight 2D shallow-water wave, droplet, and espresso-diffusion simulation
 * clipped to the interior of the preparation glass.
 */
export function createLiquidSimulation(canvas: HTMLCanvasElement) {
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
    // Matches the centered rocks tumbler silhouette inside the 4:5 portrait frame.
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
    clipGlassPath();

    // Update & draw particles.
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

    // Draw subtle meniscus highlight along the simulated wave nodes.
    let waveEnergy = 0;
    for (let i = 0; i < WAVE_NODES; i++) {
      waveEnergy += Math.abs(heights[i]) + Math.abs(velocities[i]);
    }

    if (waveEnergy > 0.015 || state.pourEnergy > 0.03 || state.stirEnergy > 0.03) {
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
