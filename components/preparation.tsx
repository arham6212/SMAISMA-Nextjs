"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { ChevronDown, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { CoffeeFlavor, Product, ProductPreparation } from "../lib/catalogue";
import { createLiquidSimulation, type BrewMood } from "../lib/liquid-simulation";
import type { PreparationMotionFrame, PreparationMotionInteraction } from "../lib/preparation-motion";
import { ingredientName } from "../lib/menu-copy";
import { formatPreparationAmount, measuredLiquidLayers } from "../lib/preparation-quantities";
import { Arrow, Photo, useLocale, Wordmark } from "./ui";

function resolveBrewMood(step: ProductPreparation["stages"][number], productId: string): BrewMood {
  if (step.pour === "espresso") return "espresso";
  if (step.pour === "milk") return "milk";
  if (step.stir) return "fold";
  if (productId.includes("v60")) return "v60";
  return "chill";
}

export function PreparationTemperature({ product, hot, iced, flavor }: { product: Product; hot: ProductPreparation; iced: ProductPreparation; flavor?: CoffeeFlavor }) {
  const { t, localize } = useLocale();
  const flavorQuery = flavor ? `?flavor=${flavor.id}` : "";
  const choices = [
    { id: "hot", label: t("Hot", "ساخنة"), image: hot.stages[hot.stages.length - 1].image },
    { id: "iced", label: t("Iced", "مثلجة"), image: iced.stages[iced.stages.length - 1].image },
  ];
  return <section className="preparation-choice container">
    <span className="eyebrow">{t("Brew guide", "دليل التحضير")}</span>
    <h1>{t("Hot or iced V60?", "في ٦٠ ساخنة أم مثلّجة؟")}</h1>
    {flavor && <p className="preparation-selected-flavor">{localize(flavor.name)}</p>}
    <div className="preparation-options">
      {choices.map(({ id, label, image }) => <Link key={id} href={`/prepare/${product.id}/${id}${flavorQuery}`} className="preparation-option">
        <Photo name={image} />
        <span>{label}<Arrow /></span>
      </Link>)}
    </div>
  </section>;
}

