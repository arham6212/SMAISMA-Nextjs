"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowLeftRight, Check, ChevronLeft, Pencil, Coffee, CupSoda, Milk, RotateCcw, SlidersHorizontal, Snowflake, Sparkles, Thermometer, type LucideIcon } from "lucide-react";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { comparable, type Translation } from "../lib/catalogue";
import { drinkFacts } from "../lib/compare";
import { mojitoFlavors, recommendDrinks, tasteAttributes, type DrinkFamily, type OtherDrinkStyle, type Serving, type TeaStyle } from "../lib/drink-discovery";
import { useSavedMenu, SaveItem } from "./saved-menu";
import { ingredientName, temperatureNames } from "../lib/menu-copy";
import { CompareDialog, CounterCard, DrinkPrice, servings } from "./compare-dialogs";
import "./finder.css";
import { Arrow, MenuPhoto, useLocale } from "./ui";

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
  icon?: LucideIcon;
  image?: string;
}

const drinkFamilies: ChoiceOption<DrinkFamily>[] = [
  { value: "coffee", title: ["Coffee", "قهوة"], note: ["Espresso, milk classics & pour-over", "إسبريسو ومشروبات الحليب والتقطير"], image: "home/espresso" },
  { value: "other", title: ["Other drinks", "مشروبات أخرى"], note: ["Mojitos, teas, matcha & shakes", "موهيتو وشاي وماتشا وميلك شيك"], image: "menu/strawberry-mojito" },
  { value: "any", title: ["Open to anything", "كل الخيارات"], note: ["Search the entire drink menu", "ابحث في جميع المشروبات"], icon: Sparkles },
];

const temperatures: ChoiceOption<Serving>[] = [
  { value: "hot", title: ["Hot", "ساخن"], note: ["Warm espresso, tea & brewed cups", "إسبريسو دافئ وشاي ومقطّر"], icon: Coffee },
  { value: "cold", title: ["Iced or chilled", "مثلج أو بارد"], note: ["Served over ice or cold", "مقدّم مع الثلج أو بارداً"], icon: Snowflake },
  { value: "any", title: ["Either is fine", "أي منهما مناسب"], note: ["Show hot and cold options together", "اعرض الخيارات الساخنة والباردة"], icon: Thermometer },
];

const otherStyles: ChoiceOption<OtherDrinkStyle>[] = [
  { value: "mojito", title: ["Sparkling mojito", "موهيتو فوار"], note: ["Crisp botanicals & bright fruit", "منعش بنكهات الفواكه والحمضيات"], image: "menu/mojitos" },
  { value: "tea", title: ["Tea or matcha", "شاي أو ماتشا"], note: ["Loose-leaf brews, iced tea or matcha", "شاي كلاسيكي أو مثلج أو ماتشا"], image: "matcha-latte" },
  { value: "creamy", title: ["Milkshake or cocoa", "ميلك شيك أو شوكولاتة ساخنة"], note: ["Rich, velvety dessert-style cups", "قوام غني وكثيف لعشاق الحلاوة"], image: "menu/chocolate-milkshake" },
];

const teaChoices: ChoiceOption<TeaStyle>[] = [
  { value: "hot-tea", title: ["Classic hot tea", "شاي ساخن كلاسيكي"], image: "menu/teapot" },
  { value: "fruit-iced-tea", title: ["Fruit iced tea", "شاي مثلج بنكهة الفاكهة"], image: "menu/peach-iced-tea" },
  { value: "matcha", title: ["Creamy matcha", "ماتشا كريمية"], image: "matcha-latte" },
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
    const image = comparable.find(item => item.category === "mojitos" && item.source.properties.fruitFlavour === value)?.image;
    return { value, title: [english.charAt(0).toUpperCase() + english.slice(1), arabic] as Translation, image, icon: CupSoda };
  }),
  { value: "any", title: ["Any fruit", "أي فاكهة"], icon: SlidersHorizontal },
];

