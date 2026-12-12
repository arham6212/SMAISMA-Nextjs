"use client";

import Link from "next/link";
import { ArrowLeftRight, Play, Search } from "lucide-react";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { categories, comparable, findProduct, menuDataset, products, type Product } from "../lib/catalogue";
import { Arrow, CompareDrinkLink, Photo, Price, ProductCard, useLocale } from "./ui";
import { tasteAttributes } from "../lib/drink-discovery";
import { ingredientName, temperatureNames } from "../lib/menu-copy";
import type { ReferenceQuantities } from "../lib/menu-schema";
import { RecipePreview } from "./recipe-preview";

export function Catalogue({ category }: { category?: string }) {
  const { localize, t } = useLocale();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const filter = query.trim().toLocaleLowerCase();
  const results = products.filter((product) => (!category || product.category === category) &&
    (!filter || [...product.name, ...(product.preparation?.title ?? [])].some((name) => name.toLocaleLowerCase().includes(filter))));
  const selectedCategory = categories.find(({ id }) => id === category);
  const groups = categories.map((item) => ({
    ...item,
    products: results.filter((product) => product.category === item.id),
  })).filter((item) => item.products.length > 0);
  return <section className="container inner-page catalogue">
    <h1 className="catalogue-title">{selectedCategory ? localize(selectedCategory.name) : t("Our Menu", "قائمتنا")}</h1>
    <div className="catalogue-filters">
      <label className="search catalogue-search"><Search size={18} aria-hidden="true" />
        <input type="search" value={query} placeholder={t("Search menu", "ابحث في القائمة")}
          aria-label={t("Search the menu", "ابحث في القائمة")} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <select className="category-picker" data-category-selected={Boolean(selectedCategory)} aria-label={t("Menu categories", "أقسام القائمة")}
        value={category ?? ""} onChange={(event) => {
          const nextCategory = event.target.value;
          router.push(nextCategory ? `/menu/${nextCategory}` : "/menu");
        }}>
        <option value="">{t("All categories", "كل الأقسام")}</option>
        {categories.map(({ id, name }) => <option value={id} key={id}>{localize(name)}</option>)}
      </select>
    </div>
    <nav className="category-nav" aria-label={t("Menu categories", "أقسام القائمة")}>
      <Link href="/menu" aria-current={!category ? "page" : undefined}>{t("All", "الكل")}</Link>
      {categories.map(({ id, name }) => <Link href={`/menu/${id}`} key={id} aria-current={category === id ? "page" : undefined}>{localize(name)}</Link>)}
    </nav>
    {results.length ? selectedCategory
      ? <div className="product-grid">{results.map((product) => <ProductCard product={product} key={product.id} showCompare />)}</div>
      : groups.map(({ id, name, products: items }) => <section className="catalogue-group" key={id} aria-labelledby={`menu-${id}`}>
        <h2 id={`menu-${id}`}>{localize(name)}</h2>
        <div className="product-grid">{items.map((product) => <ProductCard product={product} key={product.id} heading="h3" showCompare />)}</div>
      </section>) :
      <p role="status" className="empty">{t("No products match your search.", "لا توجد منتجات تطابق بحثك.")}</p>}
  </section>;
}

function IngredientQuantities({ reference }: { reference: ReferenceQuantities }) {
  const { t, localize, language } = useLocale();
  const format = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en", { maximumFractionDigits: 2 });
  const unit = (value: "mL" | "g") => value === "mL" ? t("mL", "مل") : t("g", "غ");
  const basis = {
    drink_mix: t("Based on the mixed drink before any serving ice melts.", "الحساب للمشروب بعد المزج وقبل ذوبان ثلج التقديم."),
    brewed_drink: t("Scaled to estimated brewed volume. The amounts are inputs used to brew it.", "الحساب بحسب الحجم التقريبي بعد التحضير. الكميات تخص المكونات المستخدمة في التحضير."),
    blended_drink: t("Based on the estimated volume after blending.", "الحساب بحسب الحجم التقريبي بعد الخفق."),
    food_inputs: t("Based on ingredient weight before cooking or churning, excluding optional toppings.", "الحساب بحسب وزن المكونات قبل الطهي أو الخفق والتجميد، دون الإضافات الاختيارية."),
  }[reference.basis];
  const sources = reference.sourceIds.flatMap((id) => {
    const url = menuDataset.sources[id];
    return url ? [url] : [];
  });

  return <details className="details ingredient-quantities">
    <summary>{t(`Ingredients per ${format.format(reference.per)} ${unit(reference.basisUnit)}`,
      `المكونات لكل ${format.format(reference.per)} ${unit(reference.basisUnit)}`)}</summary>
    <p>{t("Reference estimate. SMAISMA’s recipe may differ.", "تقدير مرجعي. قد تختلف وصفة سميسمة.")} {basis}</p>
    <dl>
      {reference.ingredients.map(({ name, amount, unit: ingredientUnit }) => <div key={name}>
        <dt>{localize(ingredientName(name))}</dt>
        <dd>{amount === null ? t("For serving", "للتقديم") : `${format.format(amount)} ${unit(ingredientUnit)}`}</dd>
      </div>)}
    </dl>
    {reference.note && <p>{localize(reference.note)}</p>}
    {sources.length > 0 && <ul className="ingredient-sources" aria-label={t("Recipe references", "مراجع الوصفة")}>
      {sources.map((url) => <li key={url}><a href={url} target="_blank" rel="noreferrer" dir="ltr">{new URL(url).hostname.replace(/^www\./, "")}</a></li>)}
    </ul>}
  </details>;
}

