"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Coffee, CupSoda, Leaf, Milk, SlidersHorizontal, Snowflake, Thermometer, type LucideIcon } from "lucide-react";
import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { findProduct, type Product, type Translation } from "../lib/catalogue";
import { mojitoFlavors, recommendDrinks, tasteAttributes, type DrinkFamily, type OtherDrinkStyle, type Serving, type TeaStyle } from "../lib/drink-discovery";
import { ingredientName } from "../lib/menu-copy";
import type { TasteAttribute } from "../lib/menu-schema";
import { Arrow, Photo, Price, useLocale } from "./ui";

const tastes = [
  { value: "creamy", title: ["Smooth & creamy", "ناعم وكريمي"], note: ["A soft, full texture and gentle coffee flavor.", "قوام ناعم وممتلئ ونكهة قهوة خفيفة."], image: "spanish-latte" },
  { value: "bold", title: ["Bold & less sweet", "قوي وأقل حلاوة"], note: ["A more pronounced coffee flavor with less sweetness.", "نكهة قهوة أوضح مع حلاوة أقل."], image: "espresso-detail" },
  { value: "fruity", title: ["Bright & fruity", "منعش وفاكهي"], note: ["A lively taste that may remind you of berries or citrus.", "مذاق منعش قد يذكّرك بالتوت أو الحمضيات."], image: "menu/mojitos" },
] satisfies { value: "creamy" | "bold" | "fruity"; title: Translation; note: Translation; image: string }[];

type TasteChoice = typeof tastes[number]["value"];

const temperatures = [
  { value: "hot", title: ["Hot", "ساخن"], icon: Coffee },
  { value: "cold", title: ["Iced or chilled", "مثلج أو بارد"], icon: Snowflake },
  { value: "any", title: ["Either is fine", "أي منهما مناسب"], icon: Thermometer },
] satisfies { value: Serving; title: Translation; icon: typeof Coffee }[];

const drinkFamilies = [
  { value: "coffee", title: ["Coffee", "قهوة"], icon: Coffee },
  { value: "other", title: ["Other drinks", "مشروبات أخرى"], icon: CupSoda },
  { value: "any", title: ["Surprise me", "فاجئني"], icon: SlidersHorizontal },
] satisfies { value: DrinkFamily; title: Translation; icon: LucideIcon }[];

const otherStyles = [
  { value: "mojito", title: ["Sparkling mojito", "موهيتو فوار"], icon: CupSoda },
  { value: "tea", title: ["Tea or matcha", "شاي أو ماتشا"], icon: Leaf },
  { value: "creamy", title: ["Milkshake or cocoa", "ميلك شيك أو شوكولاتة ساخنة"], icon: Milk },
] satisfies { value: OtherDrinkStyle; title: Translation; icon: LucideIcon }[];

const teaChoices = [
  { value: "hot-tea", title: ["Classic hot tea", "شاي ساخن كلاسيكي"], icon: Coffee },
  { value: "fruit-iced-tea", title: ["Fruit iced tea", "شاي مثلج بنكهة الفاكهة"], icon: Snowflake },
  { value: "matcha", title: ["Creamy matcha", "ماتشا كريمية"], icon: Leaf },
  { value: "any", title: ["Any tea style", "أي نوع من الشاي"], icon: SlidersHorizontal },
] satisfies { value: TeaStyle; title: Translation; icon: LucideIcon }[];

const creamyChoices = [
  { value: "cold", title: ["A thick, chilled shake", "ميلك شيك بارد وكثيف"], icon: Snowflake },
  { value: "hot", title: ["A warm chocolate drink", "مشروب شوكولاتة دافئ"], icon: Coffee },
  { value: "any", title: ["Either is fine", "أي منهما مناسب"], icon: Milk },
] satisfies { value: Serving; title: Translation; icon: LucideIcon }[];

