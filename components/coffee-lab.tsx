"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { comparable, findProduct, products, type Product } from "../lib/catalogue";
import { grinds, journey, quiz, roastStages, type GrindId, type JourneyIcon } from "../lib/coffee-lab-content";
import { ingredientName } from "../lib/menu-copy";
import type { Translation } from "../lib/menu-schema";
import { formatPreparationAmount } from "../lib/preparation-quantities";
import { beanProfiles } from "../lib/product-stories";
import { Arrow, Photo, useLocale } from "./ui";

const capitalise = (text: string, language: string) => text.charAt(0).toLocaleUpperCase(language) + text.slice(1);

const isCoffee = ({ category, source }: Product) => category.endsWith("-coffee") ||
  source.ingredients.some((item) => /\b(coffee|espresso)\b/i.test(item));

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

function BeanToCup() {
  const { t, localize, language } = useLocale();
  const number = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en");
  return <div className="lab-journey" data-theme="dark">
    <ol aria-label={t("From cherry to cup, in five steps", "من الثمرة إلى الفنجان في خمس خطوات")}>
      {journey.map(({ icon, title, fact }, index) => <li key={icon}>
        <JourneyArt icon={icon} />
        <span className="lab-journey-step" aria-hidden="true">{number.format(index + 1)}</span>
        <h3>{localize(title)}</h3>
        <p>{localize(fact)}</p>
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

const typicalRoasts: { label: Translation; roast: number }[] = [
  { label: ["Arabic coffee", "القهوة العربية"], roast: beanProfiles.arabic.roast },
  { label: ["Pour-over", "التقطير اليدوي"], roast: beanProfiles["pour-over"].roast },
  { label: ["Turkish coffee", "القهوة التركية"], roast: beanProfiles.turkish.roast },
  { label: ["Espresso blends", "خلطات الإسبريسو"], roast: beanProfiles.espresso.roast },
];

function RoastSlider() {
  const { t, localize } = useLocale();
  const [roast, setRoast] = useState(50);
  const stage = roastStages[roast < 34 ? 0 : roast < 67 ? 1 : 2];
  const color = roastColor(roast);
  const bars: [Translation, number][] = [
    [["Acidity", "الحموضة"], 95 - roast * .8],
    [["Body", "القوام"], 30 + roast * .6],
    [["Roast bitterness", "مرارة التحميص"], 10 + roast * .85],
    [["Origin character", "طابع المنشأ"], 95 - roast * .75],
  ];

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
        <p className="lab-small">{localize(stage.surface)}</p>
        <p className="lab-small">{localize(stage.labels)}</p>
      </div>
    </div>
    <label className="lab-range">
      <span className="sr-only">{t("Roast level, light to dark", "درجة التحميص من الخفيف إلى الداكن")}</span>
      <input type="range" min={0} max={100} value={roast} onChange={(event) => setRoast(Number(event.target.value))}
        aria-valuetext={localize(stage.name)} />
    </label>
    <div className="story-roast-labels" aria-hidden="true"><span>{t("Light", "خفيف")}</span><span>{t("Medium", "متوسط")}</span><span>{t("Dark", "داكن")}</span></div>
    <dl className="lab-bars">
      {bars.map(([label, value]) => <div key={label[0]}>
        <dt>{localize(label)}</dt>
        <dd><span style={{ inlineSize: `${Math.round(value)}%` }} /></dd>
      </div>)}
    </dl>
    <p className="lab-small">{t("Illustrative scale. Caffeine barely moves with roast: light roasts have slightly more.",
      "مقياس توضيحي. الكافيين لا يكاد يتغيّر مع التحميص، والتحميص الخفيف يحتوي على كمية أعلى قليلاً.")}</p>
    <p className="lab-label">{t("Typical roast by drink", "التحميص النموذجي حسب المشروب")}</p>
    <div className="lab-chips">
      {typicalRoasts.map(({ label, roast: value }) => <button key={label[0]} type="button" aria-pressed={roast === value} onClick={() => setRoast(value)}>{localize(label)}</button>)}
    </div>
  </div>;
}

/* ---------- 3. Grind size ---------- */

function particles(radius: number) {
  const gap = radius * 2.7;
  const dots: [number, number][] = [];
  // Integer hash, not Math.sin, so the server and the browser draw identical positions.
  for (let row = 0; row * gap + gap / 2 < 92; row++) for (let column = 0; column * gap + gap / 2 < 296; column++) {
    const hash = (column * 7919 + row * 104729) % 97;
    dots.push([Math.round((column + .5) * gap + (hash / 97 - .5) * radius), Math.round((row + .5) * gap + ((hash * 31 % 97) / 97 - .5) * radius)]);
  }
  return dots;
}

function GrindSize() {
  const { t, localize } = useLocale();
  const [selected, setSelected] = useState<GrindId>("espresso");
  const grind = grinds.find(({ id }) => id === selected) ?? grinds[1];
  const product = findProduct(grind.product);

  return <div className="lab-card lab-grind">
    <fieldset className="lab-segments">
      <legend className="sr-only">{t("Choose a brew method", "اختر طريقة التحضير")}</legend>
      {grinds.map(({ id, method }) => <label key={id}>
        <input type="radio" name="lab-grind" value={id} checked={id === selected} onChange={() => setSelected(id)} />
        <span>{localize(method)}</span>
      </label>)}
    </fieldset>
    <svg viewBox="0 0 300 96" className="lab-grounds" aria-hidden="true">
      {particles(grind.particle).map(([x, y], index) => <circle key={`${grind.id}-${index}`} cx={x} cy={y} r={grind.particle * (.75 + (index * 37 % 10) / 30)}
        fill={["#5a3422", "#6b3d24", "#7a4a2c"][index % 3]} />)}
    </svg>
    <div className="lab-scale" aria-hidden="true"><span>{t("Finer", "أنعم")}</span><span>{t("Coarser", "أخشن")}</span></div>
    <dl className="lab-facts lab-facts-stack" aria-live="polite" aria-atomic="true">
      <div><dt>{t("Grind", "الطحن")}</dt><dd>{localize(grind.size)}</dd></div>
      <div><dt>{t("Contact time", "مدة التلامس")}</dt><dd>{localize(grind.contact)}</dd></div>
    </dl>
    {product
      ? <Link href={`/product/${product.id}`} className="text-link">{t(`See ${localize(product.name)} on the menu`, `اعرض ${localize(product.name)} في القائمة`)} <Arrow /></Link>
      : <p className="lab-small">{t("Shown for comparison. Not on our menu.", "للمقارنة فقط، وليس ضمن قائمتنا.")}</p>}
    <p className="lab-key-point">{t("The rule of thumb: finer grounds expose more surface, so water pulls flavour out faster. The shorter the contact, the finer the grind. Sour and thin? Go finer. Bitter and drying? Go coarser.",
      "القاعدة: البن الأنعم يكشف سطحاً أكبر، فيستخلص الماء النكهة أسرع. كلما قصرت مدة التلامس كان الطحن أنعم. القهوة حامضة وخفيفة؟ اطحن أنعم. مُرّة وتترك جفافاً؟ اطحن أخشن.")}</p>
  </div>;
}

/* ---------- 4. Build your drink ---------- */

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
  const percent = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en", { style: "percent" });
  const number = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en");
  const reference = match?.product.source.referenceQuantities;
  const espresso = reference?.ingredients.find(({ name }) => name === "espresso")?.amount;
  const milk = reference?.ingredients.find(({ name }) => name === "milk")?.amount;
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
    <p className="lab-small">{t(`${number.format(total)} of ${number.format(CAPACITY)} parts. Layer heights are illustrative.`,
      `${number.format(total)} من ${number.format(CAPACITY)} أجزاء. ارتفاع الطبقات توضيحي.`)}</p>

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
          <p className="lab-small">{t(`${percent.format(match.similarity)} match by proportions`, `تطابق ${percent.format(match.similarity)} في النسب`)}</p>
          {espresso != null && milk != null && <p className="coffee-lab-ratio">{t("Espresso to milk", "نسبة الإسبريسو إلى الحليب")} <bdi dir="ltr">1 : {(milk / espresso).toFixed(1)}</bdi></p>}
        </div>
      </>}
    </div>
    {match && reference && <dl className="lab-facts lab-reference">
      {reference.ingredients.flatMap(({ name, amount, unit }) => amount == null ? [] : [<div key={name}>
        <dt>{capitalise(localize(ingredientName(name)), language)}</dt><dd>{formatPreparationAmount(amount, unit, language)}</dd>
      </div>])}
      <p className="lab-small">{t(`Approx. per ${formatPreparationAmount(reference.per, reference.basisUnit, language)}, from a standard recipe.`,
        `تقريباً لكل ${formatPreparationAmount(reference.per, reference.basisUnit, language)}، من وصفة قياسية.`)}</p>
    </dl>}
    {match && <div className="coffee-lab-links">
      <Link href={`/product/${match.product.id}`} className="text-link">{t("View drink", "عرض المشروب")} <Arrow /></Link>
      <Link href={`/compare?left=${match.product.id}`} className="text-link">{t("Compare drinks", "قارن المشروبات")}</Link>
    </div>}
  </div>;
}

/* ---------- 5. Flavour wheel ---------- */

interface Family { id: string; name: Translation; short: Translation; blurb: Translation; color: string; ink: string; match: (product: Product) => boolean; score: (product: Product) => number }
const taste = (product: Product, key: keyof Product["source"]["taste"]) => product.source.taste[key] ?? 0;
const families: Family[] = [
  { id: "bold", name: ["Bold & roasty", "قوي ومحمّص"], short: ["Bold", "قوي"], color: "#4a2a1a", ink: "#f6ede2",
    blurb: ["Strong espresso character, roasted bitterness, little sweetness.", "طابع إسبريسو قوي ومرارة محمّصة وحلاوة قليلة."],
    match: (p) => isCoffee(p) && taste(p, "intensity") >= 4, score: (p) => taste(p, "intensity") + taste(p, "bitterness") - taste(p, "sweetness") },
  { id: "bright", name: ["Clean & bright", "صافٍ ومنعش"], short: ["Bright", "منعش"], color: "#b0993a", ink: "#281b13",
    blurb: ["Black coffee with no milk, where acidity and aroma come through.", "قهوة سوداء بلا حليب، تظهر فيها الحموضة والرائحة."],
    match: (p) => isCoffee(p) && taste(p, "creaminess") === 0 && taste(p, "intensity") <= 3, score: (p) => taste(p, "tartness") + taste(p, "fruitiness") },
  { id: "silky", name: ["Silky & mellow", "حريري وناعم"], short: ["Silky", "حريري"], color: "#e2c4a2", ink: "#281b13",
    blurb: ["Plenty of milk, gentle coffee, barely sweet.", "حليب وفير وقهوة لطيفة وحلاوة خفيفة."],
    match: (p) => taste(p, "creaminess") >= 4 && taste(p, "sweetness") <= 2, score: (p) => taste(p, "creaminess") },
  { id: "sweet", name: ["Sweet & creamy", "حلو وكريمي"], short: ["Sweet", "حلو"], color: "#bd7945", ink: "#fff",
    blurb: ["Dessert in a cup: rich, milky and sweet.", "حلوى في كوب: غنيّ وحليبي وحلو."],
    match: (p) => taste(p, "sweetness") >= 4 && taste(p, "creaminess") >= 4, score: (p) => taste(p, "sweetness") + taste(p, "creaminess") + (isCoffee(p) ? 1 : 0) },
  { id: "cocoa", name: ["Chocolatey", "بطابع الشوكولاتة"], short: ["Cocoa", "كاكاو"], color: "#69402b", ink: "#f6ede2",
    blurb: ["Chocolate sauce or cocoa leads the flavour.", "صلصة الشوكولاتة أو الكاكاو تتصدّر النكهة."],
    match: (p) => p.source.tags.includes("chocolatey"), score: (p) => taste(p, "intensity") },
  { id: "nutty", name: ["Nutty & biscuit", "مكسرات وبسكويت"], short: ["Nutty", "مكسرات"], color: "#a2a970", ink: "#281b13",
    blurb: ["Pistachio or caramelised biscuit notes.", "إيحاءات الفستق أو البسكويت المكرمل."],
    match: (p) => p.source.tags.some((tag) => tag === "nutty" || tag === "biscuit"), score: (p) => taste(p, "sweetness") },
  { id: "fruity", name: ["Fruity & fresh", "فاكهي ومنعش"], short: ["Fruity", "فاكهي"], color: "#c85a68", ink: "#fff",
    blurb: ["Fruit-forward, often iced and a little tangy.", "تتصدّره الفاكهة، وغالباً مثلج وبحموضة خفيفة."],
    match: (p) => taste(p, "fruitiness") >= 4, score: (p) => taste(p, "fruitiness") + taste(p, "tartness") },
  { id: "spiced", name: ["Spiced & traditional", "متبّل وتقليدي"], short: ["Spiced", "متبّل"], color: "#7a6a3e", ink: "#f6ede2",
    blurb: ["Time-honoured brews, like Arabic coffee with cardamom.", "قهوات عريقة، مثل القهوة العربية بالهيل."],
    match: (p) => p.category === "traditional-coffee" || p.source.tags.includes("spiced"), score: (p) => (p.source.tags.includes("spiced") ? 1 : 0) },
];

const wedge = (index: number) => {
  const step = Math.PI * 2 / families.length;
  const a0 = -Math.PI / 2 - step / 2 + index * step;
  const a1 = a0 + step;
  const point = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  return `M${point(58, a0)} L${point(146, a0)} A146 146 0 0 1 ${point(146, a1)} L${point(58, a1)} A58 58 0 0 0 ${point(58, a0)} Z`;
};
const labelAt = (index: number) => {
  const a = -Math.PI / 2 + index * Math.PI * 2 / families.length;
  return { x: Math.round(102 * Math.cos(a)), y: Math.round(102 * Math.sin(a)) };
};

function FlavourWheel() {
  const { t, localize, language } = useLocale();
  const [selected, setSelected] = useState("sweet");
  const family = families.find(({ id }) => id === selected) ?? families[0];
  const drinks = comparable.filter(family.match).sort((a, b) => family.score(b) - family.score(a) || a.id.localeCompare(b.id, "en")).slice(0, 6);
  const number = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en");

  return <div className="lab-card lab-wheel-card">
    <div className="lab-wheel" role="group" aria-label={t("Flavour families", "عائلات النكهة")}>
      <svg viewBox="-150 -150 300 300" aria-hidden="true">
        {families.map(({ id, color, ink, short }, index) => {
          const { x, y } = labelAt(index);
          return <g key={id} className={id === selected ? "active" : undefined}>
            <path d={wedge(index)} fill={color} />
            <text x={x} y={y} fill={ink} textAnchor="middle" dominantBaseline="central">{localize(short)}</text>
          </g>;
        })}
      </svg>
      {families.map(({ id, name }, index) => {
        const { x, y } = labelAt(index);
        return <button key={id} type="button" aria-pressed={id === selected} aria-label={localize(name)} onClick={() => setSelected(id)}
          style={{ left: `${50 + x / 3}%`, top: `${50 + y / 3}%` }} />;
      })}
      <div className="lab-wheel-center" aria-live="polite">
        <b>{localize(family.name)}</b>
        <small>{t(`${number.format(drinks.length)} drinks`, `${number.format(drinks.length)} مشروبات`)}</small>
      </div>
    </div>
    <p className="lab-wheel-blurb">{localize(family.blurb)}</p>
    <ul className="lab-drinks">
      {drinks.map((product) => <li key={product.id}>
        <Link href={`/product/${product.id}`}>
          {product.image ? <Photo name={product.image} /> : <span className="lab-drink-blank" aria-hidden="true" />}
          <b>{localize(product.name)}</b>
          <span className="lab-drink-link">{t("View drink", "عرض المشروب")}</span>
        </Link>
      </li>)}
    </ul>
    <p className="lab-small">{t("Grouped from our menu taste estimates (0 to 5) and flavour tags.", "مجمّعة وفق تقديرات المذاق في قائمتنا (من ٠ إلى ٥) ووسوم النكهة.")}</p>
  </div>;
}

/* ---------- 6. Myth or fact ---------- */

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
  ["grind", ["Grind", "الطحن"]],
  ["espresso-and-milk", ["Build a drink", "حضّر مشروبك"]],
  ["v60-brewing", ["V60", "في ٦٠"]],
  ["flavours", ["Flavours", "النكهات"]],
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
  const styles = (["hot", "iced"] as const).flatMap((style) => {
    const reference = style === "hot" ? v60?.source.referenceQuantities : v60?.source.referenceQuantitiesByTemperature?.iced;
    const guide = style === "hot" ? v60?.preparation : v60?.icedPreparation;
    const photo = guide?.stages.at(-1)?.image;
    return reference && photo ? [{ style, reference, photo }] : [];
  });
  const number = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en");

  return <div className="coffee-lab-page container inner-page">
    <header className="lab-hero">
      <div className="lab-hero-beans" aria-hidden="true">
        {roastColors.map((color) => <svg key={color} viewBox="0 0 40 52"><ellipse cx="20" cy="26" rx="16" ry="23" fill={color} />
          <path d="M20 5c-5 9 5 15 0 21s5 14 0 21" stroke="rgb(0 0 0 / .35)" strokeWidth="2.4" fill="none" strokeLinecap="round" /></svg>)}
      </div>
      <p className="eyebrow">{t("Learn by playing", "تعلّم باللعب")}</p>
      <h1>{t("Coffee Lab", "مختبر القهوة")}</h1>
      <p>{t("Roast a bean, grind it, build a drink and taste like a barista. Every slider and tap shows what really changes in the cup.",
        "حمّص حبة، واطحنها، وحضّر مشروبك، وتذوّق كالباريستا. كل تحريك ولمسة تُظهر ما يتغيّر فعلاً في الفنجان.")}</p>
      <nav aria-label={t("Coffee Lab topics", "مواضيع مختبر القهوة")}>
        {chapters.filter(([id]) => id !== "v60-brewing" || styles.length > 0).map(([id, label]) => <a key={id} href={`#${id}`}>{localize(label)}</a>)}
      </nav>
    </header>

    <Chapter id="bean-to-cup" index={1} eyebrow={t("The journey", "الرحلة")} title={t("From cherry to cup", "من الثمرة إلى الفنجان")}
      intro={t("Before it reaches your cup, every coffee passes through five stages. Each one changes the taste.", "قبل أن تصل إلى فنجانك، تمرّ كل قهوة بخمس مراحل، وكل مرحلة تغيّر مذاقها.")}>
      <BeanToCup />
    </Chapter>

    <Chapter id="roast" index={2} eyebrow={t("Roast slider", "شريط التحميص")} title={t("Drag the bean from light to dark", "حرّك الحبة من الخفيف إلى الداكن")}
      intro={t("Roasting is the biggest single driver of flavour. Watch the notes, acidity and body shift as the bean darkens.", "التحميص هو أكبر عامل منفرد في تحديد النكهة. راقب كيف تتغيّر الإيحاءات والحموضة والقوام كلما اغمقّت الحبة.")}>
      <RoastSlider />
    </Chapter>

    <Chapter id="grind" index={3} eyebrow={t("Grind size", "درجة الطحن")} title={t("Fine, medium or coarse?", "ناعم أم متوسط أم خشن؟")}
      intro={t("Each brew method needs its own grind. Pick one to see how big the grounds are and how long they meet the water.", "لكل طريقة تحضير طحنتها الخاصة. اختر طريقة لترى حجم البن ومدة تلامسه مع الماء.")}>
      <GrindSize />
    </Chapter>

    <Chapter id="espresso-and-milk" index={4} eyebrow={t("Ratio playground", "ملعب النسب")} title={t("Build a drink, find it on the menu", "حضّر مشروبك واعثر عليه في القائمة")}
      intro={t("Tap to add espresso, water, milk and foam. We compare your cup with the standard recipes behind our menu and show the closest drink.",
        "اضغط لإضافة الإسبريسو والماء والحليب والرغوة. نقارن فنجانك بالوصفات القياسية لقائمتنا ونعرض لك أقرب مشروب.")}>
      <DrinkBuilder />
      <div className="lab-lessons">
        <article className="lab-card">
          <h3>{t("Two ratios, two jobs", "نسبتان لغرضين مختلفين")}</h3>
          <p>{t("A 1:2 espresso brew ratio pairs a dose of 18 g of ground coffee with 36 g of espresso in the cup. The playground above uses the finished espresso and asks how much milk is added to it.",
            "في نسبة استخلاص الإسبريسو ١:٢، تعطي جرعة ١٨ غ من البن المطحون ٣٦ غ من الإسبريسو في الفنجان. أما الملعب أعلاه فيقيس كمية الحليب المضافة إلى الإسبريسو الجاهز.")}</p>
        </article>
        <article className="lab-card">
          <h3>{t("What the foam changes", "كيف تغيّر الرغوة ملمس القهوة")}</h3>
          <p>{t("Compare Flat White and Cappuccino. Their espresso proportions are close. A flat white has a thin layer of fine, silky bubbles, while the cappuccino has a thicker foam cap. Notice the difference in the first sip.",
            "قارن الفلات وايت بالكابتشينو. نسبة الإسبريسو متقاربة. يتميّز الفلات وايت بطبقة رقيقة من الفقاعات الناعمة، بينما تعلو الكابتشينو رغوة أكثر سماكة. لاحظ الفرق من أول رشفة.")}</p>
          <Link href="/compare?left=flat-white&right=cappuccino" className="text-link">{t("Compare Flat White and Cappuccino", "قارن الفلات وايت بالكابتشينو")} <Arrow /></Link>
        </article>
      </div>
    </Chapter>

    {styles.length > 0 && <Chapter id="v60-brewing" index={5} eyebrow={t("Brew method", "طريقة التحضير")} title={t("Hot V60 and flash brew", "في ٦٠ ساخنة وتقطير سريع على الثلج")}
      intro={t("Both start with hot water. In flash brewing, coffee drips onto weighed ice. As the ice melts, it cools and dilutes the brew. The brewer uses less hot water to leave room for that dilution.",
        "يبدأ التحضيران بالماء الساخن. في التقطير السريع تتقطّر القهوة على ثلج موزون يبرّدها ويخفّف تركيزها عند ذوبانه. لذلك يستخدم المُحضّر ماءً ساخناً أقل ليحسب أثر الثلج.")}>
      <div className="lab-brews">
        {styles.map(({ style, reference, photo }) => {
          const water = reference.ingredients.find(({ name }) => name === "water")?.amount ?? 0;
          const ice = reference.ingredients.find(({ name }) => name === "ice")?.amount ?? 0;
          return <article key={style} className="lab-brew">
            <Photo name={photo} />
            <div>
              <h3>{style === "hot" ? t("Hot V60", "في ٦٠ ساخنة") : t("Iced V60", "في ٦٠ مثلجة")}</h3>
              <p className="lab-small">{t(`Approx. amounts per ${formatPreparationAmount(reference.per, reference.basisUnit, language)} brewed`,
                `كميات تقريبية لكل ${formatPreparationAmount(reference.per, reference.basisUnit, language)} بعد التحضير`)}</p>
              <div className="lab-brew-bar" aria-hidden="true">
                <span style={{ flexGrow: water, background: "#b9d6de" }} />
                {ice > 0 && <span style={{ flexGrow: ice, background: "repeating-linear-gradient(135deg, #e8f3f6 0 6px, #cfe5ec 6px 12px)" }} />}
              </div>
              <dl>
                {reference.ingredients.map(({ name, amount, unit }) => amount !== null && <div key={name}>
                  <dt>{capitalise(localize(ingredientName(name)), language)}</dt><dd>{formatPreparationAmount(amount, unit, language)}</dd>
                </div>)}
              </dl>
              <Link className="text-link" href={`/prepare/v60/${style}`}>
                {style === "hot" ? t("Watch hot V60 guide", "شاهد دليل التحضير الساخن") : t("Watch iced V60 guide", "شاهد دليل التحضير المثلج")} <Arrow />
              </Link>
            </div>
          </article>;
        })}
      </div>
      <p className="lab-key-point">{t("Start by wetting the grounds evenly. This first pour is called the bloom. Pause briefly before you continue pouring, then let the water drain through the filter.",
        "ابدأ بتبليل البن بالتساوي. تُسمّى هذه السَكبة الأولى التزهير. توقّف قليلاً قبل متابعة السكب، ثم اترك الماء يتصفّى عبر الفلتر.")}</p>
    </Chapter>}

    <Chapter id="flavours" index={styles.length > 0 ? 6 : 5} eyebrow={t("Flavour wheel", "عجلة النكهات")} title={t("What do you feel like?", "ما المذاق الذي تشتهيه؟")}
      intro={t("Tap a flavour family on the wheel to see which drinks on our menu taste that way.", "اضغط على عائلة نكهة في العجلة لترى أي مشروبات في قائمتنا تحمل هذا المذاق.")}>
      <FlavourWheel />
    </Chapter>

    <Chapter id="coffee-tasting" index={styles.length > 0 ? 7 : 6} eyebrow={t("Taste like a barista", "تذوّق كالباريستا")} title={t("Taste a cup in three passes", "تذوّق القهوة بثلاث خطوات")}
      intro={t("Start with a plain V60. Let it cool to a comfortable temperature, then take another sip and see whether your description changes.",
        "ابدأ بقهوة في ٦٠ سادة. اتركها تبرد إلى درجة مناسبة، ثم خذ رشفة أخرى ولاحظ ما إذا كان وصفك لها يتغيّر.")}>
      <div className="story-journey lab-tasting" data-theme="dark">
        <ol>
          {([
            [["Smell the aroma", "شمّ الرائحة"], ["Before sipping, see what the scent reminds you of. Start with broad impressions such as floral, fruity, or roasted.", "قبل الرشفة، اسأل نفسك بماذا تذكّرك الرائحة. ابدأ بأوصاف عامة مثل زهري أو فاكهي أو محمّص."]],
            [["Notice acidity and sweetness", "لاحظ الحموضة والحلاوة"], ["Ask how bright the sip feels and whether there is any perceived sweetness. Try describing the character of the acidity, such as citrus-like or apple-like.", "لاحظ مدى انتعاش الرشفة وما إذا كنت تشعر بالحلاوة. جرّب وصف طابع الحموضة، مثل حموضة الحمضيات أو التفاح."]],
            [["Describe the mouthfeel", "صِف الملمس في الفم"], ["Notice the weight and texture of the sip. Does it feel light, silky, creamy, or drying?", "لاحظ وزن الرشفة وقوامها. هل تبدو خفيفة أم حريرية أم كريمية أم تترك إحساساً بالجفاف؟"]],
          ] as [Translation, Translation][]).map(([title, text], index) => <li key={title[0]}>
            <span aria-hidden="true">{number.format(index + 1)}</span>
            <div><h3>{localize(title)}</h3><p>{localize(text)}</p></div>
          </li>)}
        </ol>
        {v60 && <Link href={`/product/${v60.id}`} className="text-link">{t("Try it with our V60", "جرّبها مع قهوة في ٦٠")} <Arrow /></Link>}
      </div>
    </Chapter>

    <Chapter id="myth-or-fact" index={styles.length > 0 ? 8 : 7} eyebrow={t("Quick quiz", "اختبار سريع")} title={t("Myth or fact?", "خرافة أم حقيقة؟")}
      intro={t("Five things people say about coffee. Tap your answer.", "خمس عبارات يردّدها الناس عن القهوة. اضغط على إجابتك.")}>
      <MythOrFact />
    </Chapter>
  </div>;
}
