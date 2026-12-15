"use client";

import Link from "next/link";
import { ArrowLeftRight, ChevronDown, RotateCcw } from "lucide-react";
import { createContext, Suspense, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { categories, comparable, type Product } from "../lib/catalogue";
import { drinkFacts, isCoffeeDrink, reasons, similarity, tasteRows, type DrinkFacts, type Reason } from "../lib/compare";
import { ingredientName, temperatureNames } from "../lib/menu-copy";
import type { TasteAttribute, Translation } from "../lib/menu-schema";
import { Arrow, Photo, Price, useLocale } from "./ui";

/* ---------- motion helpers ---------- */

const Motion = createContext({ ready: false, reduced: false });

type Ease = (progress: number) => number;
const easeOutCubic: Ease = (x) => 1 - (1 - x) ** 3;

function useTween(
  target: number[],
  draw: (values: number[]) => void,
  { duration = 820, ease = easeOutCubic, restart = 0 }: { duration?: number; ease?: Ease; restart?: number } = {},
) {
  const { reduced } = useContext(Motion);
  const current = useRef<number[] | null>(null);
  const drawRef = useRef(draw);
  const restarted = useRef(restart);
  const key = target.join(",");

  useLayoutEffect(() => {
    drawRef.current = draw;
    if (!current.current) current.current = target.map(() => 0);
    draw(current.current);
  });

  useEffect(() => {
    const goal = key.split(",").map(Number);
    if (restarted.current !== restart) {
      restarted.current = restart;
      current.current = goal.map(() => 0);
    }
    const from = current.current ?? goal.map(() => 0);
    if (reduced) {
      current.current = goal;
      drawRef.current(goal);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = ease(progress);
      const next = goal.map((value, index) => (from[index] ?? 0) + (value - (from[index] ?? 0)) * eased);
      current.current = next;
      drawRef.current(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [key, duration, ease, restart, reduced]);
}

function useFormat() {
  const { t, localize, language } = useLocale();
  const locale = language === "ar" ? "ar-QA" : "en";
  const num = (value: number, digits = 0) => new Intl.NumberFormat(locale, { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(value);
  const pct = (value: number, digits = 0) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: digits }).format(value);
  const unit = (value: "mL" | "g") => value === "mL" ? t("mL", "مل") : t("g", "غ");
  const money = (value: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en-QA",
    { style: "currency", currency: "QAR", maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(value);
  const name = (value: string) => { const label = localize(ingredientName(value)); return label.charAt(0).toLocaleUpperCase(language) + label.slice(1); };
  const list = (items: string[]) => items.length < 2 ? items.join("") :
    `${items.slice(0, -1).join(t(", ", "، "))}${t(" and ", " و")}${items.at(-1)}`;
  return { t, localize, language, num, pct, unit, money, name, list };
}

/* ---------- curated matchup presets ---------- */

const presetPairs: [string, string][] = [
  ["spanish-latte", "flat-white"],
  ["cortado", "flat-white"],
  ["espresso", "americano"],
  ["cappuccino", "caffe-latte"],
  ["v60", "americano"],
];

function defaultPartnerFor(first: Product, fallback?: Product): Product | undefined {
  for (const [a, b] of presetPairs) {
    if (a === first.id) {
      const match = comparable.find(({ id }) => id === b);
      if (match && match !== first) return match;
    }
    if (b === first.id) {
      const match = comparable.find(({ id }) => id === a);
      if (match && match !== first) return match;
    }
  }
  if (fallback && fallback !== first) return fallback;
  return comparable.find((drink) => drink !== first);
}

/* ---------- unified drink selector bar ---------- */

const comparisonGroups = categories.map((category) => ({
  ...category,
  drinks: comparable.filter((product) => product.category === category.id),
})).filter(({ drinks }) => drinks.length > 0);

function PickerHalf({
  label,
  tone,
  product,
  other,
  onChange,
  id,
}: {
  label: string;
  tone: "a" | "b";
  product?: Product;
  other?: Product;
  onChange: (id: string) => void;
  id: string;
}) {
  const { t, localize } = useLocale();
  return <div className={`drink-picker ${tone}`}>
    <div className="picker-head">
      <label htmlFor={id}><i aria-hidden="true" /><span>{label}</span></label>
      {product?.price !== undefined && <Price amount={product.price} />}
    </div>
    <div className="picker-body">
      {product?.image && <Link className="picker-thumb" href={`/product/${product.id}`}
        aria-label={t(`View ${localize(product.name)} details`, `عرض تفاصيل ${localize(product.name)}`)}>
        <Photo name={product.image} alt="" eager />
      </Link>}
      <div className="cmp-select-wrap">
        <span className="cmp-select-value" aria-hidden="true">
          {product ? localize(product.name) : t("Choose a drink", "اختر مشروباً")}
        </span>
        <ChevronDown className="cmp-select-chevron" size={15} aria-hidden="true" />
        <select id={id} value={product?.id ?? ""} onChange={(event) => onChange(event.target.value)}>
          <option value="" disabled>{t("Choose a drink", "اختر مشروباً")}</option>
          {comparisonGroups.map((category) => <optgroup key={category.id} label={localize(category.name)}>
            {category.drinks.map((drink) => <option key={drink.id} value={drink.id} disabled={drink === other}>
              {localize(drink.name)}
            </option>)}
          </optgroup>)}
        </select>
      </div>
    </div>
  </div>;
}

/* ---------- animated vessels & match ring ---------- */

const SLOTS = 3;

function Cup({ facts, pourMs }: { facts: DrinkFacts; pourMs: number }) {
  const { ready } = useContext(Motion);
  const { name } = useFormat();
  const cold = facts.temperature === "iced" || facts.temperature === "chilled";
  const layers = facts.layers.length > 0
    ? facts.layers
    : [{ ingredient: facts.product.id, relativeVolume: 78, color: cold ? "#8f5f3c" : "#613d27" }];
  const count = Math.max(SLOTS, layers.length);
  const top = layers.at(-1);
  const stagger = Math.round(pourMs * 0.16);
  let level = 0;
  const slots = Array.from({ length: count }, (_, index) => {
    const layer = layers[index];
    level = Math.min(100, level + (layer?.relativeVolume ?? 0));
    return { level, color: layer?.color ?? top?.color ?? "transparent", label: layer ? name(layer.ingredient) : undefined };
  });
  const surfaceDelay = Math.max(0, layers.length - 1) * stagger;
  return <div className={`cmp-cup${cold ? " cold" : ""}`} aria-hidden="true"
    style={{ "--pour": `${pourMs}ms` } as CSSProperties}>
    {!cold && <><i className="cmp-steam" /><i className="cmp-steam" /><i className="cmp-steam" /></>}
    <div className="cmp-cup-body">
      <div className="cmp-cup-fill">
        {slots.map(({ level: height, color, label }, index) => <span key={index} title={label}
          style={{
            transform: `scaleY(${ready ? height / 100 : 0})`,
            background: color,
            zIndex: count - index,
            transitionDelay: `${index * stagger}ms, 0ms`,
          }} />)}
        <i className="cmp-surface" style={{
          "--level": ready ? level / 100 : 0,
          "--top": top?.color ?? "transparent",
          transitionDelay: `${surfaceDelay}ms`,
        } as CSSProperties}>
          <b key={facts.product.id} className={/foam/.test(top?.ingredient ?? "") ? "foam" : undefined}
            style={{ animationDelay: `0s, ${surfaceDelay + pourMs * 0.55}ms` }} />
        </i>
      </div>
      {cold && ready && <><b className="cmp-ice" /><b className="cmp-ice" /></>}
    </div>
  </div>;
}

function MatchRing({ value, restart }: { value: number; restart: number }) {
  const { pct, t, language } = useFormat();
  const arc = useRef<SVGCircleElement>(null);
  const label = useRef<HTMLElement>(null);
  useTween([value, language === "ar" ? 1 : 0], ([shown]) => {
    arc.current?.style.setProperty("stroke-dashoffset", String(100 - shown * 100));
    if (label.current) label.current.textContent = pct(shown, 0);
  }, { duration: 760, ease: easeOutCubic, restart });
  return <div className="cmp-ring">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="44" pathLength={100} className="cmp-ring-track" />
      <circle ref={arc} cx="50" cy="50" r="44" pathLength={100} className="cmp-ring-value" />
    </svg>
    <div>
      <b ref={label} className="cmp-count" aria-hidden="true" />
      <span className="sr-only">{pct(value, 0)}</span>
      <small>{t("match", "تطابق")}</small>
    </div>
  </div>;
}

function Bar({ value, max = 5, tone }: { value: number; max?: number; tone: "a" | "b" }) {
  const { ready } = useContext(Motion);
  return <span className={`cmp-meter ${tone}`} aria-hidden="true">
    <i style={{ transform: `scaleX(${ready ? Math.min(1, value / max) : 0})` }} />
  </span>;
}

/* ---------- phrase helpers ---------- */

const morePhrase: Record<TasteAttribute, Translation> = {
  sweetness: ["a sweeter cup", "كوباً أحلى"],
  bitterness: ["a more bitter edge", "مرارة أوضح"],
  creaminess: ["a creamier body", "قواماً أكثر كريمية"],
  intensity: ["a bolder flavour", "نكهة أقوى"],
  fruitiness: ["more fruit", "طابعاً فاكهياً أكثر"],
  tartness: ["more tang", "حموضة أكثر"],
};
const lessPhrase: Record<TasteAttribute, Translation> = {
  sweetness: ["less sweetness", "حلاوة أقل"],
  bitterness: ["less bitterness", "مرارة أقل"],
  creaminess: ["a lighter body", "قواماً أخف"],
  intensity: ["a milder taste", "مذاقاً ألطف"],
  fruitiness: ["less fruit", "طابعاً فاكهياً أقل"],
  tartness: ["less tang", "حموضة أقل"],
};

function useReasonText() {
  const { localize, t, money } = useFormat();
  return (reason: Reason, product: Product) => {
    if (reason.kind === "foam") return t("a thicker foam cap", "طبقة رغوة أسمك");
    if (reason.kind === "cheaper") return t(`a price ${money(reason.amount)} lower`, `سعراً أقل بـ ${money(reason.amount)}`);
    if (reason.kind === "more" && reason.key === "intensity" && isCoffeeDrink(product)) return t("a stronger coffee taste", "مذاق قهوة أقوى");
    return localize((reason.kind === "more" ? morePhrase : lessPhrase)[reason.key]);
  };
}

/* ---------- comparison workspace ---------- */

function Comparison({
  left,
  right,
  onPick,
  onSelectPair,
  onSwap,
}: {
  left?: Product;
  right?: Product;
  onPick: (side: "left" | "right", id: string) => void;
  onSelectPair: (aId: string, bId: string) => void;
  onSwap: () => void;
}) {
  const { t, localize, num, pct, money, unit, list, name, language } = useFormat();
  const reasonText = useReasonText();
  const [primed, setPrimed] = useState(false);
  const [pourKey, setPourKey] = useState(0);
  const [reduced, setReduced] = useState(false);

  const replay = () => {
    setPourKey((n) => n + 1);
    if (reduced) return;
    setPrimed(false);
    requestAnimationFrame(() => requestAnimationFrame(() => setPrimed(true)));
  };

  useEffect(() => {
    setReduced(matchMedia("(prefers-reduced-motion: reduce)").matches);
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setPrimed(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, []);

  const availablePresets = presetPairs.flatMap(([aId, bId]) => {
    const first = comparable.find(({ id }) => id === aId);
    const second = comparable.find(({ id }) => id === bId);
    return first && second ? [{ first, second }] : [];
  });

  const controls = <>
    {availablePresets.length > 0 && <div className="cmp-presets" role="group" aria-label={t("Popular pairs", "ثنائيات شائعة")}>
      <div className="cmp-presets-rail">
        {availablePresets.map(({ first, second }) => {
          const active = (left?.id === first.id && right?.id === second.id) || (left?.id === second.id && right?.id === first.id);
          return <button
            key={`${first.id}-${second.id}`}
            type="button"
            aria-pressed={active}
            onClick={() => onSelectPair(first.id, second.id)}
          >
            <span>{localize(first.name)}</span>
            <span className="cmp-vs" aria-hidden="true">×</span>
            <span>{localize(second.name)}</span>
          </button>;
        })}
      </div>
    </div>}

    <div className="comparison-controls">
      <PickerHalf id="compare-first" tone="a" label={t("Drink A", "المشروب أ")}
        product={left} other={right} onChange={(id) => onPick("left", id)} />
      <button type="button" className="cmp-swap" disabled={!left || !right} onClick={onSwap}
        aria-label={t("Swap drinks", "بدّل المشروبين")}>
        <span aria-hidden="true"><ArrowLeftRight size={15} /></span>
      </button>
      <PickerHalf id="compare-second" tone="b" label={t("Drink B", "المشروب ب")}
        product={right} other={left} onChange={(id) => onPick("right", id)} />
    </div>
  </>;

  if (!left || !right) return controls;

  const fa = drinkFacts(left);
  const fb = drinkFacts(right);
  const match = similarity(left, right);
  const rows = tasteRows(left, right);
  const biggest = rows.reduce((max, row) => row.gap > max.gap ? row : max, rows[0]);
  const values = match.scored.length * 2 + fa.items.length + fb.items.length + fa.layers.length + fb.layers.length
    + (fa.shots != null ? 1 : 0) + (fb.shots != null ? 1 : 0) + (left.price != null ? 1 : 0) + (right.price != null ? 1 : 0);

  /* key differences */
  type Badge = { who?: Product; text: string };
  const badges: Badge[] = [];
  const higher = (x?: number | null, y?: number | null, minGap = 1) =>
    x != null && y != null && Math.abs(x - y) >= minGap ? (x > y ? left : right) : undefined;
  const stronger = fa.espressoShare != null && fb.espressoShare != null && Math.abs(fa.espressoShare - fb.espressoShare) >= 0.02
    ? fa.espressoShare > fb.espressoShare ? left : right
    : higher(left.source.taste.intensity, right.source.taste.intensity);
  if (stronger) badges.push({ who: stronger, text: isCoffeeDrink(stronger) ? t("Stronger coffee", "قهوة أقوى") : t("Bolder taste", "مذاق أقوى") });
  const sweeter = higher(left.source.taste.sweetness, right.source.taste.sweetness);
  if (sweeter) badges.push({ who: sweeter, text: t("Sweeter", "أحلى") });
  const creamier = higher(left.source.taste.creaminess, right.source.taste.creaminess)
    ?? (fa.milk && fb.milk && Math.abs(fa.milk.serving - fb.milk.serving) >= 20 ? fa.milk.serving > fb.milk.serving ? left : right : undefined);
  if (creamier) badges.push({ who: creamier, text: t("Creamier", "أكثر كريمية") });
  const fruitier = higher(left.source.taste.fruitiness, right.source.taste.fruitiness);
  if (fruitier) badges.push({ who: fruitier, text: t("Fruitier", "طابع فاكهي أكثر") });
  const bitterer = higher(left.source.taste.bitterness, right.source.taste.bitterness);
  if (bitterer) badges.push({ who: bitterer, text: t("More bitter", "أكثر مرارة") });
  badges.splice(3);
  if (left.price != null && right.price != null) {
    badges.push(left.price === right.price
      ? { text: t("Same price", "نفس السعر") }
      : { who: left.price < right.price ? left : right, text: t(`${money(Math.abs(left.price - right.price))} less`, `أقل بـ ${money(Math.abs(left.price - right.price))}`) });
  }
  const keyBadges = badges.slice(0, 4);

  const wants = (self: Product, other: Product) => list(reasons(self, other).slice(0, 2).map((reason) => reasonText(reason, self)));
  const forA = wants(left, right);
  const forB = wants(right, left);
  const sentence = (text: string) => text.replace(/\.([\u200e\u200f]*)\.$/, ".$1");
  const verdict = sentence(forA && forB
    ? t(`Pick ${localize(left.name)} for ${forA}, or ${localize(right.name)} for ${forB}.`, `اختر ${localize(left.name)} إذا أردت ${forA}، أو ${localize(right.name)} إذا أردت ${forB}.`)
    : forA || forB ? t(`Pick ${localize((forA ? left : right).name)} for ${forA || forB}.`, `اختر ${localize((forA ? left : right).name)} إذا أردت ${forA || forB}.`) : "");

  const tasteLesson = biggest && biggest.gap > 0
    ? t(`Biggest gap is ${localize(biggest.label).toLocaleLowerCase()} (0–5).`, `أكبر فرق في ${localize(biggest.label)} (من ٥).`)
    : t("Identical taste balance on every scored note (0–5).", "تطابق في كل صفات المذاق (من ٥).");

  const tone = (product: Product) => product === left ? "a" : "b";
  const servedIn = (facts: DrinkFacts) => facts.temperature ? localize(temperatureNames[facts.temperature]) : "";
  const servingText = (facts: DrinkFacts) => [
    servedIn(facts),
    facts.volumeMl ? t(`~${num(facts.volumeMl)} mL`, `~${num(facts.volumeMl)} مل`) : "",
  ].filter(Boolean).join(" · ") || "—";
  const ratioText = (facts: DrinkFacts) => {
    if (facts.espressoShare != null) return t(`${pct(facts.espressoShare)} espresso`, `${pct(facts.espressoShare)} إسبريسو`);
    if (facts.grounds && facts.water) return t(`1:${num(facts.water.serving / facts.grounds.serving, 0)} brew`, `نسبة ١:${num(facts.water.serving / facts.grounds.serving, 0)}`);
    return "—";
  };
  const caffeineText = (facts: DrinkFacts) => {
    if (facts.shots != null) {
      if (language === "ar") return facts.shots === 1 ? "جرعة واحدة" : facts.shots === 2 ? "جرعتان" : `${num(facts.shots)} جرعات`;
      return `${num(facts.shots)} ${facts.shots === 1 ? "shot" : "shots"}`;
    }
    return facts.caffeine === "yes" ? t("Contains caffeine", "فيه كافيين") : facts.caffeine === "no" ? t("Caffeine-free", "بلا كافيين") : "—";
  };
  const sweetenerText = (facts: DrinkFacts) => facts.sweeteners.length
    ? facts.sweeteners.map((s) => `${name(s.name)} (${num(s.serving, 0)} ${unit(s.unit)})`).join(", ")
    : t("None listed", "لا يوجد");
  const ingredientItems = (facts: DrinkFacts) => [...facts.items.map((item) => item.name), ...facts.unmeasured];

  const matrixRows: { label: string; a: ReactNode; b: ReactNode }[] = [
    { label: t("Serving", "التقديم"), a: servingText(fa), b: servingText(fb) },
    ...(ratioText(fa) !== "—" || ratioText(fb) !== "—"
      ? [{ label: t("Coffee strength", "تركيز القهوة"), a: ratioText(fa), b: ratioText(fb) }] : []),
    ...(caffeineText(fa) !== "—" || caffeineText(fb) !== "—"
      ? [{ label: t("Caffeine", "الكافيين"), a: caffeineText(fa), b: caffeineText(fb) }] : []),
    ...(fa.sweeteners.length > 0 || fb.sweeteners.length > 0
      ? [{ label: t("Sweetener", "المُحلّي"), a: sweetenerText(fa), b: sweetenerText(fb) }] : []),
  ];

  return <Motion.Provider value={{ ready: primed, reduced }}>
    {controls}

    <section className="cmp-duel" data-theme="dark" aria-label={t("Side by side", "جنباً إلى جنب")}>
      <div className="cmp-duel-stage">
        {[fa, fb].map((facts, index) => {
          const r = ratioText(facts);
          const side = index ? "b" : "a";
          return <div key={index} className={`cmp-duel-drink ${side}`}>
            <Cup key={facts.product.id} facts={facts} pourMs={860} />
            <h2>{localize(facts.product.name)}</h2>
            <p className="cmp-duel-meta">
              {servedIn(facts)}
              {facts.volumeMl ? <> · <bdi>{t(`~${num(facts.volumeMl)} mL`, `~${num(facts.volumeMl)} مل`)}</bdi></> : null}
            </p>
            {r !== "—" && <span className={`cmp-duel-ratio ${side}`}>{r}</span>}
          </div>;
        })}
        <MatchRing value={match.overall} restart={pourKey} />
      </div>

      {verdict && <div className="cmp-duel-verdict">
        <p className="cmp-verdict" key={verdict}>{verdict}</p>
        <button type="button" className="cmp-replay" onClick={replay} aria-label={t("Replay pour animation", "إعادة عرض الصب")}>
          <RotateCcw size={13} aria-hidden="true" />
          <span>{t("Replay", "إعادة")}</span>
        </button>
      </div>}
    </section>

    <div className="cmp-results">
      {keyBadges.length > 0 && <ul
        className="cmp-badges"
        style={{ "--badge-count": keyBadges.length } as CSSProperties}
        aria-label={t("Key differences", "أهم الفروق")}
      >
        {keyBadges.map(({ who, text }, index) => <li key={index} className={who ? tone(who) : "same"}>
          <small><i aria-hidden="true" />{who ? localize(who.name) : t("Shared", "مشترك")}</small>
          <b>{text}</b>
        </li>)}
      </ul>}

      <div className="cmp-bento">
        <section className="cmp-card cmp-taste-card" aria-labelledby="cmp-taste">
          <div className="cmp-card-head">
            <p className="eyebrow">{t("Sensory balance", "توازن النكهات")}</p>
            <h2 id="cmp-taste">{t("Taste profile", "مقارنة المذاق")}</h2>
            <p className="cmp-lesson">{tasteLesson}</p>
          </div>
          <ul className="cmp-legend" aria-hidden="true">
            <li className="a">{localize(left.name)}</li>
            <li className="b">{localize(right.name)}</li>
          </ul>
          <ul className="cmp-taste" aria-label={t("Taste estimates on a 0 to 5 scale", "تقديرات المذاق من ٠ إلى ٥")}>
            {rows.map(({ key, label, a: x, b: y }) => <li key={key}>
              <div className="cmp-taste-rowhead">
                <span className="cmp-taste-label">{localize(label)}</span>
                <span className="cmp-taste-scores">
                  <b className="a" data-high={x != null && y != null && x > y || undefined}>{x == null ? "—" : num(x)}</b>
                  <span aria-hidden="true">/</span>
                  <b className="b" data-high={x != null && y != null && y > x || undefined}>{y == null ? "—" : num(y)}</b>
                </span>
              </div>
              <div className="cmp-taste-bars">
                <Bar value={x ?? 0} max={5} tone="a" />
                <Bar value={y ?? 0} max={5} tone="b" />
              </div>
              <span className="sr-only">{`${localize(left.name)} ${x ?? "—"}, ${localize(right.name)} ${y ?? "—"}`}</span>
            </li>)}
          </ul>
        </section>

        <section className="cmp-card cmp-matrix-card" aria-labelledby="cmp-inside">
          <div className="cmp-card-head">
            <p className="eyebrow">{t("Specification sheet", "جدول المواصفات")}</p>
            <h2 id="cmp-inside">{t("Cup breakdown", "تفاصيل الكوب")}</h2>
          </div>

          <div className="cmp-matrix-cols cmp-matrix-header">
            <div className="cmp-col-head a"><i aria-hidden="true" /><b>{localize(left.name)}</b></div>
            <div className="cmp-col-head b"><i aria-hidden="true" /><b>{localize(right.name)}</b></div>
          </div>

          {(fa.layers.length > 0 || fb.layers.length > 0) && <div className="cmp-matrix-row">
            <span className="cmp-matrix-label">{t("Layers", "الطبقات")}</span>
            <div className="cmp-matrix-cols">
              {[fa, fb].map((facts, index) => <div key={index} className="cmp-matrix-cell">
                {facts.layers.length > 0 ? <>
                  <div className="cmp-layer-strip" aria-hidden="true">
                    {facts.layers.map((layer, layerIndex) => <span key={`${layer.ingredient}-${layerIndex}`}
                      style={{ flexGrow: Math.max(layer.relativeVolume, 1), backgroundColor: layer.color }}
                      title={name(layer.ingredient)} />)}
                  </div>
                  <ul className="cmp-layer-key">
                    {facts.layers.map((layer, layerIndex) => <li key={`${layer.ingredient}-key-${layerIndex}`}>
                      <i style={{ backgroundColor: layer.color }} aria-hidden="true" />
                      <span>{name(layer.ingredient)}</span>
                    </li>)}
                  </ul>
                </> : <span className="cmp-muted">—</span>}
              </div>)}
            </div>
          </div>}

          {matrixRows.map(({ label, a: valA, b: valB }) => <div className="cmp-matrix-row" key={label}>
            <span className="cmp-matrix-label">{label}</span>
            <div className="cmp-matrix-cols">
              <div className="cmp-matrix-cell"><span>{valA}</span></div>
              <div className="cmp-matrix-cell"><span>{valB}</span></div>
            </div>
          </div>)}

          <div className="cmp-matrix-row">
            <span className="cmp-matrix-label">{t("Ingredients", "المكونات")}</span>
            <div className="cmp-matrix-cols">
              {[fa, fb].map((facts, index) => {
                const items = ingredientItems(facts);
                return <div key={index} className="cmp-matrix-cell">
                  {items.length > 0 ? <ul className="cmp-matrix-list">
                    {items.map((item) => <li key={item}>{name(item)}</li>)}
                  </ul> : <span className="cmp-muted">{t("Coming soon", "قريباً")}</span>}
                </div>;
              })}
            </div>
          </div>

          <div className="cmp-matrix-footer cmp-matrix-cols">
            {[left, right].map((product) => <Link key={product.id} className="cmp-view-mini" href={`/product/${product.id}`}>
              <span>{t(`See ${localize(product.name)}`, `عرض ${localize(product.name)}`)}</span>
              <Arrow />
            </Link>)}
          </div>
        </section>
      </div>

      <p className="cmp-footnote">
        {t(`Derived from ${num(values)} menu values · Taste scores are estimates, not lab tests. Cups are illustrations.`, `محسوب من ${num(values)} قيمة في القائمة · درجات المذاق تقديرية وليست اختبارات مخبرية.`)}
      </p>
    </div>

    <span className="sr-only" aria-live="polite">
      {t(`Comparing ${localize(left.name)} and ${localize(right.name)}: ${verdict}`, `مقارنة ${localize(left.name)} مع ${localize(right.name)}: ${verdict}`)}
    </span>
  </Motion.Provider>;
}

/* ---------- page ---------- */

function CompareSelection({ initialLeft, initialRight }: { initialLeft?: Product; initialRight?: Product }) {
  const search = useSearchParams();
  const first = comparable.find(({ id }) => id === search.get("left"));
  const second = comparable.find(({ id }) => id === search.get("right"));
  const left = first ?? initialLeft;
  const fallbackRight = left ? defaultPartnerFor(left, initialRight) : initialRight;
  const right = second && second !== left ? second : fallbackRight;

  const go = (nextLeft?: string, nextRight?: string) => {
    const params = new URLSearchParams();
    if (nextLeft) params.set("left", nextLeft);
    if (nextRight && nextRight !== nextLeft) params.set("right", nextRight);
    window.history.replaceState(null, "", `/compare?${params}`);
  };

  return <Comparison
    left={left}
    right={right}
    onPick={(side, id) => side === "left" ? go(id, right?.id) : go(left?.id, id)}
    onSelectPair={(aId, bId) => go(aId, bId)}
    onSwap={() => go(right?.id, left?.id)}
  />;
}

export function Compare() {
  const { t } = useLocale();
  const first = comparable.find(({ id }) => id === "spanish-latte") ?? comparable[0];
  const second = comparable.find(({ id }) => id === "flat-white" && id !== first?.id) ?? comparable.find((drink) => drink !== first);
  return <section className="container inner-page compare">
    <div className="page-title compare-title">
      <p className="eyebrow">{t("Side by side", "جنباً إلى جنب")}</p>
      <h1>{t("Compare drinks", "قارن المشروبات")}</h1>
    </div>
    <Suspense>
      <CompareSelection initialLeft={first} initialRight={second} />
    </Suspense>
  </section>;
}
