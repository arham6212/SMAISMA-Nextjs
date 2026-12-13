"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { findProduct, products } from "../lib/catalogue";
import { journey, quiz, roastStages, type JourneyIcon } from "../lib/coffee-lab-content";
import type { Translation } from "../lib/menu-schema";
import { Arrow, Photo, useLocale } from "./ui";

/* ---------- 1. Bean to cup ---------- */

function JourneyArt({ icon }: { icon: JourneyIcon }) {
  const common = { viewBox: "0 0 120 90", className: "lab-journey-art", "aria-hidden": true } as const;
  if (icon === "cherry") return <svg {...common}>
    <path d="M60 14c10-8 26-8 34-2-10 2-22 6-34 2Z" fill="#6f9a52" />
    <path d="M60 14c-2 10-10 18-18 24M60 14c4 10 12 18 22 22" stroke="#7a5a3a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    <circle cx="42" cy="54" r="19" fill="#b8323b" /><circle cx="78" cy="54" r="19" fill="#c8434a" />
    <ellipse cx="36" cy="47" rx="5" ry="3" fill="#fff" opacity=".35" /><ellipse cx="72" cy="47" rx="5" ry="3" fill="#fff" opacity=".35" />
  </svg>;
  if (icon === "process") return <svg {...common}>
    <circle cx="92" cy="22" r="11" fill="#e9b949" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <line key={a} x1={Math.round(92 + Math.cos(a * Math.PI / 180) * 15)} y1={Math.round(22 + Math.sin(a * Math.PI / 180) * 15)}
      x2={Math.round(92 + Math.cos(a * Math.PI / 180) * 20)} y2={Math.round(22 + Math.sin(a * Math.PI / 180) * 20)} stroke="#e9b949" strokeWidth="2.5" strokeLinecap="round" />)}
    <path d="M10 70h100l-8 10H18Z" fill="#8a6a4a" />
    {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={20 + i * 10} cy={64 - (i % 2) * 3} rx="5" ry="4" fill={i % 3 ? "#9b3a33" : "#c9a86a"} />)}
  </svg>;
  if (icon === "roast") return <svg {...common}>
    <rect x="22" y="22" width="76" height="42" rx="21" fill="#4a3426" /><rect x="30" y="30" width="60" height="26" rx="13" fill="#2d1f16" />
    {[38, 50, 62, 74].map((x, i) => <ellipse key={x} cx={x + 4} cy={43 + (i % 2 ? 3 : -3)} rx="5" ry="3.6" fill={["#c8a06a", "#9a5f35", "#6b3d24", "#3a2116"][i]} />)}
    {[40, 60, 80].map((x) => <path key={x} d={`M${x} 82c-6-6 4-8-2-14 8 4 8 10 2 14Z`} fill="#e07a2f" />)}
  </svg>;
  if (icon === "grind") return <svg {...common}>
    <path d="M42 12h36l-6 18H48Z" fill="#c9a37a" /><rect x="40" y="30" width="40" height="34" rx="6" fill="#5a3a26" />
    <path d="M80 40h12v6H80" fill="#5a3a26" /><circle cx="96" cy="43" r="5" fill="#bd7945" />
    {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={44 + (i * 7) % 34} cy={70 + Math.floor(i / 5) * 5} r={1.6 + (i % 3) * .5} fill="#6b3d24" />)}
  </svg>;
  return <svg {...common}>
    <path d="M34 14h52L66 46H54Z" fill="#e5c6a3" stroke="#bd7945" strokeWidth="2" strokeLinejoin="round" />
    <path d="M60 50v8" stroke="#6b3d24" strokeWidth="3" strokeLinecap="round" className="lab-drip" />
    <path d="M38 62h44v14a10 10 0 0 1-10 10H48a10 10 0 0 1-10-10Z" fill="#f6ede2" stroke="#bd7945" strokeWidth="2" />
    <path d="M41 66h38v8a8 8 0 0 1-8 8H49a8 8 0 0 1-8-8Z" fill="#6b3d24" />
  </svg>;
}

/** One short line per step: the first sentence of the fact. */
const firstSentence = (text: string) => text.match(/^.*?[.!؟?](?=\s|$)/)?.[0] ?? text;

