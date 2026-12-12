import { gsap } from "gsap";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function startPreparationMotion(
  track: HTMLElement,
  frames: HTMLElement[],
  stops: number[],
  onStageChange: (index: number) => void,
  fillStops?: number[],
) {
  gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
  // Curve through the points: straight keyframe segments change direction with a jolt at each one.
  const curve = (path: { xPercent: number; yPercent: number }[], curviness = 1.25) => ({ path, curviness });

  const endTime = stops[stops.length - 1];
  const scrollEnd = endTime + 0.22;
  let trigger: ScrollTrigger | undefined;
  let currentStage = -1;

  const context = gsap.context(() => {
    gsap.set(frames, { opacity: 0 });
    gsap.set(frames[0], { opacity: 1 });

    const stream = track.querySelector(".preparation-pour");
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
      // Spoon, pour and kettle enter here, before the frame changes. Stays past `start` so seek() lands on the previous caption.
      const actionStart = start + distance * 0.04;
      if (referenceFill && fillStops && fillStops[index + 1] !== fillStops[index]) {
        timeline.to(referenceFill, { "--motion-fill": `${fillStops[index + 1] * 100}%`, ...motion }, transitionStart);
      }

      if (spoon && stir !== undefined) {
        timeline.to(spoon, {
          yPercent: 0, opacity: 1, duration: distance * 0.2, ease: "power1.out",
        }, actionStart);
        timeline.to(spoon, {
          motionPath: curve([
            { xPercent: 0, yPercent: 0 },
            { xPercent: 95, yPercent: -3 },
            { xPercent: 0, yPercent: 1 },
            { xPercent: -95, yPercent: -2 },
            { xPercent: 0, yPercent: 0 },
          ], 0.4), // Sharp reversals: a looser curve lifts the spoon out of the glass.
          duration,
          ease: "sine.inOut",
        }, transitionStart);
        timeline.to(spoon, {
          keyframes: { rotation: [11, 3, -12, -6], easeEach: "sine.inOut" },
          duration,
          ease: "none",
        }, transitionStart);
        timeline.to(spoon, {
          yPercent: -105, opacity: 0, rotation: -14, duration: distance * 0.2, ease: "power1.in",
        }, transitionStart + duration);
      }

      if (stream && pour) {
        timeline.set(stream, {
          attr: { "data-liquid": pour },
          opacity: 0,
          clipPath: "inset(0 0 100% 0)",
        }, actionStart);
        timeline.to(stream, {
          clipPath: "inset(0 0 0% 0)",
          opacity: 0.92,
          duration: distance * 0.15,
          ease: "sine.out",
        }, actionStart);
        timeline.fromTo(stream, { scaleX: 1 }, {
          keyframes: { scaleX: [1.25, 0.85, 1.15, 0.9, 1], easeEach: "sine.inOut" },
          duration: distance * 0.5, ease: "none", immediateRender: false,
        }, actionStart + distance * 0.1);
        timeline.to(stream, {
          clipPath: "inset(100% 0 0% 0)",
          opacity: 0,
          duration: distance * 0.2,
          ease: "sine.inOut",
        }, start + distance * 0.64);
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
            motionPath: curve([
              { xPercent: 0, yPercent: 0 },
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
            ]),
            duration: distance * 0.57,
            ease: "sine.inOut",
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
      } else {
        timeline.to(incoming, { opacity: 1, ...motion }, transitionStart);
      }

      timeline.set(frames[index], { opacity: 0 }, transitionStart + duration);
      return pour || kettle || stir !== undefined ? actionStart : transitionStart;
    });

    timeline.to({}, { duration: 0.22 }, endTime);
    timeline.eventCallback("onUpdate", () => {
      const time = timeline.time();
      let nextStage = 0;
      while (nextStage < captionStops.length && time >= captionStops[nextStage]) nextStage++;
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
      scrub: 0.8,
      // Settle on a finished step when scrolling stops, so no frame is left half-way.
      snap: {
        snapTo: stops.map((stop) => stop / scrollEnd).concat(1),
        duration: { min: 0.25, max: 0.7 },
        delay: 0.12,
        ease: "power2.inOut",
        inertia: false,
      },
    });
  }, track);

  return {
    seek(index: number, behavior: ScrollBehavior = "smooth") {
      if (!trigger) return;
      const position = trigger.start + (trigger.end - trigger.start) * (stops[index] / scrollEnd);
      window.scrollTo({ top: Math.ceil(position), behavior });
    },
    destroy() {
      context.revert();
    },
  };
}
