import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createLiquidSimulation, type BrewMood } from "./liquid-simulation";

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
    const referenceFill = track.querySelector(".preparation-fill-layers");
    if (referenceFill && fillStops) gsap.set(referenceFill, { "--motion-fill": `${fillStops[0] * 100}%` });
    if (spoon) gsap.set(spoon, { yPercent: -105, rotation: -14 });
    const timeline = gsap.timeline({ paused: true });
    const captionStops = stops.slice(1).map((stop, index) => {
      const start = stops[index];
      const distance = stop - start;
      const incoming = frames[index + 1];
      const { reveal, pour, stir } = incoming.dataset;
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

      if (reveal === "rise" || reveal === "sink") {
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

/** Map weighted scroll stops to a continuous, reversible stage position. */
export function startPhotoSequenceMotion(
  track: HTMLElement,
  render: (position: number) => void,
  stops: number[],
  onStageChange: (index: number) => void,
  onPlayChange: (playing: boolean) => void,
) {
  gsap.registerPlugin(ScrollTrigger);
  const duration = stops[stops.length - 1];
  let trigger: ScrollTrigger | undefined;
  let scrollTween: gsap.core.Tween | undefined;
  let currentStage = -1;
  let playing = false;

  const context = gsap.context(() => {
    const playhead = { time: 0 };
    const timeline = gsap.timeline({ paused: true });
    timeline.to(playhead, { time: duration, duration, ease: "none" });
    render(0);
    timeline.eventCallback("onUpdate", () => {
      const { time } = playhead;
      const end = stops.findIndex((stop, i) => i > 0 && time <= stop);
      const index = end < 0 ? stops.length - 1 : end;
      const fraction = (time - stops[index - 1]) / (stops[index] - stops[index - 1]);
      render(index - 1 + fraction);
      track.style.setProperty("--motion-progress", `${timeline.progress() * 100}%`);
      const nextStage = fraction <= .08 ? index - 1 : index;
      if (nextStage !== currentStage) {
        currentStage = nextStage;
        onStageChange(nextStage);
      }
    });
    trigger = ScrollTrigger.create({
      trigger: track,
      animation: timeline,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.18,
    });
  }, track);

  function pause() {
    scrollTween?.kill();
    scrollTween = undefined;
    if (playing) {
      playing = false;
      onPlayChange(false);
    }
  }

  function seek(index: number, behavior: ScrollBehavior = "smooth") {
    pause();
    if (!trigger) return;
    const time = stops[Math.max(0, Math.min(index, stops.length - 1))];
    window.scrollTo({ top: trigger.start + (trigger.end - trigger.start) * time / duration, behavior });
  }

  function play() {
    if (!trigger) return;
    if (playing) return pause();
    if (trigger.progress >= 0.99) window.scrollTo({ top: trigger.start, behavior: "instant" });
    const position = { y: window.scrollY };
    playing = true;
    onPlayChange(true);
    scrollTween = gsap.to(position, {
      y: trigger.end,
      duration: Math.max(0.5, 10 * (trigger.end - position.y) / Math.max(1, trigger.end - trigger.start)),
      ease: "none",
      onUpdate: () => window.scrollTo({ top: position.y, behavior: "instant" }),
      onComplete: pause,
    });
  }

  function interrupt(event: KeyboardEvent) {
    if (event.key === " " && event.target instanceof HTMLElement && event.target.closest("button, a, input, select, textarea")) return;
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) pause();
  }
  window.addEventListener("wheel", pause, { passive: true });
  window.addEventListener("touchmove", pause, { passive: true });
  window.addEventListener("keydown", interrupt);
  return {
    seek,
    play,
    destroy() {
      pause();
      window.removeEventListener("wheel", pause);
      window.removeEventListener("touchmove", pause);
      window.removeEventListener("keydown", interrupt);
      track.style.removeProperty("--motion-progress");
      context.revert();
    },
  };
}