export default function Preparation({ product, preparation, flavor }: { product: Product; preparation: ProductPreparation; flavor?: CoffeeFlavor }) {
  const { t, localize, language } = useLocale();
  const { stages } = preparation;
  const temperature = preparation.referenceTemperature;
  const reference = temperature === "iced"
    ? product.source.referenceQuantitiesByTemperature?.iced
    : product.source.referenceQuantities;
  const layers = useMemo(() => {
    if (!preparation.showReferenceFill) return undefined;
    const rawLayers = product.source.variants[0]?.ingredientLayers ?? [];
    return measuredLiquidLayers(rawLayers, reference) ?? (rawLayers.length ? rawLayers : undefined);
  }, [preparation.showReferenceFill, product, reference]);
  const fillStops = useMemo(() => {
    if (!layers) return undefined;
    const added = new Set<string>();
    const total = layers.reduce((sum, layer) => sum + layer.relativeVolume, 0);
    if (total <= 0) return undefined;
    return stages.map((step) => {
      step.referenceIngredients?.forEach((ingredient) => added.add(ingredient));
      return layers.reduce((sum, layer) => sum + (added.has(layer.ingredient) ? layer.relativeVolume : 0), 0) / total;
    });
  }, [layers, stages]);
  const isV60 = product.id === "v60";
  const usesFilm = isV60 || product.id === "spanish-latte";
  const stops = useMemo(() => {
    const times = [0];
    for (const { scrollWeight = 1 } of stages.slice(1)) {
      times.push(times[times.length - 1] + scrollWeight);
    }
    return times;
  }, [stages]);

  const track = useRef<HTMLElement>(null);
  const ambientCanvasRef = useRef<HTMLCanvasElement>(null);
  const ambientSimRef = useRef<ReturnType<typeof createLiquidSimulation> | null>(null);
  const setMotionInteraction = useRef<((next: PreparationMotionInteraction) => void) | undefined>(undefined);
  const ambientPtr = useRef({ x: 0.34, y: 0.48 });
  const impulseRef = useRef(0);
  const latestLiquidRef = useRef<PreparationMotionFrame>({
    fill: fillStops?.[0] ?? 0,
    pour: null,
    pourEnergy: 0,
    stirEnergy: 0,
  });
  const seek = useRef<((index: number, behavior?: ScrollBehavior) => void) | undefined>(undefined);
  const togglePlay = useRef<(() => void) | undefined>(undefined);
  const lastStage = useRef(0);
  const [stage, setStage] = useState(0);
  const [filmReady, setFilmReady] = useState(false);
  const [playing, setPlaying] = useState(false);

  const activeStage = stages[stage];
  const activeMood = resolveBrewMood(activeStage, product.id);

  useEffect(() => {
    const canvas = ambientCanvasRef.current;
    if (!canvas) return;
    const motionPref = window.matchMedia("(prefers-reduced-motion: no-preference)");
    if (!motionPref.matches) return;

    const sim = createLiquidSimulation(canvas);
    ambientSimRef.current = sim;
    sim.update({
      mode: "ambient",
      fill: latestLiquidRef.current.fill,
      pour: null,
      pourEnergy: 0,
      stirEnergy: 0,
      mood: resolveBrewMood(stages[lastStage.current], product.id),
      impulse: impulseRef.current,
      pointerX: ambientPtr.current.x,
      pointerY: ambientPtr.current.y,
    });
    return () => {
      sim.destroy();
      ambientSimRef.current = null;
    };
  }, [product.id, stages]);

  useEffect(() => {
    if (usesFilm) return;
    impulseRef.current += 1;
    const currentFill = fillStops?.[stage] ?? (stages.length > 1 ? stage / (stages.length - 1) : 0.4);
    ambientSimRef.current?.update({
      mode: "ambient",
      fill: currentFill,
      pour: activeStage.pour ?? null,
      pourEnergy: latestLiquidRef.current.pourEnergy,
      stirEnergy: latestLiquidRef.current.stirEnergy,
      mood: activeMood,
      impulse: impulseRef.current,
      pointerX: ambientPtr.current.x,
      pointerY: ambientPtr.current.y,
    });
    setMotionInteraction.current?.({
      mood: activeMood,
      impulse: impulseRef.current,
    });
  }, [stage, activeMood, activeStage.pour, fillStops, stages.length, usesFilm]);

  useEffect(() => {
    if (!track.current) return;
    const element = track.current;

    const preference = window.matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 480px)");
    const frames = Array.from(element.querySelectorAll<HTMLElement>(".preparation-frame"));
    let generation = 0;
    let destroy: (() => void) | undefined;

    async function syncMotion() {
      const version = ++generation;
      destroy?.();
      destroy = undefined;
      seek.current = undefined;
      togglePlay.current = undefined;
      setMotionInteraction.current = undefined;
      setPlaying(false);
      delete element.dataset.scroll;
      element.style.removeProperty("--motion-progress");
      element.style.removeProperty("--server-logo");

      setFilmReady(false);
      if (!preference.matches) return;

      try {
        // Keep stepping available while the selected product's photos and motion code load.
        const [{ startPreparationMotion, startPhotoSequenceMotion }, render] = await Promise.all([
          import("../lib/preparation-motion"),
          isV60
            ? import("../lib/v60").then(({ prepareV60 }) => prepareV60(element, temperature === "iced"))
            : usesFilm ? import("../lib/spanish-latte").then(({ prepareLatte }) => prepareLatte(element)) : undefined,
          Promise.all(Array.from(element.querySelectorAll<HTMLImageElement>(".preparation-frame img"), (image) => image.decode())),
        ]);
        if (version !== generation) return;

        const selectedStage = lastStage.current;
        const onStage = (index: number) => {
          lastStage.current = index;
          setStage(index);
        };
        const onFrame = (liquidFrame: PreparationMotionFrame) => {
          latestLiquidRef.current = liquidFrame;
          ambientSimRef.current?.update({
            mode: "ambient",
            ...liquidFrame,
            mood: resolveBrewMood(stages[lastStage.current], product.id),
            impulse: impulseRef.current,
            pointerX: ambientPtr.current.x,
            pointerY: ambientPtr.current.y,
          });
        };

        if (render) {
          element.dataset.scroll = "";
          const motion = startPhotoSequenceMotion(element, render, stops, onStage, setPlaying);
          destroy = motion.destroy;
          seek.current = motion.seek;
          togglePlay.current = motion.play;
          setFilmReady(true);
          if (selectedStage !== 0) motion.seek(selectedStage, "instant");
        } else {
          element.dataset.scroll = "";
          const motion = startPreparationMotion(element, frames, stops, onStage, fillStops, onFrame);
          destroy = motion.destroy;
          seek.current = motion.seek;
          togglePlay.current = undefined;
          setMotionInteraction.current = motion.setInteraction;
          motion.setInteraction({
            mood: resolveBrewMood(stages[selectedStage], product.id),
            impulse: impulseRef.current,
          });
          if (selectedStage !== 0) motion.seek(selectedStage, "instant");
        }
      } catch {
        if (version === generation) {
          delete element.dataset.scroll;
        }
      }
    }

    void syncMotion();
    preference.addEventListener("change", syncMotion);
    return () => {
      generation++;
      preference.removeEventListener("change", syncMotion);
      destroy?.();
      seek.current = undefined;
      togglePlay.current = undefined;
      setMotionInteraction.current = undefined;
      setPlaying(false);
      delete element.dataset.scroll;
      element.style.removeProperty("--motion-progress");
      element.style.removeProperty("--server-logo");
    };
  }, [stops, fillStops, stages, product.id, usesFilm, isV60, temperature]);

  function move(index: number) {
    if (seek.current) seek.current(index, "smooth");
    else {
      lastStage.current = index;
      setStage(index);
    }
  }

  function handleStagePointer(event: ReactPointerEvent<HTMLElement>) {
    const x = Math.min(1, Math.max(0, event.clientX / Math.max(1, window.innerWidth)));
    const y = Math.min(1, Math.max(0, event.clientY / Math.max(1, window.innerHeight)));
    ambientPtr.current = { x, y };
    ambientSimRef.current?.update({
      mode: "ambient",
      fill: latestLiquidRef.current.fill || (fillStops?.[stage] ?? 0),
      pour: activeStage.pour ?? null,
      pourEnergy: latestLiquidRef.current.pourEnergy,
      stirEnergy: latestLiquidRef.current.stirEnergy,
      mood: activeMood,
      impulse: impulseRef.current,
      pointerX: x,
      pointerY: y,
    });
  }

  const formatStepIndex = (value: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en", { minimumIntegerDigits: 2 }).format(value);
  const amounts = activeStage.referenceIngredients?.flatMap((name) => {
    const ingredient = reference?.ingredients.find((item) => item.name === name);
    return ingredient && ingredient.amount !== null ? [{ ...ingredient, amount: ingredient.amount }] : [];
  });

  const stepIndex = (
    <span className="preparation-step-index" dir={usesFilm ? "ltr" : undefined}>
      <span>{formatStepIndex(stage + 1)}</span>
      <span aria-hidden="true"> / {formatStepIndex(stages.length)}</span>
    </span>
  );

  return <section
    className="preparation"
    ref={track}
    data-product={product.id}
    data-mood={activeMood}
    data-film={usesFilm ? "" : undefined}
    data-served={isV60 && stage === stages.length - 1 ? "" : undefined}
    style={{ "--preparation-units": stops[stops.length - 1] } as CSSProperties}
  >
    {!usesFilm && <canvas ref={ambientCanvasRef} className="preparation-ambient-gl" aria-hidden="true" />}
    <div className="preparation-view container" onPointerMove={usesFilm ? undefined : handleStagePointer}>
      <div className="preparation-stage-col">
        <div className="preparation-media">
          <div
            className="preparation-portrait"
            aria-hidden="true"
            data-product={product.id}
          >
            {stages.map(({ image, framing }, index) => {
              // Keep the poster mounted. Load subsequent stills only when stepping.
              if (usesFilm && index > 0 && (filmReady || index !== stage)) return null;
              return <div key={index}
                className={index === stage || (usesFilm && index === 0) ? "preparation-frame current" : "preparation-frame"}
                data-reveal={!usesFilm && index > 0 ? stages[index]?.reveal : undefined}
                data-pour={index > 0 ? stages[index]?.pour : undefined}
                data-stir={index > 0 && stages[index]?.stir ? "" : undefined}
                style={framing ? { "--frame-x": framing.x + "%", "--frame-y": framing.y + "%", "--frame-scale": framing.scale } as CSSProperties : undefined}>
                <div className="preparation-window">
                  <div className="preparation-shot">
                    <img src={`/images/${image}.webp${image.includes("/frame-") ? "?v=2" : ""}`} alt="" decoding="async" fetchPriority={index === 0 ? "high" : "auto"}
                      onError={({ currentTarget }) => {
                        const poster = `/images/${stages[0].image}.webp`;
                        if (currentTarget.getAttribute("src") !== poster) currentTarget.src = poster;
                      }} />
                  </div>
                </div>
              </div>;
            })}
            {usesFilm && <canvas className="preparation-film" width={512} height={640} />}
            {!usesFilm && <>
                  {stages.some(({ pour }) => pour) && <>
                    <div className="preparation-pour" />
                    <div className="preparation-ripple" />
                  </>}
                  {stages.some(({ stir }) => stir) && <div className="preparation-bar-spoon" />}
                </>}
            {preparation.glassWordmark && <Wordmark decorative />}
          </div>
        </div>
      </div>

      <div className="preparation-editorial-col">
        <header className="preparation-heading">
          <h1>{localize(isV60 && preparation.title ? preparation.title : product.name)}{flavor && <span> · {localize(flavor.name)}</span>}</h1>
          {usesFilm && <label className="stage-picker">
            {stepIndex}
            <ChevronDown size={15} aria-hidden="true" />
            <select value={stage} aria-label={t("Jump to preparation stage", "انتقل إلى مرحلة التحضير")}
              onChange={event => move(Number(event.target.value))}>
              {stages.map((step, index) => <option key={index} value={index}>
                {formatStepIndex(index + 1)} · {localize(step.name)}
              </option>)}
            </select>
          </label>}
        </header>

        <div className="preparation-caption">
          <div className="preparation-caption-frame" aria-live="polite" aria-atomic="true">
            <div className="preparation-caption-copy">
              {!usesFilm && stepIndex}
              <h2>{localize(activeStage.name)}</h2>
              <p className="preparation-note">{activeStage.note ? localize(activeStage.note) : ""}</p>
              {(!usesFilm || !!amounts?.length) && <p className="preparation-amount-line" aria-hidden={!amounts?.length && !activeStage.craft}>
                {usesFilm && reference && <span>{t("Per", "لكل")} {formatPreparationAmount(reference.per, reference.basisUnit, language)} · </span>}
                {amounts?.length ? amounts.map(({ name, amount, unit }, idx) => (
                  <span key={name}>
                    {idx > 0 && " · "}
                    {localize(name === "water" && reference?.basis === "brewed_drink"
                      ? ["Water", "الماء"] : ingredientName(name))}{" "}
                    <strong>{formatPreparationAmount(amount, unit, language)}</strong>
                  </span>
                )) : (activeStage.craft ? localize(activeStage.craft) : "\u00A0")}
              </p>}
            </div>
          </div>
        </div>
      </div>

      {usesFilm ? (
        <div className="preparation-timeline minimal" role="group" aria-label={t("Preparation controls", "أدوات التحضير")}>
          <div
            className="preparation-minimal-track"
            role="progressbar"
            aria-label={t("Preparation progress", "تقدّم التحضير")}
            aria-valuemin={1}
            aria-valuemax={stages.length}
            aria-valuenow={stage + 1}
            aria-valuetext={localize(activeStage.name)}
            style={{ "--stage-step-progress": `${100 * stops[stage] / stops[stops.length - 1]}%` } as CSSProperties}
          >
            <span className="preparation-timeline-fill" />
          </div>
          <div className="preparation-minimal-bar">
            {filmReady && <button
              type="button"
              className="preparation-play"
              onClick={() => togglePlay.current?.()}
              aria-label={playing ? t("Pause preparation", "إيقاف العرض") : t("Play preparation", "تشغيل العرض")}
            >
              {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
            </button>}
            {filmReady && stage === 0 && !playing && (
              <span className="preparation-scroll-hint">
                {t("Scroll to prepare", "اسحب للتحضير")} <ChevronDown size={15} aria-hidden="true" />
              </span>
            )}
            <button
              type="button"
              className="preparation-reduced-step preparation-previous"
              onClick={() => move(stage - 1)}
              disabled={stage === 0}
              aria-label={t("Previous stage", "المرحلة السابقة")}
            >
              <ChevronLeft className="directional" size={23} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="preparation-reduced-step"
              onClick={() => move(stage + 1)}
              disabled={stage === stages.length - 1}
              aria-label={t("Next stage", "المرحلة التالية")}
            >
              <ChevronRight className="directional" size={23} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <nav
          className="preparation-timeline"
          aria-label={t("Preparation stages", "مراحل التحضير")}
          style={{
            "--stage-count": stages.length,
            "--stage-step-progress": `${(stage / Math.max(1, stages.length - 1)) * 100}%`,
          } as CSSProperties}
        >
          <div className="preparation-timeline-rail">
            <div className="preparation-timeline-track" aria-hidden="true">
              <span className="preparation-timeline-fill" />
            </div>
            <div className="stage-dots" role="group" aria-label={t("Preparation stages", "مراحل التحضير")}>
              {stages.map((step, index) => <button key={index} type="button"
                aria-current={index === stage ? "step" : undefined}
                title={localize(step.name)}
                aria-label={`${index + 1} / ${stages.length}: ${localize(step.name)}`}
                className={index === stage ? "stage-dot active" : "stage-dot"}
                onClick={() => move(index)}>
                  <span className="stage-dot-pip" aria-hidden="true" />
                  <span className="stage-dot-num">{formatStepIndex(index + 1)}</span>
                  <span className="stage-dot-label">{localize(step.name)}</span>
                </button>)}
            </div>
          </div>
        </nav>
      )}
    </div>
  </section>;
}
