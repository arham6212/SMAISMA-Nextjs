"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftRight, Check, Coffee, CupSoda, Leaf, Milk, RotateCcw, SlidersHorizontal, Snowflake, Sparkles, Thermometer, type LucideIcon } from "lucide-react";
import { Suspense, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { comparable, findProduct, type Product, type Translation } from "../lib/catalogue";
import { drinkFacts } from "../lib/compare";
import { mojitoFlavors, recommendDrinks, tasteAttributes, type DrinkFamily, type OtherDrinkStyle, type Serving, type TeaStyle } from "../lib/drink-discovery";
import { useSavedMenu, SaveItem } from "./saved-menu";
import { ingredientName, temperatureNames } from "../lib/menu-copy";
import type { TasteAttribute } from "../lib/menu-schema";
import { Arrow, MenuPhoto, Price, useLocale } from "./ui";

const tastes = [
  { value: "creamy", title: ["Smooth & creamy", "ناعم وكريمي"], note: ["A soft, full texture and gentle coffee flavor.", "قوام ناعم وممتلئ ونكهة قهوة خفيفة."], image: "spanish-latte" },
  { value: "bold", title: ["Bold & less sweet", "قوي وأقل حلاوة"], note: ["A more pronounced coffee flavor with less sweetness.", "نكهة قهوة أوضح مع حلاوة أقل."], image: "espresso-detail" },
  { value: "fruity", title: ["Bright & fruity", "منعش وفاكهي"], note: ["A lively taste that may remind you of berries or citrus.", "مذاق منعش قد يذكّرك بالتوت أو الحمضيات."], image: "menu/mojitos" },
] satisfies { value: "creamy" | "bold" | "fruity"; title: Translation; note: Translation; image: string }[];

type TasteChoice = typeof tastes[number]["value"];

interface ChoiceOption<T extends string> {
  value: T;
  title: Translation;
  note?: Translation;
  icon: LucideIcon;
}

const drinkFamilies: ChoiceOption<DrinkFamily>[] = [
  { value: "coffee", title: ["Coffee", "قهوة"], note: ["Espresso, milk classics & pour-over", "إسبريسو ومشروبات الحليب والتقطير"], icon: Coffee },
  { value: "other", title: ["Other drinks", "مشروبات أخرى"], note: ["Mojitos, teas, matcha & shakes", "موهيتو وشاي وماتشا وميلك شيك"], icon: CupSoda },
  { value: "any", title: ["Surprise me", "فاجئني"], note: ["Search the entire drink menu", "ابحث في جميع المشروبات"], icon: Sparkles },
];

const temperatures: ChoiceOption<Serving>[] = [
  { value: "hot", title: ["Hot", "ساخن"], note: ["Warm espresso, tea & brewed cups", "إسبريسو دافئ وشاي ومقطّر"], icon: Coffee },
  { value: "cold", title: ["Iced or chilled", "مثلج أو بارد"], note: ["Served over ice or cold", "مقدّم مع الثلج أو بارداً"], icon: Snowflake },
  { value: "any", title: ["Either is fine", "أي منهما مناسب"], note: ["Show hot and cold options together", "اعرض الخيارات الساخنة والباردة"], icon: Thermometer },
];

const otherStyles: ChoiceOption<OtherDrinkStyle>[] = [
  { value: "mojito", title: ["Sparkling mojito", "موهيتو فوار"], note: ["Crisp botanicals & bright fruit", "منعش بنكهات الفواكه والحمضيات"], icon: CupSoda },
  { value: "tea", title: ["Tea or matcha", "شاي أو ماتشا"], note: ["Loose-leaf brews, iced tea or matcha", "شاي كلاسيكي أو مثلج أو ماتشا"], icon: Leaf },
  { value: "creamy", title: ["Milkshake or cocoa", "ميلك شيك أو شوكولاتة ساخنة"], note: ["Rich, velvety dessert-style cups", "قوام غني وكثيف لعشاق الحلاوة"], icon: Milk },
];

const teaChoices: ChoiceOption<TeaStyle>[] = [
  { value: "hot-tea", title: ["Classic hot tea", "شاي ساخن كلاسيكي"], icon: Coffee },
  { value: "fruit-iced-tea", title: ["Fruit iced tea", "شاي مثلج بنكهة الفاكهة"], icon: Snowflake },
  { value: "matcha", title: ["Creamy matcha", "ماتشا كريمية"], icon: Leaf },
  { value: "any", title: ["Any tea style", "أي نوع من الشاي"], icon: SlidersHorizontal },
];

const creamyChoices: ChoiceOption<Serving>[] = [
  { value: "cold", title: ["A thick, chilled shake", "ميلك شيك بارد وكثيف"], icon: Snowflake },
  { value: "hot", title: ["A warm chocolate drink", "مشروب شوكولاتة دافئ"], icon: Coffee },
  { value: "any", title: ["Either is fine", "أي منهما مناسب"], icon: Milk },
];

const fruitChoices: ChoiceOption<string>[] = [
  ...mojitoFlavors.map((value) => {
    const [english, arabic] = ingredientName(value);
    return { value, title: [english.charAt(0).toUpperCase() + english.slice(1), arabic] as Translation, icon: CupSoda };
  }),
  { value: "", title: ["Any fruit", "أي فاكهة"], icon: SlidersHorizontal },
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
  const params = useSearchParams();
  const edit = params.get("edit") === "1";
  const moodParam = params.get("mood");
  const initialMood = tastes.find(({ value }) => value === moodParam)?.value;
  return <FinderFlow key={edit ? "edit" : initialMood ?? "fresh"} restoreChoices={edit} initialMood={initialMood} />;
}

function FinderFlow({
  showResult = false,
  restoreChoices = false,
  initialMood,
}: {
  showResult?: boolean;
  restoreChoices?: boolean;
  initialMood?: TasteChoice;
}) {
  const router = useRouter();
  const { t, localize, language } = useLocale();
  const locale = language === "ar" ? "ar-QA" : "en";
  const num = (value: number, minDigits = 0) =>
    new Intl.NumberFormat(locale, { minimumIntegerDigits: minDigits || undefined }).format(value);

  const [step, setStep] = useState(initialMood ? 2 : 0);
  const heading = useRef<HTMLHeadingElement>(null);
  const movingStep = useRef(false);
  const [chosenTaste, setTaste] = useState<TasteChoice | undefined>(initialMood);
  const [temperature, setTemperature] = useState<Serving>("any");
  const [family, setFamily] = useState<DrinkFamily | undefined>(
    initialMood === "fruity" ? "any" : initialMood ? "coffee" : undefined,
  );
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

  const liveMatches = family ? recommendDrinks(preference, serving, family, otherSelection) : [];
  const liveCount = family ? liveMatches.length : comparable.length;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canContinue) return;
    if (!lastStep) {
      moveStep(step + 1);
      return;
    }
    if (!family) return;
    const [recommendation] = liveMatches;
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
    const filterTags = [
      family && localize(drinkFamilies.find((f) => f.value === family)?.title ?? ["", ""]),
      other && otherStyle ? localize(otherStyles.find((o) => o.value === otherStyle)?.title ?? ["", ""]) : undefined,
      taste ? localize(tastes.find((item) => item.value === taste)?.title ?? ["", ""]) : undefined,
      serving !== "any" ? localize(temperatures.find((item) => item.value === serving)?.title ?? ["", ""]) : undefined,
    ].filter((tag): tag is string => Boolean(tag));

    if (matches.length) return <FinderResult matches={matches} taste={preference} serving={serving} filterTags={filterTags} />;

    return <section className="container finder finder-empty">
      <p className="eyebrow">{t("Coffee Finder", "مكتشف القهوة")}</p>
      <h1>{match ? t("No match for those choices", "لا يوجد مشروب يطابق اختياراتك") : t("Find your drink", "اعثر على مشروبك")}</h1>
      <p className="finder-empty-note">{t("Try adjusting your taste or temperature to explore more options from our menu.", "جرّب تعديل المذاق أو درجة الحرارة لاستكشاف خيارات أكثر من قائمتنا.")}</p>
      <div className="button-row">
        <Link className="button" href={match ? "/finder?edit=1" : "/finder"}>{t("Choose your preferences", "اختر تفضيلاتك")} <Arrow /></Link>
        <Link className="button secondary" href="/menu">{t("Browse the menu", "تصفّح القائمة")}</Link>
      </div>
    </section>;
  }

  let question = questions[step];
  if (other && step === 1) question = ["Which kind of drink?", "أي نوع من المشروبات تفضّل؟"];
  if (lastStep && fruitStep) question = ["Which fruit sounds good?", "أي نكهة فاكهة تفضّل؟"];
  if (lastStep && teaStep) question = ["Which tea style sounds good?", "أي نوع من الشاي تفضّل؟"];
  if (lastStep && creamyStep) question = ["What sounds better right now?", "ماذا تفضّل الآن؟"];

  const familyLabel = family && drinkFamilies.find((f) => f.value === family)?.title;
  const secondLabel = other
    ? otherStyle && otherStyles.find((o) => o.value === otherStyle)?.title
    : taste && tastes.find((item) => item.value === taste)?.title;

  return <section className="container finder finder-quiz">
    <div className="finder-intro">
      <div className="finder-rail">
        <div className="finder-rail-meta">
          <span className="eyebrow">{t("Coffee Finder", "مكتشف القهوة")}</span>
          <span className="finder-step-count" aria-live="polite">
            {num(step + 1, 2)} <i>/</i> {num(questions.length, 2)}
          </span>
        </div>
        <div className="finder-segments" aria-hidden="true">
          {questions.map((_, idx) => <span key={idx} className={idx <= step ? "active" : undefined} />)}
        </div>
      </div>

      {step > 0 && (familyLabel || secondLabel) && <div className="finder-crumbs">
        {familyLabel && <button type="button" className="finder-crumb" onClick={() => moveStep(0)}>
          <span>{localize(familyLabel)}</span>
        </button>}
        {step > 1 && secondLabel && <button type="button" className="finder-crumb" onClick={() => moveStep(1)}>
          <span>{localize(secondLabel)}</span>
        </button>}
      </div>}

      <h1 id="finder-question" tabIndex={-1} ref={heading}>{localize(question)}</h1>
      <p className="finder-live-tally" aria-live="polite">
        <span>
          {liveCount === 0
            ? t("No drinks match these choices yet", "لا توجد مشروبات تطابق هذه الخيارات")
            : liveCount === 1
            ? t("1 matching drink", "مشروب واحد يطابق اختياراتك")
            : t(`${num(liveCount)} matching drinks`, `${num(liveCount)} مشروباً في القائمة يناسب اختياراتك`)}
        </span>
      </p>
    </div>

    <form className="finder-form" onSubmit={submit}>
      {step === 0 && <FinderChoices name="drink-family" options={drinkFamilies} selected={family} onSelect={setFamily} />}
      {step === 1 && other && <FinderChoices name="other-drink-style" options={otherStyles} selected={otherStyle} onSelect={setOtherStyle} />}
      {step === 1 && !other && <fieldset className="finder-taste-grid" aria-labelledby="finder-question">
        {tasteOptions.map(({ value, title, note, image }) => <label key={value} className="finder-taste">
          <input type="radio" name="taste" value={value} required checked={taste === value} onChange={() => setTaste(value)} />
          <span className="finder-taste-card finder-taste-photo-card">
            <MenuPhoto name={image} eager sizes="84px" />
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
        {step > 0 && <button type="button" className="text-link finder-back" onClick={() => moveStep(step - 1)}>{t("Previous", "السابق")}</button>}
        <button type="submit" className="button" disabled={!canContinue}>
          {lastStep
            ? liveCount === 0
              ? t("See results", "اعرض النتائج")
              : liveCount === 1
              ? t("Reveal your match", "اعرض مشروبك")
              : t(`Reveal ${num(liveCount)} matches`, `اعرض ${num(liveCount)} خيارات`)
            : t("Continue", "متابعة")} <Arrow />
        </button>
      </div>
    </form>
  </section>;
}

function FinderChoices<T extends string>({ name, options, selected, onSelect }: {
  name: string;
  options: ChoiceOption<T>[];
  selected?: T;
  onSelect: (value: T) => void;
}) {
  const { localize } = useLocale();
  return <fieldset className="finder-taste-grid" aria-labelledby="finder-question">
    {options.map(({ value, title, note, icon: Icon }) => <label key={value} className="finder-taste">
      <input type="radio" name={name} value={value} checked={selected === value} onChange={() => onSelect(value)} />
      <span className={`finder-taste-card${note ? " finder-taste-photo-card" : ""}`}>
        <span className="finder-temperature-icon"><Icon aria-hidden="true" size={20} /></span>
        <span className="finder-taste-copy">
          <strong>{localize(title)}</strong>
          {note && <small>{localize(note)}</small>}
        </span>
        <span className="finder-check" aria-hidden="true"><Check size={14} /></span>
      </span>
    </label>)}
  </fieldset>;
}

function FinderResult({
  matches,
  taste,
  serving,
  filterTags,
}: {
  matches: { product: Product; estimatedTemperature: boolean }[];
  taste?: TasteChoice;
  serving: Serving;
  filterTags: string[];
}) {
  const { t, localize, language } = useLocale();
  const locale = language === "ar" ? "ar-QA" : "en";
  const num = (value: number, minDigits = 0) =>
    new Intl.NumberFormat(locale, { minimumIntegerDigits: minDigits || undefined }).format(value);
  const pct = (value: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(value);

  const [showAll, setShowAll] = useState(false);
  const [{ product }] = matches;
  const saved = useSavedMenu();
  const second = matches[1]?.product;
  const alternatives = matches.slice(1);
  const shownAlternatives = showAll ? alternatives : alternatives.slice(0, 3);
  const estimatedTemperature = matches.some((match) => match.estimatedTemperature);

  const focus = taste ?? (product.source.tags.includes("fruity") ? "fruity" : (product.source.taste.creaminess ?? 0) >= 3 ? "creamy" : "bold");
  const metrics = lessons[focus].flatMap(([key, explanation]) => {
    const score = product.source.taste[key];
    const label = tasteAttributes.find(([attribute]) => attribute === key)?.[1];
    return score != null && label ? [{ key, label, score, explanation }] : [];
  });

  const facts = drinkFacts(product);
  const matchedVariant = serving === "any"
    ? product.source.variants[0]
    : product.source.variants.find((variant) =>
      serving === "cold" ? ["iced", "chilled"].includes(variant.temperature) : variant.temperature === "hot",
    );
  const specs: string[] = [];
  if (matchedVariant?.temperature) specs.push(localize(temperatureNames[matchedVariant.temperature]));
  const volume = matchedVariant?.volumeMl ?? facts.volumeMl;
  if (volume) specs.push(t(`~${num(volume)} mL`, `~${num(volume)} مل`));
  if (facts.espressoShare != null) specs.push(t(`${pct(facts.espressoShare)} espresso`, `${pct(facts.espressoShare)} إسبريسو`));
  else if (facts.shots != null) {
    specs.push(language === "ar"
      ? (facts.shots === 1 ? "جرعة إسبريسو" : `${num(facts.shots)} جرعات`)
      : `${num(facts.shots)} ${facts.shots === 1 ? "shot" : "shots"}`);
  }

  return <section className="container finder finder-result">
    <div className="finder-spotlight" data-theme="dark">
      <div className="finder-spotlight-visual">
        {product.image
          ? <MenuPhoto name={product.image} eager sizes="(min-width: 700px) 460px, 100vw" />
          : <div className="finder-spotlight-fallback" aria-hidden="true"><Coffee size={42} /></div>}
        <span className="finder-spotlight-badge">{t("Best match", "الأقرب لذوقك")}</span>
      </div>

      <div className="finder-spotlight-copy">
        {filterTags.length > 0 && <ul className="finder-tag-list" aria-label={t("Your choices", "اختياراتك")}>
          {filterTags.map((tag) => <li key={tag}>{tag}</li>)}
        </ul>}
        <h1>{localize(product.name)}</h1>
        <p className="finder-spotlight-profile">{localize(product.profile)}</p>

        {(product.price !== undefined || specs.length > 0) && <div className="finder-spec-strip">
          {product.price !== undefined && <span className="finder-spec-price"><Price amount={product.price} /></span>}
          {specs.map((item) => <span key={item} className="finder-spec-item">{item}</span>)}
        </div>}

        <div className="finder-spotlight-actions">
          <Link className="button finder-spotlight-cta" href={`/product/${product.id}`}>
            {t("Explore drink", "اعرض المشروب")} <Arrow />
          </Link>
          <SaveItem product={product} saved={saved} detailed />
          <Link className="finder-compare-pill" href={second ? `/compare?left=${product.id}&right=${second.id}` : `/compare?left=${product.id}`}>
            <ArrowLeftRight size={14} aria-hidden="true" />
            <span>{second ? t("Compare top 2", "قارن الأفضل") : t("Compare", "قارن")}</span>
          </Link>
        </div>
      </div>
    </div>

    {metrics.length > 0 && <section className="finder-fit-card" aria-labelledby="finder-fit-title">
      <div className="finder-fit-head">
        <div>
          <h2 id="finder-fit-title">{t("Why it fits your cup", "لماذا يناسب ذوقك؟")}</h2>
        </div>
        <span className="finder-fit-scale">{t("Estimated · 0–5", "تقدير المذاق · ٠–٥")}</span>
      </div>
      <ul className="finder-fit-metrics">
        {metrics.map(({ key, label, score, explanation }) => <li key={key}>
          <div className="finder-fit-row">
            <strong>{localize(label)}</strong>
            <span>{num(score)} / {num(5)}</span>
          </div>
          <div className="finder-bar" aria-hidden="true">
            <span style={{ "--score": `${(score / 5) * 100}%` } as CSSProperties} />
          </div>
          <p>{localize(explanation)}</p>
        </li>)}
      </ul>
    </section>}
    {estimatedTemperature && <p className="finder-temperature-note">
      {t("Ask our barista to confirm your preferred serving temperature.", "اسأل الباريستا لتأكيد درجة حرارة التقديم التي تفضّلها.")}
    </p>}

    {alternatives.length > 0 && <section className="finder-runners" aria-labelledby="finder-runners-title">
      <div className="finder-runners-head">
        <div>
          <h2 id="finder-runners-title">{t("Other drinks you might like", "مشروبات أخرى قد تعجبك")}</h2>
        </div>
        <span className="finder-runners-count">{num(alternatives.length)} {alternatives.length === 1 ? t("option", "خيار") : t("options", "خيارات")}</span>
      </div>
      <ol id="finder-ranked-list" className="finder-ranked-list">
        {shownAlternatives.map(({ product: item }) => <li key={item.id}>
          <Link href={`/product/${item.id}`}>
            {item.image && <MenuPhoto name={item.image} sizes="88px" />}
            <span className="finder-rank-copy">
              <strong>{localize(item.name)}</strong>
              <small>{localize(item.profile)}</small>
            </span>
            {item.price !== undefined && <Price amount={item.price} />}
            <Arrow />
          </Link>
        </li>)}
      </ol>
      {alternatives.length > 3 && <button type="button" className="finder-more-btn" aria-expanded={showAll}
        aria-controls="finder-ranked-list" onClick={() => setShowAll(!showAll)}>
        {showAll ? t("Show fewer", "عرض أقل") : t(`Show ${num(alternatives.length - 3)} more`, `عرض ${num(alternatives.length - 3)} أخرى`)}
      </button>}
    </section>}

    <div className="finder-result-actions">
      <Link className="finder-util-link" href="/finder?edit=1">{t("Adjust my choices", "عدّل اختياراتي")}</Link>
      <Link className="finder-util-link" href="/finder">
        <RotateCcw size={14} aria-hidden="true" />
        <span>{t("Start over", "ابدأ من جديد")}</span>
      </Link>
    </div>
  </section>;
}
