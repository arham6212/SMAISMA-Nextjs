"use client";

import Link from "next/link";
import { ArrowLeftRight, LayoutGrid, List, Play, Search, ShoppingBag, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { categories, comparable, findProduct, products, type Product } from "../lib/catalogue";
import { defaultOrderOptions, MAX_ORDER_QUANTITY, priceOfOrderItem } from "../lib/menu-order";
import { choiceGroups, type OrderOptions } from "../lib/orders";
import { MenuOrderBar, MenuOrderLink, useMenuOrder } from "./menu-order";
import { CompareDrinkLink, MenuPhoto, Price, ProductCard, useLocale } from "./ui";
import { SpecialsBanner } from "./visit";
import { ingredientName } from "../lib/menu-copy";
import type { ReferenceQuantities } from "../lib/menu-schema";
import { RecipePreview } from "./recipe-preview";
import { MojitosShowcase } from "./mojitos";
import { ProductStorySections, StoryChips } from "./product-story";

const defaults = { query: "", serving: "all" as "all" | "hot" | "cold", budget: false };

function filterSuffix({ query, serving, budget }: typeof defaults) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (serving !== "all") params.set("serve", serving);
  if (budget) params.set("budget", "1");
  return params.size ? `?${params}` : "";
}

export function Catalogue({ category }: { category?: string }) {
  const { localize, t, language } = useLocale();
  const [filters, setFilters] = useState(defaults);
  const { query, serving, budget } = filters;
  const suffix = filterSuffix(filters);
  function update(changes: Partial<typeof defaults>) {
    const next = { ...filters, ...changes };
    setFilters(next);
    window.history.replaceState(null, "", window.location.pathname + filterSuffix(next));
  }
  useEffect(() => {
    function restore() {
      const params = new URLSearchParams(window.location.search);
      const serve = params.get("serve");
      setFilters({
        query: params.get("q") ?? "",
        serving: serve === "cold" || serve === "hot" ? serve : "all",
        budget: params.get("budget") === "1",
      });
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    try { setCompact(sessionStorage.getItem("menu-layout") === "list"); } catch { /* Storage is optional. */ }
  }, []);
  const navRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const filter = query.trim().toLocaleLowerCase();
  const filtered = !!filter || budget || serving !== "all";
  const results = products.filter(product => {
    if (category && product.category !== category) return false;
    if (budget && (product.price === undefined || product.price > 20)) return false;
    const temperatures = product.source.customerConfirmed?.temperatures ?? product.source.variants.map(v => v.temperature);
    if (serving === "hot" && !temperatures.includes("hot")) return false;
    if (serving === "cold" && !temperatures.some(temp => ["iced", "chilled", "frozen"].includes(temp))) return false;
    return !filter || [...product.name, ...product.profile, ...(product.preparation?.title ?? [])]
      .some(name => name.toLocaleLowerCase().includes(filter));
  });
  const card = (product: Product, heading: "h2" | "h3") => <div className="menu-entry" key={product.id}>
    <ProductCard compact={compact} product={product} heading={heading}
      menuReturn={category || suffix ? `/menu${category ? "/" + category : ""}${suffix}` : undefined} />
  </div>;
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
    update({ query: "" });
    searchRef.current?.focus();
  };

  const showcase = selectedCategory?.id === "mojitos" && !filtered;
  return <section className="container inner-page catalogue" data-compact={compact && !showcase}>
    <div className="catalogue-heading">
      <span className="eyebrow">{t("Al Wakra Souq", "سوق الوكرة")}</span>
      <h1 className="catalogue-title">{selectedCategory ? localize(selectedCategory.name) : t("Our Menu", "قائمتنا")}</h1>
      <div className="menu-tools">
        <Link href="/finder" className="text-link">{t("Find my drink", "اختر مشروبي")}</Link>
        <Link href="/compare" className="text-link catalogue-compare"><ArrowLeftRight size={18} aria-hidden="true" />{t("Compare", "قارن")}</Link>
        <MenuOrderLink />
      </div>
    </div>
    <SpecialsBanner />
    <div className="catalogue-filters">
      <div className="search catalogue-search" role="search"><Search size={18} aria-hidden="true" />
        <input ref={searchRef} type="search" value={query} placeholder={selectedCategory ? t("Search this category", "ابحث في هذا القسم") : t("Search menu", "ابحث في القائمة")}
          aria-label={selectedCategory ? t("Search this category", "ابحث في هذا القسم") : t("Search the menu", "ابحث في القائمة")} onChange={(event) => update({ query: event.target.value })} />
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
      <Link href={`/menu${suffix}`} aria-current={!category ? "page" : undefined}>{t("All", "الكل")}</Link>
      {categories.map(({ id, name }) => <Link href={`/menu/${id}${suffix}`} key={id} aria-current={category === id ? "page" : undefined}>{localize(name)}</Link>)}
    </nav>
    <div className="menu-refine" role="group" aria-label={t("Filter menu", "تصفية القائمة")}>
      {(["hot", "cold"] as const).map(value => <button key={value} type="button" aria-pressed={serving === value}
        onClick={() => update({ serving: serving === value ? "all" : value })}>
        {value === "hot" ? t("Hot", "ساخن") : t("Cold", "بارد")}
      </button>)}
      <button type="button" aria-pressed={budget} onClick={() => update({ budget: !budget })}>{t("Up to QAR 20", "حتى ٢٠ ر.ق")}</button>
      {filtered && <button type="button" className="reset-filter" onClick={() => {
        update(defaults); searchRef.current?.focus();
      }}>{t("Reset", "مسح الكل")}</button>}
    </div>
    {filtered && results.length > 0 && <p className="search-count" role="status">
      {results.length === 1 ? t("1 item found", "تم العثور على صنف واحد") : t(`${results.length} items found`, `تم العثور على ${results.length} أصناف`)}
    </p>}
    {results.length ? selectedCategory
      ? showcase
        ? <MojitosShowcase products={results} />
        : <div className="product-grid">{results.map(product => card(product, "h2"))}</div>
      : groups.map(({ id, name, products: items }) => <section className="catalogue-group" key={id} aria-labelledby={`menu-${id}`}>
        <h2 id={`menu-${id}`}>{localize(name)} <small>{items.length.toLocaleString(language === "ar" ? "ar-QA" : "en")}</small></h2>
        <div className="product-grid">{items.map(product => card(product, "h3"))}</div>
      </section>) :
      <div className="catalogue-empty">
        <p role="status" className="empty">{t("No matches. Try removing a filter or browsing the full menu.", "لا توجد نتائج. جرّب إزالة أحد الخيارات أو تصفّح القائمة كاملة.")}</p>
        {category && <Link className="button secondary" href="/menu">{t("View full menu", "عرض القائمة الكاملة")}</Link>}
      </div>}
    <MenuOrderBar />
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
  const { t, localize, language } = useLocale();
  const [flavor, setFlavor] = useState(initialFlavor);
  const [options, setOptions] = useState<OrderOptions>(() => defaultOrderOptions(product, initialFlavor));
  const [quantity, setQuantity] = useState(1);
  const [orderStatus, setOrderStatus] = useState<"idle" | "added" | "limit" | "missing-required">("idle");
  const order = useMenuOrder();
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
  const orderable = source.available !== false && product.price !== undefined;
  const groups = choiceGroups(product).filter((group) => !(group.id === "flavor" && product.flavors));
  const activeOptions: OrderOptions = {
    ...options,
    ...(flavor ? { flavor } : {}),
  };
  const missingRequired = groups.some((group) => group.required && !activeOptions[group.id]);
  const unitPrice = priceOfOrderItem(product, activeOptions);
  const countFormat = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en");

  const addToOrder = () => {
    if (missingRequired) {
      setOrderStatus("missing-required");
      return;
    }
    const cleanOptions = Object.fromEntries(
      Object.entries(activeOptions).filter(([, value]) => Boolean(value)),
    );
    const ok = order.add({ id: source.id, quantity, options: cleanOptions });
    setOrderStatus(ok ? "added" : "limit");
  };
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
              <input type="radio" name="coffee-flavor" value={id} checked={flavor === id} onChange={() => { setFlavor(id); setOrderStatus("idle"); }} />
              <span><i style={{ backgroundColor: color }} aria-hidden="true" />{localize(name)}</span>
            </label>)}
          </div>
        </fieldset>}
        {orderable && groups.map((group) => <fieldset className="coffee-flavors" key={group.id}>
          <legend>{localize(group.label)}</legend>
          <div className="coffee-flavor-options">
            {group.choices.map((choice) => <label className="coffee-flavor" key={choice.id}>
              <input
                type="radio"
                name={`order-${group.id}`}
                value={choice.id}
                checked={activeOptions[group.id] === choice.id}
                onChange={() => {
                  setOptions((prev) => ({ ...prev, [group.id]: choice.id }));
                  setOrderStatus("idle");
                }}
              />
              <span>
                {localize(choice.label)}
                {choice.price !== undefined && ` · ${t(`QAR ${choice.price}`, `${countFormat.format(choice.price)} ر.ق`)}`}
              </span>
            </label>)}
          </div>
        </fieldset>)}
        {orderable && <div className="product-order-box">
          <div className="product-order-row">
            <div className="bean-quantity">
              <button
                type="button"
                disabled={quantity <= 1}
                onClick={() => { setQuantity((q) => Math.max(1, q - 1)); setOrderStatus("idle"); }}
                aria-label={t(`Remove one ${product.name[0]}`, `أنقص واحداً من ${product.name[1]}`)}
              >
                −
              </button>
              <output aria-live="polite">{countFormat.format(quantity)}</output>
              <button
                type="button"
                disabled={quantity >= MAX_ORDER_QUANTITY}
                onClick={() => { setQuantity((q) => Math.min(MAX_ORDER_QUANTITY, q + 1)); setOrderStatus("idle"); }}
                aria-label={t(`Add one ${product.name[0]}`, `أضف واحداً من ${product.name[1]}`)}
              >
                +
              </button>
            </div>
            <button type="button" className="button" onClick={addToOrder}>
              <ShoppingBag size={18} aria-hidden="true" />
              <span>{t("Add to order", "أضف إلى الطلب")}</span>
              {unitPrice !== undefined && <Price amount={unitPrice * quantity} />}
            </button>
          </div>
          {orderStatus === "missing-required" && <p role="alert" className="product-order-feedback is-error">{t("Please choose a topping before adding.", "يرجى اختيار الإضافة قبل الإضافة إلى الطلب.")}</p>}
          {orderStatus === "added" && <p role="status" className="product-order-feedback">{t("Added to your order.", "تمت الإضافة إلى طلبك.")}</p>}
          {orderStatus === "limit" && <p role="alert" className="product-order-feedback is-error">{t("Order limit reached. Review your order or reduce quantity.", "تم بلوغ حد الطلب. راجع طلبك أو قلّل الكمية.")}</p>}
          {order.count > 0 && <Link href="/order" className="button secondary product-view-order">
            {t(`View order (${countFormat.format(order.count)})`, `عرض الطلب (${countFormat.format(order.count)})`)} · <Price amount={order.total} />
          </Link>}
        </div>}
        {(prepareHref || comparable.includes(product)) && <div className="product-actions">
          {prepareHref && <Link className="button secondary" href={prepareHref}><Play size={17} aria-hidden="true" />{t("Preparation", "التحضير")}</Link>}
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
