"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { Product, Translation } from "../lib/catalogue";
import { createLiquidSimulation } from "../lib/liquid-simulation";
import { useMenuOrder } from "./menu-order";
import { Arrow, CompareDrinkLink, Photo, Price, useLocale } from "./ui";

type MojitoTheme = {
  word: Translation;
  backdrop: string;
  cardBg: string;
  fizzColor: string;
  auraColor: string;
  traits: [Translation, Translation, Translation];
};

const mojitoThemes: Record<string, MojitoTheme> = {
  "strawberry-mojito": {
    word: ["STRAWBERRY", "فراولة"],
    backdrop: "radial-gradient(ellipse 78% 72% at 50% 44%, #8a2c32 0%, #3a171a 52%, #1d1112 100%)",
    cardBg: "#2c1719",
    fizzColor: "255, 224, 220",
    auraColor: "235, 92, 102",
    traits: [["Crisp", "منعش"], ["Berry", "توت"], ["Mint", "نعناع"]],
  },
  "blueberry-mojito": {
    word: ["BLUEBERRY", "توت أزرق"],
    backdrop: "radial-gradient(ellipse 78% 72% at 50% 44%, #363d78 0%, #1c1f3d 52%, #131420 100%)",
    cardBg: "#1b1d30",
    fizzColor: "226, 232, 255",
    auraColor: "118, 134, 248",
    traits: [["Cool", "بارد"], ["Velvet", "ناعم"], ["Zesty", "حمضي"]],
  },
  "watermelon-mojito": {
    word: ["WATERMELON", "بطيخ"],
    backdrop: "radial-gradient(ellipse 78% 72% at 50% 44%, #96343c 0%, #3d181c 52%, #1f1113 100%)",
    cardBg: "#2e1719",
    fizzColor: "255, 226, 224",
    auraColor: "242, 106, 114",
    traits: [["Juicy", "عصيري"], ["Bright", "مشرق"], ["Chilled", "مثلج"]],
  },
  "pomegranate-mojito": {
    word: ["POMEGRANATE", "رمان"],
    backdrop: "radial-gradient(ellipse 78% 72% at 50% 44%, #751c2f 0%, #33121a 52%, #1b0f13 100%)",
    cardBg: "#271318",
    fizzColor: "255, 214, 222",
    auraColor: "208, 62, 92",
    traits: [["Ruby", "ياقوتي"], ["Tart", "لاذع"], ["Sparkling", "فوار"]],
  },
};