const fruitChoices = [
  ...mojitoFlavors.map((value) => {
    const [english, arabic] = ingredientName(value);
    return { value, title: [english.charAt(0).toUpperCase() + english.slice(1), arabic] as Translation, icon: CupSoda };
  }),
  { value: "", title: ["Any fruit", "أي فاكهة"] as Translation, icon: SlidersHorizontal },
];

const questions: Translation[] = [
  ["What are you in the mood for?", "ماذا تشتهي أن تشرب؟"],
  ["How should it taste?", "كيف تفضّل مذاقه؟"],
  ["Hot or cold?", "ساخن أم بارد؟"],
];

const lessons: Record<TasteChoice, [TasteAttribute, Translation][]> = {
  creamy: [
    ["creaminess", ["How soft and full it feels on the palate.", "مدى نعومة القوام وامتلائه في الفم."]],
    ["sweetness", ["How sweet it tastes with each sip.", "مدى الحلاوة التي تشعر بها في كل رشفة."]],
  ],
  bold: [
    ["intensity", ["How strongly the flavor comes through.", "مدى وضوح النكهة وقوتها."]],
    ["sweetness", ["How sweet it tastes with each sip.", "مدى الحلاوة التي تشعر بها في كل رشفة."]],
  ],
  fruity: [
    ["fruitiness", ["How clearly fruit comes through in the flavor.", "مدى وضوح الطابع الفاكهي في النكهة."]],
    ["tartness", ["The tang you might recognize from citrus.", "حموضة تشبه اللمسة التي تتذوّقها في الحمضيات."]],
  ],
};

export function Finder({ showResult }: { showResult: boolean }) {
  if (showResult) return <FinderFlow showResult />;
  return <Suspense fallback={<FinderFlow />}>
    <FinderEntry />
  </Suspense>;
}

function FinderEntry() {
  const edit = useSearchParams().get("edit") === "1";
  return <FinderFlow key={edit ? "edit" : "fresh"} restoreChoices={edit} />;
}

