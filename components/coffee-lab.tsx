"use client";

import Link from "next/link";
import { Check, RotateCcw, Scale, X } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { comparable, findProduct, products, type Product } from "../lib/catalogue";
import { grinds, quiz, roastStages, type GrindId } from "../lib/coffee-lab-content";
import { ingredientName } from "../lib/menu-copy";
import type { Translation } from "../lib/menu-schema";
import { formatPreparationAmount } from "../lib/preparation-quantities";
import { beanProfiles } from "../lib/product-stories";
import { Arrow, Photo, Price, useLocale } from "./ui";

const capitalise = (text: string, language: string) => text.charAt(0).toLocaleUpperCase(language) + text.slice(1);

const isCoffee = ({ category, source }: Product) =>
  category.endsWith("-coffee") || source.ingredients.some((item) => /\b(coffee|espresso)\b/i.test(item));

/* ---------- 1. Roast spectrum ---------- */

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
  { label: ["Arabic", "عربية"], roast: beanProfiles.arabic.roast },
  { label: ["Pour-over", "تقطير"], roast: beanProfiles["pour-over"].roast },
  { label: ["Turkish", "تركية"], roast: beanProfiles.turkish.roast },
  { label: ["Espresso", "إسبريسو"], roast: beanProfiles.espresso.roast },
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

  return <div className="lab-roast-split">
    <div className="lab-roast-main">
      <div className="lab-roast-readout">
        <svg viewBox="0 0 120 150" className="lab-bean" aria-hidden="true" style={{ "--bean": color } as CSSProperties}>
          <ellipse cx="60" cy="75" rx="46" ry="64" fill="var(--bean)" />
          <path d="M60 14c-14 24 14 44 0 61s14 39 0 61" stroke={hexMix(color, "#000000", .45)} strokeWidth="6" fill="none" strokeLinecap="round" />
          <ellipse cx="40" cy="48" rx="10" ry="20" fill="#fff" opacity={.1 + Math.max(0, roast - 66) / 100} />
        </svg>
        <div aria-live="polite" aria-atomic="true">
          <p className="eyebrow">{localize(stage.name)}</p>
          <p className="lab-roast-notes">{localize(stage.notes)}</p>
          <p className="lab-note">{localize(stage.surface)} · {localize(stage.labels)}</p>
        </div>
      </div>

      <label className="lab-range" htmlFor="lab-roast-input">
        <span className="sr-only">{t("Roast level, light to dark", "درجة التحميص من الخفيف إلى الداكن")}</span>
        <input id="lab-roast-input" type="range" min={0} max={100} value={roast}
          onChange={(event) => setRoast(Number(event.target.value))}
          aria-valuetext={`${localize(stage.name)}: ${localize(stage.notes)}`}
          style={{ "--control-value": roast, "--attr-min": 0, "--attr-max": 100 } as CSSProperties} />
      </label>
      <div className="lab-range-labels" aria-hidden="true">
        <span>{t("Light", "خفيف")}</span><span>{t("Medium", "متوسط")}</span><span>{t("Dark", "داكن")}</span>
      </div>

      <div className="lab-inline-presets" role="group" aria-label={t("Typical roast by drink", "التحميص النموذجي حسب المشروب")}>
        <span className="lab-micro">{t("Presets", "أمثلة")}</span>
        {typicalRoasts.map(({ label, roast: value }) => (
          <button key={label[0]} type="button" aria-pressed={roast === value} onClick={() => setRoast(value)}>
            {localize(label)}
          </button>
        ))}
      </div>
    </div>

    <div className="lab-roast-bars">
      <dl className="lab-bars">
        {bars.map(([label, value]) => <div key={label[0]}>
          <dt>{localize(label)}</dt>
          <dd><span style={{ inlineSize: `${Math.round(value)}%` }} /></dd>
        </div>)}
      </dl>
      <p className="lab-note">
        {t("Illustrative scale. Light roasts retain slightly more caffeine; bold taste does not mean more caffeine.",
          "مقياس توضيحي. التحميص الخفيف يحتفظ بكافيين أعلى قليلاً؛ المذاق القوي لا يعني كافيين أكثر.")}
      </p>
    </div>
  </div>;
}

/* ---------- 2. Grind & extraction ---------- */

