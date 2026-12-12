"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { ingredientName, stepName, temperatureNames } from "../lib/menu-copy";
import type { IngredientLayer, MenuProduct, MenuVariant, ReferenceQuantities } from "../lib/menu-schema";
import { formatPreparationAmount, measuredLiquidLayers, referenceIngredientForLayer } from "../lib/preparation-quantities";
import { useLocale } from "./ui";

const vesselShapes: Record<string, string> = {
  "espresso-cup": "cup", "hot-cup": "cup", "ceramic-cup": "cup", "turkish-cup": "cup",
  "filter-coffee-cup": "cup", "cortado-glass": "short",
  "clear-iced-cup": "glass", "boba-glass": "glass", "milkshake-glass": "glass",
  dallah: "pot", teapot: "pot", "water-bottle": "bottle", "ice-cream-cone": "cone", "dessert-plate": "plate",
};

function ServingVessel({ vesselId, layers, reference }: { vesselId: string; layers: IngredientLayer[]; reference?: ReferenceQuantities }) {
  const { localize, language } = useLocale();
  return <div className="recipe-composition">
    <div className="recipe-vessel" data-shape={vesselShapes[vesselId] ?? "glass"} aria-hidden="true">
      <div className="recipe-fill">
        {layers.map((layer, index) => <div key={index} data-recipe-layer
          style={{ flexGrow: layer.relativeVolume, backgroundColor: layer.color }} />)}
      </div>
    </div>
    <ul className="recipe-ingredients">
      {layers.map(({ ingredient, color }, index) => {
        const measured = referenceIngredientForLayer(ingredient, reference);
        return <li key={index}>
          <span aria-hidden="true" style={{ backgroundColor: color }} />{localize(ingredientName(measured?.name ?? ingredient))}
          {measured?.amount != null && <strong>{formatPreparationAmount(measured.amount, measured.unit, language)}</strong>}
        </li>;
      })}
    </ul>
  </div>;
}

function RecipeSequence({ product, variant }: { product: MenuProduct; variant?: MenuVariant }) {
  const { t, localize, language } = useLocale();
  const steps = useMemo(() => [...(variant?.preparation.length ? variant.preparation : product.preparation)]
    .sort((a, b) => a.order - b.order), [variant, product]);
  const reference = (variant && product.referenceQuantitiesByTemperature?.[variant.temperature]) ?? product.referenceQuantities;
  const illustrations = useMemo(() => variant?.ingredientLayers.filter((layer) => layer.relativeVolume > 0) ?? [], [variant]);
  const measuredLayers = useMemo(() => measuredLiquidLayers(illustrations, reference), [illustrations, reference]);
  const layers = measuredLayers ?? illustrations;
  const hasLayerAmounts = layers.some((layer) => referenceIngredientForLayer(layer.ingredient, reference)?.amount != null);
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const stop = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    const element = root.current;
    if (!run || !element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStep(0);
      return;
    }
    let disposed = false;
    void import("gsap").then(({ gsap }) => {
      if (disposed) return;
      const context = gsap.context(() => {
        const fills = element.querySelectorAll("[data-recipe-layer]");
        const timeline = gsap.timeline();
        const stepSeconds = 2;
        if (measuredLayers) {
          // Measured layers fill by volume. Preparation steps retain their own timing.
          [...fills].forEach((fill, index) => timeline.fromTo(fill, { scaleY: 0, opacity: 0 }, {
            scaleY: 1, opacity: 1, transformOrigin: "center bottom",
            duration: 0.16 + measuredLayers[index].relativeVolume / 100, ease: "power2.out", immediateRender: true,
          }));
        } else {
          // Layers and steps rarely pair one-to-one: give each bottom-up layer whole steps, in order, over the run.
          fills.forEach((fill, index) => {
            const first = Math.floor(index * steps.length / fills.length);
            const last = Math.floor((index + 1) * steps.length / fills.length);
            timeline.fromTo(fill, { scaleY: 0, opacity: 0 }, {
              scaleY: 1, opacity: 1, transformOrigin: "center bottom",
              duration: Math.max(last - first, 1) * stepSeconds * 0.8, ease: "power1.inOut",
            }, first * stepSeconds);
          });
        }
        steps.forEach((_, index) => timeline.call(() => setStep(index), [], index * stepSeconds));
      }, element);
      stop.current = () => context.revert();
    }).catch(() => { if (!disposed) setStep(0); });
    return () => {
      disposed = true;
      stop.current?.();
      stop.current = undefined;
    };
  }, [run, steps, measuredLayers]);

  function move(nextStep: number) {
    setRun(0);
    setStep(nextStep);
  }

  return <div ref={root} className="recipe-sequence">
    {layers.length > 0 && <>
      <p>{measuredLayers ? t("Reference liquid proportions", "نسب السوائل المرجعية") : t("Illustrative layers", "طبقات توضيحية")}
        {reference && hasLayerAmounts && <> · {t("per", "لكل")} {formatPreparationAmount(reference.per, reference.basisUnit, language)}</>}
      </p>
      <ServingVessel vesselId={variant?.vesselId ?? product.visual.vesselId} layers={layers} reference={reference} />
    </>}
    {steps.length > 0 && <>
      <p className="recipe-step" aria-live="polite">
        <span>{step + 1} / {steps.length}</span> {localize(stepName(steps[step].action))}
      </p>
      <div className="recipe-controls">
        <button className="icon-button" type="button" disabled={step === 0}
          aria-label={t("Previous recipe step", "خطوة التحضير السابقة")} onClick={() => move(step - 1)}><ChevronLeft className="directional" /></button>
        <button className="button secondary" type="button" onClick={() => { setStep(0); setRun((current) => current + 1); }}>
          <Play size={16} aria-hidden="true" />{t("Play steps", "شغّل الخطوات")}
        </button>
        <button className="icon-button" type="button" disabled={step === steps.length - 1}
          aria-label={t("Next recipe step", "خطوة التحضير التالية")} onClick={() => move(step + 1)}><ChevronRight className="directional" /></button>
      </div>
    </>}
  </div>;
}

export function RecipePreview({ product }: { product: MenuProduct }) {
  const { t, localize } = useLocale();
  const [open, setOpen] = useState(false);
  const [variantId, setVariantId] = useState(product.variants[0]?.id);
  const variant = product.variants.find(({ id }) => id === variantId) ?? product.variants[0];
  return <details className="details recipe-preview" onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary>{t("Reference preparation", "التحضير المرجعي")}</summary>
    {open && <>
      <p>{t("An illustrative guide. Ask the team to confirm the café recipe and serving options.", "دليل توضيحي. اسأل الفريق عن وصفة المقهى وخيارات التقديم.")}</p>
      {product.variants.length > 1 && <label className="recipe-variant">
        {t("Reference serving style", "طريقة التقديم المرجعية")}
        <select value={variant?.id} onChange={(event) => setVariantId(event.target.value)}>
          {product.variants.map(({ id, temperature }) => <option key={id} value={id}>{localize(temperatureNames[temperature])}</option>)}
        </select>
      </label>}
      <RecipeSequence key={variant?.id ?? product.id} product={product} variant={variant} />
    </>}
  </details>;
}
