"use client";

import Link from "next/link";
import "./compare.css";
import { ArrowLeftRight, ChevronDown, Coffee, RotateCcw } from "lucide-react";
import { Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { comparable, type Product } from "../lib/catalogue";
import { drinkFacts, isCoffeeDrink, reasons, similarity, tasteRows, type DrinkFacts, type Reason } from "../lib/compare";
import { ingredientName } from "../lib/menu-copy";
import { CompareDialog, CounterCard, DrinkPrice, DrinkSearch, menuPrice, servings } from "./compare-dialogs";
import { useSavedMenu } from "./saved-menu";
import type { TasteAttribute, Translation } from "../lib/menu-schema";
import { Arrow, MenuPhoto, useLocale } from "./ui";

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

/* ---------- animated vessels ---------- */

const SLOTS = 3;

function Cup({ facts, pourMs, ready }: { facts: DrinkFacts; pourMs: number; ready: boolean }) {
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

function Bar({ value, max = 5, tone }: { value: number; max?: number; tone: "a" | "b" }) {
  return <span className={`cmp-meter ${tone}`} aria-hidden="true">
    <i style={{ transform: `scaleX(${Math.min(1, value / max)})` }} />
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
  const [priority, setPriority] = useState<string>();
  const [primed, setPrimed] = useState(true);
  const replayFrame = useRef(0);
  const replay = () => {
    cancelAnimationFrame(replayFrame.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPrimed(true);
      return;
    }
    setPrimed(false);
    replayFrame.current = requestAnimationFrame(() => {
      replayFrame.current = requestAnimationFrame(() => setPrimed(true));
    });
  };
  useEffect(() => () => cancelAnimationFrame(replayFrame.current), []);

  const wants = (self?: Product, other?: Product) => self && other
    ? list(reasons(self, other).filter(reason => reason.kind !== "cheaper").slice(0, 2).map((reason) => reasonText(reason, self))) : "";
  const forA = wants(left, right);
  const forB = wants(right, left);

  const availablePresets = presetPairs.flatMap(([aId, bId]) => {
    const first = comparable.find(({ id }) => id === aId);
    const second = comparable.find(({ id }) => id === bId);
    return first && second ? [{ first, second }] : [];
  });

  const saved = useSavedMenu();
  const [picker, setPicker] = useState<"left" | "right">();
  const [choice, setChoice] = useState<Product>();
  const [differences, setDifferences] = useState(false);
  function changeDrink(side: "left" | "right", product: Product) {
    if (product !== (side === "left" ? left : right)) setPriority(undefined);
    onPick(side, product.id);
    setPicker(undefined);
  }
  const controls = <div className="compare-selection">
    <div className="compare-title">
      <h1>{t("Compare drinks", "قارن المشروبات")}</h1>
      <button type="button" className="cmp-swap" disabled={!left || !right} onClick={onSwap}>
        <ArrowLeftRight size={17} aria-hidden="true" />{t("Swap", "تبديل")}
      </button>
    </div>
    <div className="drink-pair">
      {([left, right] as const).map((drink, index) => {
        const side = index === 0 ? "left" : "right";
        const label = drink ? localize(drink.name) : t("Choose a drink", "اختر مشروباً");
        return <section key={side} className="pair-side">
          <button type="button" className="pair-photo" aria-haspopup="dialog" onClick={() => setPicker(side)}
            aria-label={drink ? t(`Change ${label}`, `تغيير ${label}`) : label}>
            {drink?.image ? <MenuPhoto key={drink.id} name={drink.image} sizes="(min-width: 960px) 300px, 46vw" eager />
              : <Coffee aria-hidden="true" size={36} />}
            <span>{t("Change", "تغيير")} <ChevronDown size={15} aria-hidden="true" /></span>
          </button>
          <h2>{drink ? <Link href={`/product/${drink.id}`}>{label}</Link> : label}</h2>
          {drink && <>
            <div className="pair-meta"><DrinkPrice product={drink} />
              <small>{servings(drink).map(localize).join(" · ")}</small>
            </div>
            <p>{index === 0 ? forA : forB}</p>
            <button className="pair-choose" type="button" aria-haspopup="dialog" onClick={() => setChoice(drink)}
              aria-label={t(`Choose ${label}`, `اختر ${label}`)}>
              {t("Choose", "اختيار")} <Arrow />
            </button>
          </>}
        </section>;
      })}
    </div>
    {availablePresets.length > 0 && <details className="cmp-presets">
      <summary>{t("Try another pair", "جرّب مقارنة أخرى")}<ChevronDown size={18} aria-hidden="true" /></summary>
      {availablePresets.map(({ first, second }) => <button key={first.id + second.id} type="button"
        aria-pressed={(first === left && second === right) || (first === right && second === left)}
        onClick={event => {
          setPriority(undefined);
          onSelectPair(first.id, second.id);
          const details = event.currentTarget.closest("details");
          if (details) { details.open = false; details.querySelector("summary")?.focus(); }
        }}>
        {localize(first.name)} <span aria-hidden="true"> / </span> {localize(second.name)}
      </button>)}
    </details>}
  </div>;

  const dialogs = <>
    {picker && <CompareDialog title={t("Choose a drink", "اختر مشروباً")} dismiss={() => setPicker(undefined)}>
      <DrinkSearch current={picker === "left" ? left : right} other={picker === "left" ? right : left}
        saved={saved} pick={drink => changeDrink(picker, drink)} />
    </CompareDialog>}
    {choice && <CompareDialog title={t("At the counter", "عند الكاونتر")} dismiss={() => setChoice(undefined)}>
      <CounterCard product={choice} saved={saved} />
    </CompareDialog>}
  </>;

  if (!left || !right) return <>
    {controls}{dialogs}
    <p className="empty" role="status">{t("Two different drinks are needed to compare.", "اختر مشروبين مختلفين للمقارنة.")}</p>
  </>;

  const fa = drinkFacts(left);
  const fb = drinkFacts(right);
  const match = similarity(left, right);
  const rows = tasteRows(left, right);
  const relevantRows = rows.filter(({ a, b }) => (a ?? 0) > 0 || (b ?? 0) > 0);
  const distinctRows = rows.filter(row => row.gap > 0);
  const visibleRows = differences && distinctRows.length ? distinctRows : relevantRows.length ? relevantRows : rows;
  const { scored } = match;
  const biggest = scored.reduce((max, row) => row.gap > max.gap ? row : max, scored[0]);

  const preferences = ([
    { key: "sweetness", label: t("Sweeter", "أكثر حلاوة"), lower: false },
    { key: "sweetness", label: t("Less sweet", "أقل حلاوة"), lower: true },
    { key: "intensity", label: t("Bolder", "أقوى نكهة"), lower: false },
    { key: "creaminess", label: t("Creamier", "أكثر كريمية"), lower: false },
    { key: "bitterness", label: t("Less bitter", "أقل مرارة"), lower: true },
    { key: "fruitiness", label: t("Fruitier", "أكثر فاكهية"), lower: false },
    { key: "tartness", label: t("Tangier", "أكثر حموضة"), lower: false },
  ] as const).filter(pref => distinctRows.some(row => row.key === pref.key));
  const preference = preferences.find(item => `${item.key}-${item.lower}` === priority);
  const score = preference ? scored.find(row => row.key === preference.key) : biggest;
  const winner = score && score.a != null && score.b != null && score.gap > 0
    ? ((score.a < score.b) === (preference?.lower ?? false) ? left : right)
    : null;
  const aPrice = menuPrice(left);
  const bPrice = menuPrice(right);
  const priceDifference = (() => {
    if (aPrice.price == null || bPrice.price == null) return "";
    const variable = aPrice.variable || bPrice.variable;
    if (aPrice.price === bPrice.price) return variable
      ? t("Same starting price", "نفس السعر المبدئي") : t("Same price", "نفس السعر");
    const cheaper = localize((aPrice.price < bPrice.price ? left : right).name);
    const gap = money(Math.abs(aPrice.price - bPrice.price));
    return variable ? t(`${cheaper} starts ${gap} lower`, `السعر المبدئي لـ${cheaper} أقل بـ ${gap}`)
      : t(`${cheaper} costs ${gap} less`, `${cheaper} أقل بـ ${gap}`);
  })();

  const servedIn = (facts: DrinkFacts) => servings(facts.product).map(localize).join(" / ");
  const servingText = (facts: DrinkFacts) => [
    servedIn(facts),
    facts.volumeMl && servings(facts.product).length === 1 ? t(`~${num(facts.volumeMl)} mL`, `~${num(facts.volumeMl)} مل`) : "",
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
  const ingredientItems = (facts: DrinkFacts) => [...new Set([...facts.product.source.ingredients, ...facts.items.map(item => item.name), ...facts.unmeasured])];

  const matrixRows: { label: string; a: ReactNode; b: ReactNode }[] = [
    { label: t("Serving", "التقديم"), a: servingText(fa), b: servingText(fb) },
    ...(ratioText(fa) !== "—" || ratioText(fb) !== "—"
      ? [{ label: t("Coffee strength", "تركيز القهوة"), a: ratioText(fa), b: ratioText(fb) }] : []),
    ...(caffeineText(fa) !== "—" || caffeineText(fb) !== "—"
      ? [{ label: t("Caffeine", "الكافيين"), a: caffeineText(fa), b: caffeineText(fb) }] : []),
    ...(fa.sweeteners.length > 0 || fb.sweeteners.length > 0
      ? [{ label: t("Sweetener", "المُحلّي"), a: sweetenerText(fa), b: sweetenerText(fb) }] : []),
  ];

  return <>
    {controls}
    {dialogs}
    <div className="cmp-results">
      <section className="compare-choice" data-theme="dark" aria-labelledby="choice-title">
        <h2 id="choice-title">{preferences.length ? t("What’s your taste?", "ما الذي تفضّله؟") : t("At a glance", "نظرة سريعة")}</h2>
        {preferences.length > 0 && <div className="taste-priorities">
          {preferences.map(({ key, label, lower }) => {
            const id = `${key}-${lower}`;
            return <button type="button" key={id} aria-pressed={priority === id}
              onClick={() => setPriority(priority === id ? undefined : id)}>{label}</button>;
          })}
        </div>}
        <div role="status" className="choice-result">
          {winner && score ? <>
            <strong>{localize(winner.name)}</strong>
            <p>{preference ? t(`Choose this for ${localize((preference.lower ? lessPhrase : morePhrase)[score.key])}.`,
              `اختره إذا كنت تفضّل ${localize((preference.lower ? lessPhrase : morePhrase)[score.key])}.`) :
              t(`The biggest difference is ${localize(score.label).toLowerCase()}.`,
                `أبرز فرق هو ${localize(score.label)}.`)}</p>
            <p className="score-explanation">
              {localize(score.label)} · {num((winner === left ? score.a : score.b) ?? 0, 1)}/5
              {t(" vs ", " مقابل ")}{num((winner === left ? score.b : score.a) ?? 0, 1)}/5
              {t(" for ", " لـ")}{localize((winner === left ? right : left).name)}
            </p>
            <button type="button" className="text-link" aria-haspopup="dialog" onClick={() => setChoice(winner)}>
              {t("Show the barista", "اعرضه للباريستا")} <Arrow />
            </button>
          </> : <p>{scored.length ? t("The shared taste scores are equal.", "درجات المذاق المشتركة متساوية.") : t("Taste scores aren’t available for both drinks.", "درجات المذاق غير متوفرة لكلا المشروبين.")}</p>}
        </div>
        {priceDifference && <p className="price-difference">{priceDifference}</p>}
      </section>
        <section className="cmp-card cmp-taste-card" aria-labelledby="cmp-taste">
          <div className="cmp-card-head">
            <h2 id="cmp-taste">{t("Taste profile", "مقارنة المذاق")} <small>{t("Out of 5", "من ٥")}</small></h2>
            {distinctRows.length > 0 && <label className="different-only"><input type="checkbox" checked={differences}
              onChange={event => setDifferences(event.target.checked)} />{t("Differences only", "الفروق فقط")}</label>}
          </div>
          <ul className="cmp-legend" aria-hidden="true">
            <li className="a">{localize(left.name)}</li>
            <li className="b">{localize(right.name)}</li>
          </ul>
          <ul className="cmp-taste" aria-label={t("Taste estimates on a 0 to 5 scale", "تقديرات المذاق من ٠ إلى ٥")}>
            {visibleRows.map(({ key, label, a: x, b: y }) => <li key={key} data-highlight={score?.key === key && score.gap > 0 || undefined}>
              <div className="cmp-taste-rowhead">
                <b className="cmp-score a" data-high={x != null && y != null && x > y || undefined}>{x == null ? "—" : num(x, 1)}</b>
                <span className="cmp-taste-label">{localize(label)}</span>
                <b className="cmp-score b" data-high={x != null && y != null && y > x || undefined}>{y == null ? "—" : num(y, 1)}</b>
              </div>
              <div className="cmp-taste-bars">
                <Bar value={x ?? 0} max={5} tone="a" />
                <Bar value={y ?? 0} max={5} tone="b" />
              </div>
              <span className="sr-only">{`${localize(left.name)} ${x ?? "—"}, ${localize(right.name)} ${y ?? "—"}`}</span>
            </li>)}
          </ul>
        </section>

        {(scored.length > 0 || match.union.length > 0) && <p className="similarity-note">
          {t("Estimated similarity", "التشابه التقديري")} <b>{pct(match.overall)}</b>
        </p>}
        <details className="cmp-details" onToggle={(event) => { if (event.currentTarget.open) replay(); }}>
          <summary><h2>{t("Inside the cup", "داخل الكوب")}</h2><ChevronDown size={20} aria-hidden="true" /></summary>
          <div className="cmp-duel" data-theme="dark" aria-label={t("Illustrative cup layers", "طبقات الكوب التوضيحية")}>
            <div className="cmp-duel-stage">
              {[fa, fb].map((facts, index) => <div key={index} className={`cmp-duel-drink ${index ? "b" : "a"}`}>
                <Cup key={facts.product.id} facts={facts} pourMs={860} ready={primed} />
                <h3>{localize(facts.product.name)}</h3>
              </div>)}
            </div>
            <button type="button" className="cmp-replay" onClick={replay}>
              <RotateCcw size={15} aria-hidden="true" />{t("Replay pour", "إعادة عرض الصب")}
            </button>
          </div>
          <section className="cmp-matrix-card" aria-label={t("Ingredients and serving", "المكونات والتقديم")}>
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
        </details>
      <p className="cmp-footnote">
        {t("Similarity combines taste and ingredients. Taste scores and cup illustrations are estimates.", "يجمع التشابه بين المذاق والمكونات. درجات المذاق ورسوم الأكواب تقديرية.")}
      </p>
    </div>

    <span className="sr-only" aria-live="polite">
      {t(`Comparing ${localize(left.name)} and ${localize(right.name)}`, `مقارنة ${localize(left.name)} مع ${localize(right.name)}`)}
    </span>
  </>;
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
    <Suspense fallback={<div className="compare-title"><h1>{t("Compare drinks", "قارن المشروبات")}</h1></div>}>
      <CompareSelection initialLeft={first} initialRight={second} />
    </Suspense>
  </section>;
}