function particles(radius: number) {
  const gap = radius * 2.8;
  const dots: [number, number][] = [];
  for (let row = 0; row * gap + gap / 2 < 68; row++) {
    for (let column = 0; column * gap + gap / 2 < 316; column++) {
      const hash = (column * 7919 + row * 104729) % 97;
      dots.push([
        Math.round((column + .5) * gap + (hash / 97 - .5) * radius),
        Math.round((row + .5) * gap + ((hash * 31 % 97) / 97 - .5) * radius),
      ]);
    }
  }
  return dots;
}

function GrindLab() {
  const { t, localize } = useLocale();
  const [selected, setSelected] = useState<GrindId>("espresso");
  const [dialFix, setDialFix] = useState<"sour" | "bitter">("sour");
  const grind = grinds.find(({ id }) => id === selected) ?? grinds[1];
  const product = findProduct(grind.product);

  return <div className="lab-grind">
    <fieldset className="lab-underline-tabs">
      <legend className="sr-only">{t("Choose a brew method", "اختر طريقة التحضير")}</legend>
      {grinds.map(({ id, method }) => <label key={id}>
        <input type="radio" name="lab-grind" value={id} checked={id === selected} onChange={() => setSelected(id)} />
        <span>{localize(method)}</span>
      </label>)}
    </fieldset>

    <div className="lab-grind-grid">
      <div>
        <svg viewBox="0 0 320 72" className="lab-grounds" aria-hidden="true">
          {particles(grind.particle).map(([x, y], index) => (
            <circle key={`${grind.id}-${index}`} cx={x} cy={y} r={grind.particle * (.72 + (index * 37 % 10) / 30)}
              fill={["#6b3d24", "#98501f", "#4a2a1a"][index % 3]} opacity={.85} />
          ))}
        </svg>
        <div className="lab-range-labels" aria-hidden="true">
          <span>{t("Finer · Fast extraction", "أنعم · استخلاص أسرع")}</span>
          <span>{t("Coarser · Slow extraction", "أخشن · استخلاص أبطأ")}</span>
        </div>
      </div>

      <div className="lab-grind-spec">
        <dl className="lab-facts" aria-live="polite" aria-atomic="true">
          <div><dt>{t("Texture", "الملمس")}</dt><dd>{localize(grind.size)}</dd></div>
          <div><dt>{t("Contact", "التلامس")}</dt><dd>{localize(grind.contact)}</dd></div>
        </dl>
        {product && <Link href={`/product/${product.id}`} className="text-link">
          {t(`See ${localize(product.name)}`, `اعرض ${localize(product.name)}`)} <Arrow />
        </Link>}
      </div>
    </div>

    <div className="lab-dialin">
      <div className="lab-dialin-toggle" role="group" aria-label={t("Dial-in rule", "قاعدة الضبط")}>
        <span className="lab-micro">{t("Troubleshooting", "ضبط الاستخلاص")}</span>
        <button type="button" aria-pressed={dialFix === "sour"} onClick={() => setDialFix("sour")}>
          {t("Sour & thin?", "حامضة وخفيفة؟")}
        </button>
        <button type="button" aria-pressed={dialFix === "bitter"} onClick={() => setDialFix("bitter")}>
          {t("Bitter & drying?", "مُرّة وجافة؟")}
        </button>
      </div>
      <p className="lab-dialin-copy" aria-live="polite">
        {dialFix === "sour"
          ? t("Grind finer — exposes more surface area and slows flow to pull out sweetness.",
            "اطحن أنعم — يكشف سطحاً أكبر ويبطئ التدفق لاستخلاص الحلاوة.")
          : t("Grind coarser — speeds up water flow to avoid harsh, bitter over-extraction.",
            "اطحن أخشن — يسرّع مرور الماء لتجنب الاستخلاص الزائد والمرارة.")}
      </p>
    </div>
  </div>;
}

