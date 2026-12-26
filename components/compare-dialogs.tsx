"use client";

import { Check, Coffee, Search, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { categories, comparable, type Product } from "../lib/catalogue";
import { temperatureNames } from "../lib/menu-copy";
import { choiceGroups } from "../lib/orders";
import { useMenuOrder } from "./menu-order";
import { MenuPhoto, Price, useLocale } from "./ui";

export function servings(product: Product) {
  return [...new Set(product.source.customerConfirmed?.temperatures ?? product.source.variants.map(v => v.temperature))]
    .map(value => temperatureNames[value]);
}

export function menuPrice(product: Product) {
  const prices = choiceGroups(product).find(g => g.id === "size")?.choices.flatMap(c => c.price == null ? [] : [c.price]) ?? [];
  const price = prices.length ? Math.min(...prices) : product.price;
  return { price, variable: new Set(prices).size > 1 };
}

export function DrinkPrice({ product }: { product: Product }) {
  const { t } = useLocale();
  const { price, variable } = menuPrice(product);
  if (price == null) return null;
  return <span>{variable && t("From ", "من ")}<Price amount={price} /></span>;
}

export function CompareDialog({ title, dismiss, children }: {
  title: string; dismiss: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useLocale();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="compare-dialog" aria-labelledby="compare-dialog-title"
    onCancel={dismiss} onClick={event => { if (event.target === event.currentTarget) dismiss(); }}>
    <div className="compare-sheet">
      <header>
        <h2 id="compare-dialog-title">{title}</h2>
        <button className="icon-button" type="button" onClick={dismiss} aria-label={t("Close", "إغلاق")}><X /></button>
      </header>
      {children}
    </div>
  </dialog>;
}

const groups = categories.filter(group => comparable.some(item => item.category === group.id));
const normalize = (value: string) => value.toLowerCase().normalize("NFKD")
  .replace(/\p{M}/gu, "").replace(/[\s-]+/g, "");

export function DrinkSearch({ current, other, pick }: {
  current?: Product; other?: Product; pick: (product: Product) => void;
}) {
  const { t, localize } = useLocale();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const term = normalize(query);
  const matches = comparable.filter(item =>
    (!filter || item.category === filter) &&
    item.name.some(name => normalize(name).includes(term)));
  const filters = [{ id: "", name: t("All", "الكل") },
    ...groups.map(g => ({ id: g.id, name: localize(g.name) }))];
  return <>
    <div className="drink-search">
      <Search size={18} aria-hidden="true" />
      <input type="search" value={query} onChange={event => setQuery(event.target.value)}
        aria-label={t("Search drinks", "ابحث عن مشروب")} placeholder={t("Search drinks", "ابحث عن مشروب")} />
    </div>
    <div className="drink-categories" role="group" aria-label={t("Filter drinks", "تصفية المشروبات")}>
      {filters.map(f => <button key={f.id} type="button" aria-pressed={filter === f.id}
        onClick={() => setFilter(f.id)}>{f.name}</button>)}
    </div>
    <div className="drink-options" key={filter + ":" + term}>
      <p role="status" className="sr-only">{t(`${matches.length} drinks`, `عدد المشروبات: ${matches.length.toLocaleString("ar-QA")}`)}</p>
      {matches.map(item => <button type="button" key={item.id} disabled={item === other}
        aria-pressed={item === current} onClick={() => pick(item)}>
        {item.image ? <MenuPhoto name={item.image} sizes="58px" /> : <Coffee aria-hidden="true" />}
        <span>{localize(item.name)}
          <small>{item === other ? t("Already on the other side", "مختار في الجهة الأخرى") :
            servings(item).map(localize).join(" · ")}</small>
        </span>
        {item === current ? <Check aria-label={t("Selected", "مختار")} /> : <DrinkPrice product={item} />}
      </button>)}
      {!matches.length && <div className="empty">
        <p>{t("No matching drinks.", "لا توجد مشروبات مطابقة.")}</p>
        <button type="button" className="text-link" onClick={() => { setFilter(""); setQuery(""); }}>
          {t("Show all drinks", "عرض جميع المشروبات")}
        </button>
      </div>}
    </div>
  </>;
}

export function CounterCard({ product, initialTemperature }: { product: Product; initialTemperature?: string }) {
  const { t, localize } = useLocale();
  const order = useMenuOrder();
  const [choices, setChoices] = useState<Record<string, string>>(initialTemperature ? { temperature: initialTemperature } : {});
  const [ready, setReady] = useState(false);
  const [added, setAdded] = useState<"idle" | "ok" | "limit">("idle");
  const ticket = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (ready) ticket.current?.focus();
  }, [ready]);
  const groups = choiceGroups(product);
  const selected = groups.map(group => group.choices.find(item => item.id === choices[group.id]));
  const price = selected.find(item => item?.price != null)?.price;
  const fixed = servings(product);
  const labels = [...(fixed.length === 1 ? fixed : []), ...selected.flatMap((item, i) => item ? [item.label] : groups[i].prompt ? [groups[i].prompt] : [])];
  const orderable = product.source.available !== false && product.price !== undefined;
  const addSelection = () => {
    const cleanOptions: Record<string, string> = {};
    for (const group of groups) {
      const value = choices[group.id] || (!group.prompt ? group.choices[0]?.id : "");
      if (value) cleanOptions[group.id] = value;
    }
    const ok = order.add({ id: product.source.id, quantity: 1, options: cleanOptions });
    setAdded(ok ? "ok" : "limit");
  };
  return <div className="counter-card">
    <div className="counter-product">
      {product.image && <MenuPhoto name={product.image} sizes="100px" />}
      <div>
        <h3 lang="en" dir="ltr">{product.name[0]}</h3>
        <h3 lang="ar" dir="rtl">{product.name[1]}</h3>
        {price != null ? <Price amount={price} /> : <DrinkPrice product={product} />}
      </div>
    </div>
    {groups.length > 0 && !ready ? <form onSubmit={event => { event.preventDefault(); setReady(true); }}>
      {groups.map(group => <label key={group.id}>{localize(group.label)}
        <select required={group.required || !group.prompt} value={choices[group.id] ?? ""}
          onChange={event => { setChoices({ ...choices, [group.id]: event.target.value }); setAdded("idle"); }}>
          <option value="">{group.prompt ? localize(group.prompt) : t("Choose", "اختر")}</option>
          {group.choices.map(option => <option key={option.id} value={option.id}>
            {localize(option.label)}{option.price != null && t(` · QAR ${option.price}`, ` · ${option.price.toLocaleString("ar-QA")} ر.ق`)}
          </option>)}
        </select>
      </label>)}
      <button className="button" type="submit">{t("Show my choice", "اعرض اختياري")}</button>
    </form> : <div ref={ticket} tabIndex={-1} className="counter-ticket" role="status">
      {labels.length > 0 && <>
        <p lang="en" dir="ltr">{labels.map(label => label[0]).join(" · ")}</p>
        <p lang="ar" dir="rtl">{labels.map(label => label[1]).join(" · ")}</p>
      </>}
      <strong>{t("Show this screen to your barista.", "أرِ هذه الشاشة للباريستا.")}</strong>
      {orderable && (
        <div className="counter-order-actions">
          <button type="button" className="button" onClick={addSelection}>
            <ShoppingBag size={17} aria-hidden="true" />
            {added === "ok" ? t("Added — add another", "تمت الإضافة — أضف آخر") : t("Add to order", "أضف إلى الطلب")}
          </button>
          {added === "ok" && <Link href="/order" className="text-link">{t("View order", "عرض الطلب")}</Link>}
          {added === "limit" && <span role="alert" className="product-order-feedback is-error">{t("Order limit reached.", "تم بلوغ حد الطلب.")}</span>}
        </div>
      )}
      {groups.length > 0 && <button type="button" className="text-link" onClick={() => { setReady(false); setAdded("idle"); }}>{t("Edit choices", "تعديل الخيارات")}</button>}
    </div>}
    <small>{t("Use Add to order to send directly, or show this screen at the counter.", "استخدم أضف إلى الطلب للإرسال المباشر، أو أرِ هذه الشاشة عند الكاونتر.")}</small>
  </div>;
}