export function ProductPage({ product, initialFlavor }: { product: Product; initialFlavor?: string }) {
  const { t, localize } = useLocale();
  const [flavor, setFlavor] = useState(initialFlavor);
  const flavorQuery = flavor ? `?flavor=${flavor}` : "";
  const category = categories.find((item) => item.id === product.category);
  const related = products.filter((item) => item.id !== product.id && item.category === product.category);
  const pairings = product.source.pairings.flatMap((id) => {
    const match = findProduct(id);
    return match && match.id !== product.id ? [match] : [];
  });
  const suggestions = (related.length ? related : pairings.length ? pairings : products.filter((item) => item.id !== product.id)).slice(0, 4);
  const { source } = product;

  return <div className="container inner-page product-page">
    <section className="product-detail" aria-labelledby="product-title">
      {product.image && <figure className="product-media">
        <Photo name={product.image} alt={localize(product.name)} eager />
      </figure>}
      <div className="product-intro">
        <div className="product-identity">
          {category && <Link className="eyebrow" href={`/menu/${category.id}`}>{localize(category.name)}</Link>}
          <h1 id="product-title">{localize(product.name)}</h1>
          {product.price !== undefined && <Price amount={product.price} />}
        </div>
        <p className="product-profile">{localize(product.profile)}{source.verification.requiresBaristaReview &&
          <small>{t("Reference profile", "وصف مرجعي")}</small>}</p>
        <CompareDrinkLink product={product} />
      </div>
      <div className="product-info">
        {product.flavors && <fieldset className="coffee-flavors">
          <legend>{t("Choose your flavor", "اختر نكهتك")}</legend>
          <div className="coffee-flavor-options">
            {product.flavors.map(({ id, name, color }) => <label className="coffee-flavor" key={id}>
              <input type="radio" name="coffee-flavor" value={id} checked={flavor === id} onChange={() => setFlavor(id)} />
              <span><i style={{ backgroundColor: color }} aria-hidden="true" />{localize(name)}</span>
            </label>)}
          </div>
        </fieldset>}
        {product.coffee && <details className="details product-coffee">
          <summary>{t("Coffee in this cup", "القهوة في هذا الكوب")}</summary>
          <p>{localize(product.coffee.ingredient)}</p>
          <p>{localize(product.coffee.description)}</p>
        </details>}
        {product.preparation && <Link className="inside-cup" href={`/prepare/${product.id}${flavorQuery}`} data-theme="dark">
          <div>
            <h2>{product.icedPreparation ? t("V60 Brew Guide", "دليل تحضير في ٦٠") : product.preparation.title ? localize(product.preparation.title) : t("Inside the Cup", "داخل الكوب")}</h2>
            <p>{product.icedPreparation ? t("Choose hot or iced", "اختر ساخنة أو مثلجة") : t("See how it’s made", "شاهد طريقة التحضير")}</p>
          </div><Play size={23} />
        </Link>}
        {source.referenceQuantities && <IngredientQuantities reference={source.referenceQuantities} />}
        {(source.preparation.length > 0 || source.variants.some(({ ingredientLayers, preparation }) => ingredientLayers.length || preparation.length)) &&
          <RecipePreview product={source} />}
      </div>
    </section>
    <section className="related"><h2>{t("You might also like", "قد يعجبك أيضاً")}</h2>
      <div className="product-grid">{suggestions.map((item) => <ProductCard key={item.id} product={item} />)}</div>
    </section>
  </div>;
}