function FinderFlow({ showResult = false, restoreChoices = false }: { showResult?: boolean; restoreChoices?: boolean }) {
  const router = useRouter();
  const { t, localize } = useLocale();
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const movingStep = useRef(false);
  const [chosenTaste, setTaste] = useState<TasteChoice>();
  const [temperature, setTemperature] = useState<Serving>("any");
  const [family, setFamily] = useState<DrinkFamily>();
  const [otherStyle, setOtherStyle] = useState<OtherDrinkStyle>();
  const [teaStyle, setTeaStyle] = useState<TeaStyle>("any");
  const [creamyServing, setCreamyServing] = useState<Serving>("any");
  const [fruit, setFruit] = useState("");
  const [match, setMatch] = useState<string>();
  const [estimatedTemperature, setEstimatedTemperature] = useState(false);

  useEffect(() => {
    if (!showResult && !restoreChoices) return;
    const savedTaste = sessionStorage.getItem("smaisma-finder-taste");
    const savedTemperature = sessionStorage.getItem("smaisma-finder-temperature");
    setTaste(tastes.find(({ value }) => value === savedTaste)?.value);
    setTemperature(temperatures.find(({ value }) => value === savedTemperature)?.value ?? "any");
    const savedFamily = sessionStorage.getItem("smaisma-finder-family");
    setFamily(drinkFamilies.find(({ value }) => value === savedFamily)?.value);
    const savedStyle = sessionStorage.getItem("smaisma-finder-other-style");
    setOtherStyle(otherStyles.find(({ value }) => value === savedStyle)?.value);
    const savedTea = sessionStorage.getItem("smaisma-finder-tea-style");
    setTeaStyle(teaChoices.find(({ value }) => value === savedTea)?.value ?? "any");
    const savedCreamyServing = sessionStorage.getItem("smaisma-finder-creamy-serving");
    setCreamyServing(creamyChoices.find(({ value }) => value === savedCreamyServing)?.value ?? "any");
    const savedFruit = sessionStorage.getItem("smaisma-finder-fruit");
    setFruit(mojitoFlavors.find((value) => value === savedFruit) ?? "");
    if (showResult) {
      setMatch(sessionStorage.getItem("smaisma-finder") ?? "");
      setEstimatedTemperature(sessionStorage.getItem("smaisma-finder-temperature-estimate") === "1");
    }
  }, [showResult, restoreChoices]);

  useEffect(() => {
    if (movingStep.current) {
      heading.current?.focus({ preventScroll: true });
      movingStep.current = false;
    }
  }, [step]);

  function moveStep(next: number) {
    movingStep.current = true;
    setStep(next);
  }

  const lastStep = step === questions.length - 1;
  const other = family === "other";
  // No coffee on the menu is fruity (V60 tops out at 1/5), so coffee only offers creamy or bold.
  const tasteOptions = family === "coffee" ? tastes.filter(({ value }) => value !== "fruity") : tastes;
  const taste = tasteOptions.find(({ value }) => value === chosenTaste)?.value;
  const fruitStep = other && otherStyle === "mojito" && mojitoFlavors.length > 0;
  const teaStep = other && otherStyle === "tea";
  const creamyStep = other && otherStyle === "creamy";
  const preference = other ? otherStyle === "mojito" ? "fruity" : otherStyle === "creamy" ? "creamy" : undefined : taste;
  let serving = temperature;
  if (fruitStep) serving = "cold";
  if (teaStep) serving = teaStyle === "hot-tea" ? "hot" : teaStyle === "fruit-iced-tea" ? "cold" : "any";
  if (creamyStep) serving = creamyServing;
  const otherSelection = other && otherStyle ? { style: otherStyle, fruit, tea: teaStyle } : undefined;
  const canContinue = step === 0 ? Boolean(family) : other ? Boolean(otherStyle) : Boolean(taste);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canContinue) return;
    if (!lastStep) {
      moveStep(step + 1);
      return;
    }
    if (!family) return;
    const [recommendation] = recommendDrinks(preference, serving, family, otherSelection);
    sessionStorage.setItem("smaisma-finder-taste", taste ?? "");
    sessionStorage.setItem("smaisma-finder-temperature", temperature);
    sessionStorage.setItem("smaisma-finder-family", family);
    sessionStorage.setItem("smaisma-finder-other-style", otherStyle ?? "");
    sessionStorage.setItem("smaisma-finder-tea-style", teaStyle);
    sessionStorage.setItem("smaisma-finder-creamy-serving", creamyServing);
    sessionStorage.setItem("smaisma-finder-fruit", fruit);
    sessionStorage.setItem("smaisma-finder", recommendation?.product.id ?? "no-match");
    sessionStorage.setItem("smaisma-finder-temperature-estimate", recommendation?.estimatedTemperature ? "1" : "0");
    router.push("/finder/result");
  }

  if (showResult) {
    if (match === undefined) return <section className="container finder" aria-busy="true" />;
    const savedProduct = findProduct(match);
    const matches = match && (otherSelection || !other && taste) ? recommendDrinks(preference, serving, family, otherSelection) :
      savedProduct ? [{ product: savedProduct, estimatedTemperature }] : [];
    if (matches.length) return <FinderResult matches={matches} taste={preference} />;

    return <section className="container finder finder-empty">
      <h1>{match ? t("No match for those choices", "لا يوجد مشروب يطابق اختياراتك") : t("Find your drink", "اعثر على مشروبك")}</h1>
      <div className="button-row">
        <Link className="button" href="/finder">{t("Choose your preferences", "اختر تفضيلاتك")} <Arrow /></Link>
        <Link className="button secondary" href="/menu">{t("Browse the menu", "تصفّح القائمة")}</Link>
      </div>
    </section>;
  }

  let question = questions[step];
  if (other && step === 1) question = ["Which kind of drink?", "أي نوع من المشروبات تفضّل؟"];
  if (lastStep && fruitStep) question = ["Which fruit sounds good?", "أي نكهة فاكهة تفضّل؟"];
  if (lastStep && teaStep) question = ["Which tea style sounds good?", "أي نوع من الشاي تفضّل؟"];
  if (lastStep && creamyStep) question = ["What sounds better right now?", "ماذا تفضّل الآن؟"];
  return <section className="container finder finder-quiz">
    <div className="finder-intro">
      <div className="finder-progress">
        <span>{t("Drink Finder", "دليل المشروبات")}</span>
        <span>{t(`Question ${step + 1} of ${questions.length}`, `السؤال ${step + 1} من ${questions.length}`)}</span>
      </div>
      <h1 id="finder-question" tabIndex={-1} ref={heading}>{localize(question)}</h1>
    </div>
    <form className="finder-form" onSubmit={submit}>
      {step === 0 && <FinderChoices name="drink-family" options={drinkFamilies} selected={family} onSelect={setFamily} />}
      {step === 1 && other && <FinderChoices name="other-drink-style" options={otherStyles} selected={otherStyle} onSelect={setOtherStyle} />}
      {step === 1 && !other && <fieldset className="finder-taste-grid" aria-labelledby="finder-question">
        {tasteOptions.map(({ value, title, note, image }) => <label key={value} className="finder-taste">
          <input type="radio" name="taste" value={value} required checked={taste === value} onChange={() => setTaste(value)} />
          <span className="finder-taste-card">
            <Photo name={image} eager />
            <span className="finder-taste-copy">
              <strong>{localize(title)}</strong>
              <small>{localize(note)}</small>
            </span>
            <span className="finder-check" aria-hidden="true"><Check size={14} /></span>
          </span>
        </label>)}
      </fieldset>}
      {lastStep && fruitStep && <FinderChoices name="mojito-fruit" options={fruitChoices} selected={fruit} onSelect={setFruit} />}
      {lastStep && teaStep && <FinderChoices name="tea-style" options={teaChoices} selected={teaStyle} onSelect={setTeaStyle} />}
      {lastStep && creamyStep && <FinderChoices name="creamy-serving" options={creamyChoices} selected={creamyServing} onSelect={setCreamyServing} />}
      {lastStep && !fruitStep && !teaStep && !creamyStep &&
        <FinderChoices name="temperature" options={temperatures} selected={temperature} onSelect={setTemperature} />}
      <div className="finder-actions">
        {step > 0 && <button type="button" className="text-link" onClick={() => moveStep(step - 1)}>{t("Previous question", "السؤال السابق")}</button>}
        <button type="submit" className="button" disabled={!canContinue}>
          {lastStep ? t("Show matches", "اعرض المشروبات المناسبة") : t("Continue", "متابعة")} <Arrow />
        </button>
      </div>
    </form>
  </section>;
}

