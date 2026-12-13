"use client";

import Link from "next/link";
import { ArrowLeftRight, Check, RotateCcw } from "lucide-react";
import { createContext, Suspense, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { categories, comparable, type Product } from "../lib/catalogue";
import { drinkFacts, isCoffeeDrink, reasons, similarity, tasteRows,
  type DrinkFacts, type Reason } from "../lib/compare";
import { ingredientName, temperatureNames } from "../lib/menu-copy";
import type { TasteAttribute, Translation } from "../lib/menu-schema";
import { Arrow, Photo, Price, useLocale } from "./ui";

/* ---------- motion helpers ---------- */

const Motion = createContext({ ready: false, reduced: false });
const SEEN_KEY = "smaisma-compare-seen";
const STEPS = 7;
/** First pair of the visit: about 3.3 s of analysis. Later new pairs run quicker. */
const FIRST_STEP_MS = 450;
const LATER_STEP_MS = 260;

function readSeen(): string[] {
  try { return JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "[]"); } catch { return []; }
}

type Ease = (progress: number) => number;
const easeOutCubic: Ease = (x) => 1 - (1 - x) ** 3;
const easeInOutSine: Ease = (x) => 0.5 - Math.cos(Math.PI * x) / 2;

/**
 * Tweens numbers with requestAnimationFrame from whatever is on screen to `target`, and hands each
 * frame to `draw`, which writes to the DOM directly, so nothing re-renders per frame. A new target
 * cancels the running tween and continues from the current value. `restart` changing starts from 0.
 */