/* ---------- 3. Ratio playground ---------- */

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
  { id: "none", name: ["None", "بدون"], color: "transparent" },
  { id: "condensed", name: ["Condensed", "مكثّف"], color: "#efd9a8", ingredient: "sweetened condensed milk" },
  { id: "chocolate", name: ["Chocolate", "شوكولاتة"], color: "#4a2a1a", ingredient: "chocolate sauce" },
  { id: "white", name: ["White choc", "بيضاء"], color: "#f3e6cc", ingredient: "white chocolate sauce" },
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
  const percent = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en", { style: "percent" });
  const reference = match?.product.source.referenceQuantities;
  const espressoRef = reference?.ingredients.find(({ name }) => name === "espresso")?.amount;
  const milkRef = reference?.ingredients.find(({ name }) => name === "milk")?.amount;
  const sweetLayer = sweets.find(({ id }) => id === sweet);
  const change = (part: Part, by: number) => setCounts((current) => ({ ...current, [part]: Math.max(0, current[part] + by) }));

  return <div className="lab-builder">
    <div className="lab-builder-controls">
      <div className="lab-inline-presets" role="group" aria-label={t("Classics", "مشروبات كلاسيكية")}>
        {presets.flatMap((id) => {
          const recipe = recipes.find(({ product }) => product.id === id);
          return recipe ? [<button key={id} type="button" aria-pressed={match?.product.id === id && match.similarity > .9}
            onClick={() => { setCounts(recipe.counts); setSweet(recipe.sweet); }}>{localize(recipe.product.name)}</button>] : [];
        })}
      </div>

      <div className="lab-builder-main">
        <div className="lab-cup" aria-hidden="true">
          <div className="lab-cup-body">
            <div className="lab-cup-fill">
              {sweet !== "none" && <span style={{ blockSize: "9%", background: sweetLayer?.color }} />}
              {parts.map(({ id, color }) => <span key={id} style={{ blockSize: `${counts[id] / CAPACITY * 91}%`, background: color }} />)}
            </div>
          </div>
          <p className="lab-cup-parts">{number.format(total)} / {number.format(CAPACITY)}</p>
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

      <div className="lab-inline-presets" role="group" aria-label={t("Sweetener", "إضافة حلوة")}>
        <span className="lab-micro">{t("Sweetener", "إضافة")}</span>
        {sweets.map(({ id, name }) => <button key={id} type="button" aria-pressed={sweet === id} onClick={() => setSweet(id)}>{localize(name)}</button>)}
      </div>
    </div>

    <div className="lab-builder-result" data-theme="dark">
      <div className="lab-match" aria-live="polite" aria-atomic="true">
        {!match ? <p>{t("Add espresso to start. Every coffee on this menu begins with it.", "أضف الإسبريسو للبدء، فكل قهوة في هذه القائمة تبدأ به.")}</p> : <>
          <div className="lab-match-head">
            {match.product.image && <Photo name={match.product.image} />}
            <div>
              <p className="eyebrow">{match.similarity > .85 ? t("You made", "لقد حضّرت") : t("Closest match", "الأقرب")}</p>
              <h3>{localize(match.product.name)}</h3>
              <p className="lab-match-score">
                {t(`${percent.format(match.similarity)} match`, `تطابق ${percent.format(match.similarity)}`)}
                {espressoRef != null && milkRef != null && <> · <bdi dir="ltr">1 : {(milkRef / espressoRef).toFixed(1)}</bdi></>}
              </p>
            </div>
          </div>

          {reference && <dl className="lab-facts lab-reference">
            {reference.ingredients.flatMap(({ name, amount, unit }) => amount == null ? [] : [
              <div key={name}>
                <dt>{capitalise(localize(ingredientName(name)), language)}</dt>
                <dd>{formatPreparationAmount(amount, unit, language)}</dd>
              </div>,
            ])}
          </dl>}

          <div className="coffee-lab-links">
            <Link href={`/product/${match.product.id}`} className="button">{t("View drink", "عرض المشروب")} <Arrow /></Link>
            <Link href={`/compare?left=${match.product.id}`} className="text-link">{t("Compare", "قارن")}</Link>
          </div>
          <p className="lab-note">
            {t("Espresso shots pull at 1:2 (18 g → 36 g). Flat White keeps microfoam thin; Cappuccino adds a thicker cap.",
              "نسبة استخلاص الإسبريسو ١:٢ (١٨ غ → ٣٦ غ). الفلات وايت برغوة رقيقة، والكابتشينو برغوة أسمك.")}
          </p>
        </>}
      </div>
    </div>
  </div>;
}

/* ---------- 4. Hot V60 vs Iced Flash Brew ---------- */

