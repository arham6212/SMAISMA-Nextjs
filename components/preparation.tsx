"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { CoffeeFlavor, Product, ProductPreparation } from "../lib/catalogue";
import { ingredientName } from "../lib/menu-copy";
import { formatPreparationAmount, measuredLiquidLayers } from "../lib/preparation-quantities";
import { Arrow, Photo, useLocale, Wordmark } from "./ui";

export function PreparationTemperature({ product, hot, iced, flavor }: { product: Product; hot: ProductPreparation; iced: ProductPreparation; flavor?: CoffeeFlavor }) {
  const { t, localize } = useLocale();
  const flavorQuery = flavor ? `?flavor=${flavor.id}` : "";
  const choices = [
    { id: "hot", label: t("Hot", "ساخنة"), image: hot.stages[hot.stages.length - 1].image },
    { id: "iced", label: t("Iced", "مثلجة"), image: iced.stages[iced.stages.length - 1].image },
  ];
  return <section className="preparation-choice container">
    <h1>{t("How do you take your V60?", "كيف تفضّل قهوة في ٦٠؟")}</h1>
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
  const { fillStops, addedByStage, totalVolume, percentages } = useMemo(() => {
    if (!layers) return { fillStops: undefined, addedByStage: undefined, totalVolume: 0, percentages: [] as number[] };
    const added = new Set<string>();
    const total = layers.reduce((sum, layer) => sum + layer.relativeVolume, 0);
    const stageSets: Set<string>[] = [];
    const stopsList = stages.map((step) => {
      step.referenceIngredients?.forEach((ingredient) => added.add(ingredient));
      stageSets.push(new Set(added));
      return layers.reduce((sum, layer) => sum + (added.has(layer.ingredient) ? layer.relativeVolume : 0), 0) / total;
    });
    // Distribute integer rounding remainder by largest fraction so proportions always total 100%.
    const split = layers.map((layer, index) => {
      const exact = total > 0 ? (layer.relativeVolume / total) * 100 : 0;
      const floor = Math.floor(exact);
      return { index, floor, rem: exact - floor };
    });
    const pcts = split.map((item) => item.floor);
    const remaining = total > 0 ? 100 - pcts.reduce((sum, val) => sum + val, 0) : 0;
    const byRemainder = [...split].sort((a, b) => b.rem - a.rem);
    for (let i = 0; i < remaining && i < byRemainder.length; i++) pcts[byRemainder[i].index]++;
    return { fillStops: stopsList, addedByStage: stageSets, totalVolume: total, percentages: pcts };
  }, [layers, stages]);
  const liftIndex = stages.findIndex(({ lift }) => lift);
  const stops = useMemo(() => {
    const times = [0];
    for (const { scrollWeight = 1 } of stages.slice(1)) {
      times.push(times[times.length - 1] + scrollWeight);
    }
    return times;
  }, [stages]);

  const track = useRef<HTMLElement>(null);
  const seek = useRef<((index: number, behavior?: ScrollBehavior) => void) | undefined>(undefined);
  const lastStage = useRef(0);
  const [stage, setStage] = useState(0);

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
      delete element.dataset.scroll;

      if (!preference.matches) return;

      try {
        // Keep stepping available while the selected product's photos and motion code load.
        const [{ startPreparationMotion }] = await Promise.all([
          import("../lib/preparation-motion"),
          Promise.all(Array.from(element.querySelectorAll<HTMLImageElement>(".preparation-frame img, .preparation-kettle-image"), (image) => image.decode())),
        ]);
        if (version !== generation) return;

        element.dataset.scroll = "";
        const selectedStage = lastStage.current;
        const motion = startPreparationMotion(element, frames, stops, (index) => {
          lastStage.current = index;
          setStage(index);
        }, fillStops);
        destroy = motion.destroy;
        seek.current = motion.seek;
        if (selectedStage !== 0) motion.seek(selectedStage, "instant");
      } catch {
        if (version === generation) delete element.dataset.scroll;
      }
    }

    void syncMotion();
    preference.addEventListener("change", syncMotion);
    return () => {
      generation++;
      preference.removeEventListener("change", syncMotion);
      destroy?.();
      seek.current = undefined;
      delete element.dataset.scroll;
    };
  }, [stops, fillStops]);

  function move(index: number) {
    if (seek.current) seek.current(index, "smooth");
    else {
      lastStage.current = index;
      setStage(index);
    }
  }

  const activeStage = stages[stage];
  const formatNumber = (value: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(value);
  const amounts = activeStage.referenceIngredients?.flatMap((name) => {
    const ingredient = reference?.ingredients.find((item) => item.name === name);
    return ingredient && ingredient.amount !== null ? [{ ...ingredient, amount: ingredient.amount }] : [];
  });

  return <section className="preparation" ref={track}
    style={{ "--preparation-units": stops[stops.length - 1] } as CSSProperties}>
    <div className="preparation-view container">
      <div className="preparation-heading">
        {preparation.title && <span className="eyebrow">
          {localize(preparation.title)}{flavor && <> · {localize(flavor.name)}</>}
        </span>}
        <h1>{localize(product.name)}</h1>
        {reference ? <p className="preparation-reference">
          {t("Reference amounts per", "كميات مرجعية لكل")} {formatPreparationAmount(reference.per, reference.basisUnit, language)}
          {reference.basis === "brewed_drink" && <> {t("brewed", "بعد التحضير")}</>}
        </p> : product.source.verification.requiresBaristaReview &&
          <p className="preparation-reference">{t("Illustrated brew guide", "دليل تحضير توضيحي")}</p>}
      </div>
      <div className="preparation-media">
        <div className="preparation-portrait" aria-hidden="true" data-product={product.id}>
          {stages.map(({ image, framing, reveal, pour, stir, kettle, drain, lift }, index) => <div key={index}
            className={index === stage ? "preparation-frame current" : "preparation-frame"}
            data-reveal={index > 0 ? reveal : undefined}
            data-pour={index > 0 ? pour : undefined}
            data-stir={index > 0 && stir ? "" : undefined}
            data-kettle={index > 0 ? kettle : undefined}
            data-drain={index > 0 && drain ? "" : undefined}
            data-lift={index > 0 && lift ? "" : undefined}
            style={framing ? { "--frame-x": framing.x + "%", "--frame-y": framing.y + "%", "--frame-scale": framing.scale } as CSSProperties : undefined}>
            <div className="preparation-window">
              <div className="preparation-shot">
                <img src={`/images/${image}.webp`} alt="" decoding="async" fetchPriority={index === 0 ? "high" : "auto"}
                  onError={({ currentTarget }) => {
                    const poster = `/images/${stages[0].image}.webp`;
                    if (currentTarget.getAttribute("src") !== poster) currentTarget.src = poster;
                  }} />
              </div>
            </div>
          </div>)}
          {stages.some(({ pour }) => pour) && <>
            {["spanish-latte", "pistachio-latte", "lotus-latte"].includes(product.id) && (
              <canvas className="preparation-liquid" aria-hidden="true" />
            )}
            <div className="preparation-pour" />
            <div className="preparation-ripple" />
          </>}
          {stages.some(({ stir }) => stir) && <div className="preparation-bar-spoon" />}
          {stages.some(({ kettle }) => kettle) && <div className="preparation-kettle">
            <img className="preparation-kettle-image" src="/images/preparation/v60/kettle.webp" alt="" decoding="async" />
            <span className="preparation-kettle-water" />
          </div>}
          {stages.some(({ drain }) => drain) && <div className="preparation-brew-drop" />}
          {liftIndex > 0 && <div className="preparation-lift"
            style={{ backgroundImage: `url(/images/${stages[liftIndex - 1].image}.webp)` }} />}
          {preparation.glassWordmark && <Wordmark decorative />}
        </div>
      </div>
      {layers && fillStops && totalVolume > 0 && <div className="preparation-proportion" aria-hidden="true">
        <div className="preparation-fill">
          <div className="preparation-fill-layers" style={{ "--stage-fill": `${fillStops[stage] * 100}%` } as CSSProperties}>
            {layers.map((layer) => <span key={layer.ingredient} style={{ flexGrow: layer.relativeVolume, backgroundColor: layer.color }} />)}
          </div>
        </div>
        <ul className="preparation-legend">
          {layers.map((layer, index) => {
            const pct = percentages[index] ?? 0;
            const active = addedByStage?.[stage]?.has(layer.ingredient);
            return <li key={layer.ingredient} data-active={active || undefined}>
              <i style={{ backgroundColor: layer.color }} />
              <span>{localize(ingredientName(layer.ingredient))}</span>
              <b>{formatNumber(pct)}%</b>
            </li>;
          })}
        </ul>
      </div>}
      <div className="preparation-caption">
        <div aria-live="polite" aria-atomic="true">
          <div key={stage} className="preparation-caption-copy">
            <span className="preparation-step">
              {t("Step", "الخطوة")} {formatNumber(stage + 1)} / {formatNumber(stages.length)}
              {activeStage.craft && <> · {localize(activeStage.craft)}</>}
            </span>
            <h2>{localize(activeStage.name)}</h2>
            {Boolean(amounts?.length) && <ul className="preparation-amounts">
              {amounts?.map(({ name, amount, unit }) => <li key={name}>
                {localize(name === "water" && reference?.basis === "brewed_drink"
                  ? [ "Total brew water", "إجمالي ماء التحضير" ] : ingredientName(name))}
                <strong>{formatPreparationAmount(amount, unit, language)}</strong>
              </li>)}
            </ul>}
            {activeStage.note && <p className="preparation-note">{localize(activeStage.note)}</p>}
          </div>
        </div>
        <div className="stage-controls">
          <button type="button" className="icon-button" aria-label={t("Previous stage", "المرحلة السابقة")}
            aria-disabled={stage === 0} onClick={() => stage > 0 && move(stage - 1)}><ChevronUp /></button>
          <div className="stage-dots" role="tablist" aria-label={t("Preparation stages", "مراحل التحضير")}>
            {stages.map((step, index) => <button key={index} type="button" role="tab"
              aria-selected={index === stage}
              aria-label={`${index + 1} / ${stages.length}: ${localize(step.name)}`}
              className={index === stage ? "stage-dot active" : "stage-dot"}
              onClick={() => move(index)} />)}
          </div>
          <button type="button" className="icon-button" aria-label={t("Next stage", "المرحلة التالية")}
            aria-disabled={stage === stages.length - 1} onClick={() => stage < stages.length - 1 && move(stage + 1)}><ChevronDown /></button>
        </div>
      </div>
    </div>
  </section>;
}