function DrinkAttributes({ product }: { product: Product }) {
  const { t, localize } = useLocale();
  const { properties, customerConfirmed } = product.source;
  const attributes = [
    [t("Espresso shots", "جرعات الإسبريسو"), properties.espressoShots],
    [t("Coffee intensity", "قوة القهوة"), properties.coffeeIntensity == null ? null : `${properties.coffeeIntensity}/5`],
    [t("Matcha intensity", "قوة الماتشا"), properties.matchaIntensity == null ? null : `${properties.matchaIntensity}/5`],
    [t("Tea intensity", "قوة الشاي"), properties.teaIntensity == null ? null : `${properties.teaIntensity}/5`],
    [t("Chocolate intensity", "قوة الشوكولاتة"), properties.chocolateIntensity == null ? null : `${properties.chocolateIntensity}/5`],
    [t("Carbonation", "درجة الفوران"), properties.carbonation == null ? null : `${properties.carbonation}/5`],
    [t("Mint freshness", "انتعاش النعناع"), properties.mintFreshness == null ? null : `${properties.mintFreshness}/5`],
    [t("Thickness", "السماكة"), properties.thickness == null ? null : `${properties.thickness}/5`],
    [t("Fruit flavor", "نكهة الفاكهة"), properties.fruitFlavour ? localize(ingredientName(properties.fruitFlavour)) : null],
  ].filter(([, value]) => value != null);
  const temperatures = customerConfirmed?.temperatures;
  if (!attributes.length && !temperatures?.length) return null;
  return <section>
    <h2>{localize(product.name)}</h2>
    {temperatures?.length ? <p>{temperatures.map((value) => localize(temperatureNames[value])).join(t(" or ", " أو "))}</p> : null}
    {attributes.length > 0 && <dl className="comparison-specific">{attributes.map(([name, value]) => <div key={name}>
      <dt>{name}</dt><dd>{value}</dd>
    </div>)}</dl>}
  </section>;
}

const comparisonGroups = categories.map((category) => ({
  ...category,
  drinks: comparable.filter((product) => product.category === category.id),
})).filter(({ drinks }) => drinks.length > 0);

function DrinkPicker({ label, product, other, onChange, id }: {
  label: string;
  product?: Product;
  other?: Product;
  onChange: (id: string) => void;
  id: string;
}) {
  const { t, localize } = useLocale();
  return <div className="drink-picker">
    <label htmlFor={id}>{label}</label>
    <select id={id} value={product?.id ?? ""} onChange={(event) => onChange(event.target.value)}>
      <option value="" disabled>{t("Choose a drink", "اختر مشروباً")}</option>
      {comparisonGroups.map((category) => <optgroup key={category.id} label={localize(category.name)}>
        {category.drinks.map((drink) => <option key={drink.id} value={drink.id} disabled={drink === other}>
          {localize(drink.name)}
        </option>)}
      </optgroup>)}
    </select>
    {product && <Link className="comparison-drink" href={`/product/${product.id}`}
      aria-label={t(`View ${localize(product.name)} details`, `عرض تفاصيل ${localize(product.name)}`)}>
      {product.image && <Photo name={product.image} eager />}
      <span>{product.price !== undefined && <Price amount={product.price} />}
        <span className="comparison-detail-link">{t("View drink", "عرض المشروب")} <Arrow /></span>
      </span>
    </Link>}
  </div>;
}

function CompareSelection({ initialLeft, initialRight }: { initialLeft?: Product; initialRight?: Product }) {
  const search = useSearchParams();
  const first = comparable.find(({ id }) => id === search.get("left"));
  const second = comparable.find(({ id }) => id === search.get("right"));
  const left = first ?? initialLeft;
  const right = second && second !== left ? second : first ? undefined : initialRight;
  return <Comparison key={`${left?.id}:${right?.id}`} initialLeft={left} initialRight={right} />;
}

