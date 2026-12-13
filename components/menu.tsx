"use client";

import Link from "next/link";
import { Play, Search } from "lucide-react";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { categories, findProduct, products, type Product } from "../lib/catalogue";
import { CompareDrinkLink, Photo, Price, ProductCard, useLocale } from "./ui";
import { OrderOnWhatsApp, SpecialsBanner } from "./visit";
import { ingredientName } from "../lib/menu-copy";
import type { ReferenceQuantities } from "../lib/menu-schema";
import { RecipePreview } from "./recipe-preview";
import { ProductStorySections, StoryChips } from "./product-story";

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
    <SpecialsBanner />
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
  const format = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en", { maximumFractionDigits: 1 });
  const unit = (value: "mL" | "g") => value === "mL" ? t("mL", "مل") : t("g", "غ");
  const basis = {
    drink_mix: t("Based on the mixed drink before any serving ice melts.", "الحساب للمشروب بعد المزج وقبل ذوبان ثلج التقديم."),
    brewed_drink: t("Scaled to estimated brewed volume. The amounts are inputs used to brew it.", "الحساب بحسب الحجم التقريبي بعد التحضير. الكميات تخص المكونات المستخدمة في التحضير."),
    blended_drink: t("Based on the estimated volume after blending.", "الحساب بحسب الحجم التقريبي بعد الخفق."),
    food_inputs: t("Based on ingredient weight before cooking or churning, excluding optional toppings.", "الحساب بحسب وزن المكونات قبل الطهي أو الخفق والتجميد، دون الإضافات الاختيارية."),
  }[reference.basis];
  return <details className="details ingredient-quantities">
    <summary>{t(`Ingredients per ${format.format(reference.per)} ${unit(reference.basisUnit)}`,
      `المكونات لكل ${format.format(reference.per)} ${unit(reference.basisUnit)}`)} <small>{t("Approx.", "تقريباً")}</small></summary>
    <p>{basis}</p>
    <dl>
      {reference.ingredients.map(({ name, amount, unit: ingredientUnit }) => {
        const label = localize(ingredientName(name));
        return <div key={name}>
          <dt>{label.charAt(0).toLocaleUpperCase(language) + label.slice(1)}</dt>
          <dd>{amount === null ? t("For serving", "للتقديم") : `${format.format(amount)} ${unit(ingredientUnit)}`}</dd>
        </div>;
      })}
    </dl>
    {reference.note && <p>{localize(reference.note)}</p>}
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
        <p className="product-profile">{localize(product.profile)}</p>
        <StoryChips product={product} />
        <CompareDrinkLink product={product} />
        {product.source.available !== false && <OrderOnWhatsApp name={localize(product.name)} />}
      </div>
      <div className="product-info">
        <ProductStorySections product={product} />
        {product.flavors && <fieldset className="coffee-flavors">
          <legend>{t("Choose your flavor", "اختر نكهتك")}</legend>
          <div className="coffee-flavor-options">
            {product.flavors.map(({ id, name, color }) => <label className="coffee-flavor" key={id}>
              <input type="radio" name="coffee-flavor" value={id} checked={flavor === id} onChange={() => setFlavor(id)} />
              <span><i style={{ backgroundColor: color }} aria-hidden="true" />{localize(name)}</span>
            </label>)}
          </div>
        </fieldset>}
        {product.preparation && <Link className="inside-cup" href={`/prepare/${product.id}${flavorQuery}`} data-theme="dark">
          <div>
            <h2>{product.icedPreparation ? t("V60 Brew Guide", "دليل تحضير في ٦٠") : product.preparation.title ? localize(product.preparation.title) : t("Inside the Cup", "داخل الكوب")}</h2>
            <p>{product.icedPreparation ? t("Choose hot or iced", "اختر ساخنة أو مثلجة") : t("See how it’s made", "شاهد طريقة التحضير")}</p>
          </div><Play size={23} />
        </Link>}
        {source.referenceQuantities && source.referenceQuantities.ingredients.length > 1 && <IngredientQuantities reference={source.referenceQuantities} />}
        {(source.preparation.length > 0 || source.variants.some(({ ingredientLayers, preparation }) => ingredientLayers.length || preparation.length)) &&
          <RecipePreview product={source} />}
      </div>
    </section>
    <section className="related"><h2>{t("You might also like", "قد يعجبك أيضاً")}</h2>
      <div className="product-grid">{suggestions.map((item) => <ProductCard key={item.id} product={item} />)}</div>
    </section>
  </div>;
}