const questions: Translation[] = [
  ["What are you in the mood for?", "ماذا تشتهي أن تشرب؟"],
  ["How should it taste?", "كيف تفضّل مذاقه؟"],
  ["Hot or cold?", "ساخن أم بارد؟"],
];

// Arabic counts: one, two, 3 to 10 with a plural noun, then 11 and up with a singular one.
const arabicMatches = (count: number, digits: string) =>
  count === 1 ? "خيار واحد" : count === 2 ? "خياران" : count % 100 >= 3 && count % 100 <= 10 ? `${digits} خيارات` : `${digits} خياراً`;

type Option = ChoiceOption<string>;
const storageKey = "smaisma-finder-answers";

function answers(params: URLSearchParams) {
  const mood = tastes.find(item => item.value === params.get("mood"));
  const group = params.get("family") ?? (mood && (mood.value === "fruity" ? "any" : "coffee"));
  const family = drinkFamilies.find(item => item.value === group);
  const tasteOptions = tastes.filter(option => family?.value !== "coffee" || option.value !== "fruity");
  const other = family?.value === "other";
  const styleId = params.get("style") ?? mood?.value;
  const taste = !other ? tasteOptions.find(item => item.value === styleId) : undefined;
  const style = other ? otherStyles.find(item => item.value === styleId) : undefined;
  const second = style ?? taste;
  const last = style?.value === "tea" ? teaChoices : style?.value === "creamy" ? creamyChoices :
    style?.value === "mojito" && mojitoFlavors.length ? fruitChoices : temperatures;
  const finish = last.find(item => item.value === params.get("finish"));
  const selected = [family, second, finish];
  const step = !family || params.get("step") === "1" ? 0 : !second || params.get("step") === "2" ? 1 : 2;
  const options: Option[] = step === 0 ? drinkFamilies : step === 1 ? other ? otherStyles : tasteOptions : last;
  const preference = style?.value === "mojito" ? "fruity" : style?.value === "creamy" ? "creamy" : taste?.value;

  function resolve(value?: string) {
    const tea = teaChoices.find(item => item.value === value)?.value ?? "any";
    const serving: Serving = style?.value === "mojito" ? "cold" :
      style?.value === "tea" ? tea === "hot-tea" ? "hot" : tea === "fruit-iced-tea" ? "cold" : "any" :
      value === "hot" || value === "cold" ? value : "any";
    const fruit = style?.value === "mojito" && value !== "any" ? value : undefined;
    const matches = recommendDrinks(preference, serving, family?.value, style ? { style: style.value, fruit, tea } : undefined);
    return { matches, serving };
  }

  function href(index: number, choice?: Option) {
    const query = new URLSearchParams();
    const changed = choice && selected[index]?.value !== choice.value;
    selected.forEach((item, i) => {
      const answer = i === index && choice ? choice : changed && i > index ? undefined : item;
      if (answer) query.set(["family", "style", "finish"][i], answer.value);
    });
    if (choice && index === 2) return `/finder/result?${query}`;
    query.set("step", String(index + (choice ? 2 : 1)));
    return `/finder?${query}`;
  }
  return { selected, options, family, style, preference, step, resolve, href };
}

// Keep the previous session-based result and edit links usable.
function previousChoices() {
  try {
    const read = (key: string) => sessionStorage.getItem("smaisma-finder-" + key);
    const saved = sessionStorage.getItem(storageKey);
    if (saved) return saved;
    const family = read("family");
    if (!family) return "";
    const style = read(family === "other" ? "other-style" : "taste") ?? "";
    const key = family !== "other" ? "temperature" : style === "tea" ? "tea-style" : style === "mojito" ? "fruit" : "creamy-serving";
    return new URLSearchParams({ family, style, finish: read(key) || "any" }).toString();
  } catch { return ""; }
}

function BackLink({ href }: { href: string }) {
  const { t } = useLocale();
  return <Link className="icon-button header-back" href={href} aria-label={t("Back", "رجوع")}>
    <ChevronLeft className="directional" />
  </Link>;
}

