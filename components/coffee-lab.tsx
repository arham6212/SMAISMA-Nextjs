"use client";

import Link from "next/link";
import { useState } from "react";
import { findProduct, menuDataset } from "../lib/catalogue";
import { ingredientName } from "../lib/menu-copy";
import { formatPreparationAmount } from "../lib/preparation-quantities";
import { Arrow, Photo, useLocale } from "./ui";

const coffees = ["cortado", "flat-white", "cappuccino", "caffe-latte"].flatMap((id) => {
  const product = findProduct(id);
  const reference = product?.source.referenceQuantities;
  if (!product || reference?.basis !== "drink_mix" || reference.basisUnit !== "mL") return [];

  const espresso = reference.ingredients.find(({ name, unit }) => name === "espresso" && unit === "mL")?.amount;
  const milk = reference.ingredients.find(({ name, unit }) => name === "milk" && unit === "mL")?.amount;
  if (espresso == null || espresso <= 0 || milk == null || Math.abs(espresso + milk - reference.per) > 0.5) return [];

  const layers = product.source.variants[0]?.ingredientLayers;
  const foam = layers?.find(({ ingredient }) => ingredient === "milk foam")?.relativeVolume ?? 0;
  return [{ product, espresso, milk, foam, basis: reference.per }];
});