function V60Compare({ styles }: { styles: { style: "hot" | "iced"; reference: NonNullable<Product["source"]["referenceQuantities"]>; photo: string }[] }) {
  const { t, localize, language } = useLocale();
  if (!styles.length) return null;

  return <div className="lab-v60">
    <div className="lab-v60-cols">
      {styles.map(({ style, reference, photo }) => {
        const water = reference.ingredients.find(({ name }) => name === "water")?.amount ?? 0;
        const ice = reference.ingredients.find(({ name }) => name === "ice")?.amount ?? 0;
        const isHot = style === "hot";
        return <article key={style} className="lab-brew-row">
          <Photo name={photo} eager />
          <div className="lab-brew-body">
            <h3>{isHot ? t("Hot V60", "في ٦٠ ساخنة") : t("Iced Flash Brew", "في ٦٠ مثلجة (فلاش برو)")}</h3>
            <div className="lab-brew-bar" aria-hidden="true">
              <span style={{ flexGrow: water, background: "#9dc6d4" }} />
              {ice > 0 && <span style={{ flexGrow: ice, background: "repeating-linear-gradient(135deg, #e8f3f6 0 5px, #c2dde6 5px 10px)" }} />}
            </div>
            <dl className="lab-facts">
              {reference.ingredients.map(({ name, amount, unit }) => amount !== null && (
                <div key={name}>
                  <dt>{capitalise(localize(ingredientName(name)), language)}</dt>
                  <dd>{formatPreparationAmount(amount, unit, language)}</dd>
                </div>
              ))}
            </dl>
            <Link className="text-link" href={`/prepare/v60/${style}`}>
              {isHot ? t("Watch hot brew", "دليل التحضير الساخن") : t("Watch iced brew", "دليل التحضير المثلج")} <Arrow />
            </Link>
          </div>
        </article>;
      })}
    </div>
    <p className="lab-note">
      {t("Per 100 mL brewed. Flash brewing trims hot water upfront so melting ice balances strength instead of diluting the cup. Wet grounds evenly first for the bloom (90–96 °C).",
        "لكل ١٠٠ مل. يقلّل التقطير السريع الماء الساخن مسبقاً ليعوّض ذوبان الثلج التركيز. بلّل البن أولاً للتزهير بماء ٩٠–٩٦ °م.")}
    </p>
  </div>;
}

/* ---------- 5. Flavour explorer ---------- */

interface Family {
  id: string;
  name: Translation;
  blurb: Translation;
  match: (product: Product) => boolean;
  score: (product: Product) => number;
}
const taste = (product: Product, key: keyof Product["source"]["taste"]) => product.source.taste[key] ?? 0;

const families: Family[] = [
  { id: "bold", name: ["Bold", "قوي"],
    blurb: ["Strong espresso character, roasted depth, and little sweetness.", "طابع إسبريسو قوي وعمق محمّص وحلاوة قليلة."],
    match: (p) => isCoffee(p) && taste(p, "intensity") >= 4, score: (p) => taste(p, "intensity") + taste(p, "bitterness") - taste(p, "sweetness") },
  { id: "bright", name: ["Bright", "منعش"],
    blurb: ["Black coffee with no milk, letting clarity and acidity shine.", "قهوة سوداء بلا حليب تبرز صفاء النكهة والحموضة."],
    match: (p) => isCoffee(p) && taste(p, "creaminess") === 0 && taste(p, "intensity") <= 3, score: (p) => taste(p, "tartness") + taste(p, "fruitiness") },
  { id: "silky", name: ["Silky", "حريري"],
    blurb: ["Generous steamed milk, gentle coffee presence, low sweetness.", "حليب وفير وحضور لطيف للقهوة وحلاوة خفيفة."],
    match: (p) => taste(p, "creaminess") >= 4 && taste(p, "sweetness") <= 2, score: (p) => taste(p, "creaminess") },
  { id: "sweet", name: ["Sweet", "حلو"],
    blurb: ["Rich, velvety, and dessert-leaning in the cup.", "غني ومخملي وحلو المذاق."],
    match: (p) => taste(p, "sweetness") >= 4 && taste(p, "creaminess") >= 4, score: (p) => taste(p, "sweetness") + taste(p, "creaminess") + (isCoffee(p) ? 1 : 0) },
  { id: "cocoa", name: ["Cocoa", "كاكاو"],
    blurb: ["Chocolate sauce or cocoa leads the flavour.", "صلصة الشوكولاتة أو الكاكاو تتصدّر النكهة."],
    match: (p) => p.source.tags.includes("chocolatey"), score: (p) => taste(p, "intensity") },
  { id: "nutty", name: ["Nutty", "مكسرات"],
    blurb: ["Pistachio or caramelised biscuit notes.", "إيحاءات الفستق أو البسكويت المكرمل."],
    match: (p) => p.source.tags.some((tag) => tag === "nutty" || tag === "biscuit"), score: (p) => taste(p, "sweetness") },
  { id: "fruity", name: ["Fruity", "فاكهي"],
    blurb: ["Fruit-forward, chilled, and gently tangy.", "تتصدّره الفاكهة، بارد وبحموضة لطيفة."],
    match: (p) => taste(p, "fruitiness") >= 4, score: (p) => taste(p, "fruitiness") + taste(p, "tartness") },
  { id: "spiced", name: ["Spiced", "متبّل"],
    blurb: ["Time-honoured brews, such as Arabic coffee with cardamom.", "قهوات عريقة، مثل القهوة العربية بالهيل."],
    match: (p) => p.category === "traditional-coffee" || p.source.tags.includes("spiced"), score: (p) => (p.source.tags.includes("spiced") ? 1 : 0) },
];

