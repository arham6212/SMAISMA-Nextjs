"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { findProduct, type Product } from "../lib/catalogue";
import { ingredientName } from "../lib/menu-copy";
import type { ProductProperties, TasteAttribute, Translation } from "../lib/menu-schema";
import { beanProfileFor, beanProfiles, productStories } from "../lib/product-stories";
import { Arrow, Photo, useLocale } from "./ui";

type MeterKey = TasteAttribute | keyof Pick<ProductProperties,
  "matchaIntensity" | "earthiness" | "chocolateIntensity" | "carbonation" | "mintFreshness" | "thickness" | "richness" | "teaIntensity">;

const meterStyle: Record<MeterKey, { label: Translation; color: string }> = {
  sweetness: { label: ["Sweet", "حلو"], color: "#bd7945" },
  creaminess: { label: ["Creamy", "كريمي"], color: "#e5c6a3" },
  intensity: { label: ["Bold", "قوي"], color: "#6b3822" },
  bitterness: { label: ["Bitter", "مُر"], color: "#281b13" },
  fruitiness: { label: ["Fruity", "فاكهي"], color: "#c85a68" },
  tartness: { label: ["Tangy", "حامض"], color: "#b0993a" },
  matchaIntensity: { label: ["Matcha", "ماتشا"], color: "#718d42" },
  earthiness: { label: ["Earthy", "ترابي"], color: "#7a6a3e" },
  chocolateIntensity: { label: ["Cocoa", "كاكاو"], color: "#69402b" },
  carbonation: { label: ["Fizz", "فوران"], color: "#6fa8bb" },
  mintFreshness: { label: ["Mint", "نعناع"], color: "#4f9a6b" },
  thickness: { label: ["Thick", "كثيف"], color: "#a87b5c" },
  richness: { label: ["Rich", "غني"], color: "#8a5634" },
  teaIntensity: { label: ["Tea", "شاي"], color: "#aa6b32" },
};

const isCoffee = ({ category, source }: Product) => category.endsWith("-coffee") ||
  source.ingredients.some((item) => /\b(coffee|espresso)\b/i.test(item));

function meterKeys(product: Product): MeterKey[] {
  const { properties: p, taste, kind } = product.source;
  if (kind === "dessert") return ["sweetness", "creaminess", "intensity"];
  if (p.matchaIntensity != null) return ["matchaIntensity", "earthiness", "creaminess", "sweetness"];
  if (p.chocolateIntensity != null) return ["chocolateIntensity", "sweetness", "creaminess", "bitterness"];
  if (p.carbonation != null) return ["fruitiness", "sweetness", "carbonation", "mintFreshness"];
  if (p.thickness != null) return ["sweetness", "creaminess", "thickness", p.primaryFlavour === "strawberry" ? "fruitiness" : "richness"];
  if (p.teaIntensity != null) return p.fruitFlavour ? ["fruitiness", "sweetness", "teaIntensity", "tartness"] : ["teaIntensity", "bitterness", "sweetness", "tartness"];
  if (isCoffee(product)) return taste.creaminess ? ["sweetness", "creaminess", "intensity", "bitterness"] : ["intensity", "bitterness", "sweetness", "tartness"];
  return [];
}

function meterValue(product: Product, key: MeterKey) {
  const { taste, properties } = product.source;
  return key in taste ? taste[key as TasteAttribute] : properties[key as keyof ProductProperties] as number | null | undefined;
}

const MILK = /\b(milk|cream|butter|buttermilk|ice cream|cream cheese)\b/i;

