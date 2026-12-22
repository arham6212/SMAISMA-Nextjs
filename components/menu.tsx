"use client";

import Link from "next/link";
import { ArrowLeftRight, LayoutGrid, List, Play, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { categories, comparable, findProduct, products, type Product } from "../lib/catalogue";
import { CompareDrinkLink, MenuPhoto, Price, ProductCard, useLocale } from "./ui";
import { SpecialsBanner } from "./visit";
import { ingredientName } from "../lib/menu-copy";
import type { ReferenceQuantities } from "../lib/menu-schema";
import { RecipePreview } from "./recipe-preview";
import { MojitosShowcase } from "./mojitos";
import { ProductStorySections, StoryChips } from "./product-story";

export function Catalogue({ category }: { category?: string }) {
  const { localize, t, language } = useLocale();
  const [query, setQuery] = useState("");
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    try { setCompact(sessionStorage.getItem("menu-layout") === "list"); } catch { /* Storage is optional. */ }
  }, []);
  const navRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const filter = query.trim().toLocaleLowerCase();
  const results = products.filter((product) => (!category || product.category === category) &&
    (!filter || [...product.name, ...(product.preparation?.title ?? [])].some((name) => name.toLocaleLowerCase().includes(filter))));
  const selectedCategory = categories.find(({ id }) => id === category);
  const groups = categories.map((item) => ({
    ...item,
    products: results.filter((product) => product.category === item.id),
  })).filter((item) => item.products.length > 0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const nav = navRef.current;
      const activeLink = nav?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!nav || !activeLink) return;
      const viewport = nav.getBoundingClientRect();
      const active = activeLink.getBoundingClientRect();
      if (active.left < viewport.left || active.right > viewport.right) {
        nav.scrollBy({ left: active.left - viewport.left - (viewport.width - active.width) / 2, behavior: "instant" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [category, language]);

  const clearSearch = () => {
    setQuery("");
    searchRef.current?.focus();
  };

  const showcase = selectedCategory?.id === "mojitos" && !filter;
  return <section className="container inner-page catalogue" data-compact={compact && !showcase}>
    <div className="catalogue-heading">
      <h1 className="catalogue-title">{selectedCategory ? localize(selectedCategory.name) : t("Our Menu", "قائمتنا")}</h1>
      <Link href="/compare" className="text-link catalogue-compare"><ArrowLeftRight size={18} aria-hidden="true" />{t("Compare drinks", "قارن المشروبات")}</Link>
    </div>
    <SpecialsBanner />
    <div className="catalogue-filters">
      <div className="search catalogue-search" role="search"><Search size={18} aria-hidden="true" />
        <input ref={searchRef} type="search" value={query} placeholder={selectedCategory ? t("Search this category", "ابحث في هذا القسم") : t("Search menu", "ابحث في القائمة")}
          aria-label={selectedCategory ? t("Search this category", "ابحث في هذا القسم") : t("Search the menu", "ابحث في القائمة")} onChange={(event) => setQuery(event.target.value)} />
        {query && <button type="button" className="search-clear" aria-label={t("Clear search", "مسح البحث")} onClick={clearSearch}>
          <X size={16} aria-hidden="true" />
        </button>}
      </div>
      {!showcase && <button className="icon-button menu-layout" type="button"
        aria-label={compact ? t("Show photo grid", "عرض الصور في شبكة") : t("Show compact list", "عرض قائمة مختصرة")}
        onClick={() => {
          setCompact(!compact);
          try { sessionStorage.setItem("menu-layout", compact ? "grid" : "list"); } catch { /* Keep the in-memory choice. */ }
        }}>
        {compact ? <LayoutGrid size={20} aria-hidden="true" /> : <List size={22} aria-hidden="true" />}
      </button>}
    </div>
    <nav ref={navRef} className="category-nav" aria-label={t("Menu categories", "أقسام القائمة")}>
      <Link href="/menu" aria-current={!category ? "page" : undefined}>{t("All", "الكل")}</Link>
      {categories.map(({ id, name }) => <Link href={`/menu/${id}`} key={id} aria-current={category === id ? "page" : undefined}>{localize(name)}</Link>)}
    </nav>
    {filter && results.length > 0 && <p className="search-count" role="status">
      {results.length === 1 ? t("1 item found", "تم العثور على صنف واحد") : t(`${results.length} items found`, `تم العثور على ${results.length} أصناف`)}
    </p>}
    {results.length ? selectedCategory
      ? showcase
        ? <MojitosShowcase products={results} />
        : <div className="product-grid">{results.map((product) => <ProductCard compact={compact} product={product} key={product.id} />)}</div>
      : groups.map(({ id, name, products: items }) => <section className="catalogue-group" key={id} aria-labelledby={`menu-${id}`}>
        <h2 id={`menu-${id}`}>{localize(name)} <small>{items.length.toLocaleString(language === "ar" ? "ar-QA" : "en")}</small></h2>
        <div className="product-grid">{items.map((product) => <ProductCard compact={compact} product={product} key={product.id} heading="h3" />)}</div>
      </section>) :
      <div className="catalogue-empty">
        <p role="status" className="empty">{filter ? t("No products match your search.", "لا توجد منتجات تطابق بحثك.") : t("No products in this category.", "لا توجد منتجات في هذا القسم.")}</p>
        {filter ? <button type="button" className="button secondary" onClick={clearSearch}>{t("Clear search", "مسح البحث")}</button> : <Link className="button secondary" href="/menu">{t("View full menu", "عرض القائمة الكاملة")}</Link>}
      </div>}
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
  const prepareHref = product.preparation ? `/prepare/${product.id}${flavorQuery}` : undefined;
  const category = categories.find((item) => item.id === product.category);
  const related = products.filter((item) => item.id !== product.id && item.category === product.category);
  const pairings = product.source.pairings.flatMap((id) => {
    const match = findProduct(id);
    return match && match.id !== product.id ? [match] : [];
  });
  const pool = [...related, ...pairings, ...products.filter((item) => item.id !== product.id && item.source.kind === product.source.kind)];
  const suggestions = pool.filter((item, index, all) =>
    item.source.available !== false && item.id !== product.id && all.findIndex((candidate) => candidate.id === item.id) === index
  ).slice(0, 4);
  const { source } = product;
  const hasPreparation = source.preparation.length > 0 || source.variants.some(({ ingredientLayers, preparation }) => ingredientLayers.length || preparation.length);
  const hasQuantities = Boolean(source.referenceQuantities && source.referenceQuantities.ingredients.length > 1);
  return <div className="container inner-page product-page">
    <section className="product-hero" aria-labelledby="product-title">
      {product.image && <figure className="product-media">
        <div className="product-photo-frame">
          <MenuPhoto name={product.image} sizes="(min-width: 1240px) 540px, (min-width: 700px) 46vw, 100vw" eager />
        </div>
      </figure>}
      <div className="product-intro">
        <div className="product-identity">
          <div className="product-meta-top">
            {category && <Link className="eyebrow" href={`/menu/${category.id}`}>{localize(category.name)}</Link>}
            {product.coffee && <span className="product-sourced">{localize(product.coffee.ingredient)}</span>}
            {source.available === false && <span className="product-unavailable">{t("Unavailable", "غير متوفر")}</span>}
          </div>
          <div className="product-title-row">
            <h1 id="product-title">{localize(product.name)}</h1>
            {product.price !== undefined && <Price amount={product.price} />}
          </div>
        </div>
        <p className="product-profile">{localize(product.profile)}</p>
        <StoryChips product={product} />
        {product.flavors && <fieldset className="coffee-flavors">
          <legend>{t("Choose your flavor", "اختر نكهتك")}</legend>
          <div className="coffee-flavor-options">
            {product.flavors.map(({ id, name, color }) => <label className="coffee-flavor" key={id}>
              <input type="radio" name="coffee-flavor" value={id} checked={flavor === id} onChange={() => setFlavor(id)} />
              <span><i style={{ backgroundColor: color }} aria-hidden="true" />{localize(name)}</span>
            </label>)}
          </div>
        </fieldset>}
        {(prepareHref || comparable.includes(product)) && <div className="product-actions">
          {prepareHref && <Link className="button" href={prepareHref}><Play size={17} aria-hidden="true" />{t("Preparation", "التحضير")}</Link>}
          {comparable.includes(product) && <CompareDrinkLink product={product} compact />}
        </div>}
      </div>
    </section>

    <ProductStorySections product={product}>
      {hasQuantities && source.referenceQuantities && <IngredientQuantities reference={source.referenceQuantities} />}
      {hasPreparation && <RecipePreview product={source} />}
    </ProductStorySections>

    {suggestions.length > 0 && <section className="related">
      <div className="related-head">
        <h2>{t("You might also like", "قد يعجبك أيضاً")}</h2>
        <Link className="text-link" href="/menu">{t("Full menu", "القائمة الكاملة")}</Link>
      </div>
      <div className="product-grid">{suggestions.map((item) => <ProductCard key={item.id} product={item} heading="h3" />)}</div>
    </section>}
  </div>;
}
