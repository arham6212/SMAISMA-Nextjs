import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createFluidMorphSimulation, createLiquidSimulation, type BrewMood } from "./liquid-simulation";

export type PreparationMotionInteraction = {
  mood?: BrewMood;
  impulse?: number;
  pointerX?: number;
  pointerY?: number;
};

export type PreparationMotionFrame = {
  fill: number;
  pour: "milk" | "espresso" | null;
  pourEnergy: number;
  pourProgress?: number;
  stirEnergy: number;
};

export function startPreparationMotion(
  track: HTMLElement,
  frames: HTMLElement[],
  stops: number[],
  onStageChange: (index: number) => void,
  fillStops?: number[],
  onLiquidFrame?: (frame: PreparationMotionFrame) => void,
) {
  gsap.registerPlugin(ScrollTrigger);

  const endTime = stops[stops.length - 1];
  const scrollEnd = endTime + 0.22;
  const liquidCanvas = track.querySelector<HTMLCanvasElement>(".preparation-liquid");
  const liquidSim = liquidCanvas ? createLiquidSimulation(liquidCanvas) : undefined;
  let trigger: ScrollTrigger | undefined;
  let currentStage = -1;
  let interaction: PreparationMotionInteraction = {};
  let latestLiquid: PreparationMotionFrame = {
    fill: fillStops ? fillStops[0] : 0,
    pour: null,
    pourEnergy: 0,
    stirEnergy: 0,
  };

  function pushLiquid() {
    liquidSim?.update({ ...latestLiquid, ...interaction });
  }

  const context = gsap.context(() => {
    gsap.set(frames, { opacity: 0 });
    gsap.set(frames[0], { opacity: 1 });

    const stream = track.querySelector(".preparation-pour");
    const ripple = track.querySelector(".preparation-ripple");
    const spoon = track.querySelector(".preparation-bar-spoon");
    const kettleRig = track.querySelector(".preparation-kettle");
    const water = kettleRig?.querySelector(".preparation-kettle-water");
    const brewDrop = track.querySelector(".preparation-brew-drop");
    const dripper = track.querySelector(".preparation-lift");
    const referenceFill = track.querySelector(".preparation-fill-layers");
    if (referenceFill && fillStops) gsap.set(referenceFill, { "--motion-fill": `${fillStops[0] * 100}%` });
    if (spoon) gsap.set(spoon, { yPercent: -105, rotation: -14 });
    const timeline = gsap.timeline({ paused: true });
    const captionStops = stops.slice(1).map((stop, index) => {
      const start = stops[index];
      const distance = stop - start;
      const incoming = frames[index + 1];
      const { reveal, pour, stir, kettle, drain, lift } = incoming.dataset;
      const transitionStart = start + distance * (stir === undefined ? 0.13 : 0.24);
      const duration = distance * (stir === undefined ? 0.72 : 0.53);
      const motion = { duration, ease: "sine.inOut" };
      if (referenceFill && fillStops && fillStops[index + 1] !== fillStops[index]) {
        timeline.to(referenceFill, { "--motion-fill": `${fillStops[index + 1] * 100}%`, ...motion }, transitionStart);
      }

      if (spoon && stir !== undefined) {
        timeline.to(spoon, {
          yPercent: 0, opacity: 1, duration: distance * 0.18, ease: "power2.out",
        }, start + distance * 0.04);
        timeline.to(spoon, {
          keyframes: [
            { xPercent: 80, yPercent: -2, scale: 1.03, rotation: 9 },
            { xPercent: 18, yPercent: 3, scale: 1.05, rotation: 2 },
            { xPercent: -78, yPercent: 0, scale: 0.96, rotation: -10 },
            { xPercent: -18, yPercent: -4, scale: 0.94, rotation: -3 },
            { xPercent: 68, yPercent: -1, scale: 1.03, rotation: 8 },
            { xPercent: 0, yPercent: 1, scale: 1, rotation: -4 },
          ],
          duration,
          ease: "sine.inOut",
        }, transitionStart);
        timeline.to(spoon, {
          yPercent: -105, opacity: 0, scale: 1, rotation: -14, duration: distance * 0.2, ease: "power2.in",
        }, transitionStart + duration);
      }

      if (stream && pour && !liquidSim?.isWebGL) {
        const pourStart = start + distance * 0.04;
        timeline.set(stream, {
          attr: { "data-liquid": pour },
          opacity: 0.92,
          scaleX: 0.85,
          clipPath: "inset(0 0 100% 0)",
        }, pourStart);
        timeline.to(stream, {
          clipPath: "inset(0 0 0% 0)",
          scaleX: 1.06,
          duration: distance * 0.16,
          ease: "power2.in",
        }, pourStart);
        timeline.to(stream, {
          scaleX: 0.92,
          duration: distance * 0.24,
          yoyo: true,
          repeat: 1,
          ease: "sine.inOut",
        }, pourStart + distance * 0.16);
        timeline.to(stream, {
          clipPath: "inset(100% 0 0% 0)",
          opacity: 0,
          duration: distance * 0.2,
          ease: "power2.in",
        }, start + distance * 0.64);
        if (ripple) {
          timeline.fromTo(ripple, {
            attr: { "data-liquid": pour },
            scale: 0.45,
            opacity: 0,
          }, {
            scale: 1.15,
            opacity: 0.55,
            duration: distance * 0.24,
            ease: "power2.out",
            immediateRender: false,
          }, pourStart + distance * 0.15);
          timeline.to(ripple, {
            scale: 1.55,
            opacity: 0,
            duration: distance * 0.28,
            ease: "power1.out",
          }, pourStart + distance * 0.39);
        }
      }

      if (kettleRig && water && kettle) {
        timeline.fromTo(kettleRig, { xPercent: 19, yPercent: -8, opacity: 0 }, {
          xPercent: 0, yPercent: 0, opacity: 1, duration: distance * 0.15, ease: "power2.out",
          immediateRender: false,
        }, start);
        timeline.fromTo(water, { clipPath: "inset(0 0 100% 0)" }, {
          clipPath: "inset(0 0 0% 0)", duration: distance * 0.09, ease: "power1.in", immediateRender: false,
        }, start + distance * 0.15);
        if (kettle === "spiral") {
          timeline.to(kettleRig, {
            keyframes: [
              { xPercent: 5, yPercent: -1 },
              { xPercent: 9, yPercent: 1 },
              { xPercent: 5, yPercent: 3 },
              { xPercent: -3, yPercent: 4 },
              { xPercent: -10, yPercent: 2 },
              { xPercent: -11, yPercent: -1 },
              { xPercent: -5, yPercent: -4 },
              { xPercent: 3, yPercent: -4 },
              { xPercent: 13, yPercent: 0 },
              { xPercent: 9, yPercent: 5 },
              { xPercent: 0, yPercent: 5 },
            ],
            duration: distance * 0.57,
            ease: "none",
          }, start + distance * 0.2);
        }
        timeline.to(water, { clipPath: "inset(100% 0 0% 0)", duration: distance * 0.1 }, start + distance * 0.74);
        timeline.to(kettleRig, {
          xPercent: 19, yPercent: -8, opacity: 0, duration: distance * 0.15, ease: "power1.in",
        }, start + distance * 0.84);
      }

      if (brewDrop && drain !== undefined) {
        for (const [offset, dropDuration] of [[0.12, 0.12], [0.34, 0.14], [0.65, 0.18]]) {
          timeline.fromTo(brewDrop, { y: 0, opacity: 0.9 }, {
            y: () => track.querySelector(".preparation-portrait")!.clientHeight * 0.08,
            opacity: 0, duration: distance * dropDuration, ease: "power1.in", immediateRender: false,
          }, start + distance * offset);
        }
      }

      if (dripper && lift !== undefined) {
        timeline.set(incoming, { opacity: 1 }, transitionStart);
        timeline.set(dripper, { opacity: 1 }, transitionStart);
        timeline.to(dripper, { yPercent: -32, ...motion }, transitionStart);
        timeline.to(dripper, { opacity: 0, duration: duration * 0.45, ease: "power1.in" }, transitionStart + duration * 0.55);
        // Once the dripper is gone, bring the server up and closer so the last frame is not half empty.
        const served = incoming.querySelector(".preparation-shot");
        if (served) timeline.fromTo(served, { scale: 1, yPercent: 0 }, {
          scale: 1.22, yPercent: -13, duration: distance * 0.4, ease: "sine.inOut", immediateRender: false,
        }, transitionStart + duration * 0.7);
      } else if (reveal === "rise" || reveal === "sink") {
        const direction = reveal === "rise" ? 1 : -1;
        const window = incoming.querySelector(".preparation-window");
        const shot = incoming.querySelector(".preparation-shot");

        // The window is 125% of the shot's height. Counter-translate the shot so it never moves.
        gsap.set(window, { yPercent: 80 * direction });
        gsap.set(shot, { yPercent: -100 * direction });
        timeline.set(incoming, { opacity: 1 }, transitionStart);
        timeline.to(window, { yPercent: -20 * direction, ...motion }, transitionStart);
        timeline.to(shot, { yPercent: 25 * direction, ...motion }, transitionStart);
      } else if (stir !== undefined) {
        timeline.fromTo(incoming, { opacity: 0, scale: 1.018 }, { opacity: 1, scale: 1, ...motion, immediateRender: false }, transitionStart);
      } else {
        timeline.to(incoming, { opacity: 1, ...motion }, transitionStart);
      }

      timeline.set(frames[index], { opacity: 0 }, transitionStart + duration);
      return transitionStart + duration * 0.35;
    });

    timeline.to({}, { duration: 0.22 }, endTime);
    timeline.eventCallback("onUpdate", () => {
      const time = timeline.time();
      const progressPct = `${Math.max(0, Math.min(1, endTime > 0 ? time / endTime : 0)) * 100}%`;
      track.style.setProperty("--motion-progress", progressPct);
      let nextStage = 0;
      while (nextStage < captionStops.length && time >= captionStops[nextStage]) nextStage++;
      if (nextStage !== currentStage) {
        currentStage = nextStage;
        onStageChange(nextStage);
      }

      if (liquidSim) {
        let activePour: "milk" | "espresso" | null = null;
        let pourEnergy = 0;
        let pourProgress = 0;
        let stirEnergy = 0;
        let fill = fillStops ? fillStops[0] : 0;

        for (let i = 0; i < stops.length - 1; i++) {
          const segStart = stops[i];
          const segEnd = stops[i + 1];
          if (time >= segStart && time <= segEnd) {
            const u = (time - segStart) / (segEnd - segStart || 1);
            const incoming = frames[i + 1];
            const pourType = incoming.dataset.pour as "milk" | "espresso" | undefined;
            if (pourType && u > 0.04 && u < 0.84) {
              activePour = pourType;
              pourProgress = (u - 0.04) / 0.8;
              pourEnergy = Math.sin(pourProgress * Math.PI);
            }
            if (incoming.dataset.stir !== undefined && u > 0.14 && u < 0.86) {
              stirEnergy = Math.sin(((u - 0.14) / 0.72) * Math.PI);
            }
            if (fillStops) {
              const tFill = Math.min(1, Math.max(0, (u - 0.13) / 0.72));
              fill = fillStops[i] + (fillStops[i + 1] - fillStops[i]) * tFill;
            }
            break;
          } else if (time > segEnd && fillStops) {
            fill = fillStops[i + 1];
          }
        }

        latestLiquid = { fill, pour: activePour, pourEnergy, pourProgress, stirEnergy };
        onLiquidFrame?.(latestLiquid);
        pushLiquid();
      } else if (onLiquidFrame) {
        let activePour: "milk" | "espresso" | null = null;
        let pourEnergy = 0;
        let stirEnergy = 0;
        let fill = fillStops ? fillStops[0] : 0;
        for (let i = 0; i < stops.length - 1; i++) {
          const segStart = stops[i];
          const segEnd = stops[i + 1];
          if (time >= segStart && time <= segEnd) {
            const u = (time - segStart) / (segEnd - segStart || 1);
            const incoming = frames[i + 1];
            const pourType = incoming.dataset.pour as "milk" | "espresso" | undefined;
            if (pourType && u > 0.04 && u < 0.84) {
              activePour = pourType;
              pourEnergy = Math.sin(((u - 0.04) / 0.8) * Math.PI);
            }
            if (incoming.dataset.stir !== undefined && u > 0.14 && u < 0.86) {
              stirEnergy = Math.sin(((u - 0.14) / 0.72) * Math.PI);
            }
            if (fillStops) {
              const tFill = Math.min(1, Math.max(0, (u - 0.13) / 0.72));
              fill = fillStops[i] + (fillStops[i + 1] - fillStops[i]) * tFill;
            }
            break;
          } else if (time > segEnd && fillStops) {
            fill = fillStops[i + 1];
          }
        }
        latestLiquid = { fill, pour: activePour, pourEnergy, stirEnergy };
        onLiquidFrame(latestLiquid);
      }
    });

    pushLiquid();

    trigger = ScrollTrigger.create({
      trigger: track,
      animation: timeline,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.24,
      // Settle on a finished step when scrolling stops, so no frame is left half-way.
      snap: {
        snapTo: stops.map((stop) => stop / scrollEnd).concat(1),
        duration: { min: 0.18, max: 0.4 },
        delay: 0.16,
        ease: "power2.inOut",
        inertia: false,
      },
    });
  }, track);

  return {
    seek(index: number, behavior: ScrollBehavior = "smooth") {
      if (!trigger) return;
      const ratio = scrollEnd > 0 ? stops[index] / scrollEnd : 0;
      const raw = trigger.start + (trigger.end - trigger.start) * ratio;
      const position = Math.max(trigger.start, Math.min(trigger.end - 1, Math.round(raw)));
      window.scrollTo({ top: position, behavior });
    },
    setInteraction(next: PreparationMotionInteraction) {
      interaction = { ...interaction, ...next };
      pushLiquid();
    },
    destroy() {
      liquidSim?.destroy();
      context.revert();
    },
  };
}