export function StoryChips({ product }: { product: Product }) {
  const { t, language } = useLocale();
  const { source } = product;
  const number = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en");
  const temps = source.customerConfirmed?.temperatures ?? [...new Set(source.variants.map(({ temperature }) => temperature))];
  const chips: string[] = [];
  if (temps.includes("hot") && temps.includes("iced")) chips.push(t("Iced or hot", "مثلج أو ساخن"));
  else if (temps.includes("hot")) chips.push(t("Served hot", "يُقدَّم ساخناً"));
  else if (temps.includes("iced")) chips.push(t("Served iced", "يُقدَّم مثلجاً"));
  else if (temps.includes("chilled")) chips.push(t("Served chilled", "يُقدَّم بارداً"));
  const volumes = [...new Set(source.variants.flatMap(({ volumeMl }) => volumeMl ? [volumeMl] : []))].sort((a, b) => a - b);
  if (volumes.length) {
    const size = volumes.map((value) => number.format(value)).join("–");
    chips.push(source.properties.volumeBasis === "whole pot"
      ? t(`About ${size} mL pot`, `إبريق بحوالي ${size} مل`)
      : t(`About ${size} mL`, `حوالي ${size} مل`));
  }
  // Hints come from the listed ingredients only; they never say what a product is free of.
  const items = [...source.ingredients, ...(source.referenceQuantities?.ingredients.map(({ name }) => name) ?? [])];
  if (items.some((item) => MILK.test(item))) chips.push(t("Contains milk", "يحتوي على الحليب"));
  if (items.some((item) => /pistachio/i.test(item))) chips.push(t("Contains nuts", "يحتوي على مكسرات"));
  if (items.some((item) => /\beggs?\b/i.test(item))) chips.push(t("Contains egg", "يحتوي على البيض"));
  if (items.some((item) => /\b(flour|biscuit|Biscoff)\b/i.test(item))) chips.push(t("Contains gluten", "يحتوي على الغلوتين"));
  if (!chips.length) return null;
  return <ul className="story-chips" aria-label={t("Quick facts", "معلومات سريعة")}>
    {chips.map((chip) => <li key={chip}>{chip}</li>)}
  </ul>;
}

const layerColors: Record<string, string> = {
  water: "#b9d6de", "ground coffee": "#5a3a26", "finely ground coffee": "#4a2a1a", cardamom: "#9fae6a", "black tea": "#7a4a26",
  "mineral water": "#b9d6de", "sparkling water": "#e2f1f0", "lime juice": "#b5cf74", "lemon juice": "#e8d36a", mint: "#4f9a6b",
  "brewed tea": "#aa6b32", cocoa: "#69402b", sugar: "#efe3cf", "sugar syrup": "#e7c98f", "matcha powder": "#718d42",
  "chocolate ice cream": "#69402b", "vanilla ice cream": "#f0e3c6", strawberries: "#da5265", "pistachio syrup": "#a2a970",
  flour: "#efe0c2", honey: "#d9a441", eggs: "#f2c95b", butter: "#f3d98a", cream: "#f6ecdc", "sour cream": "#efe6da",
  "cream cheese": "#f3e6d0", "biscuit crumbs": "#b9783f", buttermilk: "#efe8db", "ice cream": "#f3e6d0", milk: "#f1e7d5",
  "strawberry syrup": "#da5265", "blueberry syrup": "#4d67ba", "watermelon syrup": "#e16a75", "pomegranate syrup": "#b63754",
  "peach syrup": "#d9984f", "passion fruit syrup": "#e9a43c", vanilla: "#e5d5b0", saffron: "#e0a23a",
};
const fallbackColors = ["#c9a37a", "#a87b5c", "#e5c6a3", "#8a5634"];

function insideParts(product: Product) {
  const reference = product.source.referenceQuantities;
  if (!reference) return undefined;
  const layers = product.source.variants[0]?.ingredientLayers ?? [];
  const measured = reference.ingredients.filter(({ amount }) => amount);
  const total = measured.reduce((sum, { amount }) => sum + (amount ?? 0), 0);
  let parts = measured.map(({ name, amount }) => ({
    name, share: (amount ?? 0) / total * 100,
    color: layers.find(({ ingredient }) => ingredient === name)?.color ?? layerColors[name],
  })).sort((a, b) => b.share - a.share);
  if (parts.length > 5) {
    const rest = parts.slice(4);
    parts = [...parts.slice(0, 4), { name: "other", share: rest.reduce((sum, { share }) => sum + share, 0), color: "#d8c7b4" }];
  }
  // Round to whole percentages that still add up to 100 (largest remainder).
  const rounded = parts.map((part, index) => ({ ...part, color: part.color ?? fallbackColors[index % 4], percent: Math.floor(part.share) }));
  let left = 100 - rounded.reduce((sum, { percent }) => sum + percent, 0);
  [...rounded].sort((a, b) => (b.share % 1) - (a.share % 1)).forEach((part) => { if (left > 0 && part.share >= 1) { part.percent++; left--; } });
  // Bottom-to-top order follows the reference layers when they exist.
  const order = (name: string) => { const index = layers.findIndex(({ ingredient }) => ingredient === name); return index < 0 ? 99 : index; };
  return { parts: rounded, stack: [...rounded].filter(({ share }) => share >= 1).sort((a, b) => order(a.name) - order(b.name)) };
}