function useTween(target: number[], draw: (values: number[]) => void,
  { duration = 1000, ease = easeOutCubic, restart = 0 }: { duration?: number; ease?: Ease; restart?: number } = {}) {
  const { reduced } = useContext(Motion);
  const current = useRef<number[] | null>(null);
  const drawRef = useRef(draw);
  const restarted = useRef(restart);
  const key = target.join(",");
  // Redraw with the latest formatter (language change) without restarting the tween.
  useLayoutEffect(() => {
    drawRef.current = draw;
    if (!current.current) current.current = target.map(() => 0);
    draw(current.current);
  });
  useEffect(() => {
    const goal = key.split(",").map(Number);
    if (restarted.current !== restart) { restarted.current = restart; current.current = goal.map(() => 0); }
    const from = current.current ?? goal.map(() => 0);
    if (reduced) { current.current = goal; drawRef.current(goal); return; }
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

/** Counts from the last shown value to the new one. Screen readers get the final value only. */
function Count({ value, format, duration = 1000 }: { value: number; format: (value: number) => string; duration?: number }) {
  const { ready } = useContext(Motion);
  const span = useRef<HTMLSpanElement>(null);
  useTween([ready ? value : 0], ([shown]) => { if (span.current) span.current.textContent = format(shown); }, { duration });
  return <><span ref={span} className="cmp-count" aria-hidden="true" /><span className="sr-only">{format(value)}</span></>;
}

function useFormat() {
  const { t, localize, language } = useLocale();
  const locale = language === "ar" ? "ar-QA" : "en";
  const num = (value: number, digits = 0) => new Intl.NumberFormat(locale, { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(value);
  const pct = (value: number, digits = 1) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: digits }).format(value);
  const unit = (value: "mL" | "g") => value === "mL" ? t("mL", "مل") : t("g", "غ");
  const amount = (value: number, u: "mL" | "g") => `${num(value, value < 10 ? 1 : 0)} ${unit(u)}`;
  const money = (value: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en-QA",
    { style: "currency", currency: "QAR", maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(value);
  const name = (value: string) => { const label = localize(ingredientName(value)); return label.charAt(0).toLocaleUpperCase(language) + label.slice(1); };
  const lower = (value: string) => language === "ar" ? localize(ingredientName(value)) : value;
  const list = (items: string[]) => items.length < 2 ? items.join("") :
    `${items.slice(0, -1).join(t(", ", "، "))}${t(" and ", " و")}${items.at(-1)}`;
  return { t, localize, language, num, pct, unit, amount, money, name, lower, list };
}

/* ---------- pickers (unchanged behaviour) ---------- */

const comparisonGroups = categories.map((category) => ({
  ...category,
  drinks: comparable.filter((product) => product.category === category.id),
})).filter(({ drinks }) => drinks.length > 0);

function DrinkPicker({ label, product, other, onChange, id }: {
  label: string; product?: Product; other?: Product; onChange: (id: string) => void; id: string;
}) {
  const { t, localize } = useLocale();
  return <div className="drink-picker">
    <label htmlFor={id}>{label}</label>
    <select id={id} value={product?.id ?? ""} onChange={(event) => onChange(event.target.value)}>
      <option value="" disabled>{t("Choose a drink", "اختر مشروباً")}</option>
      {comparisonGroups.map((category) => <optgroup key={category.id} label={localize(category.name)}>
        {category.drinks.map((drink) => <option key={drink.id} value={drink.id} disabled={drink === other}>
          {localize(drink.name)}
        </option>)}
      </optgroup>)}
    </select>
    {product && <Link className="comparison-drink" href={`/product/${product.id}`}
      aria-label={t(`View ${localize(product.name)} details`, `عرض تفاصيل ${localize(product.name)}`)}>
      {product.image && <Photo name={product.image} eager />}
      <span>{product.price !== undefined && <Price amount={product.price} />}
        <span className="comparison-detail-link">{t("View drink", "عرض المشروب")} <Arrow /></span>
      </span>
    </Link>}
  </div>;
}

/* ---------- cups, ring, radar ---------- */

const SLOTS = 3; // most layers any drink has; spare slots drain into the top layer

/**
 * Each layer slot is the whole fill scaled from the bottom to its cumulative level, with lower
 * layers painted over higher ones. Only `transform` animates, so a new drink pours from the old
 * levels to the new ones bottom to top without gaps or layout work.
 */
function Cup({ facts, pourMs }: { facts: DrinkFacts; pourMs: number }) {
  const { ready } = useContext(Motion);
  const { name } = useFormat();
  const cold = facts.temperature === "iced" || facts.temperature === "chilled";
  const layers = facts.layers;
  const count = Math.max(SLOTS, layers.length);
  const top = layers.at(-1);
  const stagger = Math.round(pourMs * 0.2);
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
          style={{ transform: `scaleY(${ready ? height / 100 : 0})`, background: color, zIndex: count - index,
            transitionDelay: `${index * stagger}ms, 0ms` }} />)}
        <i className="cmp-surface" style={{ "--level": ready ? level / 100 : 0, "--top": top?.color ?? "transparent",
          transitionDelay: `${surfaceDelay}ms` } as CSSProperties}>
          <b key={facts.product.id} className={/foam/.test(top?.ingredient ?? "") ? "foam" : undefined}
            style={{ animationDelay: `0s, ${surfaceDelay + pourMs * 0.6}ms` }} />
        </i>
      </div>
      {cold && ready && <><b className="cmp-ice" /><b className="cmp-ice" /></>}
    </div>
  </div>;
}

/** Ring and number share one tween, so the arc and the digits always agree. */
function MatchRing({ value, duration, ease, restart }: { value: number; duration: number; ease: Ease; restart: number }) {
  const { pct, t } = useFormat();
  const arc = useRef<SVGCircleElement>(null);
  const label = useRef<HTMLElement>(null);
  useTween([value], ([shown]) => {
    arc.current?.style.setProperty("stroke-dashoffset", String(100 - shown * 100));
    if (label.current) label.current.textContent = pct(shown, 0);
  }, { duration, ease, restart });
  return <div className="cmp-ring">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="44" pathLength={100} className="cmp-ring-track" />
      <circle ref={arc} cx="50" cy="50" r="44" pathLength={100} className="cmp-ring-value" />
    </svg>
    <div><b ref={label} className="cmp-count" aria-hidden="true" /><span className="sr-only">{pct(value, 0)}</span>
      <small>{t("match", "تطابق")}</small></div>
  </div>;
}

function Bar({ value, max = 1, tone }: { value: number; max?: number; tone?: "a" | "b" }) {
  const { ready } = useContext(Motion);
  return <span className={`cmp-meter${tone ? ` ${tone}` : ""}`} aria-hidden="true">
    <i style={{ transform: `scaleX(${ready ? Math.min(1, value / max) : 0})` }} />
  </span>;
}

/* ---------- analysis sequence ---------- */

function Analysis({ a, b, step, running, stepMs, reduced, onSkip, onReplay, values }: {
  a: DrinkFacts; b: DrinkFacts; step: number; running: boolean; stepMs: number; reduced: boolean; onSkip: () => void; onReplay: () => void; values: number;
}) {
  const { t, num, pct, localize, money, language } = useFormat();
  const match = similarity(a.product, b.product);
  const vs = t(" vs ", " مقابل ");
  const ar = language === "ar";
  const duration = Math.round(stepMs * 0.9);
  const count = (value: number, format: (value: number) => string = (v) => num(v)) => <Count value={value} format={format} duration={duration} />;
  // Arabic counted nouns: 1 and 2 take their own forms, 3 to 10 the plural.
  const counted = (n: number, en: [string, string], arabic: [string, string, string, string]) => ar
    ? n === 1 ? arabic[0] : n === 2 ? arabic[1] : <>{count(n)} {n <= 10 ? arabic[2] : arabic[3]}</>
    : <>{count(n)} {n === 1 ? en[0] : en[1]}</>;
  const layers = (facts: DrinkFacts) => counted(facts.layers.length, ["layer", "layers"], ["طبقة واحدة", "طبقتان", "طبقات", "طبقة"]);
  const share = (facts: DrinkFacts) => facts.espressoShare != null ? count(facts.espressoShare, (v) => pct(v))
    : facts.grounds && facts.water ? <>{num(1)}:{count(facts.water.serving / facts.grounds.serving, (v) => num(v, 1))}</>
    : t("No espresso", "بلا إسبريسو");
  const shots = (facts: DrinkFacts) => facts.shots != null ? counted(facts.shots, ["shot", "shots"], ["جرعة واحدة", "جرعتان", "جرعات", "جرعة"])
    : facts.caffeine === "yes" ? t("contains caffeine", "فيه كافيين") : facts.caffeine === "no" ? t("no caffeine", "بلا كافيين") : t("unknown", "غير معروف");
  const sweet = (facts: DrinkFacts) => facts.sweeteners.length
    ? facts.sweeteners.map(({ serving, unit, name }, index) => <span key={name}>{index > 0 && " + "}
      {count(serving, (v) => num(v, 0))} {unit === "mL" ? t("mL", "مل") : t("g", "غ")}</span>)
    : t("none listed", "لا يوجد");
  const pair = (render: (facts: DrinkFacts) => ReactNode) => <>{render(a)}{vs}{render(b)}</>;
  const steps: [Translation, ReactNode][] = [
    [["Reading ingredient layers", "قراءة طبقات المكونات"], pair(layers)],
    [a.espressoShare != null || b.espressoShare != null ? ["Measuring espresso to milk ratio", "قياس نسبة الإسبريسو إلى الحليب"] : ["Measuring the recipe ratio", "قياس نسب الوصفة"],
      pair(share)],
    [["Scoring taste on 6 notes", "تقييم المذاق على ٦ صفات"],
      <>{t("Taste gap: ", "فرق المذاق: ")}{count(match.gapSum)}{t(` of ${num(match.maxGap)} points`, ` من ${num(match.maxGap)} نقطة`)}</>],
    [["Computing caffeine", "حساب الكافيين"], pair(shots)],
    [["Measuring sweetener per serving", "قياس المُحلّي لكل حصة"], pair(sweet)],
    [["Looking up calories per serving", "البحث عن السعرات لكل حصة"], t("Not published, so not estimated", "غير منشورة، لذا لا نقدّرها")],
    [["Weighing the match", "حساب نسبة التطابق"], <>{count(match.overall, (v) => pct(v, 0))}{t(" match", " تطابق")}
      {a.product.price != null && b.product.price != null && a.product.price !== b.product.price && <> · {count(Math.abs(a.product.price - b.product.price), money)} {t("price gap", "فرق السعر")}</>}</>],
  ];
  return <div className="cmp-analysis" data-open={running || undefined}>
    <div className="cmp-analysis-run" data-theme="dark" inert={!running} role="status" aria-live="polite">
      <div>
        <div className="cmp-analysis-head">
          <p className="eyebrow">{t("Analysing", "جارٍ التحليل")}</p>
          <button type="button" onClick={onSkip}>{t("Skip", "تخطَّ")}</button>
        </div>
        <span className="cmp-analysis-progress" style={{ "--progress": Math.min(1, step / STEPS), "--step": `${stepMs}ms` } as CSSProperties} aria-hidden="true" />
        <Motion.Provider value={{ ready: true, reduced }}>
          <ol>
            {steps.map(([label, value], index) => <li key={label[0]} data-state={index < step ? "done" : index === step ? "active" : "waiting"}>
              <i aria-hidden="true">{index < step ? <Check size={12} /> : null}</i>
              <span>{localize(label)}</span>
              {index < step && <b>{value}</b>}
            </li>)}
          </ol>
        </Motion.Provider>
      </div>
    </div>
    <div className="cmp-analysis-done" inert={running}>
      <p><Check size={14} aria-hidden="true" />{t(`Calculated from ${num(values)} menu values`, `محسوب من ${num(values)} قيمة في القائمة`)}
        <span aria-hidden="true">·</span>
        <button type="button" onClick={onReplay}><RotateCcw size={12} aria-hidden="true" />{t("Replay", "إعادة العرض")}</button></p>
    </div>
  </div>;
}

/* ---------- copy for verdicts and badges ---------- */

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

/* ---------- the comparison ---------- */

function Comparison({ left, right, onPick, onSwap }: {
  left?: Product; right?: Product; onPick: (side: "left" | "right", id: string) => void; onSwap: () => void;
}) {
  const { t, localize, num, money, list } = useFormat();
  const reasonText = useReasonText();
  const [shown, setShown] = useState<[Product, Product] | null>(null);
  const [step, setStep] = useState(STEPS);
  const [running, setRunning] = useState(false);
  const [stepMs, setStepMs] = useState(FIRST_STEP_MS);
  const [replays, setReplays] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [primed, setPrimed] = useState(false);
  const timers = useRef<number[]>([]);
  const pairKey = left && right ? [left.id, right.id].sort().join("|") : "";

  // Cups start empty for one painted frame, so their first pour is a transition too.
  useEffect(() => {
    let inner = 0;
    const outer = requestAnimationFrame(() => { inner = requestAnimationFrame(() => setPrimed(true)); });
    return () => { cancelAnimationFrame(outer); cancelAnimationFrame(inner); };
  }, []);

  const clear = () => { timers.current.forEach((id) => clearTimeout(id)); timers.current = []; };
  const finish = (a: Product, b: Product) => {
    clear();
    setRunning(false);
    setStep(STEPS);
    setShown([a, b]);
    const key = [a.id, b.id].sort().join("|");
    const seen = readSeen();
    if (!seen.includes(key)) try { sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen, key].slice(-40))); } catch {}
  };
  const run = (a: Product, b: Product, ms: number) => {
    clear();
    setStepMs(ms);
    setStep(0);
    setRunning(true);
    for (let index = 1; index <= STEPS; index++) timers.current.push(window.setTimeout(() => setStep(index), index * ms));
    timers.current.push(window.setTimeout(() => finish(a, b), STEPS * ms + 250));
  };

  useEffect(() => {
    if (!left || !right) return;
    const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(prefersReduced);
    const seen = readSeen();
    if (prefersReduced || seen.includes(pairKey)) finish(left, right);
    else run(left, right, seen.length ? LATER_STEP_MS : FIRST_STEP_MS);
    return clear;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pairKey, left?.id, right?.id]);

  const controls = <div className="comparison-controls">
    <DrinkPicker id="compare-first" label={t("First drink", "المشروب الأول")}
      product={left} other={right} onChange={(id) => onPick("left", id)} />
    <button type="button" className="icon-button cmp-swap" disabled={!left || !right} onClick={onSwap}
      aria-label={t("Swap drinks", "بدّل المشروبين")}><ArrowLeftRight size={18} /></button>
    <DrinkPicker id="compare-second" label={t("Second drink", "المشروب الثاني")}
      product={right} other={left} onChange={(id) => onPick("right", id)} />
  </div>;
  if (!left || !right) return controls;

  // Results show the last calculated pair until the new calculation finishes, then tween into the new values.
  const [a, b] = shown ?? [left, right];
  const ready = shown != null;
  const fa = drinkFacts(a);
  const fb = drinkFacts(b);
  const liveA = drinkFacts(left);
  const liveB = drinkFacts(right);
  const match = similarity(a, b);
  const rows = tasteRows(a, b);
  const biggest = rows.reduce((max, row) => row.gap > max.gap ? row : max, rows[0]);
  const values = match.scored.length * 2 + liveA.items.length + liveB.items.length + liveA.layers.length + liveB.layers.length
    + (liveA.shots != null ? 1 : 0) + (liveB.shots != null ? 1 : 0) + (left.price != null ? 1 : 0) + (right.price != null ? 1 : 0);
  // The ring sweeps across the whole analysis and lands as "Weighing the match" completes.
  const sweepMs = STEPS * stepMs;
  const pourMs = running ? Math.round(sweepMs * 0.55) : 1100;

  /* plain-language differences: up to three about the drink, then price */
  type Badge = { who?: Product; text: string };
  const badges: Badge[] = [];
  const higher = (x?: number | null, y?: number | null, minGap = 1) => x != null && y != null && Math.abs(x - y) >= minGap ? (x > y ? a : b) : undefined;
  const stronger = fa.espressoShare != null && fb.espressoShare != null && Math.abs(fa.espressoShare - fb.espressoShare) >= 0.02
    ? fa.espressoShare > fb.espressoShare ? a : b
    : higher(a.source.taste.intensity, b.source.taste.intensity);
  if (stronger) badges.push({ who: stronger, text: isCoffeeDrink(stronger) ? t("Stronger coffee", "قهوة أقوى") : t("Bolder taste", "مذاق أقوى") });
  const sweeter = higher(a.source.taste.sweetness, b.source.taste.sweetness);
  if (sweeter) badges.push({ who: sweeter, text: t("Sweeter", "أحلى") });
  const creamier = higher(a.source.taste.creaminess, b.source.taste.creaminess)
    ?? (fa.milk && fb.milk && Math.abs(fa.milk.serving - fb.milk.serving) >= 20 ? fa.milk.serving > fb.milk.serving ? a : b : undefined);
  if (creamier) badges.push({ who: creamier, text: t("Creamier", "أكثر كريمية") });
  const fruitier = higher(a.source.taste.fruitiness, b.source.taste.fruitiness);
  if (fruitier) badges.push({ who: fruitier, text: t("Fruitier", "طابع فاكهي أكثر") });
  const bitterer = higher(a.source.taste.bitterness, b.source.taste.bitterness);
  if (bitterer) badges.push({ who: bitterer, text: t("More bitter", "أكثر مرارة") });
  badges.splice(3);
  if (a.price != null && b.price != null)
    badges.push(a.price === b.price ? { text: t("Same price", "نفس السعر") }
      : { who: a.price < b.price ? a : b, text: t(`${money(Math.abs(a.price - b.price))} cheaper`, `أرخص بـ ${money(Math.abs(a.price - b.price))}`) });
  const keyBadges = badges.slice(0, 4);

  /* one-sentence verdict */
  const wants = (self: Product, other: Product) => list(reasons(self, other).slice(0, 2).map((reason) => reasonText(reason, self)));
  const forA = wants(a, b);
  const forB = wants(b, a);
  const sentence = (text: string) => text.replace(/\.([\u200e\u200f]*)\.$/, ".$1"); // a price ending in "ر.ق." already closes the sentence
  const verdict = sentence(forA && forB
    ? t(`Pick ${localize(a.name)} for ${forA}, or ${localize(b.name)} for ${forB}.`, `اختر ${localize(a.name)} إذا أردت ${forA}، أو ${localize(b.name)} إذا أردت ${forB}.`)
    : forA || forB ? t(`Pick ${localize((forA ? a : b).name)} for ${forA || forB}.`, `اختر ${localize((forA ? a : b).name)} إذا أردت ${forA || forB}.`) : "");

  /* one teaching line per section */
  const tasteLesson = biggest && biggest.gap > 0
    ? t(`The biggest gap is ${localize(biggest.label).toLocaleLowerCase()}. Scores are out of 5.`, `أكبر فرق في ${localize(biggest.label)}. الدرجات من ٥.`)
    : t("They taste alike on every note. Scores are out of 5.", "مذاقهما متشابه في كل الصفات. الدرجات من ٥.");
  const cupLesson = t("The main ingredients in each drink.", "المكونات الأساسية في كل مشروب.");

  const tone = (product: Product) => product === a ? "a" : "b";
  const servedIn = (facts: DrinkFacts) => facts.temperature ? localize(temperatureNames[facts.temperature]) : "";

  return <Motion.Provider value={{ ready, reduced }}>
    {controls}

    <Motion.Provider value={{ ready: primed, reduced }}>
      <section className="cmp-duel" data-theme="dark" aria-label={t("Side by side", "جنباً إلى جنب")}>
        {[liveA, liveB].map((facts, index) => <div key={index} className={`cmp-duel-drink ${index ? "b" : "a"}`}>
          <Cup facts={facts} pourMs={pourMs} />
          <h2>{localize(facts.product.name)}</h2>
          <p>{[servedIn(facts), facts.volumeMl ? t(`about ${num(facts.volumeMl)} mL`, `حوالي ${num(facts.volumeMl)} مل`) : ""].filter(Boolean).join(" · ")}</p>
        </div>)}
        <MatchRing value={similarity(left, right).overall} duration={running ? sweepMs : 1000}
          ease={running ? easeInOutSine : easeOutCubic} restart={replays} />
      </section>
    </Motion.Provider>

    {verdict && <p className="cmp-verdict" data-busy={running || undefined}><span key={verdict}>{verdict}</span></p>}

    <Analysis a={liveA} b={liveB} step={step} running={running} stepMs={stepMs} values={values} reduced={reduced}
      onSkip={() => finish(left, right)} onReplay={() => { setShown(null); setReplays((n) => n + 1); run(left, right, FIRST_STEP_MS); }} />

    <div className="cmp-results" data-busy={running || undefined}>
      {keyBadges.length > 0 && <section className="cmp-section" aria-labelledby="cmp-differences">
        <h2 id="cmp-differences">{t("Key differences", "أهم الفروق")}</h2>
        <ul className="cmp-badges">
          {keyBadges.map(({ who, text }, index) => <li key={index} className={who ? tone(who) : "same"} style={{ "--i": index } as CSSProperties}>
            <span key={text}><small>{who ? localize(who.name) : t("Both", "كلاهما")}</small><b>{text}</b></span>
          </li>)}
        </ul>
      </section>}

      <section className="cmp-section" aria-labelledby="cmp-taste">
        <h2 id="cmp-taste">{t("Taste", "المذاق")}</h2>
        <p className="cmp-lesson">{tasteLesson}</p>
        <div className="cmp-card">
        <ul className="cmp-legend" aria-hidden="true">
          <li className="a">{localize(a.name)}</li><li className="b">{localize(b.name)}</li>
        </ul>
        <ul className="cmp-taste" aria-label={t("Taste estimates on a 0 to 5 scale", "تقديرات المذاق من ٠ إلى ٥")}>
            {rows.map(({ key, label, a: x, b: y }) => <li key={key}>
              <Bar value={x ?? 0} max={5} tone="a" />
              <span className="cmp-taste-mid">
                <b data-high={x != null && y != null && x > y || undefined}>{x == null ? "—" : num(x)}</b>
                <small>{localize(label)}</small>
                <b data-high={x != null && y != null && y > x || undefined}>{y == null ? "—" : num(y)}</b>
              </span>
              <Bar value={y ?? 0} max={5} tone="b" />
              <span className="sr-only">{`${localize(a.name)} ${x ?? "—"}, ${localize(b.name)} ${y ?? "—"}`}</span>
            </li>)}
          </ul>
        </div>
      </section>

      <section className="cmp-section" aria-labelledby="cmp-inside">
        <h2 id="cmp-inside">{t("What is in each cup", "ماذا في كل كوب")}</h2>
        <p className="cmp-lesson">{cupLesson}</p>
        <div className="cmp-recipes">
          {[fa, fb].map((facts, index) => <RecipeCard key={index} facts={facts} tone={index ? "b" : "a"} />)}
        </div>
      </section>

      <div className="cmp-verdict-links">
        {[a, b].map((product) => <Link key={product.id} className="text-link" href={`/product/${product.id}`}>
          {t(`See ${localize(product.name)}`, `عرض ${localize(product.name)}`)} <Arrow /></Link>)}
      </div>

      <p className="cmp-footnote">{t("Taste scores are our estimates, not lab tests. Cups are illustrations.", "درجات المذاق تقديرات منّا وليست اختبارات مخبرية، والأكواب رسوم توضيحية.")}</p>
    </div>
    <span className="sr-only" aria-live="polite">{!running && ready ? t("Comparison updated.", "تم تحديث المقارنة.") : ""}</span>
  </Motion.Provider>;
}

