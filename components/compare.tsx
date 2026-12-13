"use client";

import Link from "next/link";
import { ArrowLeftRight, Check, RotateCcw } from "lucide-react";
import { createContext, Suspense, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { categories, comparable, type Product } from "../lib/catalogue";
import { drinkFacts, INGREDIENT_WEIGHT, isCoffeeDrink, reasons, similarity, TASTE_WEIGHT, tasteRows,
  type DrinkFacts, type Reason, type RecipeItem } from "../lib/compare";
import { ingredientName, temperatureNames } from "../lib/menu-copy";
import type { TasteAttribute, Translation } from "../lib/menu-schema";
import { Arrow, Photo, Price, useLocale } from "./ui";

/* ---------- motion helpers ---------- */

const Motion = createContext({ ready: false, reduced: false });
const SEEN_KEY = "smaisma-compare-seen";
const STEPS = 7;

function readSeen(): string[] {
  try { return JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "[]"); } catch { return []; }
}

/** Counts from the last shown value to the new one. Screen readers get the final value only. */
function Count({ value, format, duration = 900 }: { value: number; format: (value: number) => string; duration?: number }) {
  const { ready, reduced } = useContext(Motion);
  const target = ready ? value : 0;
  const [shown, setShown] = useState(target);
  const current = useRef(shown);
  useEffect(() => {
    if (reduced) { current.current = target; setShown(target); return; }
    const from = current.current;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const next = from + (target - from) * (1 - (1 - progress) ** 3);
      current.current = next;
      setShown(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, reduced, duration]);
  return <><span aria-hidden="true">{format(shown)}</span><span className="sr-only">{format(value)}</span></>;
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

// Arabic-Indic digits pull the neutral signs between them right to left; marks keep a formula reading left to right.
const math = (text: string) => text.replace(/([|−+÷×=])/g, "\u200e$1\u200e");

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

function Cup({ facts }: { facts: DrinkFacts }) {
  const { ready } = useContext(Motion);
  const { name } = useFormat();
  const cold = facts.temperature === "iced" || facts.temperature === "chilled";
  return <div className={`cmp-cup${cold ? " cold" : ""}`} aria-hidden="true">
    {!cold && <><i className="cmp-steam" /><i className="cmp-steam" /><i className="cmp-steam" /></>}
    <div className="cmp-cup-body">
      <div className="cmp-cup-fill">
        {facts.layers.map(({ ingredient, relativeVolume, color }, index) => <span key={ingredient} title={name(ingredient)}
          style={{ blockSize: ready ? `${relativeVolume}%` : 0, background: color, transitionDelay: ready ? `${index * 260}ms` : "0ms" }} />)}
      </div>
      {cold && ready && <><b className="cmp-ice" /><b className="cmp-ice" /></>}
    </div>
  </div>;
}

function MatchRing({ value }: { value: number }) {
  const { ready } = useContext(Motion);
  const { pct, t } = useFormat();
  return <div className="cmp-ring">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="44" pathLength={100} className="cmp-ring-track" />
      <circle cx="50" cy="50" r="44" pathLength={100} className="cmp-ring-value" style={{ strokeDashoffset: ready ? 100 - value * 100 : 100 }} />
    </svg>
    <div><b><Count value={value} format={(v) => pct(v, 0)} /></b><small>{t("match", "تطابق")}</small></div>
  </div>;
}

const radarKeys: TasteAttribute[] = ["sweetness", "creaminess", "intensity", "bitterness", "tartness", "fruitiness"];
const RADIUS = 74;
const point = (index: number, value: number) => {
  const angle = (index / radarKeys.length) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(angle) * RADIUS * value / 5, Math.sin(angle) * RADIUS * value / 5];
};

function Radar({ a, b }: { a: Product; b: Product }) {
  const { ready } = useContext(Motion);
  const { localize, t } = useFormat();
  const labels = Object.fromEntries(tasteRows(a, b).map(({ key, label }) => [key, label]));
  const polygon = (product: Product) => radarKeys.map((key, index) => point(index, product.source.taste[key] ?? 0).map((n) => n.toFixed(1)).join(",")).join(" ");
  return <svg className="cmp-radar" viewBox="-128 -104 256 210" role="img"
    aria-label={t("Taste shape of both drinks on six notes", "شكل المذاق للمشروبين على ست صفات")}>
    {[1, 2, 3, 4, 5].map((ring) => <polygon key={ring} className="cmp-radar-grid"
      points={radarKeys.map((_, index) => point(index, ring).join(",")).join(" ")} />)}
    {radarKeys.map((key, index) => {
      const [x, y] = point(index, 5);
      const [lx, ly] = point(index, 6.35);
      return <g key={key}>
        <line x1={0} y1={0} x2={x} y2={y} className="cmp-radar-grid" />
        <text x={lx} y={ly + 4} textAnchor={Math.abs(lx) < 4 ? "middle" : lx > 0 ? "start" : "end"}>{localize(labels[key])}</text>
      </g>;
    })}
    {[a, b].map((product, index) => {
      const shape = polygon(product);
      return <polygon key={`${product.id}:${shape}`} points={shape} className={`cmp-radar-shape ${index ? "b" : "a"}`}
        style={{ transform: `scale(${ready ? 1 : 0})`, transitionDelay: `${index * 160}ms` }} />;
    })}
  </svg>;
}

function Bar({ value, max = 1, tone }: { value: number; max?: number; tone?: "a" | "b" }) {
  const { ready } = useContext(Motion);
  return <span className={`cmp-meter${tone ? ` ${tone}` : ""}`} aria-hidden="true">
    <i style={{ transform: `scaleX(${ready ? Math.min(1, value / max) : 0})` }} />
  </span>;
}

function HowWeCalculated({ children, title }: { children: ReactNode; title?: string }) {
  const { t } = useFormat();
  return <details className="cmp-how">
    <summary>{title ?? t("How we calculated", "كيف حسبنا ذلك")}</summary>
    <div>{children}</div>
  </details>;
}

/* ---------- analysis sequence ---------- */

function Analysis({ a, b, step, onSkip, onReplay, values }: {
  a: DrinkFacts; b: DrinkFacts; step: number; onSkip: () => void; onReplay: () => void; values: number;
}) {
  const { t, num, pct, localize, money } = useFormat();
  const match = similarity(a.product, b.product);
  const vs = t(" vs ", " مقابل ");
  const share = (facts: DrinkFacts) => facts.espressoShare != null ? pct(facts.espressoShare)
    : facts.grounds && facts.water ? `1:${num(facts.water.serving / facts.grounds.serving, 1)}` : "—";
  const shots = (facts: DrinkFacts) => facts.shots != null ? t(`${num(facts.shots)} shots`, `${num(facts.shots)} جرعة`)
    : facts.caffeine === "yes" ? t("contains caffeine", "فيه كافيين") : facts.caffeine === "no" ? t("no caffeine", "بلا كافيين") : t("unknown", "غير معروف");
  const sweet = (facts: DrinkFacts) => facts.sweeteners.length
    ? facts.sweeteners.map(({ serving, unit }) => `${num(serving, 0)} ${unit === "mL" ? t("mL", "مل") : t("g", "غ")}`).join(" + ")
    : t("none listed", "لا يوجد");
  const steps: [Translation, string][] = [
    [["Reading ingredient layers", "قراءة طبقات المكونات"], t(`${num(a.layers.length)} and ${num(b.layers.length)} layers`, `${num(a.layers.length)} و${num(b.layers.length)} طبقات`)],
    [a.espressoShare != null || b.espressoShare != null ? ["Measuring espresso to milk ratio", "قياس نسبة الإسبريسو إلى الحليب"] : ["Measuring the recipe ratio", "قياس نسب الوصفة"],
      `${share(a)}${vs}${share(b)}`],
    [["Scoring taste on 6 notes", "تقييم المذاق على ٦ صفات"], t(`${num(match.gapSum)} of ${num(match.maxGap)} points apart`, `فرق ${num(match.gapSum)} من ${num(match.maxGap)} نقطة`)],
    [["Computing caffeine", "حساب الكافيين"], `${shots(a)}${vs}${shots(b)}`],
    [["Measuring sweetener per serving", "قياس المُحلّي لكل حصة"], `${sweet(a)}${vs}${sweet(b)}`],
    [["Looking up calories per serving", "البحث عن السعرات لكل حصة"], t("not published, not estimated", "غير منشورة، لا نقدّرها")],
    [["Weighing the match", "حساب نسبة التطابق"], `${pct(match.overall, 0)}${a.product.price != null && b.product.price != null ? ` · ${money(Math.abs(a.product.price - b.product.price))} ${t("price gap", "فرق السعر")}` : ""}`],
  ];
  if (step < 0) return <div className="cmp-analysis done" data-theme="dark">
    <p><Check size={16} aria-hidden="true" />{t(`Calculated from ${num(values)} menu values`, `محسوب من ${num(values)} قيمة في القائمة`)}</p>
    <button type="button" onClick={onReplay}><RotateCcw size={14} aria-hidden="true" />{t("Replay", "إعادة العرض")}</button>
  </div>;
  return <div className="cmp-analysis" data-theme="dark" role="status" aria-live="polite">
    <div className="cmp-analysis-head">
      <p className="eyebrow">{t("Analysing", "جارٍ التحليل")}</p>
      <button type="button" onClick={onSkip}>{t("Skip", "تخطَّ")}</button>
    </div>
    <span className="cmp-analysis-progress" style={{ "--progress": Math.min(1, (step + 1) / STEPS) } as CSSProperties} aria-hidden="true" />
    <ol>
      {steps.map(([label, value], index) => <li key={label[0]} data-state={index < step ? "done" : index === step ? "active" : "waiting"}>
        <i aria-hidden="true">{index < step ? <Check size={12} /> : null}</i>
        <span>{localize(label)}</span>
        {index < step && <b>{value}</b>}
      </li>)}
    </ol>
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
  const { t, localize, num, pct, unit, amount, money, name, lower, list } = useFormat();
  const reasonText = useReasonText();
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [shown, setShown] = useState<[Product, Product] | null>(null);
  const [step, setStep] = useState(-1);
  const [reduced, setReduced] = useState(false);
  const timers = useRef<number[]>([]);
  const pairKey = left && right ? [left.id, right.id].sort().join("|") : "";

  const clear = () => { timers.current.forEach((id) => clearTimeout(id)); timers.current = []; };
  const finish = (a: Product, b: Product) => {
    clear();
    setStep(-1);
    setShown([a, b]);
    const key = [a.id, b.id].sort().join("|");
    const seen = readSeen();
    if (!seen.includes(key)) try { sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen, key].slice(-40))); } catch {}
  };
  const run = (a: Product, b: Product, stepMs: number) => {
    clear();
    setStep(0);
    for (let index = 1; index <= STEPS; index++) timers.current.push(window.setTimeout(() => setStep(index), index * stepMs));
    timers.current.push(window.setTimeout(() => finish(a, b), STEPS * stepMs + 200));
  };

  useEffect(() => {
    if (!left || !right) return;
    const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(prefersReduced);
    const seen = readSeen();
    if (prefersReduced || seen.includes(pairKey)) finish(left, right);
    // First pair of the visit gets the full sequence (about 1.4 s); later new pairs a quicker one.
    else run(left, right, seen.length ? 110 : 180);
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

  // Results show the last calculated pair until the new calculation finishes, then animate into the new values.
  const current = shown != null && shown[0].id === left.id && shown[1].id === right.id;
  const [a, b] = shown ?? [left, right];
  const ready = shown != null;
  const fa = drinkFacts(a);
  const fb = drinkFacts(b);
  const liveA = drinkFacts(left);
  const liveB = drinkFacts(right);
  const match = similarity(a, b);
  const rows = tasteRows(a, b);
  const visibleRows = rows.filter(({ gap }) => !differencesOnly || gap > 0);
  const biggest = rows.reduce((max, { gap }) => Math.max(max, gap), 0);
  const biggestLabels = biggest ? rows.filter(({ gap }) => gap === biggest).map(({ label }) => localize(label)) : [];
  const values = match.scored.length * 2 + liveA.items.length + liveB.items.length + liveA.layers.length + liveB.layers.length
    + (liveA.shots != null ? 1 : 0) + (liveB.shots != null ? 1 : 0) + (left.price != null ? 1 : 0) + (right.price != null ? 1 : 0);

  /* difference badges */
  type Badge = { who?: Product; text: string };
  const badges: Badge[] = [];
  const diffItem = (pick: (facts: DrinkFacts) => RecipeItem | undefined, label: (value: string) => string) => {
    if (!fa.basis || !fb.basis) return;
    const x = pick(fa)?.serving ?? 0;
    const y = pick(fb)?.serving ?? 0;
    if (!x && !y) return;
    const gap = x - y;
    if (Math.abs(gap) < 1) badges.push({ text: label(t("Same", "نفس الكمية")) });
    else badges.push({ who: gap > 0 ? a : b, text: label(`+${amount(Math.abs(gap), "mL")}`) });
  };
  diffItem((facts) => facts.espresso, (value) => t(`${value} espresso`, `${value} إسبريسو`));
  diffItem((facts) => facts.milk, (value) => t(`${value} milk`, `${value} حليب`));
  const intensityA = a.source.taste.intensity;
  const intensityB = b.source.taste.intensity;
  if (intensityA && intensityB && intensityA !== intensityB) {
    const strong = intensityA > intensityB ? a : b;
    const ratio = Math.max(intensityA, intensityB) / Math.min(intensityA, intensityB);
    badges.push({ who: strong, text: isCoffeeDrink(strong) ? t(`×${num(ratio, 1)} stronger taste`, `مذاق أقوى ×${num(ratio, 1)}`) : t(`×${num(ratio, 1)} bolder`, `أقوى ×${num(ratio, 1)}`) });
  }
  const sweetA = a.source.taste.sweetness;
  const sweetB = b.source.taste.sweetness;
  if (sweetA != null && sweetB != null && sweetA !== sweetB)
    badges.push({ who: sweetA > sweetB ? a : b, text: t(`+${num(Math.abs(sweetA - sweetB))} sweetness`, `حلاوة +${num(Math.abs(sweetA - sweetB))}`) });
  if (fa.sweeteners.length !== fb.sweeteners.length && (!fa.sweeteners.length || !fb.sweeteners.length)) {
    const sweet = fa.sweeteners.length ? fa : fb;
    const item = sweet.sweeteners[0];
    badges.push({ who: sweet.product, text: `+${amount(item.serving, item.unit)} ${lower(item.name)}` });
  }
  if (fa.shots != null && fb.shots != null && fa.shots !== fb.shots)
    badges.push({ who: fa.shots > fb.shots ? a : b, text: t(`×${num(Math.max(fa.shots, fb.shots) / Math.min(fa.shots, fb.shots), 1)} espresso shots`, `جرعات إسبريسو ×${num(Math.max(fa.shots, fb.shots) / Math.min(fa.shots, fb.shots), 1)}`) });
  if (a.price != null && b.price != null)
    badges.push(a.price === b.price ? { text: t("Same price", "نفس السعر") }
      : { who: a.price < b.price ? a : b, text: t(`${money(Math.abs(a.price - b.price))} less`, `أقل بـ ${money(Math.abs(a.price - b.price))}`) });

  const verdict = (self: Product, other: Product) => {
    const why = reasons(self, other);
    const end = (text: string) => /\.\u200f?$/.test(text) ? text : `${text}.`;
    const wants = list(why.map((reason) => reasonText(reason, self)));
    return why.length ? end(t(`Pick ${localize(self.name)} if you want ${wants}`, `اختر ${localize(self.name)} إذا كنت تريد ${wants}`)) : null;
  };
  const verdicts = [verdict(a, b), verdict(b, a)].filter(Boolean) as string[];

  const tone = (product: Product) => product === a ? "a" : "b";
  const servedIn = (facts: DrinkFacts) => facts.temperature ? localize(temperatureNames[facts.temperature]) : "";

  return <Motion.Provider value={{ ready, reduced }}>
    {controls}

    <Motion.Provider value={{ ready: current, reduced }}>
    <section className="cmp-duel" data-theme="dark" aria-label={t("Side by side", "جنباً إلى جنب")}>
      {[liveA, liveB].map((facts, index) => <div key={facts.product.id} className={`cmp-duel-drink ${index ? "b" : "a"}`}>
        <Cup facts={facts} />
        <h2>{localize(facts.product.name)}</h2>
        <p>{[servedIn(facts), facts.volumeMl ? t(`about ${num(facts.volumeMl)} mL`, `حوالي ${num(facts.volumeMl)} مل`) : ""].filter(Boolean).join(" · ")}</p>
      </div>)}
      <MatchRing value={similarity(left, right).overall} />
      <p className="cmp-duel-note">{t("Illustrative layers and estimated cup sizes from the menu data.", "طبقات توضيحية وأحجام تقريبية من بيانات القائمة.")}</p>
    </section>
    </Motion.Provider>

    <Analysis a={liveA} b={liveB} step={step} values={values}
      onSkip={() => finish(left, right)} onReplay={() => { setShown(null); run(left, right, 180); }} />

    <div className="cmp-results" data-busy={step >= 0 || undefined}>
      {badges.length > 0 && <section className="cmp-section" aria-labelledby="cmp-differences">
        <p className="eyebrow">{t("At a glance", "نظرة سريعة")}</p>
        <h2 id="cmp-differences">{t("The differences", "الفروق")}</h2>
        <ul className="cmp-badges">
          {badges.map(({ who, text }, index) => <li key={text + index} className={who ? tone(who) : "same"} style={{ "--i": index } as CSSProperties}>
            <small>{who ? localize(who.name) : t("Both", "كلاهما")}</small><b>{text}</b>
          </li>)}
        </ul>
      </section>}

      <section className="cmp-section" aria-labelledby="cmp-taste">
        <div className="cmp-section-head">
          <div><p className="eyebrow">{t("Taste profile", "خصائص المذاق")}</p>
            <h2 id="cmp-taste">{t("How they taste", "كيف يبدو مذاقهما")}</h2></div>
          <label className="cmp-toggle"><input type="checkbox" checked={differencesOnly} onChange={(event) => setDifferencesOnly(event.target.checked)} />
            <span>{t("Differences only", "الفروق فقط")}</span></label>
        </div>
        <div className="cmp-card">
          <Radar a={a} b={b} />
          <ul className="cmp-legend" aria-hidden="true">
            <li className="a">{localize(a.name)}</li><li className="b">{localize(b.name)}</li>
          </ul>
          {biggestLabels.length > 0 && <p className="cmp-highlight">
            {biggestLabels.length === 1 ? t("Biggest difference", "أكبر فرق") : t("Biggest differences", "أكبر الفروق")}
            <strong>{biggestLabels.join(t(", ", "، "))}</strong>
          </p>}
          <ul className="cmp-taste" aria-label={t("Taste estimates on a 0 to 5 scale", "تقديرات المذاق من ٠ إلى ٥")}>
            {visibleRows.map(({ key, label, a: x, b: y }) => <li key={key}>
              <Bar value={x ?? 0} max={5} tone="a" />
              <span className="cmp-taste-mid">
                <b data-high={x != null && y != null && x > y || undefined}>{x == null ? "—" : num(x)}</b>
                <small>{localize(label)}</small>
                <b data-high={x != null && y != null && y > x || undefined}>{y == null ? "—" : num(y)}</b>
              </span>
              <Bar value={y ?? 0} max={5} tone="b" />
              <span className="sr-only">{`${localize(a.name)} ${x ?? "—"}, ${localize(b.name)} ${y ?? "—"}`}</span>
            </li>)}
            {!visibleRows.length && <li className="cmp-empty">{t("No differences in the available taste scores.", "لا توجد فروق في درجات المذاق المتاحة.")}</li>}
          </ul>
          <p className="cmp-note">{t("Editorial taste estimates on a 0–5 scale, not lab measurements.", "تقديرات تحريرية للمذاق من ٠ إلى ٥، وليست قياسات مخبرية.")}</p>
        </div>
      </section>

      <section className="cmp-section" aria-labelledby="cmp-inside">
        <p className="eyebrow">{t("Reference recipe", "الوصفة المرجعية")}</p>
        <h2 id="cmp-inside">{t("What is in each cup", "ماذا في كل كوب")}</h2>
        <div className="cmp-recipes">
          {[fa, fb].map((facts) => <RecipeCard key={facts.product.id} facts={facts} tone={tone(facts.product)} />)}
        </div>
        <HowWeCalculated>
          {[fa, fb].map((facts) => <div key={facts.product.id} className="cmp-formulas">
            <b>{localize(facts.product.name)}</b>
            {facts.yield && facts.items.map((item) => <p key={item.name}>
              {t(`${name(item.name)}: ${num(item.per100, 1)} ${unit(item.unit)} per 100 ${facts.yieldUnit} × ${num(facts.yield!)} ${facts.yieldUnit} ÷ 100 = ${amount(item.serving, item.unit)}`,
                `${name(item.name)}: ${num(item.per100, 1)} ${unit(item.unit)} لكل ١٠٠ ${facts.yieldUnit === "g" ? "غ" : "مل"} × ${num(facts.yield!)} ${facts.yieldUnit === "g" ? "غ" : "مل"} ÷ ١٠٠ = ${amount(item.serving, item.unit)}`)}
            </p>)}
            {facts.espresso && facts.espressoShare != null && facts.yield && <p className="cmp-formula-result">
              {t(`Espresso share: ${amount(facts.espresso.serving, "mL")} ÷ ${amount(facts.yield, "mL")} = ${pct(facts.espressoShare)}`,
                `حصة الإسبريسو: ${amount(facts.espresso.serving, "mL")} ÷ ${amount(facts.yield, "mL")} = ${pct(facts.espressoShare)}`)}
            </p>}
            {facts.grounds && facts.water && <p className="cmp-formula-result">
              {t(`Brew ratio: ${amount(facts.water.serving, "mL")} water ÷ ${amount(facts.grounds.serving, "g")} ${facts.grounds.name} = 1:${num(facts.water.serving / facts.grounds.serving, 1)}`,
                `نسبة التحضير: ${amount(facts.water.serving, "mL")} ماء ÷ ${amount(facts.grounds.serving, "g")} ${lower(facts.grounds.name)} = ١:${num(facts.water.serving / facts.grounds.serving, 1)}`)}
            </p>}
            {!facts.yield && <p>{t("No reference recipe in the menu data yet.", "لا توجد وصفة مرجعية في بيانات القائمة بعد.")}</p>}
          </div>)}
          <p className="cmp-note">{t("Reference amounts are external recipe models, pending SMAISMA confirmation. Brew water and grounds are inputs, not what ends up in the cup.",
            "الكميات المرجعية نماذج وصفات خارجية بانتظار تأكيد سميسمة. ماء التحضير والبن مكونات للتحضير وليست ما يبقى في الكوب.")}</p>
        </HowWeCalculated>
      </section>

      <section className="cmp-section" aria-labelledby="cmp-nutrition">
        <p className="eyebrow">{t("Per serving", "لكل حصة")}</p>
        <h2 id="cmp-nutrition">{t("Caffeine, sugar and calories", "الكافيين والسكر والسعرات")}</h2>
        <div className="cmp-card cmp-facts">
          <div className="cmp-facts-head" aria-hidden="true"><span /><b className="a">{localize(a.name)}</b><b className="b">{localize(b.name)}</b></div>
          <FactRow label={t("Caffeine", "الكافيين")} values={[fa, fb].map((facts) => facts.caffeine === "yes" ? t("Yes", "نعم") : facts.caffeine === "no" ? t("No", "لا") : t("Unknown", "غير معروف"))} names={[a, b]} />
          {(fa.shots != null || fb.shots != null) && <FactRow label={t("Espresso shots", "جرعات الإسبريسو")} values={[fa, fb].map((facts) => facts.shots == null ? "—" : num(facts.shots))} names={[a, b]} />}
          {(fa.grounds || fb.grounds) && <FactRow label={t("Dry coffee or tea", "البن أو الشاي الجاف")} values={[fa, fb].map((facts) => facts.grounds ? amount(facts.grounds.serving, "g") : "—")} names={[a, b]} />}
          <FactRow label={t("Caffeine in mg", "الكافيين بالملغ")} values={[t("Not listed", "غير مدرج"), t("Not listed", "غير مدرج")]} names={[a, b]} muted />
          <FactRow label={t("Sweetener in recipe", "المُحلّي في الوصفة")} names={[a, b]}
            values={[fa, fb].map((facts) => facts.sweeteners.length ? facts.sweeteners.map(({ serving, unit, name: item }) => `${amount(serving, unit)} ${lower(item)}`).join(t(" + ", " + ")) : facts.basis ? t("None listed", "لا يوجد") : "—")} />
          <FactRow label={t("Sugar in grams", "السكر بالغرام")} values={[t("Not published", "غير منشور"), t("Not published", "غير منشور")]} names={[a, b]} muted />
          <FactRow label={t("Calories", "السعرات الحرارية")} values={[t("Not published", "غير منشورة"), t("Not published", "غير منشورة")]} names={[a, b]} muted />
          <p className="cmp-note">{t("SMAISMA has not published nutrition values, so we show what the recipe data holds and do not estimate calories, sugar grams or caffeine milligrams. Caffeine is from a typical recipe, not verified.",
            "لم تنشر سميسمة قيماً غذائية، لذا نعرض ما في بيانات الوصفة ولا نقدّر السعرات أو غرامات السكر أو ملغرامات الكافيين. معلومة الكافيين من وصفة نموذجية وغير مؤكدة.")}</p>
        </div>
      </section>

      <section className="cmp-section" aria-labelledby="cmp-match">
        <p className="eyebrow">{t("Similarity", "التشابه")}</p>
        <h2 id="cmp-match">{t("How alike are they", "ما مدى تشابههما")}</h2>
        <div className="cmp-card cmp-match">
          <p className="cmp-match-total"><Count value={match.overall} format={(v) => pct(v, 0)} /><small>{t("overall match", "تطابق إجمالي")}</small></p>
          {match.taste != null && <div className="cmp-match-row">
            <span>{t(`Taste (${pct(TASTE_WEIGHT, 0)} of the score)`, `المذاق (${pct(TASTE_WEIGHT, 0)} من النتيجة)`)}</span>
            <b><Count value={match.taste} format={(v) => pct(v)} /></b>
            <Bar value={match.taste} />
          </div>}
          <div className="cmp-match-row">
            <span>{t(`Ingredients (${pct(INGREDIENT_WEIGHT, 0)} of the score)`, `المكونات (${pct(INGREDIENT_WEIGHT, 0)} من النتيجة)`)}</span>
            <b><Count value={match.ingredients} format={(v) => pct(v)} /></b>
            <Bar value={match.ingredients} />
          </div>
          <HowWeCalculated>
            {match.taste != null && <p>{t("Taste:", "المذاق:")} <span className="cmp-math" dir="ltr">{math(`${match.scored.map(({ a: x, b: y }) => `|${num(x!)} − ${num(y!)}|`).join(" + ")} = ${num(match.gapSum)}`)}</span>
              <span className="cmp-math" dir="ltr">{math(`${num(1)} − ${num(match.gapSum)} ÷ ${num(match.maxGap)} = ${pct(match.taste)}`)}</span></p>}
            <p>{t(`Ingredients: ${num(match.shared.length)} shared ÷ ${num(match.union.length)} in total = ${pct(match.ingredients)}`,
              `المكونات: ${num(match.shared.length)} مشتركة ÷ ${num(match.union.length)} إجمالاً = ${pct(match.ingredients)}`)}
              {match.shared.length > 0 && <><br /><small>{t("Shared: ", "المشتركة: ")}{match.shared.map((item) => lower(item)).join(t(", ", "، "))}</small></>}</p>
            {match.taste != null && <p className="cmp-formula-result"><span className="cmp-math" dir="ltr">{math(`${num(TASTE_WEIGHT, 1)} × ${pct(match.taste)} + ${num(INGREDIENT_WEIGHT, 1)} × ${pct(match.ingredients)} = ${pct(match.overall)}`)}</span></p>}
            <p className="cmp-note">{t("The 70/30 weighting is our choice to keep taste in front. Each taste note can differ by up to 5 points.",
              "اخترنا توزيع ٧٠/٣٠ ليبقى المذاق في المقدمة. يمكن أن تختلف كل صفة مذاق بما يصل إلى ٥ نقاط.")}</p>
          </HowWeCalculated>
        </div>
      </section>

      {verdicts.length > 0 && <section className="cmp-section" aria-labelledby="cmp-verdict">
        <div className="cmp-verdict">
          <p className="eyebrow" id="cmp-verdict">{t("Our verdict", "خلاصتنا")}</p>
          {verdicts.map((line) => <p key={line} className="cmp-verdict-line">{line}</p>)}
          <p className="cmp-note">{t("Based on the taste estimates, illustrative layers and menu prices above.", "مبنية على تقديرات المذاق والطبقات التوضيحية وأسعار القائمة أعلاه.")}</p>
          <div className="cmp-verdict-links">
            {[a, b].map((product) => <Link key={product.id} className="text-link" href={`/product/${product.id}`}>
              {t(`See ${localize(product.name)}`, `عرض ${localize(product.name)}`)} <Arrow /></Link>)}
          </div>
        </div>
      </section>}

      <details className="details comparison-reference">
        <summary>{t("Drink-specific details", "تفاصيل كل مشروب")}</summary>
        <p>{t("Reference values may vary by recipe.", "قد تختلف القيم المرجعية حسب الوصفة.")}</p>
        <div className="comparison-grid">
          {[a, b].map((product) => <DrinkAttributes key={product.id} product={product} />)}
        </div>
      </details>
    </div>
    <span className="sr-only" aria-live="polite">{step < 0 && current ? t("Comparison updated.", "تم تحديث المقارنة.") : ""}</span>
  </Motion.Provider>;
}

function FactRow({ label, values, names, muted }: { label: string; values: string[]; names: Product[]; muted?: boolean }) {
  const { localize } = useFormat();
  return <div className={`cmp-fact${muted ? " muted" : ""}`}>
    <span>{label}</span>
    {values.map((value, index) => <b key={index} className={index ? "b" : "a"}>
      <span className="sr-only">{localize(names[index].name)}: </span>{value}</b>)}
  </div>;
}

function RecipeCard({ facts, tone }: { facts: DrinkFacts; tone: "a" | "b" }) {
  const { t, localize, num, pct, amount, name } = useFormat();
  const liquid = facts.items.filter(({ unit }) => unit === "mL").reduce((sum, { serving }) => sum + serving, 0);
  return <article className={`cmp-card cmp-recipe ${tone}`}>
    <h3>{localize(facts.product.name)}</h3>
    {facts.espressoShare != null
      ? <p className="cmp-big"><Count value={facts.espressoShare} format={(v) => pct(v)} /><small>{t("of the drink is espresso", "من المشروب إسبريسو")}</small></p>
      : facts.grounds && facts.water
        ? <p className="cmp-big"><span>{num(1)}:<Count value={facts.water.serving / facts.grounds.serving} format={(v) => num(v, 1)} /></span>
          <small>{/tea/.test(facts.grounds.name) ? t("tea to water", "شاي إلى ماء") : t("coffee to water", "قهوة إلى ماء")}</small></p>
        : <p className="cmp-big"><span>—</span><small>{t("no espresso", "بلا إسبريسو")}</small></p>}
    {facts.items.length > 0 ? <ul>
      {facts.items.map((item) => <li key={item.name}>
        <span>{name(item.name)}</span>
        <b><Count value={item.serving} format={(v) => amount(v, item.unit)} /></b>
        {item.unit === "mL" && liquid > 0 && <Bar value={item.serving} max={liquid} tone={tone} />}
      </li>)}
      {facts.unmeasured.map((item) => <li key={item} className="muted"><span>{name(item)}</span><b>{t("For serving", "للتقديم")}</b></li>)}
    </ul> : <p className="cmp-note">{t("No reference recipe in the menu data yet.", "لا توجد وصفة مرجعية في بيانات القائمة بعد.")}</p>}
    {facts.yield && <p className="cmp-note">{facts.basis === "brewed_drink"
      ? t(`Inputs to brew about ${num(facts.yield)} ${facts.yieldUnit}`, `مكونات لتحضير نحو ${num(facts.yield)} ${facts.yieldUnit === "g" ? "غ" : "مل"}`)
      : t(`Reference recipe makes ${num(facts.yield)} ${facts.yieldUnit}, before ice`, `الوصفة المرجعية تنتج ${num(facts.yield)} ${facts.yieldUnit === "g" ? "غ" : "مل"} قبل الثلج`)}</p>}
  </article>;
}

function DrinkAttributes({ product }: { product: Product }) {
  const { t, localize } = useLocale();
  const { properties, customerConfirmed } = product.source;
  const attributes = [
    [t("Espresso shots", "جرعات الإسبريسو"), properties.espressoShots],
    [t("Coffee intensity", "قوة القهوة"), properties.coffeeIntensity == null ? null : `${properties.coffeeIntensity}/5`],
    [t("Matcha intensity", "قوة الماتشا"), properties.matchaIntensity == null ? null : `${properties.matchaIntensity}/5`],
    [t("Tea intensity", "قوة الشاي"), properties.teaIntensity == null ? null : `${properties.teaIntensity}/5`],
    [t("Chocolate intensity", "قوة الشوكولاتة"), properties.chocolateIntensity == null ? null : `${properties.chocolateIntensity}/5`],
    [t("Carbonation", "درجة الفوران"), properties.carbonation == null ? null : `${properties.carbonation}/5`],
    [t("Mint freshness", "انتعاش النعناع"), properties.mintFreshness == null ? null : `${properties.mintFreshness}/5`],
    [t("Thickness", "السماكة"), properties.thickness == null ? null : `${properties.thickness}/5`],
    [t("Fruit flavor", "نكهة الفاكهة"), properties.fruitFlavour ? localize(ingredientName(properties.fruitFlavour)) : null],
  ].filter(([, value]) => value != null);
  const temperatures = customerConfirmed?.temperatures;
  if (!attributes.length && !temperatures?.length) return null;
  return <section>
    <h2>{localize(product.name)}</h2>
    {temperatures?.length ? <p>{temperatures.map((value) => localize(temperatureNames[value])).join(t(" or ", " أو "))}</p> : null}
    {attributes.length > 0 && <dl className="comparison-specific">{attributes.map(([name, value]) => <div key={name}>
      <dt>{name}</dt><dd>{value}</dd>
    </div>)}</dl>}
  </section>;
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
