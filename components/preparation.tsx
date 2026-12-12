"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { CoffeeFlavor, Product, ProductPreparation } from "../lib/catalogue";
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
  const { t, localize } = useLocale();
  const { stages } = preparation;
  const liftIndex = stages.findIndex(({ lift }) => lift);
  const stops = useMemo(() => {
    const times = [0];
    for (const { scrollWeight = 1 } of stages.slice(1)) {
      times.push(times[times.length - 1] + scrollWeight);
    }
    return times;
  }, [stages]);

  const track = useRef<HTMLElement>(null);
  const seek = useRef<((index: number) => void) | undefined>(undefined);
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
        });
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
  }, [stops]);

  function move(index: number) {
    if (seek.current) seek.current(index);
    else {
      lastStage.current = index;
      setStage(index);
    }
  }

  const activeStage = stages[stage];

  return <section className="preparation" ref={track}
    style={{ "--preparation-distance": stops[stops.length - 1] * 80 + "svh" } as CSSProperties}>
    <div className="preparation-view container">
      <div className="preparation-heading">
        {preparation.title && <span className="eyebrow">
          {localize(preparation.title)}{flavor && <> · {localize(flavor.name)}</>}
        </span>}
        <h1>{localize(product.name)}</h1>
        {product.source.verification.requiresBaristaReview &&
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
          {stages.some(({ pour }) => pour) && <div className="preparation-pour" />}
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
      <div className="preparation-caption">
        <div aria-live="polite" aria-atomic="true">
          <h2>{localize(activeStage.name)}</h2>
          {activeStage.note && <p className="preparation-note">{localize(activeStage.note)}</p>}
        </div>
        <div className="stage-controls">
          <button type="button" className="icon-button" aria-label={t("Previous stage", "المرحلة السابقة")}
            aria-disabled={stage === 0} onClick={() => stage > 0 && move(stage - 1)}><ChevronUp /></button>
          <button type="button" className="icon-button" aria-label={t("Next stage", "المرحلة التالية")}
            aria-disabled={stage === stages.length - 1} onClick={() => stage < stages.length - 1 && move(stage + 1)}><ChevronDown /></button>
        </div>
      </div>
    </div>
  </section>;
}