export function StoryHeroNotes({ product }: { product: Product }) {
  const { localize, t } = useLocale();
  const story = productStories[product.id];
  if (!story?.notes.length) return null;
  return <ul className="story-hero-notes" aria-label={t("Tasting notes", "إيحاءات المذاق")}>
    {story.notes.map(({ name, from, color }) => <li key={name[0]}>
      <span aria-hidden="true" style={{ backgroundColor: color }} />
      <div>
        <b>{localize(name)}</b>
        <small>{localize(from)}</small>
      </div>
    </li>)}
  </ul>;
}

export function ProductStorySections({
  product,
  prepareHref,
  prepareTitle,
  prepareSubtitle,
  specsCard,
}: {
  product: Product;
  prepareHref?: string;
  prepareTitle?: string;
  prepareSubtitle?: string;
  specsCard?: ReactNode;
}) {
  const { t, localize, language } = useLocale();
  const story = productStories[product.id];
  const number = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en");
  const percent = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en", { style: "percent" });
  const dessert = product.source.kind === "dessert";
  const coffee = isCoffee(product) && !dessert;
  const meters = story ? meterKeys(product).flatMap((key) => {
    const value = meterValue(product, key);
    return value == null ? [] : [{ key, value, ...meterStyle[key] }];
  }) : [];
  const inside = insideParts(product);
  const bean = coffee ? beanProfiles[beanProfileFor[product.id] ?? "espresso"] : undefined;
  const pairings = product.source.pairings;
  const pairId = story?.pairWith && (pairings.length === 0 || pairings.includes(story.pairWith)) ? story.pairWith : pairings[0];
  const pair = findProduct(pairId);
  const basis = product.source.referenceQuantities?.basis;
  const stepLabels: Translation[] = dessert
    ? [["First bite", "أول قضمة"], ["Middle", "في المنتصف"], ["Finish", "الختام"]]
    : [["First sip", "أول رشفة"], ["Middle", "في المنتصف"], ["Finish", "الختام"]];

  if (!story) {
    if (!prepareHref && !specsCard) return null;
    return <section className="product-bento" aria-label={t("Drink details", "تفاصيل المشروب")}>
      <div className="bento-row bento-even">
        {prepareHref && <Link className="pd-card pd-card-cup pd-card-cup-guide-only" href={prepareHref} data-theme="dark">
          <div>
            <p className="eyebrow">{t("Interactive guide", "دليل تفاعلي")}</p>
            <h2>{prepareTitle}</h2>
            <p className="pd-guide-sub">{prepareSubtitle}</p>
          </div>
          <span className="pd-cup-guide-icon" aria-hidden="true"><Play size={17} /></span>
        </Link>}
        {specsCard}
      </div>
    </section>;
  }

  const cupCard = (inside && inside.parts.length > 0) || prepareHref ? <article className="pd-card pd-card-cup" data-theme="dark" aria-labelledby="story-inside">
    <p className="eyebrow">{t("What is inside", "ماذا يوجد في الداخل")}</p>
    <h2 id="story-inside">{inside && inside.parts.length > 0 ? localize(story.insideTitle) : prepareTitle}</h2>
    {inside && inside.parts.length > 0 && <>
      <div className="pd-cup-viz">
        <div className={`pd-vessel${dessert ? " plate" : ""}`} aria-hidden="true">
          {[...inside.stack].reverse().map(({ name, share, color }) => <span key={name} style={{ flexGrow: share, backgroundColor: color }} />)}
        </div>
        <ul>
          {inside.parts.map(({ name, percent: value, share, color }) => {
            const label = name === "other" ? t("Other", "مكونات أخرى") : localize(ingredientName(name));
            return <li key={name}>
              <i aria-hidden="true" style={{ backgroundColor: color }} />
              <span>{label.charAt(0).toLocaleUpperCase(language) + label.slice(1)}</span>
              <b>{share < 1 ? `<${percent.format(.01)}` : percent.format(value / 100)}</b>
            </li>;
          })}
        </ul>
      </div>
      <p className="pd-dark-note">{basis === "food_inputs"
        ? t("Approximate share by weight in a standard recipe, before baking.", "نسبة تقريبية بالوزن في وصفة قياسية قبل الطهي.")
        : basis === "brewed_drink"
          ? t("Approximate inputs used to brew it, from a standard recipe.", "مكونات التحضير التقريبية من وصفة قياسية.")
          : t("Approximate share from a standard recipe, before any ice.", "نسبة تقريبية من وصفة قياسية، دون الثلج.")}</p>
    </>}
    {prepareHref && <Link className="pd-cup-guide" href={prepareHref}>
      <span className="pd-cup-guide-icon" aria-hidden="true"><Play size={15} /></span>
      <span>
        <b>{prepareTitle}</b>
        <small>{prepareSubtitle}</small>
      </span>
      <Arrow />
    </Link>}
  </article> : null;

  const pairCard = pair ? <Link className="pd-card pd-card-pair" href={`/product/${pair.id}`} aria-labelledby="story-pair">
    {pair.image && <Photo name={pair.image} />}
    <div>
      <p className="eyebrow" id="story-pair">{t("Perfect with", "يتناغم مع")}</p>
      <h3>{localize(pair.name)}</h3>
      {story.pairNote && <small>{localize(story.pairNote)}</small>}
      <span className="pd-pair-cta">{pair.source.kind === "dessert" ? t("See dessert", "عرض الحلوى") : t("See drink", "عرض المشروب")} <Arrow /></span>
    </div>
  </Link> : null;

  return <section className="product-bento" aria-label={t("Tasting and craft breakdown", "تفاصيل المذاق والتحضير")}>
    <div className={`bento-row${cupCard ? " bento-split" : " bento-full"}`}>
      <article className="pd-card pd-card-sensory" aria-labelledby="story-taste">
        <div className="pd-card-head">
          <p className="eyebrow">{t("Taste in 3 seconds", "المذاق في ٣ ثوانٍ")}</p>
          <h2 id="story-taste">{localize(story.headline)}</h2>
        </div>
        {meters.length > 0 && <dl className="pd-bars" aria-label={t("Taste estimates on a 0 to 5 scale", "تقديرات المذاق من ٠ إلى ٥")}>
          {meters.map(({ key, value, label, color }) => {
            const name = key === "intensity" && coffee ? t("Strong", "قوي") : key === "intensity" && dessert ? t("Rich", "غني") : localize(label);
            return <div key={key}>
              <dt>
                <span>{name}</span>
                <span aria-label={`${name}: ${number.format(value)} ${t("out of", "من")} ${number.format(5)}`}>
                  {number.format(value)}/{number.format(5)}
                </span>
              </dt>
              <dd aria-hidden="true"><span style={{ inlineSize: `${value * 20}%`, backgroundColor: color }} /></dd>
            </div>;
          })}
        </dl>}
        <div className="pd-journey">
          <p className="eyebrow">{dessert ? t("Your bite, second by second", "قضمتك، ثانية بثانية") : t("Your sip, second by second", "رشفتك، ثانية بثانية")}</p>
          <ol>
            {story.journey.map((text, index) => <li key={index}>
              <span className="pd-step-num" aria-hidden="true">{number.format(index + 1)}</span>
              <div><b>{localize(stepLabels[index])}</b><p>{localize(text)}</p></div>
            </li>)}
          </ol>
        </div>
      </article>
      {cupCard}
    </div>

    {(bean || pairCard || specsCard) && <div className={`bento-row${bean ? " bento-split" : pairCard && specsCard ? " bento-even" : " bento-full"}`}>
      {bean && <article className="pd-card pd-card-bean" aria-labelledby="story-bean">
        <div className="pd-bean-head">
          <div>
            <p className="eyebrow">{t("Coffee in this cup", "القهوة في هذا الكوب")}</p>
            <h2 id="story-bean">{t("The bean", "الحبوب")}</h2>
          </div>
          <span className="pd-bean-tag">{localize(bean.title)}</span>
        </div>
        <dl className="pd-bean-stats">
          {bean.stats.map(([label, value]) => <div key={label[0]}><dt>{localize(label)}</dt><dd>{localize(value)}</dd></div>)}
        </dl>
        <div className="pd-roast-wrap">
          <div className="pd-roast-head">
            <span className="eyebrow">{t("Typical roast level", "درجة التحميص النموذجية")}</span>
            <small>{t("Ask the barista about today’s beans.", "اسأل الباريستا عن حبوب اليوم.")}</small>
          </div>
          <div className="pd-roast-bar" style={{ "--roast": `${bean.roast}%` } as CSSProperties} role="img"
            aria-label={t(`Roast marker at ${bean.roast} percent from light to dark`, `مؤشر التحميص عند ${number.format(bean.roast)}٪ من الخفيف إلى الداكن`)} />
          <div className="pd-roast-labels" aria-hidden="true"><span>{t("Light", "خفيف")}</span><span>{t("Medium", "متوسط")}</span><span>{t("Dark", "داكن")}</span></div>
        </div>
      </article>}
      {bean && (pairCard || specsCard) ? <div className="pd-side-col">
        {pairCard}
        {specsCard}
      </div> : <>
        {pairCard}
        {specsCard}
      </>}
    </div>}
  </section>;
}