export function MojitosShowcase({ products }: { products: Product[] }) {
  const { localize, t, language } = useLocale();
  const order = useMenuOrder();
  const [index, setIndex] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ambientRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<ReturnType<typeof createLiquidSimulation> | null>(null);
  const ambientSimRef = useRef<ReturnType<typeof createLiquidSimulation> | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const swipeStart = useRef<number | null>(null);

  const active = products[index] ?? products[0];
  const theme = (active && mojitoThemes[active.id]) ?? mojitoThemes["strawberry-mojito"];

  useEffect(() => {
    const canvas = canvasRef.current;
    const ambient = ambientRef.current;
    const motionOk = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    if (!motionOk) return;

    if (canvas) {
      const sim = createLiquidSimulation(canvas);
      simRef.current = sim;
      sim.update({
        fill: 0.72,
        pour: null,
        pourEnergy: 0,
        stirEnergy: 0.14,
        fizz: 0.85,
        fizzColor: theme.fizzColor,
      });
    }
    if (ambient) {
      const amb = createLiquidSimulation(ambient);
      ambientSimRef.current = amb;
      amb.update({
        mode: "ambient",
        fill: 0.85,
        pour: null,
        pourEnergy: 0,
        stirEnergy: 0.12,
        fizz: 0.65,
        fizzColor: theme.auraColor,
        pointerX: pointerRef.current.x,
        pointerY: pointerRef.current.y,
      });
    }
    return () => {
      simRef.current?.destroy();
      simRef.current = null;
      ambientSimRef.current?.destroy();
      ambientSimRef.current = null;
    };
  }, []);

  useEffect(() => {
    const sim = simRef.current;
    const amb = ambientSimRef.current;
    sim?.update({
      fill: 0.76,
      pour: null,
      pourEnergy: 0,
      stirEnergy: 0.28,
      fizz: 0.95,
      fizzColor: theme.fizzColor,
    });
    amb?.update({
      mode: "ambient",
      fill: 0.85,
      pour: null,
      pourEnergy: 0,
      stirEnergy: 0.35,
      fizz: 0.75,
      fizzColor: theme.auraColor,
      pointerX: pointerRef.current.x,
      pointerY: pointerRef.current.y,
    });
    const settle = window.setTimeout(() => {
      sim?.update({
        fill: 0.72,
        pour: null,
        pourEnergy: 0,
        stirEnergy: 0,
        fizz: 0.75,
        fizzColor: theme.fizzColor,
      });
      amb?.update({
        mode: "ambient",
        fill: 0.85,
        pour: null,
        pourEnergy: 0,
        stirEnergy: 0.08,
        fizz: 0.55,
        fizzColor: theme.auraColor,
        pointerX: pointerRef.current.x,
        pointerY: pointerRef.current.y,
      });
    }, 360);
    return () => window.clearTimeout(settle);
  }, [index, theme.fizzColor, theme.auraColor]);

  if (!active) return null;

  function step(delta: number) {
    setIndex((current) => (current + delta + products.length) % products.length);
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    swipeStart.current = event.clientX;
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerRef.current = {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    };
    ambientSimRef.current?.update({
      mode: "ambient",
      fill: 0.85,
      pour: null,
      pourEnergy: 0,
      stirEnergy: 0.14,
      fizz: 0.6,
      fizzColor: theme.auraColor,
      pointerX: pointerRef.current.x,
      pointerY: pointerRef.current.y,
    });
  }

  function onPointerUp(event: PointerEvent<HTMLElement>) {
    if (swipeStart.current === null) return;
    const delta = event.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(delta) < 40) return;
    const forward = language === "ar" ? delta > 0 : delta < 0;
    step(forward ? 1 : -1);
  }

  const displayWord = localize(theme.word);
  const activeQty = order.quantityOf(active.source.id);
  const num = (value: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(value);

  return <div className="mojitos-experience">
    <section
      className="mojito-stage"
      data-theme="dark"
      aria-label={t("Mojitos showcase", "عرض الموهيتو")}
      style={{ "--mojito-backdrop": theme.backdrop } as CSSProperties}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") step(language === "ar" ? -1 : 1);
        if (event.key === "ArrowLeft") step(language === "ar" ? 1 : -1);
      }}
    >
      <div className="mojito-backdrop" aria-hidden="true" />
      <canvas ref={ambientRef} className="mojito-ambient-gl" aria-hidden="true" />

      <div className="mojito-word-layer" aria-hidden="true">
        <span key={active.id} className="mojito-word">
          {language === "ar" ? (
            <span className="mojito-word-whole">{displayWord}</span>
          ) : (
            displayWord.split("").map((char, charIndex) => (
              <span
                key={charIndex}
                className="mojito-letter"
                style={{ "--letter-delay": `${charIndex * 26}ms` } as CSSProperties}
              >
                {char}
              </span>
            ))
          )}
        </span>
      </div>

      <div className="mojito-glass-layer" aria-hidden="true">
        <div key={active.id} className="mojito-glass-frame">
          {active.image && <Photo name={active.image} eager />}
        </div>
        <canvas ref={canvasRef} className="mojito-fizz" />
      </div>

      <ul className="mojito-traits" aria-label={t("Tasting notes", "ملاحظات المذاق")}>
        {theme.traits.map((trait) => (
          <li key={trait[0]}>{localize(trait)}</li>
        ))}
      </ul>

      <div className="mojito-hud">
        <div key={active.id} className="mojito-card">
          <div className="mojito-card-meta">
            <h2>{localize(active.name)}</h2>
            {active.price !== undefined && <Price amount={active.price} />}
          </div>
          {active.profile && <p>{localize(active.profile)}</p>}
          <div className="mojito-card-actions">
            {active.source.available !== false && active.price !== undefined ? (
              <button
                type="button"
                className="button"
                onClick={() => order.add({ id: active.source.id, quantity: 1, options: {} })}
              >
                <Plus size={17} aria-hidden="true" />
                {activeQty > 0
                  ? t(`Add (${activeQty})`, `أضف (${num(activeQty)})`)
                  : t("Add to order", "أضف إلى الطلب")}
              </button>
            ) : (
              <Link href={`/product/${active.id}`} className="button">
                {t("View drink", "عرض المشروب")} <Arrow />
              </Link>
            )}
            <Link href={`/product/${active.id}`} className="text-link">
              {t("Details", "التفاصيل")} <Arrow />
            </Link>
            <CompareDrinkLink product={active} compact />
          </div>
        </div>

        <div className="mojito-controls">
          <button
            type="button"
            className="icon-button mojito-arrow"
            aria-label={t("Previous mojito", "الموهيتو السابق")}
            onClick={() => step(-1)}
          >
            <ChevronLeft className="directional" />
          </button>
          <div className="stage-dots" role="tablist" aria-label={t("Mojito flavours", "نكهات الموهيتو")}>
            {products.map((item, itemIndex) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={itemIndex === index}
                aria-label={localize(item.name)}
                className={itemIndex === index ? "stage-dot active" : "stage-dot"}
                onClick={() => setIndex(itemIndex)}
              />
            ))}
          </div>
          <button
            type="button"
            className="icon-button mojito-arrow"
            aria-label={t("Next mojito", "الموهيتو التالي")}
            onClick={() => step(1)}
          >
            <ChevronRight className="directional" />
          </button>
        </div>
      </div>
    </section>

    <div className="mojito-grid">
      {products.map((product) => {
        const cardTheme = mojitoThemes[product.id] ?? mojitoThemes["strawberry-mojito"];
        return (
          <article
            key={product.id}
            className="mojito-tile"
            data-theme="dark"
            style={{ "--mojito-tile-bg": cardTheme.cardBg } as CSSProperties}
          >
            <span className="mojito-tile-word" aria-hidden="true">{localize(cardTheme.traits[0])}</span>
            <Link href={`/product/${product.id}`} className="mojito-tile-link">
              <div className="mojito-tile-media">
                {product.image && <Photo name={product.image} />}
              </div>
              <h3>{localize(product.name)}</h3>
            </Link>
            <div className="mojito-tile-footer">
              {product.price !== undefined && <Price amount={product.price} />}
              <CompareDrinkLink product={product} compact />
            </div>
          </article>
        );
      })}
    </div>
  </div>;
}