function Comparison({ initialLeft, initialRight }: { initialLeft?: Product; initialRight?: Product }) {
  const { t, localize } = useLocale();
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [left, setLeft] = useState(initialLeft?.id);
  const [right, setRight] = useState(initialRight?.id);
  const leftProduct = comparable.find(({ id }) => id === left);
  const rightProduct = comparable.find(({ id }) => id === right);
  const controls = <div className="comparison-controls">
    <DrinkPicker id="compare-first" label={t("First drink", "المشروب الأول")}
      product={leftProduct} other={rightProduct} onChange={setLeft} />
    <button type="button" className="icon-button" disabled={!leftProduct || !rightProduct}
      onClick={() => { setLeft(right); setRight(left); }}
      aria-label={t("Swap drinks", "بدّل المشروبين")}><ArrowLeftRight size={18} /></button>
    <DrinkPicker id="compare-second" label={t("Second drink", "المشروب الثاني")}
      product={rightProduct} other={leftProduct} onChange={setRight} />
  </div>;
  if (!leftProduct || !rightProduct) return controls;
  const columns = [leftProduct, rightProduct];
  const rows = tasteAttributes.map(([key, label]) => {
    const first = leftProduct.source.taste[key];
    const second = rightProduct.source.taste[key];
    return { key, label, gap: first == null || second == null ? 0 : Math.abs(first - second) };
  }).filter(({ gap }) => !differencesOnly || gap > 0).sort((a, b) => b.gap - a.gap);
  const biggestDifferences = rows[0]?.gap
    ? rows.filter(({ gap }) => gap === rows[0].gap).map(({ label }) => localize(label))
    : [];
  return <>
    {controls}
    <div className="comparison-panel">
      <div className="comparison-toolbar">
        <h2>{t("Taste profile", "خصائص المذاق")}</h2>
        <label><input type="checkbox" checked={differencesOnly} onChange={(event) => setDifferencesOnly(event.target.checked)} />
          {t("Differences only", "الفروق فقط")}
        </label>
      </div>
      {biggestDifferences.length > 0 && <p className="comparison-highlight">
        {biggestDifferences.length === 1 ? t("Biggest difference", "أكبر فرق") : t("Biggest differences", "أكبر الفروق")}
        <strong>{biggestDifferences.join(t(", ", "، "))}</strong>
      </p>}
      <table className="taste-table">
        <caption>{t("Taste estimates on a 0–5 scale", "تقديرات المذاق من ٠ إلى ٥")}</caption>
        <thead><tr>
          <th scope="col" className="comparison-attribute-heading"><span className="sr-only">{t("Taste attribute", "صفة المذاق")}</span></th>
          {columns.map((product) => <th key={product.id} scope="col">{localize(product.name)}</th>)}
        </tr></thead>
        <tbody>
          {rows.map(({ key, label }) => {
            const firstScore = leftProduct.source.taste[key];
            const secondScore = rightProduct.source.taste[key];
            const hasScores = firstScore != null && secondScore != null;
            return <tr key={key}>
              <th scope="row">{localize(label)}</th>
              {columns.map((product) => {
                const score = product.source.taste[key];
                const higher = hasScores && score != null && score > Math.min(firstScore, secondScore);
                return <td key={product.id} className={higher ? "comparison-higher" : undefined}>{score == null
                  ? <span aria-label={t("Unknown", "غير معروف")}>—</span>
                  : <div className="comparison-score">
                    <meter aria-hidden="true" min={0} max={5} value={score}>{score}/5</meter>
                    <span>{score}</span>
                  </div>}
                </td>;
              })}
            </tr>;
          })}
          {!rows.length && <tr><td colSpan={3}>{t("No differences in the available taste scores.", "لا توجد فروق في درجات المذاق المتاحة.")}</td></tr>}
        </tbody>
      </table>
    </div>
    <details className="details comparison-reference">
      <summary>{t("Drink-specific details", "تفاصيل كل مشروب")}</summary>
      <p>{t("Reference values may vary by recipe.", "قد تختلف القيم المرجعية حسب الوصفة.")}</p>
      <div className="comparison-grid">
        {columns.map((product) => <DrinkAttributes key={product.id} product={product} />)}
      </div>
    </details>
  </>;
}

export function Compare() {
  const { t } = useLocale();
  const first = comparable.find(({ id }) => id === "spanish-latte") ?? comparable[0];
  const second = comparable.find(({ id }) => id === "flat-white" && id !== first?.id) ?? comparable.find((drink) => drink !== first);
  return <section className="container inner-page compare">
    <div className="page-title compare-title">
      <h1>{t("Compare drinks", "قارن المشروبات")}</h1>
    </div>
    <Suspense>
      <CompareSelection initialLeft={first} initialRight={second} />
    </Suspense>
  </section>;
}