function FinderBackLink() {
  const result = usePathname().endsWith("/result");
  const params = useSearchParams();
  const { step, href, family } = answers(new URLSearchParams(params.toString()));
  if (result) return <BackLink href={family ? href(2) : "/finder?edit=1&step=3"} />;
  return <BackLink href={step ? href(step - 1) : "/"} />;
}

export function FinderBack() {
  return <Suspense fallback={<span className="icon-button header-back" aria-hidden="true" />}>
    <FinderBackLink />
  </Suspense>;
}

export function Finder({ showResult }: { showResult: boolean }) {
  return <Suspense fallback={<div className="container finder-loading" aria-busy="true" />}>
    <FinderContent showResult={showResult} />
  </Suspense>;
}

function FinderContent({ showResult }: { showResult: boolean }) {
  const { t, localize, language } = useLocale();
  const params = useSearchParams();
  const restore = !params.has("family") && (showResult || params.has("edit"));
  const [stored, setStored] = useState<string>();
  useEffect(() => { if (restore) setStored(previousChoices()); }, [restore]);
  const query = new URLSearchParams(restore ? stored ?? "" : params.toString());
  if (params.has("edit")) query.set("step", params.get("step") ?? "1");
  const { selected, options, family, style, step, resolve, href, preference } = answers(query);
  const heading = useRef<HTMLHeadingElement>(null);
  const complete = selected.every(Boolean);
  const serialized = query.toString();
  useEffect(() => {
    if (showResult && complete) {
      try { sessionStorage.setItem(storageKey, serialized); } catch { /* The URL retains all choices. */ }
    }
  }, [showResult, complete, serialized]);
  useEffect(() => {
    if (!showResult && (step > 0 || params.has("step"))) {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [step, showResult, params]);

  if (restore && stored === undefined) return <div className="container finder-loading" aria-busy="true" />;
  const recap = <nav className="finder-recap" aria-label={t("Edit your answers", "عدّل اختياراتك")}>
    {selected.map((answer, index) => answer && (showResult || index < step) &&
      <Link key={index} href={href(index)}><Pencil size={13} aria-hidden="true" />{localize(answer.title)}</Link>)}
  </nav>;

  if (showResult) {
    const { matches, serving } = resolve(selected[2]?.value);
    if (!complete || !matches.length) return <section className="container finder-empty">
      <h1>{complete ? t("No match right now", "لا توجد نتيجة حالياً") : t("Find your drink", "اكتشف مشروبك")}</h1>
      <p>{t("Try a different choice or explore the full menu.", "جرّب خياراً آخر أو تصفّح القائمة كاملة.")}</p>
      {recap}
      <div className="button-row"><Link href="/finder" className="button">{t("Start again", "ابدأ من جديد")} <Arrow /></Link>
        <Link href="/menu" className="text-link">{t("View menu", "تصفّح القائمة")}</Link></div>
    </section>;
    return <FinderResult key={serialized} matches={matches} serving={serving} preference={preference} recap={recap} />;
  }

  let title = questions[step];
  if (step === 1 && family?.value === "other") title = ["What sounds good?", "ماذا تفضّل؟"];
  if (step === 2 && style?.value === "tea") title = ["Which tea style?", "أي نوع من الشاي؟"];
  if (step === 2 && style?.value === "mojito" && mojitoFlavors.length) title = ["Pick a fruit", "اختر فاكهة"];
  if (step === 2 && style?.value === "creamy") title = ["Shake or cocoa?", "ميلك شيك أم شوكولاتة؟"];
  const art = step === 0 ? "home/latte" : step === 1 ? family?.value === "other" ? "menu/mojitos" : "home/filter"
    : selected[1]?.image ?? "home/espresso";
  const num = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format;
  return <section className="finder-quiz" aria-labelledby="finder-question">
    <div className="finder-scene" data-theme="dark">
      <MenuPhoto key={art} name={art} eager sizes="(min-width: 900px) 46vw, 100vw" />
      <div>
        <span className="eyebrow">{t("Find my drink", "اكتشف مشروبي")}</span>
        <h1 id="finder-question" ref={heading} tabIndex={-1}>{localize(title)}</h1>
      </div>
    </div>
    <div className="finder-answers">
      <div className="finder-progress">
        <span>{t(`Step ${num(step + 1)} of 3`, `الخطوة ${num(step + 1)} من ٣`)}</span>
        <div aria-hidden="true">{questions.map((_, index) => <i key={index} data-active={index <= step} />)}</div>
      </div>
      {step > 0 && recap}
      <div className="finder-options" key={step}>
        {options.map(option => {
          const Icon = option.icon ?? Coffee;
          const current = selected[step]?.value === option.value;
          const count = step === 2 ? resolve(option.value).matches.length : undefined;
          const copy = <><span className="finder-thumbnail">{option.image
            ? <MenuPhoto name={option.image} sizes="86px" /> : <Icon aria-hidden="true" size={28} />}</span>
            <span><strong>{localize(option.title)}</strong>
              {option.note && <small>{localize(option.note)}</small>}
              {count != null && <small>{count === 0 ? t("Unavailable", "غير متوفر") : t(count === 1 ? "1 match" : `${num(count)} matches`, arabicMatches(count, num(count)))}</small>}
            </span>
            {current ? <Check aria-label={t("Selected", "مختار")} /> : count !== 0 && <Arrow />}</>;
          return count === 0 ? <div key={option.value} aria-disabled="true">{copy}</div> :
            <Link key={option.value} prefetch={false} href={href(step, option)} aria-current={current ? "true" : undefined}>{copy}</Link>;
        })}
      </div>
      <div className="finder-footer">
        {step > 0 && <Link href="/finder"><RotateCcw size={15} />{t("Start over", "ابدأ من جديد")}</Link>}
        <Link href="/menu">{t("Browse the menu", "تصفّح القائمة")} <Arrow /></Link>
      </div>
    </div>
  </section>;
}

function FinderResult({ matches, serving, preference, recap }: {
  matches: ReturnType<typeof recommendDrinks>;
  serving: Serving;
  preference?: TasteChoice;
  recap: ReactNode;
}) {
  const { t, language, localize } = useLocale();
  const saved = useSavedMenu();
  const [counter, setCounter] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [{ product, estimatedTemperature }, ...others] = matches;
  const num = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format;
  const facts = drinkFacts(product);
  const preferred = serving === "cold" ? "iced" : serving === "hot" ? "hot" : undefined;
  const variant = product.source.variants.find(v => v.temperature === preferred || (serving === "cold" && v.temperature === "chilled"));
  const temperature = serving === "any" ? servings(product).map(localize).join(" / ") :
    localize(temperatureNames[variant?.temperature ?? preferred ?? "served"]);
  const volume = variant?.volumeMl ?? (product.source.variants.length === 1 ? facts.volumeMl : undefined);
  const specs = [temperature, volume && t(`~${num(volume)} mL`, `~${num(volume)} مل`),
    facts.espressoShare != null && t(`${num(Math.round(facts.espressoShare * 100))}% espresso`, `إسبريسو ${num(Math.round(facts.espressoShare * 100))}٪`)].filter(Boolean);
  const traits = preference === "creamy" ? ["creaminess","sweetness"] : preference === "bold" ? ["intensity","sweetness"]
    : preference === "fruity" ? ["fruitiness","tartness"] : ["intensity","sweetness","creaminess"];
  const metrics = tasteAttributes.filter(([key]) => traits.includes(key) && product.source.taste[key] != null);
  const why = preference === "bold" ? t("Flavour intensity and sweetness", "قوة النكهة والحلاوة")
    : preference === "fruity" ? t("Fruit and acidity", "الطابع الفاكهي والحموضة")
    : preference === "creamy" ? t("Texture and sweetness", "القوام والحلاوة") : t("Taste profile", "المذاق");
  return <section className="container finder-result">
    <div className="finder-match">
      <div className="finder-portrait">
        {product.image ? <MenuPhoto name={product.image} eager sizes="(min-width: 900px) 510px, 100vw" /> : <Coffee size={60} />}
      </div>
      <div className="finder-recommendation">
        <span className="eyebrow">{t("Your match", "اختيارنا لك")}</span>
        <h1>{localize(product.name)}</h1>
        <div className="finder-specs"><DrinkPrice product={product} />{specs.map(item => <span key={String(item)}>{item}</span>)}</div>
        <p>{localize(product.profile)}</p>
        {estimatedTemperature && <p className="finder-confirm">{t("Please confirm the serving temperature with your barista.", "تأكد من درجة حرارة التقديم مع الباريستا.")}</p>}
        <div className="finder-actions">
          <button type="button" className="button" aria-haspopup="dialog" onClick={() => setCounter(true)}>
            {t("Show the barista", "اعرضه للباريستا")} <Arrow />
          </button>
          <SaveItem product={product} saved={saved} detailed />
          <Link className="text-link" href={`/product/${product.id}`}>{t("Drink details", "تفاصيل المشروب")} <Arrow /></Link>
        </div>
        {metrics.length > 0 && <div className="finder-metrics">
          <h2>{why}</h2>
          <small>{t("Estimated scores out of five", "درجات تقديرية من خمس نقاط")}</small>
          {metrics.map(([key,label]) => {
            const score = product.source.taste[key]!;
            return <div key={key}><span>{localize(label)}</span>
              <span className="finder-meter" aria-hidden="true"><i style={{ width: `${score * 20}%` }} /></span>
              <span>{num(score)} / {num(5)}</span>
            </div>;
          })}
        </div>}
      </div>
    </div>
    <div className="finder-adjust">
      <h2>{t("Your choices", "اختياراتك")}</h2>
      {recap}
      <Link href="/finder" className="text-link"><RotateCcw size={16} />{t("Start over", "ابدأ من جديد")}</Link>
    </div>
    {others.length > 0 && <section className="finder-others">
      <h2>{t("Also worth trying", "خيارات أخرى تناسبك")}</h2>
      {others.slice(0, expanded ? others.length : 3).map(({ product: drink }) => <article key={drink.id}>
        <Link href={`/product/${drink.id}`}>
          {drink.image ? <MenuPhoto name={drink.image} sizes="92px" /> : <Coffee />}
          <span><strong>{localize(drink.name)}</strong><DrinkPrice product={drink} /></span>
        </Link>
        <Link className="text-link" href={`/compare?left=${encodeURIComponent(product.id)}&right=${encodeURIComponent(drink.id)}`}
          aria-label={t(`Compare ${product.name[0]} and ${drink.name[0]}`, `قارن ${product.name[1]} و${drink.name[1]}`)}>
          <ArrowLeftRight size={17} />{t("Compare", "قارن")}
        </Link>
      </article>)}
      {others.length > 3 && <button className="text-link" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? t("Show fewer", "عرض أقل") : t(`Show ${num(others.length - 3)} more`, `عرض المزيد (${num(others.length - 3)})`)}
      </button>}
    </section>}
    <div className="finder-footer">
      <Link href="/menu">{t("Full menu", "القائمة الكاملة")} <Arrow /></Link>
      {!others.length && <Link href={`/compare?left=${encodeURIComponent(product.id)}`}>{t("Compare drinks", "قارن المشروبات")} <ArrowLeftRight size={16} /></Link>}
    </div>
    {counter && <CompareDialog title={t("At the counter", "عند الكاونتر")} dismiss={() => setCounter(false)}>
      <CounterCard product={product} saved={saved} initialTemperature={preferred} />
    </CompareDialog>}
  </section>;
}