function EspressoExplorer() {
  const { t, localize, language } = useLocale();
  const [selectedId, setSelectedId] = useState(coffees[0]?.product.id);
  const selected = coffees.find(({ product }) => product.id === selectedId) ?? coffees[0];
  if (!selected) return null;

  const { product, espresso, milk, foam, basis } = selected;
  const amount = (value: number) => formatPreparationAmount(value, "mL", language);

  return <div className="coffee-lab">
    <fieldset className="coffee-lab-choices">
      <legend className="sr-only">{t("Choose a coffee", "اختر قهوتك")}</legend>
      {coffees.map(({ product: coffee }) => <label key={coffee.id}>
        <input type="radio" name="coffee-lab-selection" value={coffee.id} checked={coffee.id === product.id} onChange={() => setSelectedId(coffee.id)} />
        <span>{localize(coffee.name)}</span>
      </label>)}
    </fieldset>

    <div className="coffee-lab-chart">
      <div className="recipe-vessel coffee-lab-vessel" data-shape="cup" aria-hidden="true">
        <div className="recipe-fill coffee-lab-fill">
          <span className="coffee-lab-espresso" style={{ flexBasis: `${espresso / basis * 100}%` }} />
          <span className="coffee-lab-milk" />
          <span className="coffee-lab-foam" style={{ height: `${foam}%` }} />
        </div>
      </div>
      <div className="coffee-lab-readout" aria-live="polite" aria-atomic="true">
        <p className="coffee-lab-basis">{t(`Reference per ${amount(basis)}`, `تقدير مرجعي لكل ${amount(basis)}`)}</p>
        <dl>
          <div><dt><i className="coffee-lab-espresso" aria-hidden="true" />{t("Espresso", "إسبريسو")}</dt><dd>{amount(espresso)}</dd></div>
          <div><dt><i className="coffee-lab-milk" aria-hidden="true" />{t("Milk incl. foam", "الحليب مع الرغوة")}</dt><dd>{amount(milk)}</dd></div>
        </dl>
        <p className="coffee-lab-ratio">{t("Espresso to milk", "نسبة الإسبريسو إلى الحليب")} <bdi dir="ltr">1 : {(milk / espresso).toFixed(1)}</bdi></p>
        <p className="coffee-lab-note">{localize(product.profile)}</p>
      </div>
    </div>
    <div className="coffee-lab-links">
      <Link href={`/product/${product.id}`} className="text-link">{t("View drink", "عرض المشروب")} <Arrow /></Link>
      <Link href={`/compare?left=${product.id}`} className="text-link">{t("Compare drinks", "قارن المشروبات")}</Link>
    </div>
  </div>;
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

  return <div className="coffee-lab-page container inner-page">
    <header className="lab-intro">
      <h1>{t("Coffee Lab", "مختبر القهوة")}</h1>
      <p>{t("See what changes in the cup when you add milk, change how you brew, or taste the same coffee at a different temperature.",
        "اكتشف كيف يتغيّر ما في الفنجان عند إضافة الحليب أو تغيير طريقة التحضير أو تذوّق القهوة بدرجة حرارة مختلفة.")}</p>
      <nav aria-label={t("Coffee Lab topics", "مواضيع مختبر القهوة")}>
        <a href="#espresso-and-milk">{t("Espresso & milk", "الإسبريسو والحليب")}</a>
        {styles.length > 0 && <a href="#v60-brewing">{t("V60 brewing", "تحضير في ٦٠")}</a>}
        <a href="#coffee-tasting">{t("How to taste", "طريقة التذوّق")}</a>
      </nav>
    </header>

    <section className="lab-chapter" id="espresso-and-milk" aria-labelledby="lab-espresso-title">
      <h2 id="lab-espresso-title">{t("One espresso, four ways to add milk", "إسبريسو بأربع طرق لإضافة الحليب")}</h2>
      <p>{t("Pick a drink to see its espresso and milk proportions at the same scale. The amounts are reference estimates per 100 mL, and the foam height is illustrative.",
        "اختر مشروباً لتقارن نسب الإسبريسو والحليب بالمقياس نفسه. الكميات تقديرية لكل ١٠٠ مل وارتفاع الرغوة توضيحي.")}</p>
      <EspressoExplorer />
      <div className="lab-lessons">
        <article>
          <h3>{t("Two ratios, two jobs", "نسبتان لغرضين مختلفين")}</h3>
          <p>{t("A 1:2 espresso brew ratio pairs a dose of 18 g of ground coffee with 36 g of espresso in the cup. The comparison above uses the finished espresso and asks how much milk is added to it.",
            "في نسبة استخلاص الإسبريسو ١:٢، تعطي جرعة ١٨ غ من البن المطحون ٣٦ غ من الإسبريسو في الفنجان. أما المقارنة أعلاه فتقيس كمية الحليب المضافة إلى الإسبريسو الجاهز.")}</p>
          <a className="lab-source" href="https://sca.coffee/sca-news/25-magazine/issue-3/defining-ever-changing-espresso-25-magazine-issue-3-zyx36" target="_blank" rel="noreferrer">{t("Specialty Coffee Association", "جمعية القهوة المختصة")}</a>
        </article>
        <article>
          <h3>{t("What the foam changes", "كيف تغيّر الرغوة ملمس القهوة")}</h3>
          <p>{t("Compare Flat White and Cappuccino. Their espresso proportions are close in this model. A flat white has a thin layer of fine, silky bubbles, while the cappuccino has a thicker foam cap. Notice the difference in the first sip.",
            "قارن الفلات وايت بالكابتشينو. نسبة الإسبريسو متقاربة في هذا النموذج. يتميّز الفلات وايت بطبقة رقيقة من الفقاعات الناعمة، بينما تعلو الكابتشينو رغوة أكثر سماكة. لاحظ الفرق من أول رشفة.")}</p>
          <Link href="/compare?left=flat-white&right=cappuccino" className="text-link">{t("Compare Flat White and Cappuccino", "قارن الفلات وايت بالكابتشينو")} <Arrow /></Link>
        </article>
      </div>
    </section>

    {styles.length > 0 && <section className="lab-chapter" id="v60-brewing" aria-labelledby="lab-v60-title">
      <h2 id="lab-v60-title">{t("Hot V60 and flash brew", "في ٦٠ ساخنة وتقطير سريع على الثلج")}</h2>
      <p>{t("Both start with hot water. In flash brewing, coffee drips onto weighed ice. As the ice melts, it cools and dilutes the brew. The brewer uses less hot water to leave room for that dilution.",
        "يبدأ التحضيران بالماء الساخن. في التقطير السريع تتقطّر القهوة على ثلج موزون يبرّدها ويخفّف تركيزها عند ذوبانه. لذلك يستخدم المُحضّر ماءً ساخناً أقل ليحسب أثر الثلج.")}</p>
      <div className="lab-brews">
        {styles.map(({ style, reference, photo }) => <article key={style} className="lab-brew">
          <Photo name={photo} />
          <div>
            <h3>{style === "hot" ? t("Hot V60", "في ٦٠ ساخنة") : t("Iced V60", "في ٦٠ مثلجة")}</h3>
            <p className="coffee-lab-basis">{t(`Reference inputs per ${formatPreparationAmount(reference.per, reference.basisUnit, language)} brewed`,
              `مدخلات مرجعية لكل ${formatPreparationAmount(reference.per, reference.basisUnit, language)} بعد التحضير`)}</p>
            <dl>
              {reference.ingredients.map(({ name, amount, unit }) => amount !== null && <div key={name}>
                <dt>{localize(ingredientName(name))}</dt><dd>{formatPreparationAmount(amount, unit, language)}</dd>
              </div>)}
            </dl>
            <Link className="text-link" href={`/prepare/v60/${style}`}>
              {style === "hot" ? t("Watch hot V60 guide", "شاهد دليل التحضير الساخن") : t("Watch iced V60 guide", "شاهد دليل التحضير المثلج")} <Arrow />
            </Link>
            {reference.sourceIds[0] && <a className="lab-source" href={menuDataset.sources[reference.sourceIds[0]]} target="_blank" rel="noreferrer">
              {style === "hot" ? t("Hario brew guide", "دليل هاريو للتحضير") : t("Counter Culture Coffee recipe", "وصفة كاونتر كالتشر كوفي")}
            </a>}
          </div>
        </article>)}
      </div>
      <p className="lab-key-point">{t("Start by wetting the grounds evenly. This first pour is called the bloom. Pause briefly before you continue pouring, then let the water drain through the filter.",
        "ابدأ بتبليل البن بالتساوي. تُسمّى هذه السَكبة الأولى التزهير. توقّف قليلاً قبل متابعة السكب، ثم اترك الماء يتصفّى عبر الفلتر.")}</p>
    </section>}

    <section className="lab-chapter" id="coffee-tasting" aria-labelledby="lab-taste-title">
      <h2 id="lab-taste-title">{t("Taste a cup in three passes", "تذوّق القهوة بثلاث خطوات")}</h2>
      <p>{t("Start with a plain V60. Let it cool to a comfortable temperature, then take another sip and see whether your description changes.",
        "ابدأ بقهوة في ٦٠ سادة. اتركها تبرد إلى درجة مناسبة، ثم خذ رشفة أخرى ولاحظ ما إذا كان وصفك لها يتغيّر.")}</p>
      <ol className="lab-tasting">
        <li><h3>{t("Smell the aroma", "شمّ الرائحة")}</h3><p>{t("Before sipping, see what the scent reminds you of. Start with broad impressions such as floral, fruity, or roasted.", "قبل الرشفة، اسأل نفسك بماذا تذكّرك الرائحة. ابدأ بأوصاف عامة مثل زهري أو فاكهي أو محمّص.")}</p></li>
        <li><h3>{t("Notice acidity and sweetness", "لاحظ الحموضة والحلاوة")}</h3><p>{t("Ask how bright the sip feels and whether there is any perceived sweetness. Try describing the character of the acidity, such as citrus-like or apple-like.", "لاحظ مدى انتعاش الرشفة وما إذا كنت تشعر بالحلاوة. جرّب وصف طابع الحموضة، مثل حموضة الحمضيات أو التفاح.")}</p></li>
        <li><h3>{t("Describe the mouthfeel", "صِف الملمس في الفم")}</h3><p>{t("Notice the weight and texture of the sip. Does it feel light, silky, creamy, or drying?", "لاحظ وزن الرشفة وقوامها. هل تبدو خفيفة أم حريرية أم كريمية أم تترك إحساساً بالجفاف؟")}</p></li>
      </ol>
      <a className="lab-source" href="https://worldcoffeeresearch.org/resources/sensory-lexicon" target="_blank" rel="noreferrer">{t("World Coffee Research sensory lexicon", "معجم التذوّق لمنظمة أبحاث القهوة العالمية")}</a>
    </section>
  </div>;
}