function BeanToCup() {
  const { t, localize, language } = useLocale();
  const number = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en");
  return <div className="lab-journey" data-theme="dark">
    <ol aria-label={t("From cherry to cup, in five steps", "من الثمرة إلى الفنجان في خمس خطوات")}>
      {journey.map(({ icon, title, fact }, index) => <li key={icon}>
        <JourneyArt icon={icon} />
        <span className="lab-journey-step" aria-hidden="true">{number.format(index + 1)}</span>
        <h3>{localize(title)}</h3>
        <p>{firstSentence(localize(fact))}</p>
      </li>)}
    </ol>
    <p className="lab-swipe" aria-hidden="true">{t("Swipe to follow the bean", "اسحب لتتبّع رحلة الحبة")} <Arrow /></p>
  </div>;
}

/* ---------- 2. Roast slider ---------- */

const roastColors = ["#c9a26c", "#9a5f35", "#5c3521", "#2a1810"];
function hexMix(a: string, b: string, amount: number) {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * amount).toString(16).padStart(2, "0")).join("")}`;
}
function roastColor(value: number) {
  const position = value / 100 * (roastColors.length - 1);
  const index = Math.min(Math.floor(position), roastColors.length - 2);
  return hexMix(roastColors[index], roastColors[index + 1], position - index);
}

function RoastSlider() {
  const { t, localize } = useLocale();
  const [roast, setRoast] = useState(50);
  const stage = roastStages[roast < 34 ? 0 : roast < 67 ? 1 : 2];
  const color = roastColor(roast);

  return <div className="lab-card lab-roast">
    <div className="lab-roast-stage">
      <svg viewBox="0 0 120 150" className="lab-bean" aria-hidden="true" style={{ "--bean": color } as CSSProperties}>
        <ellipse cx="60" cy="75" rx="46" ry="64" fill="var(--bean)" />
        <path d="M60 14c-14 24 14 44 0 61s14 39 0 61" stroke={hexMix(color, "#000000", .45)} strokeWidth="6" fill="none" strokeLinecap="round" />
        <ellipse cx="40" cy="48" rx="10" ry="20" fill="#fff" opacity={.1 + Math.max(0, roast - 66) / 100} />
      </svg>
      <div aria-live="polite" aria-atomic="true">
        <p className="eyebrow">{localize(stage.name)}</p>
        <p className="lab-roast-notes">{localize(stage.notes)}</p>
      </div>
    </div>
    <label className="lab-range">
      <span className="sr-only">{t("Roast level, light to dark", "درجة التحميص من الخفيف إلى الداكن")}</span>
      <input type="range" min={0} max={100} value={roast} onChange={(event) => setRoast(Number(event.target.value))}
        aria-valuetext={localize(stage.name)} />
    </label>
    <div className="story-roast-labels" aria-hidden="true"><span>{t("Light", "خفيف")}</span><span>{t("Medium", "متوسط")}</span><span>{t("Dark", "داكن")}</span></div>
  </div>;
}

/* ---------- 3. Build your drink ---------- */

type Part = "espresso" | "water" | "milk" | "foam";
type Sweet = "none" | "condensed" | "chocolate" | "white" | "pistachio" | "biscoff";
const CAPACITY = 8;
const parts: { id: Part; name: Translation; color: string }[] = [
  { id: "espresso", name: ["Espresso", "إسبريسو"], color: "#6b3d24" },
  { id: "water", name: ["Hot water", "ماء ساخن"], color: "#b9d6de" },
  { id: "milk", name: ["Steamed milk", "حليب مبخّر"], color: "#e2c4a2" },
  { id: "foam", name: ["Milk foam", "رغوة الحليب"], color: "#fbf3e8" },
];
const sweets: { id: Sweet; name: Translation; color: string; ingredient?: string }[] = [
  { id: "none", name: ["No sweetener", "بدون إضافة"], color: "transparent" },
  { id: "condensed", name: ["Condensed milk", "حليب مكثّف"], color: "#efd9a8", ingredient: "sweetened condensed milk" },
  { id: "chocolate", name: ["Chocolate", "شوكولاتة"], color: "#4a2a1a", ingredient: "chocolate sauce" },
  { id: "white", name: ["White chocolate", "شوكولاتة بيضاء"], color: "#f3e6cc", ingredient: "white chocolate sauce" },
  { id: "pistachio", name: ["Pistachio", "فستق"], color: "#a2a970", ingredient: "pistachio sauce" },
  { id: "biscoff", name: ["Biscoff", "بسكوف"], color: "#b9783f", ingredient: "Biscoff spread" },
];
const layerPart: Record<string, Part> = { espresso: "espresso", water: "water", milk: "milk", "milk foam": "foam" };
type Counts = Record<Part, number>;

const recipes = products.flatMap((product) => {
  const layers = product.source.variants[0]?.ingredientLayers ?? [];
  if (!product.category.endsWith("-coffee") || !layers.some(({ ingredient }) => ingredient === "espresso")) return [];
  const share: Counts = { espresso: 0, water: 0, milk: 0, foam: 0 };
  let sweet: Sweet = "none";
  for (const { ingredient, relativeVolume } of layers) {
    const part = layerPart[ingredient];
    const extra = sweets.find((item) => item.ingredient === ingredient);
    if (part) share[part] += relativeVolume;
    else if (extra) sweet = extra.id;
    else return [];
  }
  const total = Object.values(share).reduce((sum, value) => sum + value, 0);
  (Object.keys(share) as Part[]).forEach((key) => { share[key] /= total; });
  // Whole parts for the cup that still add up to CAPACITY (largest remainder).
  const counts = Object.fromEntries((Object.keys(share) as Part[]).map((key) => [key, Math.floor(share[key] * CAPACITY)])) as Counts;
  let left = CAPACITY - Object.values(counts).reduce((sum, value) => sum + value, 0);
  (Object.keys(share) as Part[]).sort((a, b) => (share[b] * CAPACITY % 1) - (share[a] * CAPACITY % 1))
    .forEach((key) => { if (left > 0 && share[key] > 0) { counts[key]++; left--; } });
  return [{ product, share, sweet, counts }];
});

function closest(counts: Counts, sweet: Sweet) {
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  if (!counts.espresso) return undefined;
  return recipes.map((recipe) => {
    const distance = (Object.keys(counts) as Part[]).reduce((sum, key) => sum + Math.abs(counts[key] / total - recipe.share[key]), 0) / 2
      + (recipe.sweet === sweet ? 0 : .5);
    return { ...recipe, similarity: Math.max(0, 1 - distance) };
  }).sort((a, b) => b.similarity - a.similarity)[0];
}

const presets = ["cortado", "flat-white", "cappuccino", "caffe-latte"];

function DrinkBuilder() {
  const { t, localize, language } = useLocale();
  const start = recipes.find(({ product }) => product.id === "cortado");
  const [counts, setCounts] = useState<Counts>(start?.counts ?? { espresso: 2, water: 0, milk: 0, foam: 0 });
  const [sweet, setSweet] = useState<Sweet>("none");
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const match = closest(counts, sweet);
  const number = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en");
  const sweetLayer = sweets.find(({ id }) => id === sweet);
  const change = (part: Part, by: number) => setCounts((current) => ({ ...current, [part]: Math.max(0, current[part] + by) }));

  return <div className="lab-card lab-builder">
    <p className="lab-label">{t("Start from a classic", "ابدأ بمشروب كلاسيكي")}</p>
    <div className="lab-chips">
      {presets.flatMap((id) => {
        const recipe = recipes.find(({ product }) => product.id === id);
        return recipe ? [<button key={id} type="button" aria-pressed={match?.product.id === id && match.similarity > .9}
          onClick={() => { setCounts(recipe.counts); setSweet(recipe.sweet); }}>{localize(recipe.product.name)}</button>] : [];
      })}
    </div>

    <div className="lab-builder-main">
      <div className="lab-cup" aria-hidden="true">
        <span className="lab-steam" /><span className="lab-steam" /><span className="lab-steam" />
        <div className="lab-cup-body">
          <div className="lab-cup-fill">
            {sweet !== "none" && <span style={{ blockSize: "9%", background: sweetLayer?.color }} />}
            {parts.map(({ id, color }) => <span key={id} style={{ blockSize: `${counts[id] / CAPACITY * 91}%`, background: color }} />)}
          </div>
        </div>
      </div>
      <ul className="lab-steppers">
        {parts.map(({ id, name, color }) => <li key={id}>
          <i aria-hidden="true" style={{ background: color }} />
          <span>{localize(name)}</span>
          <button type="button" onClick={() => change(id, -1)} disabled={!counts[id]} aria-label={t(`Less ${name[0].toLowerCase()}`, `تقليل ${name[1]}`)}>−</button>
          <b aria-live="polite">{number.format(counts[id])}</b>
          <button type="button" onClick={() => change(id, 1)} disabled={total >= CAPACITY} aria-label={t(`More ${name[0].toLowerCase()}`, `زيادة ${name[1]}`)}>+</button>
        </li>)}
      </ul>
    </div>

    <p className="lab-label">{t("Sweeten it", "أضف لمسة حلوة")}</p>
    <div className="lab-chips">
      {sweets.map(({ id, name }) => <button key={id} type="button" aria-pressed={sweet === id} onClick={() => setSweet(id)}>{localize(name)}</button>)}
    </div>

    <div className="lab-match" aria-live="polite" aria-atomic="true">
      {!match ? <p>{t("Add espresso to start. Every coffee on this menu begins with it.", "أضف الإسبريسو للبدء، فكل قهوة في هذه القائمة تبدأ به.")}</p> : <>
        {match.product.image && <Photo name={match.product.image} />}
        <div>
          <p className="eyebrow">{match.similarity > .85 ? t("You made", "لقد حضّرت") : t("Closest on the menu", "الأقرب في القائمة")}</p>
          <h3>{localize(match.product.name)}</h3>
          <Link href={`/product/${match.product.id}`} className="text-link">{t("View drink", "عرض المشروب")} <Arrow /></Link>
        </div>
      </>}
    </div>
  </div>;
}

/* ---------- 5. Myth or fact ---------- */

function MythOrFact() {
  const { t, localize, language } = useLocale();
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [revealed, setRevealed] = useState(false);
  const number = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en");
  const index = revealed ? answers.length - 1 : answers.length;
  const done = !revealed && answers.length === quiz.length;
  const score = answers.filter((answer, i) => answer === quiz[i].fact).length;
  const card = quiz[index];

  return <div className="lab-quiz" data-theme="dark">
    <ol className="lab-quiz-dots" aria-hidden="true">
      {quiz.map((item, i) => <li key={i} data-state={i < answers.length ? (answers[i] === item.fact ? "right" : "wrong") : i === index ? "current" : undefined} />)}
    </ol>
    {done ? <div className="lab-quiz-end" aria-live="polite">
      <p className="eyebrow">{t("Your score", "نتيجتك")}</p>
      <p className="lab-quiz-score"><bdi>{number.format(score)}</bdi> / <bdi>{number.format(quiz.length)}</bdi></p>
      <p>{score === quiz.length ? t("Perfect. You could train the baristas.", "علامة كاملة. يمكنك تدريب الباريستا.")
        : score >= 3 ? t("Nicely done. A true coffee lover.", "أحسنت. أنت محبّ حقيقي للقهوة.")
          : t("Now you know the facts. Order a coffee and try again.", "الآن تعرف الحقائق. اطلب قهوة وجرّب مرة أخرى.")}</p>
      <button type="button" className="button" onClick={() => { setAnswers([]); setRevealed(false); }}>{t("Play again", "العب مرة أخرى")}</button>
    </div> : <div aria-live="polite">
      <p className="eyebrow">{t(`Card ${number.format(index + 1)} of ${number.format(quiz.length)}`, `البطاقة ${number.format(index + 1)} من ${number.format(quiz.length)}`)}</p>
      <p className="lab-quiz-claim">{localize(card.claim)}</p>
      {!revealed ? <div className="lab-quiz-actions">
        {[false, true].map((value) => <button key={String(value)} type="button" onClick={() => { setAnswers([...answers, value]); setRevealed(true); }}>
          {value ? t("Fact", "حقيقة") : t("Myth", "خرافة")}
        </button>)}
      </div> : <div className="lab-quiz-answer">
        <p className="lab-quiz-verdict" data-right={answers[index] === card.fact}>
          {answers[index] === card.fact ? t("Correct! ", "إجابة صحيحة! ") : t("Not quite. ", "ليس تماماً. ")}
          {card.fact ? t("It is a fact.", "إنها حقيقة.") : t("It is a myth.", "إنها خرافة.")}
        </p>
        <p>{localize(card.why)}</p>
        <button type="button" className="button" onClick={() => setRevealed(false)}>
          {answers.length === quiz.length ? t("See my score", "اعرض نتيجتي") : t("Next card", "البطاقة التالية")} <Arrow />
        </button>
      </div>}
    </div>}
  </div>;
}

/* ---------- Page ---------- */

const chapters: [id: string, label: Translation][] = [
  ["bean-to-cup", ["Bean to cup", "من الحبة إلى الفنجان"]],
  ["roast", ["Roast", "التحميص"]],
  ["espresso-and-milk", ["Build a drink", "حضّر مشروبك"]],
  ["coffee-tasting", ["How to taste", "طريقة التذوّق"]],
  ["myth-or-fact", ["Myth or fact", "خرافة أم حقيقة"]],
];

function Chapter({ id, index, eyebrow, title, intro, children }: { id: string; index: number; eyebrow: string; title: string; intro?: string; children: ReactNode }) {
  const { language } = useLocale();
  const number = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en", { minimumIntegerDigits: 2 });
  return <section className="lab-chapter" id={id} aria-labelledby={`${id}-title`}>
    <p className="eyebrow">{number.format(index)} · {eyebrow}</p>
    <h2 id={`${id}-title`}>{title}</h2>
    {intro && <p className="lab-intro-text">{intro}</p>}
    {children}
  </section>;
}

export function CoffeeLabPage() {
  const { t, localize, language } = useLocale();
  const v60 = findProduct("v60");
  const number = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en");
  const tasting: [Translation, Translation][] = [
    [["Smell", "شمّ"], ["Floral, fruity or roasted?", "زهري أم فاكهي أم محمّص؟"]],
    [["Sip", "ارتشف"], ["Bright or mellow? Sweet or dry?", "منعش أم ناعم؟ حلو أم جاف؟"]],
    [["Feel", "تحسّس"], ["Light, silky or creamy?", "خفيف أم حريري أم كريمي؟"]],
  ];

  return <div className="coffee-lab-page container inner-page">
    <header className="lab-hero">
      <div className="lab-hero-beans" aria-hidden="true">
        {roastColors.map((color) => <svg key={color} viewBox="0 0 40 52"><ellipse cx="20" cy="26" rx="16" ry="23" fill={color} />
          <path d="M20 5c-5 9 5 15 0 21s5 14 0 21" stroke="rgb(0 0 0 / .35)" strokeWidth="2.4" fill="none" strokeLinecap="round" /></svg>)}
      </div>
      <p className="eyebrow">{t("Learn by playing", "تعلّم باللعب")}</p>
      <h1>{t("Coffee Lab", "مختبر القهوة")}</h1>
      <p>{t("Five quick ways to understand what is in your cup.", "خمس طرق سريعة لتفهم ما في فنجانك.")}</p>
      <nav aria-label={t("Coffee Lab topics", "مواضيع مختبر القهوة")}>
        {chapters.map(([id, label]) => <a key={id} href={`#${id}`}>{localize(label)}</a>)}
      </nav>
    </header>

    <Chapter id="bean-to-cup" index={1} eyebrow={t("The journey", "الرحلة")} title={t("From cherry to cup", "من الثمرة إلى الفنجان")}
      intro={t("Coffee starts as a fruit. Swipe through its five steps.", "تبدأ القهوة ثمرةً. اسحب لترى خطواتها الخمس.")}>
      <BeanToCup />
    </Chapter>

    <Chapter id="roast" index={2} eyebrow={t("Roast", "التحميص")} title={t("Light to dark", "من الخفيف إلى الداكن")}
      intro={t("Lighter roasts taste brighter. Darker roasts taste bolder.", "التحميص الخفيف أكثر انتعاشاً، والداكن أقوى مذاقاً.")}>
      <RoastSlider />
    </Chapter>

    <Chapter id="espresso-and-milk" index={3} eyebrow={t("Build a drink", "حضّر مشروبك")} title={t("Make it, then find it", "حضّره ثم اعثر عليه")}
      intro={t("Add espresso, milk and foam. We show the closest drink on our menu.", "أضف الإسبريسو والحليب والرغوة، ونعرض لك أقرب مشروب في قائمتنا.")}>
      <DrinkBuilder />
    </Chapter>

    <Chapter id="coffee-tasting" index={4} eyebrow={t("Taste like a barista", "تذوّق كالباريستا")} title={t("Three steps to taste", "التذوّق في ثلاث خطوات")}
      intro={t("Try it with a black coffee, then again as it cools.", "جرّبها مع قهوة سوداء، ثم مرة أخرى عندما تبرد.")}>
      <div className="story-journey lab-tasting" data-theme="dark">
        <ol>
          {tasting.map(([title, text], index) => <li key={title[0]}>
            <span aria-hidden="true">{number.format(index + 1)}</span>
            <div><h3>{localize(title)}</h3><p>{localize(text)}</p></div>
          </li>)}
        </ol>
        {v60 && <Link href={`/product/${v60.id}`} className="text-link">{t("Try it with our V60", "جرّبها مع قهوة في ٦٠")} <Arrow /></Link>}
      </div>
    </Chapter>

    <Chapter id="myth-or-fact" index={5} eyebrow={t("Quick quiz", "اختبار سريع")} title={t("Myth or fact?", "خرافة أم حقيقة؟")}
      intro={t("Five things people say about coffee. Tap your answer.", "خمس عبارات يردّدها الناس عن القهوة. اضغط على إجابتك.")}>
      <MythOrFact />
    </Chapter>
  </div>;
}