function RecipeCard({ facts, tone }: { facts: DrinkFacts; tone: "a" | "b" }) {
  const { t, localize, name } = useFormat();
  const items = [...facts.items.map((item) => item.name), ...facts.unmeasured];
  return <article className={`cmp-recipe ${tone}`}>
    <h3>{localize(facts.product.name)}</h3>
    {items.length > 0 ? <ul>{items.map((item) => <li key={item}>{name(item)}</li>)}</ul>
      : <p className="cmp-note">{t("Recipe coming soon.", "الوصفة قريباً.")}</p>}
  </article>;
}

/* ---------- page ---------- */

function CompareSelection({ initialLeft, initialRight }: { initialLeft?: Product; initialRight?: Product }) {
  const search = useSearchParams();
  const first = comparable.find(({ id }) => id === search.get("left"));
  const second = comparable.find(({ id }) => id === search.get("right"));
  const left = first ?? initialLeft;
  const right = second && second !== left ? second : first ? undefined : initialRight;
  // Keeps the address shareable without a navigation, so the results can animate between pairs.
  const go = (nextLeft?: string, nextRight?: string) => {
    const params = new URLSearchParams();
    if (nextLeft) params.set("left", nextLeft);
    if (nextRight && nextRight !== nextLeft) params.set("right", nextRight);
    window.history.replaceState(null, "", `/compare?${params}`);
  };
  return <Comparison left={left} right={right}
    onPick={(side, id) => side === "left" ? go(id, right?.id) : go(left?.id, id)}
    onSwap={() => go(right?.id, left?.id)} />;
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
