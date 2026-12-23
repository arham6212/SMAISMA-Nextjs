"use client";

import Link from "next/link";
import { ArrowUpRight, ChevronDown, Coffee, ShoppingBag, Package, Truck } from "lucide-react";
import { useState } from "react";
import { Arrow, Photo, Price, useLocale } from "./ui";
import { coffeeOrigins, tasteLabels, brewLabels, type CoffeeOrigin, type BrewMethod, type CoffeeTaste } from "../lib/coffee-beans";
import { bagSizes, grindLabels, roastLabels } from "../lib/bean-basket";
import { BeanBasketLink, useBeanBasket } from "./bean-basket";
import { wholesaleSettings } from "../lib/commerce";
import { SupplyPhoto } from "./supply-photo";
import { SupplyEstimate } from "./supply-estimate";
import { BeanPacket } from "./bean-packet";

function BeanNavigation({ wholesale = false }: { wholesale?: boolean }) {
  const { t } = useLocale();
  return <nav className="bean-navigation" aria-label={t("Coffee bean services", "خدمات حبوب البن")}>
    <Link href="/beans" aria-current={!wholesale ? "page" : undefined}>{t("For home", "للاستخدام المنزلي")}</Link>
    <Link href="/wholesale" aria-current={wholesale ? "page" : undefined}>{t("For business", "للأعمال")}</Link>
    {!wholesale && <BeanBasketLink />}
  </nav>;
}

function Notes({ origin }: { origin: CoffeeOrigin }) {
  const { localize } = useLocale();
  return <ul className="bean-notes">{(origin.lot?.notes ?? origin.notes).map(note => <li key={note[0]}>{localize(note)}</li>)}</ul>;
}

function OriginRows({ origins }: { origins: CoffeeOrigin[] }) {
  const { t, localize } = useLocale();
  return <div className="bean-origin-list">{origins.map(origin => <article className="bean-origin-card" key={origin.id}>
    <Link href={`/beans/${origin.id}`} className="bean-origin-photo" aria-label={t(`View ${origin.name[0]} coffee`, `عرض بن ${origin.name[1]}`)}><BeanPacket origin={origin} /></Link>
    <div className="bean-origin-copy"><p className="bean-origin-region">{localize(origin.region)}</p><h3>{localize(origin.lot?.name ?? origin.name)}</h3><p>{localize(origin.headline)}</p><Notes origin={origin} /><p className="bean-origin-methods">{origin.brew.map(method => localize(brewLabels[method])).join(" · ")}</p><Link className="bean-origin-link" href={`/beans/${origin.id}`}>{t("Explore origin", "استكشف المنشأ")} <Arrow /></Link><Link className="button secondary bean-select-button" href={`/beans/${origin.id}#bean-order`}>{t("Select coffee", "اختر البن")} <Arrow /></Link></div>
  </article>)}</div>;
}