function FlavourExplorer() {
  const { t, localize } = useLocale();
  const [selected, setSelected] = useState("bold");
  const family = families.find(({ id }) => id === selected) ?? families[0];
  const drinks = comparable.filter(family.match).sort((a, b) => family.score(b) - family.score(a) || a.id.localeCompare(b.id, "en")).slice(0, 6);

  return <div className="lab-flavours">
    <div className="lab-underline-tabs" role="group" aria-label={t("Flavour families", "عائلات النكهة")}>
      {families.map((item) => (
        <button key={item.id} type="button" aria-pressed={item.id === selected} onClick={() => setSelected(item.id)}>
          {localize(item.name)}
        </button>
      ))}
    </div>
    <p className="lab-flavour-blurb" aria-live="polite">{localize(family.blurb)}</p>
    <ul className="lab-drinks">
      {drinks.map((product) => <li key={product.id}>
        <Link href={`/product/${product.id}`}>
          {product.image ? <Photo name={product.image} eager /> : <span className="lab-drink-blank" aria-hidden="true" />}
          <span className="lab-drink-name">{localize(product.name)}</span>
          {product.price !== undefined && <Price amount={product.price} />}
          <Arrow />
        </Link>
      </li>)}
    </ul>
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
      <button type="button" className="button" onClick={() => { setAnswers([]); setRevealed(false); }}>
        <RotateCcw size={16} aria-hidden="true" /> {t("Play again", "العب مرة أخرى")}
      </button>
    </div> : <div aria-live="polite">
      <p className="eyebrow">{t(`${number.format(index + 1)} of ${number.format(quiz.length)}`, `${number.format(index + 1)} من ${number.format(quiz.length)}`)}</p>
      <p className="lab-quiz-claim">{localize(card.claim)}</p>
      {!revealed ? <div className="lab-quiz-actions">
        {[false, true].map((value) => <button key={String(value)} type="button" onClick={() => { setAnswers([...answers, value]); setRevealed(true); }}>
          {value ? t("Fact", "حقيقة") : t("Myth", "خرافة")}
        </button>)}
      </div> : <div className="lab-quiz-answer">
        <p className="lab-quiz-verdict" data-right={answers[index] === card.fact}>
          {answers[index] === card.fact ? <Check size={17} aria-hidden="true" /> : <X size={17} aria-hidden="true" />}
          <span>
            {answers[index] === card.fact ? t("Correct · ", "صحيح · ") : t("Not quite · ", "ليس تماماً · ")}
            {card.fact ? t("Fact", "حقيقة") : t("Myth", "خرافة")}
          </span>
        </p>
        <p>{localize(card.why)}</p>
        <button type="button" className="button" onClick={() => setRevealed(false)}>
          {answers.length === quiz.length ? t("See score", "النتيجة") : t("Next", "التالي")} <Arrow />
        </button>
      </div>}
    </div>}
  </div>;
}

