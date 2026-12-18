"use client";

import Link from "next/link";
import { MessageCircle, ShoppingBag, Trash2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { findCoffeeOrigin } from "../lib/coffee-beans";
import { addSelection, grindLabels, roastLabels, MAX_LINE_QUANTITY, parseBeanBasket, selectionKey, selectionPrice, type BeanSelection } from "../lib/bean-basket";
import { whatsappLink } from "../lib/contact";
import { Arrow, Price, useLocale } from "./ui";
import { BeanPacket } from "./bean-packet";

const storageKey = "smaisma-bean-basket-v1";
const listeners = new Set<() => void>();
const emptySnapshot = "[]";
let memorySnapshot = emptySnapshot;
let storageDisabled = false;
function readSnapshot() { if (storageDisabled) return memorySnapshot; try { return localStorage.getItem(storageKey) ?? emptySnapshot; } catch { storageDisabled = true; return memorySnapshot; } }
function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => { if (event.key === storageKey || event.key === null) { memorySnapshot = event.newValue ?? emptySnapshot; listener(); } };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(listener); window.removeEventListener("storage", onStorage); };
}
function write(lines: BeanSelection[]) {
  memorySnapshot = JSON.stringify(lines);
  try { localStorage.setItem(storageKey, memorySnapshot); } catch { storageDisabled = true; /* In-memory basket works within the current visit. */ }
  listeners.forEach(listener => listener());
}
export function useBeanBasket() {
  const snapshot = useSyncExternalStore(subscribe, readSnapshot, () => emptySnapshot);
  const lines = parseBeanBasket(snapshot);
  const total = lines.reduce((sum, line) => sum + line.quantity, 0);
  return {
    lines, total,
    add(selection: BeanSelection) {
      const next = addSelection(parseBeanBasket(readSnapshot()), selection);
      if (!next) return false;
      write(next); return true;
    },
    change(key: string, quantity: number) {
      if (quantity < 1 || quantity > MAX_LINE_QUANTITY) return;
      write(parseBeanBasket(readSnapshot()).map(line => selectionKey(line) === key ? { ...line, quantity } : line));
    },
    remove(key: string) { write(parseBeanBasket(readSnapshot()).filter(line => selectionKey(line) !== key)); },
  };
}

export function BeanBasketLink({ className = "bean-basket-link" }: { className?: string }) {
  const { t, language } = useLocale();
  const { total } = useBeanBasket();
  return <Link className={className} href="/beans/basket"><ShoppingBag size={19} aria-hidden="true" /><span>{t("Basket", "السلة")}{total > 0 ? ` (${new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(total)})` : ""}</span></Link>;
}