/**
 * Continuous scroll-driven photo-sequence controller using clean optical WebGL
 * blending across pre-aligned preparation frames with GSAP ScrollTrigger.
 */
export function startFluidMorphMotion(
  track: HTMLElement,
  frames: HTMLElement[],
  stages: { reveal?: "rise" | "sink"; ice?: boolean; pour?: "milk" | "espresso"; stir?: boolean; actionImage?: string; actionFrames?: string[] }[],
  onStageChange: (index: number) => void,
  fillStops?: number[],
  onLiquidFrame?: (frame: PreparationMotionFrame) => void,
  onPlayChange?: (playing: boolean) => void,
) {
  gsap.registerPlugin(ScrollTrigger);

  const morphCanvas = track.querySelector<HTMLCanvasElement>(".preparation-morph-gl");
  const morphSim = morphCanvas ? createFluidMorphSimulation(morphCanvas) : null;
  const frameImgs = frames.map((frame) => frame.querySelector<HTMLImageElement>("img"));
  const frameMeta = frames.map((frame) => ({
    stageIndex: Number(frame.dataset.stageIndex ?? 0),
    isAction: frame.dataset.stageAction === "true",
  }));
  const referenceFill = track.querySelector<HTMLElement>(".preparation-fill-layers");
  const timelineNav = track.querySelector<HTMLElement>(".preparation-timeline");

  // Count how many frames belong to each stage so multi-frame action sequences (e.g. 8 ice drop frames)
  // divide that stage's scroll weight smoothly and switch the stage caption on the very first frame.
  const stageFrameCounts = new Map<number, number>();
  for (let i = 1; i < frames.length; i++) {
    const idx = frameMeta[i].stageIndex;
    stageFrameCounts.set(idx, (stageFrameCounts.get(idx) ?? 0) + 1);
  }

  const frameStops: number[] = [0];
  const stageSeekTimes: number[] = new Array(stages.length).fill(0);
  const stageEnterTimes: number[] = [];
  const enteredStages = new Set<number>([0]);

  for (let i = 1; i < frames.length; i++) {
    const meta = frameMeta[i];
    const stageDef = stages[meta.stageIndex] as { scrollWeight?: number; actionImage?: string; actionFrames?: string[] };
    const w = stageDef?.scrollWeight ?? 1;
    const count = stageFrameCounts.get(meta.stageIndex) ?? 1;
    let segLen: number;
    if (count === 2) {
      segLen = w * (meta.isAction ? 0.46 : 0.54);
    } else {
      segLen = w / Math.max(1, count);
    }
    const prevT = frameStops[frameStops.length - 1];
    const nextT = prevT + segLen;
    frameStops.push(nextT);
    if (!enteredStages.has(meta.stageIndex)) {
      enteredStages.add(meta.stageIndex);
      stageEnterTimes.push(prevT + Math.min(segLen * 0.15, w * 0.015));
    }
    if (!meta.isAction) {
      stageSeekTimes[meta.stageIndex] = nextT;
    }
  }

  const endTime = frameStops[frameStops.length - 1] || 1;

  let interaction: PreparationMotionInteraction = {};
  let currentStage = 0;
  let destroyed = false;
  let scrollTween: gsap.core.Tween | null = null;
  let trigger: ScrollTrigger | undefined;
  let isPlaying = false;

  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - e0) / Math.max(e1 - e0, 1e-5)));
    return t * t * (3 - 2 * t);
  };

  function setTimelineProgress(progress: number) {
    const clamped = Math.max(0, Math.min(1, progress));
    const pct = `${clamped * 100}%`;
    track.style.setProperty("--motion-progress", pct);
    timelineNav?.style.setProperty("--motion-progress", pct);
  }

  function renderAtTime(time: number) {
    if (destroyed) return;
    const clampedTime = Math.max(0, Math.min(endTime, time));
    const progress = endTime > 0 ? clampedTime / endTime : 0;
    setTimelineProgress(progress);
    if (progress > 0.025) track.dataset.scrolled = "true";
    else delete track.dataset.scrolled;

    let seg = 0;
    for (let i = 0; i < frameStops.length - 1; i++) {
      if (clampedTime >= frameStops[i] && (clampedTime <= frameStops[i + 1] || i === frameStops.length - 2)) {
        seg = i;
        break;
      }
    }

    const segStart = frameStops[seg];
    const segEnd = frameStops[seg + 1] ?? segStart + 1;
    const rawU = Math.max(0, Math.min(1, (clampedTime - segStart) / Math.max(segEnd - segStart, 1e-5)));
    // Crisp micro-blend for rapid stop-motion sequences (count > 2), gentle dwell curve for single action transitions
    const stepCount = stageFrameCounts.get(frameMeta[seg + 1]?.stageIndex ?? 0) ?? 1;
    const morphU = stepCount > 2 ? smoothstep(0.18, 0.82, rawU) : smoothstep(0.06, 0.94, rawU);

    const activeStageIdx = frameMeta[seg + 1]?.stageIndex ?? frameMeta[seg]?.stageIndex ?? 0;
    const prevStageIdx = Math.max(0, activeStageIdx - 1);
    const activeStageDef = stages[activeStageIdx];
    const activePour = activeStageDef?.pour ?? null;

    const stageStartT = stageSeekTimes[prevStageIdx] ?? 0;
    const stageEndT = stageSeekTimes[activeStageIdx] ?? endTime;
    const stageU = Math.max(0, Math.min(1, (clampedTime - stageStartT) / Math.max(stageEndT - stageStartT, 1e-5)));

    const pourEnergy = activePour ? Math.sin(stageU * Math.PI) : 0;
    const stirEnergy = activeStageDef?.stir ? Math.sin(stageU * Math.PI) : 0;
    const startFill = fillStops?.[prevStageIdx] ?? (prevStageIdx / Math.max(1, stages.length - 1));
    const endFill = fillStops?.[activeStageIdx] ?? (activeStageIdx / Math.max(1, stages.length - 1));
    const fill = startFill + (endFill - startFill) * stageU;

    if (referenceFill && fillStops) {
      referenceFill.style.setProperty("--motion-fill", `${fill * 100}%`);
    }

    if (morphSim?.isWebGL) {
      morphSim.update({
        fromImg: frameImgs[seg] ?? null,
        toImg: frameImgs[seg + 1] ?? frameImgs[seg] ?? null,
        morph: morphU,
      });
    } else {
      frames.forEach((frame, idx) => {
        if (idx === seg) frame.style.opacity = `${1 - morphU}`;
        else if (idx === seg + 1) frame.style.opacity = `${morphU}`;
        else frame.style.opacity = "0";
      });
    }

    onLiquidFrame?.({
      fill,
      pour: activePour,
      pourEnergy,
      pourProgress: activePour ? stageU : 0,
      stirEnergy,
    });
  }

  if (morphSim?.isWebGL) {
    track.dataset.morphReady = "";
  }

  const stateObj = { time: 0 };
  const context = gsap.context(() => {
    const timeline = gsap.timeline({ paused: true });
    timeline.to(stateObj, {
      time: endTime,
      duration: endTime,
      ease: "none",
      onUpdate: () => {
        const t = stateObj.time;
        let nextStage = 0;
        while (nextStage < stageEnterTimes.length && t >= stageEnterTimes[nextStage]) nextStage++;
        if (nextStage !== currentStage) {
          currentStage = nextStage;
          onStageChange(nextStage);
        }
        renderAtTime(t);
      },
    });

    trigger = ScrollTrigger.create({
      trigger: track,
      animation: timeline,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.24,
    });
  }, track);

  renderAtTime(0);

  function stopAutoPlay() {
    if (scrollTween) {
      scrollTween.kill();
      scrollTween = null;
    }
    if (isPlaying) {
      isPlaying = false;
      onPlayChange?.(false);
    }
  }

  function scrollToTime(targetTime: number, behavior: ScrollBehavior = "smooth", durationSec?: number, asPlayback = false) {
    if (!trigger) return;
    stopAutoPlay();
    const ratio = endTime > 0 ? Math.max(0, Math.min(1, targetTime / endTime)) : 0;
    const raw = trigger.start + (trigger.end - trigger.start) * ratio;
    const targetY = Math.max(trigger.start, Math.min(trigger.end, Math.round(raw)));

    if (behavior === "instant") {
      window.scrollTo({ top: targetY, behavior: "auto" });
      return;
    }

    const distRatio = Math.abs(targetY - window.scrollY) / Math.max(1, trigger.end - trigger.start);
    const dur = durationSec ?? Math.max(0.55, distRatio * 6.5);
    const proxy = { y: window.scrollY };

    if (asPlayback) {
      isPlaying = true;
      onPlayChange?.(true);
    }

    scrollTween = gsap.to(proxy, {
      y: targetY,
      duration: dur,
      ease: asPlayback ? "none" : "power2.inOut",
      onUpdate: () => {
        window.scrollTo(0, proxy.y);
      },
      onComplete: () => {
        scrollTween = null;
        if (isPlaying) {
          isPlaying = false;
          onPlayChange?.(false);
        }
      },
    });
  }

  function seek(index: number, behavior: ScrollBehavior = "smooth") {
    const clamped = Math.max(0, Math.min(stageSeekTimes.length - 1, index));
    scrollToTime(stageSeekTimes[clamped] ?? 0, behavior);
  }

  function play() {
    if (!trigger) return;
    if (isPlaying) {
      stopAutoPlay();
      return;
    }
    const progress = trigger.progress ?? 0;
    if (progress >= 0.985) {
      window.scrollTo(0, trigger.start);
      requestAnimationFrame(() => {
        if (!destroyed) scrollToTime(endTime, "smooth", 9.0, true);
      });
    } else {
      const remaining = Math.max(1.2, (1 - progress) * 9.0);
      scrollToTime(endTime, "smooth", remaining, true);
    }
  }

  function onUserInterrupt() {
    if (isPlaying || scrollTween) stopAutoPlay();
  }

  function onKeyDown(event: KeyboardEvent) {
    const isRtl = document.documentElement.dir === "rtl";
    if (event.key === "ArrowDown" || event.key === (isRtl ? "ArrowLeft" : "ArrowRight")) {
      event.preventDefault();
      seek(currentStage + 1, "smooth");
    } else if (event.key === "ArrowUp" || event.key === (isRtl ? "ArrowRight" : "ArrowLeft")) {
      event.preventDefault();
      seek(currentStage - 1, "smooth");
    } else if (event.key === " ") {
      const target = event.target as HTMLElement | null;
      if (!target || !target.closest("button, a, input, select, textarea")) {
        event.preventDefault();
        play();
      }
    }
  }

  window.addEventListener("wheel", onUserInterrupt, { passive: true });
  window.addEventListener("touchstart", onUserInterrupt, { passive: true });
  window.addEventListener("keydown", onKeyDown);

  return {
    seek,
    play,
    pause: stopAutoPlay,
    setInteraction(next: PreparationMotionInteraction) {
      interaction = { ...interaction, ...next };
      void interaction;
      renderAtTime(stateObj.time);
    },
    destroy() {
      destroyed = true;
      stopAutoPlay();
      window.removeEventListener("wheel", onUserInterrupt);
      window.removeEventListener("touchstart", onUserInterrupt);
      window.removeEventListener("keydown", onKeyDown);
      delete track.dataset.morphReady;
      delete track.dataset.scrolled;
      track.style.removeProperty("--motion-progress");
      timelineNav?.style.removeProperty("--motion-progress");
      morphSim?.destroy();
      context.revert();
    },
  };
}