export function CoffeeBeansPage() {
  const { t, localize } = useLocale();
  const [taste, setTaste] = useState<CoffeeTaste | "all">("all");
  const [brew, setBrew] = useState<BrewMethod | "all">("all");
  const results = coffeeOrigins.filter(origin =>
    (taste === "all" || origin.taste === taste) && (brew === "all" || origin.brew.includes(brew))
  );
  return <section className="container inner-page beans-page" aria-labelledby="beans-title">
    <BeanNavigation />
    <header className="bean-finder">
      <div>
        <span className="eyebrow">{t("Coffee beans", "حبوب البن")}</span>
        <h1 id="beans-title">{t("How do you brew?", "كيف تحضّر قهوتك؟")}</h1>
        <div className="menu-refine" role="group" aria-label={t("Brewing method", "طريقة التحضير")}>
          {(["filter", "espresso", "milk"] as const).map(key =>
            <button type="button" key={key} aria-pressed={brew === key} onClick={() => setBrew(brew === key ? "all" : key)}>
              {localize(brewLabels[key])}
            </button>)}
        </div>
        <h2>{t("What flavours do you like?", "أي نكهات تفضّل؟")}</h2>
        <div className="menu-refine" role="group" aria-label={t("Taste", "المذاق")}>
          {(["floral", "balanced", "rich"] as const).map(key =>
            <button type="button" key={key} aria-pressed={taste === key} onClick={() => setTaste(taste === key ? "all" : key)}>
              {localize(tasteLabels[key])}
            </button>)}
        </div>
      </div>
      <Photo name="home/origins" eager alt="" />
    </header>
    <section className="origin-results" aria-labelledby="bean-collection">
      <div className="result-heading">
        <h2 id="bean-collection" aria-live="polite">{t(`Origins (${results.length})`, `المناشئ (${results.length})`)}</h2>
        {(brew !== "all" || taste !== "all") && <button className="text-link" type="button"
          onClick={() => { setBrew("all"); setTaste("all"); }}>{t("Reset", "مسح الكل")}</button>}
      </div>
      {results.length ? <><p className="bean-note">{t("Origin guides with illustrative packaging. We’ll confirm current lots and prices when you enquire.", "دليل للمناشئ بصور توضيحية للعبوات. نؤكد المحاصيل والأسعار عند الاستفسار.")}</p>
        <OriginRows origins={results} /></> : <p>{t("No exact match. Remove one preference to see more origins.", "لا توجد مطابقة. أزل أحد الخيارات لعرض المزيد من المناشئ.")}</p>}
    </section>
    <section className="beans-specialty" data-theme="dark"><div><h2>{t("What makes coffee specialty?", "ما الذي يميز القهوة المختصة؟")}</h2><p>{t("It is more than a label or a score. Flavour, aroma, traceability, processing and the people behind the coffee give each lot its identity.", "الأمر أكثر من مجرد تسمية أو تقييم. النكهة والرائحة وإمكانية تتبع المنشأ والمعالجة والأشخاص وراء البن تمنح كل محصول هويته.")}</p><Link className="text-link" href="/coffee-lab">{t("Discover the coffee lab", "استكشف مختبر القهوة")} <Arrow /></Link></div><Photo name="home/filter" /></section>
    <section className="beans-section bean-explain"><h2>{t("Read a coffee bag", "كيف تقرأ عبوة البن؟")}</h2><dl>
      <div><dt>{t("Origin & producer", "المنشأ والمنتج")}</dt><dd>{t("Where the coffee grew and who cultivated it.", "مكان زراعة البن ومن قام بزراعته.")}</dd></div>
      <div><dt>{t("Variety & elevation", "الصنف والارتفاع")}</dt><dd>{t("The plant variety and growing conditions can influence the cup.", "يمكن أن يؤثر صنف النبات وظروف نموه في المذاق.")}</dd></div>
      <div><dt>{t("Process", "المعالجة")}</dt><dd>{t("The method used to separate and dry the seed after harvest.", "طريقة فصل البذور وتجفيفها بعد الحصاد.")}</dd></div>
      <div><dt>{t("Roast & date", "التحميص والتاريخ")}</dt><dd>{t("Roasting shapes flavour; the roast date helps you judge freshness.", "يؤثر التحميص في النكهة ويساعد تاريخه في معرفة الطزاجة.")}</dd></div>
      <div><dt>{t("Tasting notes", "إيحاءات المذاق")}</dt><dd>{t("Descriptors of aroma and flavour, not a list of added ingredients.", "أوصاف للنكهة والرائحة وليست قائمة بمكونات مضافة.")}</dd></div>
    </dl><a className="text-link" href="https://sca.coffee/value-assessment/" target="_blank" rel="noopener noreferrer">{t("Specialty Coffee Association · Coffee Value Assessment", "جمعية القهوة المختصة · تقييم قيمة القهوة")} <ArrowUpRight size={15} aria-hidden="true" /></a></section>
    <section className="beans-section bean-process-guide"><h2>{t("Processing changes the cup", "المعالجة تغيّر المذاق")}</h2><p>{t("After harvest, how the coffee fruit is removed and the seed is dried can influence aroma and texture.", "بعد الحصاد، تؤثر طريقة إزالة ثمرة القهوة وتجفيف البذرة في الرائحة والقوام.")}</p><div className="bean-process-list">
      <article><h3>{t("Washed", "مغسولة")}</h3><p>{t("Fruit and sticky pulp are removed before drying. Often clean and lively.", "تزال الثمرة والطبقة اللزجة قبل التجفيف. غالباً ما تعطي مذاقاً نقياً وحيوياً.")}</p></article>
      <article><h3>{t("Natural", "طبيعية")}</h3><p>{t("The whole cherry dries with the seed inside. Can produce fruit-forward and rounded profiles.", "تجف الثمرة كاملة وبداخلها البذرة. قد تنتج مذاقاً فاكهياً ومتوازناً.")}</p></article>
      <article><h3>{t("Honey", "عسلية")}</h3><p>{t("Some sticky pulp remains during drying. Can bring sweetness and texture; no honey is added.", "يبقى جزء من الطبقة اللزجة أثناء التجفيف. قد يمنح الحلاوة والقوام دون إضافة عسل.")}</p></article>
    </div><p className="bean-note">{t("These are common tendencies, not guaranteed flavours.", "هذه سمات شائعة وليست نكهات مضمونة.")}</p></section>
    <Link className="bean-business-link" href="/wholesale"><div><h2>{t("Buying for a business?", "تشتري لنشاط تجاري؟")}</h2><p>{t("Explore bulk coffee supply and request a commercial quote.", "استكشف توريد البن بالجملة واطلب عرض سعر تجارياً.")}</p></div><Arrow /></Link>
  </section>;
}