export function BeanBasketPage() {
  const { t, localize, language } = useLocale();
  const { lines, total, change, remove } = useBeanBasket();
  const [fulfilment, setFulfilment] = useState("discuss");
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [notes, setNotes] = useState("");
  const num = (value: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(value);
  const weight = (grams: number) => grams >= 1000 ? `${num(grams / 1000)} ${t("kg", "كغ")}` : `${num(grams)} ${t("g", "غ")}`;
  const totalWeight = lines.reduce((sum, line) => sum + line.grams * line.quantity, 0);
  const knownTotal = lines.every(line => selectionPrice(line) != null) ? lines.reduce((sum, line) => sum + selectionPrice(line)! * line.quantity, 0) : undefined;
  const fulfilmentOptions = [{ id: "discuss", label: t("Confirm options with the café", "أكّد الخيارات مع المقهى") }, { id: "collection", label: t("Pick up at café", "استلام من المقهى") }, { id: "delivery", label: t("Delivery enquiry", "استفسار عن التوصيل") }];
  const label = (line: BeanSelection) => localize(findCoffeeOrigin(line.originId)!.lot?.name ?? findCoffeeOrigin(line.originId)!.name);
  const message = [
    t("Hello SMAISMA, I would like to enquire about these coffee beans:", "مرحباً سميسمة، أود الاستفسار عن حبوب البن التالية:"), "",
    ...lines.flatMap((line, index) => {
      const origin = findCoffeeOrigin(line.originId)!;
      const price = selectionPrice(line);
      return [`${index + 1}. ${label(line)}`, `${t("Origin", "المنشأ")}: ${localize(origin.name)}`, `${t("Bag size", "حجم العبوة")}: ${weight(line.grams)}`, `${t("Quantity", "العدد")}: ${num(line.quantity)}`, `${t("Grind", "الطحن")}: ${localize(grindLabels[line.grind])}`, `${t("Roast", "التحميص")}: ${origin.lot?.roast ? localize(origin.lot.roast) : localize(roastLabels[line.roast])}`, ...(origin.lot?.available === false ? [t("Currently unavailable; please suggest an alternative.", "غير متوفر حالياً؛ يرجى اقتراح بديل.")] : []), ...(price != null ? [`${t("Listed subtotal", "المجموع المدرج")}: QAR ${num(price * line.quantity)}`] : []), ""];
    }),
    `${t("Total bags", "إجمالي العبوات")}: ${num(total)}`, `${t("Total coffee weight", "إجمالي وزن البن")}: ${weight(totalWeight)}`,
    ...(knownTotal != null ? [`${t("Listed total", "الإجمالي المدرج")}: QAR ${num(knownTotal)}`] : []),
    `${t("Collection / delivery", "الاستلام / التوصيل")}: ${fulfilmentOptions.find(option => option.id === fulfilment)?.label}`,
    ...(fulfilment === "delivery" && area.trim() ? [`${t("Delivery area", "منطقة التوصيل")}: ${area.trim()}`] : []),
    ...(name.trim() ? [`${t("Name", "الاسم")}: ${name.trim()}`] : []), ...(notes.trim() ? [`${t("Notes", "ملاحظات")}: ${notes.trim()}`] : []), "",
    t("Please confirm the actual lots, availability, final price and fulfilment options.", "يرجى تأكيد المحاصيل الفعلية والتوفر والسعر النهائي وخيارات الاستلام أو التوصيل."),
  ].join("\n");
  const canContinue = lines.length > 0 && (fulfilment !== "delivery" || !!area.trim());
  return <section className="container inner-page bean-basket" aria-labelledby="bean-basket-title">
    <div className="bean-basket-heading"><h1 id="bean-basket-title">{t("Your coffee basket", "سلة القهوة")}</h1><Link href="/beans" className="text-link">{t("Continue exploring", "تابع الاستكشاف")} <Arrow /></Link></div>
    {!lines.length ? <div className="bean-basket-empty"><ShoppingBag size={36} aria-hidden="true" /><h2>{t("Choose your first coffee", "اختر قهوتك الأولى")}</h2><p>{t("Select an origin, bag size and grind. You can collect several coffees in one enquiry.", "اختر المنشأ وحجم العبوة والطحن. يمكنك جمع عدة أنواع من البن في استفسار واحد.")}</p><Link href="/beans" className="button">{t("Explore coffee beans", "استكشف حبوب البن")} <Arrow /></Link></div> : <div className="bean-basket-layout">
      <div className="bean-basket-lines"><p className="bean-note">{t("Selections are preferences, subject to stock and price confirmation.", "الاختيارات تفضيلات تخضع لتأكيد المخزون والسعر.")}</p>{lines.map(line => {
        const key = selectionKey(line), origin = findCoffeeOrigin(line.originId)!;
        const price = selectionPrice(line);
        return <article className="bean-basket-line" key={key}>
          <Link href={`/beans/${origin.id}`} aria-label={t(`View ${label(line)}`, `عرض ${label(line)}`)}><BeanPacket origin={origin} /></Link>
          <div className="bean-basket-line-copy"><h2><Link href={`/beans/${origin.id}`}>{label(line)}</Link></h2><p>{weight(line.grams)} · {localize(grindLabels[line.grind])}</p><p>{origin.lot?.roast ? localize(origin.lot.roast) : localize(roastLabels[line.roast])}</p><span className="bean-line-price">{price != null ? <Price amount={price * line.quantity} /> : t("Price on enquiry", "السعر عند الاستفسار")}</span><div className="bean-basket-line-actions"><div className="bean-quantity"><button type="button" disabled={line.quantity <= 1} onClick={() => change(key, line.quantity - 1)} aria-label={t(`Remove one ${label(line)} bag`, `أنقص عبوة من ${label(line)}`)}>−</button><output aria-live="polite">{num(line.quantity)}</output><button type="button" disabled={line.quantity >= MAX_LINE_QUANTITY} onClick={() => change(key, line.quantity + 1)} aria-label={t(`Add one ${label(line)} bag`, `أضف عبوة من ${label(line)}`)}>+</button></div><button className="icon-button bean-remove" type="button" onClick={() => remove(key)} aria-label={t(`Remove ${label(line)} ${weight(line.grams)} selection`, `احذف اختيار ${label(line)} ${weight(line.grams)}`)}><Trash2 size={18} aria-hidden="true" /></button></div></div>
        </article>;
      })}</div>
      <section className="bean-basket-summary" aria-labelledby="bean-summary-title"><h2 id="bean-summary-title">{t("Enquiry summary", "ملخص الاستفسار")}</h2><dl><div><dt>{t("Total bags", "إجمالي العبوات")}</dt><dd>{num(total)}</dd></div><div><dt>{t("Coffee weight", "وزن البن")}</dt><dd>{weight(totalWeight)}</dd></div><div><dt>{t("Coffee subtotal", "مجموع سعر البن")}</dt><dd>{knownTotal != null ? <Price amount={knownTotal} /> : t("Confirm with SMAISMA", "يؤكد مع سميسمة")}</dd></div></dl>
        <label className="bean-input-label">{t("Collection or delivery", "الاستلام أو التوصيل")}<select value={fulfilment} onChange={e => setFulfilment(e.target.value)}>{fulfilmentOptions.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
        {fulfilment === "delivery" && <label className="bean-input-label">{t("Delivery area", "منطقة التوصيل")}<input value={area} maxLength={120} required placeholder={t("e.g. Al Wakra", "مثلاً الوكرة")} onChange={e => setArea(e.target.value)} /></label>}
        <label className="bean-input-label">{t("Your name (optional)", "اسمك (اختياري)")}<input value={name} maxLength={80} autoComplete="name" onChange={e => setName(e.target.value)} /></label>
        <label className="bean-input-label">{t("Additional notes (optional)", "ملاحظات إضافية (اختياري)")}<textarea rows={3} value={notes} maxLength={350} onChange={e => setNotes(e.target.value)} /></label>
        {canContinue ? <a href={whatsappLink(message)} target="_blank" rel="noopener noreferrer" className="button"><MessageCircle size={18} aria-hidden="true" />{t("Continue to WhatsApp", "تابع إلى واتساب")}</a> : <button type="button" className="button" disabled>{t("Add delivery area", "أضف منطقة التوصيل")}</button>}
        <p className="bean-note">{t("WhatsApp opens with all your selections. Tap Send there to share your enquiry. No order or payment is confirmed yet.", "يفتح واتساب مع جميع اختياراتك. اضغط إرسال هناك لمشاركة استفسارك. لم يتم تأكيد طلب أو دفع بعد.")}</p>
      </section>
    </div>}
  </section>;
}