/* ---------- Page ---------- */

function Section({ id, index, eyebrow, title, intro, children }: { id: string; index: number; eyebrow: string; title: string; intro?: string; children: ReactNode }) {
  const { language } = useLocale();
  const number = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en", { minimumIntegerDigits: 2 });
  return <section className="lab-section" id={id} aria-labelledby={`${id}-title`}>
    <div className="lab-section-head">
      <div>
        <p className="eyebrow">{number.format(index)} · {eyebrow}</p>
        <h2 id={`${id}-title`}>{title}</h2>
      </div>
      {intro && <p className="lab-intro-text">{intro}</p>}
    </div>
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
  const hasV60 = styles.length > 0;
  const number = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en");

  const navItems: [id: string, label: Translation][] = [
    ["roast", ["Roast", "التحميص"]],
    ["grind", ["Grind", "الطحن"]],
    ["espresso-and-milk", ["Ratios", "النسب"]],
    ...(hasV60 ? [["v60-brewing", ["V60", "في ٦٠"]] as [string, Translation]] : []),
    ["flavours", ["Flavours", "النكهات"]],
    ["coffee-tasting", ["Tasting", "التذوّق"]],
    ["myth-or-fact", ["Quiz", "الاختبار"]],
  ];

  const fundamentals: [title: Translation, body: Translation][] = [
    [["Processing", "المعالجة"],
      ["Natural dries inside the cherry (richer, fruitier); Washed removes fruit first (cleaner, brighter).",
        "الطبيعية تجف داخل الثمرة (أغنى وأكثر فاكهية)؛ والمغسولة تزيل الثمرة أولاً (أصفى وأكثر انتعاشاً)."]],
    [["Freshness", "النضارة"],
      ["Ground coffee loses CO₂ and aroma fast—SCA considers it fresh for roughly one hour.",
        "يفقد البن المطحون رائحته بسرعة؛ ويعدّه معيار SCA طازجاً لنحو ساعة واحدة فقط."]],
    [["Water heat", "حرارة الماء"],
      ["SCA brewing standard keeps water between 90 and 96 °C—just off a rolling boil.",
        "معيار SCA يحدّد ماء التحضير بين ٩٠ و٩٦ درجة مئوية—دون الغليان بقليل."]],
  ];

  const tasting: [Translation, Translation][] = [
    [["Smell", "شمّ"],
      ["Notice broad notes first: floral, fruity, nutty, or roasted.",
        "لاحظ الإيحاءات العامة أولاً: زهرية أو فاكهية أو مكسرات أو محمّصة."]],
    [["Sip as it cools", "ارتشف مع البرودة"],
      ["Acidity and natural sweetness open up as a plain black cup cools.",
        "تظهر الحموضة والحلاوة بوضوح أكبر كلما بردت القهوة السوداء قليلاً."]],
    [["Feel", "الملمس"],
      ["Compare body on the palate: light, silky, creamy, or dry.",
        "قارن القوام في الفم: خفيف أم حريري أم كريمي أم جاف."]],
  ];

  return <div className="coffee-lab-page container inner-page">
    <header className="lab-header">
      <Photo name="home/filter" eager className="lab-cover" />
      <p className="eyebrow">{t("Brew guide", "دليل التحضير")}</p>
      <h1>{t("Coffee Lab", "مختبر القهوة")}</h1>
      <p className="lab-lead">
        {t("How roast, grind size, water temperature, and cup proportions shape what you taste.",
          "كيف يشكّل التحميص وحجم الطحن وحرارة الماء ونِسَب الكوب مذاق قهوتك.")}
      </p>
      <nav className="lab-jump-nav" aria-label={t("Coffee Lab sections", "أقسام مختبر القهوة")}>
        {navItems.map(([id, label]) => <a key={id} href={`#${id}`}>{localize(label)}</a>)}
      </nav>
      <dl className="lab-baseline">
        {fundamentals.map(([title, body]) => <div key={title[0]}>
          <dt>{localize(title)}</dt>
          <dd>{localize(body)}</dd>
        </div>)}
      </dl>
    </header>

    <Section id="roast" index={1} eyebrow={t("Roast", "التحميص")} title={t("Light to dark", "من الخفيف إلى الداكن")}
      intro={t("Roasting is the strongest driver of flavour.", "التحميص هو المؤثر الأقوى في النكهة.")}>
      <RoastSlider />
    </Section>

    <Section id="grind" index={2} eyebrow={t("Grind", "الطحن")} title={t("Particle & flow", "حجم الطحن والتدفق")}
      intro={t("Shorter contact calls for a finer grind.", "كلما قصرت مدة التلامس احتجت طحناً أنعم.")}>
      <GrindLab />
    </Section>

    <Section id="espresso-and-milk" index={3} eyebrow={t("Ratios", "النسب")} title={t("Build a drink", "حضّر مشروبك")}
      intro={t("Balance espresso, water, milk, and foam to match the menu.", "وازِن الإسبريسو والماء والحليب والرغوة لتطابق القائمة.")}>
      <DrinkBuilder />
    </Section>

    {hasV60 && <Section id="v60-brewing" index={4} eyebrow={t("Pour-over", "التقطير اليدوي")} title={t("Hot vs flash-brewed iced", "ساخن أم مثلج على الثلج")}>
      <V60Compare styles={styles} />
    </Section>}

    <Section id="flavours" index={hasV60 ? 5 : 4} eyebrow={t("Flavours", "النكهات")} title={t("Taste explorer", "مستكشف المذاق")}
      intro={t("Grouped from our menu taste estimates (0–5).", "مجمّعة من تقديرات مذاق قائمتنا (٠–٥).")}>
      <FlavourExplorer />
    </Section>

    <Section id="coffee-tasting" index={hasV60 ? 6 : 5} eyebrow={t("Tasting", "التذوّق")} title={t("Three passes", "ثلاث خطوات")}>
      <ol className="lab-tasting-row">
        {tasting.map(([title, text], index) => <li key={title[0]}>
          <span className="lab-tasting-num" aria-hidden="true">{number.format(index + 1)}</span>
          <h3>{localize(title)}</h3>
          <p>{localize(text)}</p>
        </li>)}
      </ol>
      <div className="lab-tasting-footer">
        {v60 && <Link href={`/product/${v60.id}`} className="text-link">{t("Try with V60", "جرّب مع في ٦٠")} <Arrow /></Link>}
        <Link href="/finder" className="text-link">{t("Drink finder", "مكتشف المشروبات")} <Arrow /></Link>
      </div>
    </Section>

    <Section id="myth-or-fact" index={hasV60 ? 7 : 6} eyebrow={t("Quick check", "اختبار سريع")} title={t("Myth or fact", "خرافة أم حقيقة")}>
      <MythOrFact />
    </Section>

    <details className="details lab-sources">
      <summary><Scale size={15} aria-hidden="true" /> {t("Research & sources", "المصادر والأبحاث")}</summary>
      <p>
        {t("General coffee science only; makes no claim about SMAISMA's own bean origins, roast curves, or grind settings. Menu ratios and V60 quantities are illustrative reference models.",
          "معلومات علمية عامة فقط، ولا تدّعي تفاصيل مصادر حبوب سميسمة أو تحميصها. النِسَب وكميات في ٦٠ نماذج مرجعية تقديرية.")}
      </p>
      <ul>
        <li>{t("SCA Standard 310 & Freshness Guides: 90–96 °C water, Maillard browning (> 200 °C), ~1 hr ground freshness.",
          "معيار جمعية القهوة المختصة (SCA 310): حرارة ٩٠–٩٦ °م، وتفاعلات التحمير، وطزاجة البن المطحون نحو ساعة.")}</li>
        <li>{t("US National Coffee Association: cherry processing (washed vs natural) and roast level vs caffeine.",
          "الجمعية الوطنية الأمريكية للقهوة: المعالجة المغسولة والطبيعية وعلاقة التحميص بالكافيين.")}</li>
        <li>{t("Mayo Clinic & Farah: ~63 mg caffeine in 30 mL espresso vs ~96 mg in 237 mL filter; Arabica (0.9–1.3%) vs Robusta (1.5–2.5%).",
          "مايو كلينك ودراسة فرح: نحو ٦٣ ملغ كافيين في ٣٠ مل إسبريسو مقابل ٩٦ ملغ في ٢٣٧ مل مفلترة؛ والأرابيكا مقابل الروبوستا.")}</li>
      </ul>
    </details>
  </div>;
}