function FinderChoices<T extends string>({ name, options, selected, onSelect }: {
  name: string;
  options: { value: T; title: Translation; icon: LucideIcon }[];
  selected?: T;
  onSelect: (value: T) => void;
}) {
  const { localize } = useLocale();
  return <fieldset className="finder-taste-grid" aria-labelledby="finder-question">
    {options.map(({ value, title, icon: Icon }) => <label key={value} className="finder-taste">
      <input type="radio" name={name} value={value} checked={selected === value} onChange={() => onSelect(value)} />
      <span className="finder-taste-card">
        <span className="finder-temperature-icon"><Icon aria-hidden="true" size={21} /></span>
        <strong>{localize(title)}</strong>
        <span className="finder-check" aria-hidden="true"><Check size={14} /></span>
      </span>
    </label>)}
  </fieldset>;
}

function FinderResult({ matches, taste }: { matches: { product: Product; estimatedTemperature: boolean }[]; taste?: TasteChoice }) {
  const { t, localize } = useLocale();
  const [showAll, setShowAll] = useState(false);
  const [{ product }] = matches;
  const multiple = matches.length > 1;
  const estimatedTemperature = matches.some((match) => match.estimatedTemperature);
  const shownMatches = showAll ? matches : matches.slice(0, 3);
  const choice = tastes.find(({ value }) => value === taste);
  const focus = taste ?? (product.source.tags.includes("fruity") ? "fruity" : (product.source.taste.creaminess ?? 0) >= 3 ? "creamy" : "bold");
  const metrics = lessons[focus].flatMap(([key, explanation]) => {
    const score = product.source.taste[key];
    const label = tasteAttributes.find(([attribute]) => attribute === key)?.[1];
    return score != null && label ? [{ key, label, score, explanation }] : [];
  });

  return <section className="container finder finder-result">
    {multiple ? <div className="finder-ranked">
      <h1>{t("Your drink matches", "المشروبات المناسبة لك")}</h1>
      <ol id="finder-ranked-list" className="finder-ranked-list">
        {shownMatches.map(({ product: item }, index) => <li key={item.id}>
          <Link href={`/product/${item.id}`}>
            {item.image && <Photo name={item.image} />}
            <span>{index === 0 && <small>{t("Best match", "الأقرب لذوقك")}</small>}
              <strong>{localize(item.name)}</strong>
            </span>
            {item.price !== undefined && <Price amount={item.price} />}
            <Arrow />
          </Link>
        </li>)}
      </ol>
      {matches.length > 3 && <button type="button" className="text-link finder-more" aria-expanded={showAll}
        aria-controls="finder-ranked-list" onClick={() => setShowAll(!showAll)}>
        {showAll ? t("Show fewer drinks", "اعرض مشروبات أقل") : t(`Show ${matches.length - 3} more drinks`, `اعرض ${matches.length - 3} مشروبات أخرى`)}
      </button>}
    </div> : <div className="finder-match" data-theme="dark">
      {product.image && <div className="finder-match-visual"><Photo name={product.image} eager /></div>}
      <div className="finder-match-copy">
        <p className="eyebrow">{t("Your drink match", "مشروبك المناسب")}</p>
        <h1>{localize(product.name)}</h1>
        <p>{localize(product.profile)}</p>
        {product.price !== undefined && <div className="finder-match-price">
          <Price amount={product.price} /> <small>{t("Base menu price", "السعر الأساسي في القائمة")}</small>
        </div>}
        <Link className="button" href={`/product/${product.id}`}>{t("View drink", "اعرض المشروب")} <Arrow /></Link>
      </div>
    </div>}
    {metrics.length > 0 && <div className="finder-learning">
      <div className="finder-learning-heading">
        <h2>{multiple ? t("Why the top drink fits", "لماذا يناسبك الاختيار الأول؟") :
          choice ? t("Why it fits", "لماذا يناسبك؟") : t("Taste profile", "خصائص المذاق")}</h2>
        <p>{choice && <>{localize(choice.title)} · </>}{t("Estimated taste", "تقدير المذاق")}</p>
      </div>
      <ul className="finder-metrics">
        {metrics.map(({ key, label, score, explanation }) => <li key={key}>
          <p className="finder-metric-heading"><span>{localize(label)}</span><span>{score}/5</span></p>
          <meter aria-hidden="true" min={0} max={5} value={score}>{score}/5</meter>
          <p className="finder-metric-note">{localize(explanation)}</p>
        </li>)}
      </ul>
    </div>}
    {estimatedTemperature && <p className="finder-temperature-note">{t("Ask the team to confirm your preferred serving temperature.", "اسأل الفريق عن درجة حرارة التقديم التي تفضّلها.")}</p>}
    <div className="finder-result-actions">
      <Link className="text-link" href="/finder?edit=1">{t("Adjust my choices", "عدّل اختياراتي")}</Link>
      <Link className="text-link" href={`/compare?left=${product.id}`}>{t("Compare with another drink", "قارن مع مشروب آخر")} <Arrow /></Link>
    </div>
  </section>;
}