export function CoffeeOriginPage({ origin }: { origin: CoffeeOrigin }) {
  const { t, language, localize } = useLocale();
  const lot = origin.lot;
  const weights = bagSizes(origin);
  const basket = useBeanBasket();
  const [added, setAdded] = useState<"idle" | "yes" | "limit">("idle");
  const [size, setSize] = useState(weights[0]);
  const [grind, setGrind] = useState("whole");
  const [roast, setRoast] = useState("recommend");
  const [quantity, setQuantity] = useState(1);
  const grindOptions = Object.entries(grindLabels).map(([id, value]) => ({ id, label: localize(value) }));
  const roastOptions = Object.entries(roastLabels).map(([id, value]) => ({ id, label: localize(value) }));
  const selectedBag = lot?.bags.find(bag => bag.grams === size);
  const number = (n: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(n);
  const sizeLabel = (g: number) => g >= 1000 ? `${number(g / 1000)} ${t("kg", "كغ")}` : `${number(g)} ${t("g", "غ")}`;
  const lotFacts = lot ? [
    [t("Producer", "المنتج"), lot.producer && localize(lot.producer)], [t("Region", "المنطقة"), lot.region && localize(lot.region)], [t("Variety", "الصنف"), lot.variety], [t("Elevation", "الارتفاع"), lot.elevation], [t("Process", "المعالجة"), lot.process && localize(lot.process)], [t("Harvest", "الحصاد"), lot.harvest], [t("Roast", "التحميص"), lot.roast && localize(lot.roast)], [t("Roasted on", "تاريخ التحميص"), lot.roastDate],
  ].filter(([, value]) => value) : [];
  return <section className="container inner-page beans-page bean-detail" aria-labelledby="bean-title"><BeanNavigation /><div className="bean-detail-hero"><div className="bean-detail-image"><BeanPacket origin={origin} eager /></div><div className="bean-detail-intro"><p className="bean-origin-region">{localize(origin.region)}</p><h1 id="bean-title">{localize(lot?.name ?? origin.name)}</h1><h2>{localize(origin.headline)}</h2><Notes origin={origin} /><p>{lot ? lot.available ? t("Enquire to reserve this lot.", "استفسر لحجز هذا المحصول.") : t("Currently unavailable. Ask about alternatives.", "غير متوفر حالياً. اسأل عن البدائل.") : t("Illustrative packet and origin guide, not confirmed stock.", "تصوّر للعبوة ودليل للمنشأ، وليس مخزوناً مؤكداً.")}</p><a className="button" href="#bean-order">{t("Select coffee", "اختر البن")} <Arrow /></a><Link className="text-link" href={`/wholesale/inquiry?origin=${origin.id}`}>{t("Request wholesale pricing", "اطلب أسعار الجملة")} <Arrow /></Link></div></div>
    <section id="bean-order" className="beans-section bean-order" aria-labelledby="bean-order-title"><div className="bean-section-head"><h2 id="bean-order-title">{t("Choose your bag", "اختر عبوتك")}</h2><p>{lot?.available && selectedBag?.price != null ? t("Confirm your selection with the café.", "أكّد اختيارك مع المقهى.") : t("Select preferences for a retail enquiry. Sizes, grind options and pricing are subject to confirmation.", "حدّد تفضيلاتك لاستفسار التجزئة. الأحجام وخيارات الطحن والأسعار خاضعة للتأكيد.")}</p></div>
      <fieldset className="bean-filters"><legend>{t("Preferred size", "الحجم المفضل")}</legend>{weights.map(weight => <label key={weight}><input type="radio" name="size" checked={size === weight} onChange={() => { setSize(weight); setAdded("idle"); }} /><span>{sizeLabel(weight)}</span></label>)}</fieldset>
      <label className="bean-input-label">{t("Grind preference", "الطحن المفضل")}<select value={grind} onChange={e => { setGrind(e.target.value); setAdded("idle"); }}>{grindOptions.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
      {!lot && <label className="bean-input-label">{t("Roast preference", "التحميص المفضل")}<select value={roast} onChange={e => { setRoast(e.target.value); setAdded("idle"); }}>{roastOptions.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>}
      <div className="bean-order-bottom"><div><span className="bean-input-label">{t("Bags", "العبوات")}</span><div className="bean-quantity"><button type="button" disabled={quantity <= 1} onClick={() => { setQuantity(value => value - 1); setAdded("idle"); }} aria-label={t("Remove a bag", "أنقص عبوة")}>−</button><output aria-live="polite">{number(quantity)}</output><button type="button" disabled={quantity >= 20} onClick={() => { setQuantity(value => value + 1); setAdded("idle"); }} aria-label={t("Add a bag", "أضف عبوة")}>+</button></div></div><div className="bean-order-price">{lot?.available && selectedBag?.price != null ? <Price amount={selectedBag.price * quantity} /> : <span>{t("Price on enquiry", "السعر عند الاستفسار")}</span>}<small>{t("Not a confirmed order", "ليس طلباً مؤكداً")}</small></div></div>
      <button type="button" className="button" onClick={() => setAdded(basket.add({ originId: origin.id, grams: size, grind, roast: lot ? "recommend" : roast, quantity }) ? "yes" : "limit")}><ShoppingBag size={18} aria-hidden="true" />{lot?.available === false ? t("Enquire about alternatives", "استفسر عن البدائل") : t("Add to basket", "أضف إلى السلة")}</button>
      {added === "yes" && <p role="status" className="bean-added">{t("Added to your basket. Choose more coffees or review your enquiry.", "أضيف إلى سلتك. اختر أنواعاً أخرى أو راجع استفسارك.")}</p>}
      {added === "limit" && <p role="alert" className="bean-note">{t("Basket limit reached. Review your selections or reduce the quantity.", "تم بلوغ حد السلة. راجع اختياراتك أو قلّل الكمية.")}</p>}
      <div className="bean-order-actions"><Link className="button secondary" href="/beans">{t("More coffees", "المزيد من البن")}</Link><BeanBasketLink className="button secondary" /></div>
      <p className="bean-note">{t("Choose multiple coffees, then send one complete enquiry from the basket.", "اختر عدة أنواع من البن ثم أرسل استفساراً واحداً من السلة.")}</p>
      <Link className="text-link" href={`/wholesale/inquiry?origin=${origin.id}`}>{t("Interested in bulk supply?", "مهتم بالتوريد بالجملة؟")} <Arrow /></Link>
    </section>
    <section className="beans-section bean-profile" aria-labelledby="bean-profile-title"><h2 id="bean-profile-title">{t("What to expect in the cup", "ماذا تتوقع في الفنجان؟")}</h2><p>{localize(origin.introduction)}</p><dl className="bean-taste-facts"><div><dt>{t("Acidity", "الحموضة")}</dt><dd>{localize(origin.acidity)}</dd></div><div><dt>{t("Body", "القوام")}</dt><dd>{localize(origin.body)}</dd></div><div><dt>{t("Brew styles", "طرق التحضير")}</dt><dd>{origin.brew.map(method => localize(brewLabels[method])).join(" · ")}</dd></div></dl><p className="bean-note">{t("Coffee varies by farm, harvest, process, roast and preparation. These are regional tendencies, not tasting guarantees.", "تختلف القهوة حسب المزرعة والحصاد والمعالجة والتحميص والتحضير. هذه سمات إقليمية وليست ضماناً للمذاق.")}</p></section>
    <section className="beans-section bean-origin-detail"><h2>{t("Behind the origin", "قصة المنشأ")}</h2><div className="bean-region-list">{origin.regions.map(region => <article key={region.name[0]}><h3>{localize(region.name)}</h3><p>{localize(region.character)}</p></article>)}</div><dl className="bean-explain-list"><div><dt>{t("Common processing", "المعالجة الشائعة")}</dt><dd>{localize(origin.processing)}</dd></div><div><dt>{t("Roast preference", "التحميص المفضل")}</dt><dd>{localize(origin.roast)}</dd></div><div><dt>{t("Brew at home", "حضّر القهوة في المنزل")}</dt><dd>{localize(origin.brewing)}</dd></div></dl><details className="bean-sources"><summary>{t("About the origin guide", "عن دليل المنشأ")} <ChevronDown size={16} aria-hidden="true" /></summary>{origin.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="text-link">{source.title} <ArrowUpRight size={14} aria-hidden="true" /></a>)}</details></section>
    <section className="beans-section bean-lot-info"><h2>{t("The actual coffee lot", "بيانات محصول البن الفعلي")}</h2>{lotFacts.length ? <dl className="bean-taste-facts">{lotFacts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : <><p>{t("Request the current lot sheet from SMAISMA for exact traceability and freshness details.", "اطلب بيانات المحصول الحالي من سميسمة لمعرفة تفاصيل التتبع والطزاجة الدقيقة.")}</p><ul><li>{t("Farm, producer and growing region", "المزرعة والمنتج ومنطقة الزراعة")}</li><li>{t("Variety, elevation and harvest", "الصنف والارتفاع والحصاد")}</li><li>{t("Processing, roast and roast date", "المعالجة والتحميص وتاريخه")}</li><li>{t("Actual tasting notes, stock and price", "إيحاءات المذاق الفعلية والمخزون والسعر")}</li></ul></>}</section>
    <section className="beans-section"><h2>{t("Explore other origins", "استكشف مناشئ أخرى")}</h2><OriginRows origins={coffeeOrigins.filter(item => item.id !== origin.id)} /></section>
  </section>;
}

export function WholesalePage() {
  const { t, localize } = useLocale();
  const formats = [
    { icon: Coffee, title: t("Cafés & coffee shops", "المقاهي"), body: t("Discuss espresso, filter or rotating single-origin coffee for your menu.", "ناقش بن الإسبريسو أو التقطير أو المناشئ المتغيرة لقائمتك.") },
    { icon: Package, title: t("Retailers & distributors", "المتاجر والموزعون"), body: t("Discuss packaged beans, bulk quantities and resale requirements.", "ناقش عبوات البن والكميات الكبيرة ومتطلبات إعادة البيع.") },
    { icon: Truck, title: t("Hospitality & offices", "الضيافة والمكاتب"), body: t("Share your service volume, brewing equipment and supply schedule.", "شارك حجم الخدمة ومعدات التحضير وجدول التوريد.") },
  ];
  return <section className="container inner-page beans-page wholesale-page" aria-labelledby="wholesale-title"><BeanNavigation wholesale /><div className="beans-hero wholesale-hero"><div><span className="eyebrow">{t("For business", "للأعمال")}</span><h1 id="wholesale-title">{t("Wholesale coffee", "البن بالجملة")}</h1><p>{t("Coffee for cafés, hotels and offices in Qatar. Tell us your preferred origins and monthly volume for a quote.", "بن للمقاهي والفنادق والمكاتب في قطر. حدّد المناشئ المفضلة والكمية الشهرية لطلب عرض سعر.")}</p><Link href="/wholesale/inquiry" className="button">{t("Request a wholesale quote", "اطلب عرض سعر للجملة")} <Arrow /></Link><Link className="text-link" href="/wholesale/inquiry?trial=1">{t("Ask about a sample", "استفسر عن عينة")} <Arrow /></Link></div><SupplyPhoto eager /></div>
    <SupplyEstimate />
    {(wholesaleSettings.minimumKg !== undefined || wholesaleSettings.leadTime || wholesaleSettings.supplyTerms) && <section className="beans-section bean-lot-info"><h2>{t("Supply terms", "شروط التوريد")}</h2><dl className="bean-taste-facts">
      {wholesaleSettings.minimumKg !== undefined && <div><dt>{t("Minimum order", "الحد الأدنى للطلب")}</dt><dd>{wholesaleSettings.minimumKg} {t("kg", "كغ")}</dd></div>}
      {wholesaleSettings.leadTime && <div><dt>{t("Typical lead time", "مدة التوريد المعتادة")}</dt><dd>{localize(wholesaleSettings.leadTime)}</dd></div>}
      {wholesaleSettings.supplyTerms && <div><dt>{t("Supply details", "تفاصيل التوريد")}</dt><dd>{localize(wholesaleSettings.supplyTerms)}</dd></div>}
    </dl></section>}
    <section className="beans-section wholesale-formats"><h2>{t("Coffee supply, built around you", "توريد البن وفق احتياجاتك")}</h2>{formats.map(({ icon: Icon, title, body }) => <article key={title}><Icon size={24} aria-hidden="true" /><div><h3>{title}</h3><p>{body}</p></div></article>)}</section>
    <section className="beans-section"><div className="bean-section-head"><h2>{t("Choose a flavour direction", "اختر اتجاه النكهة")}</h2><p>{t("Use these origin guides to discuss your preferred profile. Actual origin, lots and availability are confirmed with SMAISMA.", "استخدم أدلة المناشئ لمناقشة نمط المذاق المفضل. تؤكد سميسمة المنشأ والمحاصيل والتوفر الفعلي.")}</p></div><OriginRows origins={coffeeOrigins} /></section>
    <section className="beans-section bean-explain"><h2>{t("What to include in your enquiry", "ما الذي يجب تضمينه في استفسارك")}</h2><dl><div><dt>{t("Coffee format", "نوع البن")}</dt><dd>{t("Roasted, green coffee or a format you want to discuss.", "بن محمّص أو أخضر أو نوع ترغب بمناقشته.")}</dd></div><div><dt>{t("Estimated volume", "الكمية المقدّرة")}</dt><dd>{t("Monthly usage or the quantity required for a one-time order.", "الاستهلاك الشهري أو كمية الطلب لمرة واحدة.")}</dd></div><div><dt>{t("Consistency & traceability", "الاتساق وإمكانية التتبع")}</dt><dd>{t("Request lot details, samples and a suitable roast profile before agreeing supply.", "اطلب تفاصيل المحصول والعينات وملف التحميص المناسب قبل الاتفاق على التوريد.")}</dd></div><div><dt>{t("Delivery & commercial terms", "التوصيل والشروط التجارية")}</dt><dd>{t("Discuss minimum orders, lead times, pricing and delivery schedule with the team.", "ناقش الحد الأدنى للطلب ومواعيد التجهيز والسعر وجدول التوصيل مع الفريق.")}</dd></div></dl></section>
    <section className="beans-specialty wholesale-next" data-theme="dark"><div><h2>{t("Let's find the right coffee for your business.", "لنعثر على البن المناسب لأعمالك.")}</h2><p>{t("Start with your business type, volume and preferred coffee style. All commercial terms are confirmed in the quote.", "ابدأ بنوع نشاطك والكمية ونمط البن المفضل. تُؤكد الشروط التجارية في عرض السعر.")}</p><Link className="button" href="/wholesale/inquiry">{t("Build a supply enquiry", "أعدّ استفسار التوريد")} <Arrow /></Link></div></section>
  </section>;
}
