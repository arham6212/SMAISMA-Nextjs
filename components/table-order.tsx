"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { categories, findProduct, products } from "../lib/catalogue";
import { callOrders, choiceGroups, optionLabel, ordersLive, type CustomerOrder, type OrderOptions, type TableMenu } from "../lib/orders";
import { MenuPhoto, Price, useLocale } from "./ui";

interface CartLine { id: string; quantity: number; options: OrderOptions }
const ordersKey = "smaisma-table-orders";
const maxQuantity = 20;

const savedOrders = (): string[] => { try { return JSON.parse(localStorage.getItem(ordersKey) ?? "[]"); } catch { return []; } };
const saveOrder = (id: string) => { try { localStorage.setItem(ordersKey, JSON.stringify([id, ...savedOrders().filter((saved) => saved !== id)].slice(0, 20))); } catch { /* Tracking is optional. */ } };
const lineKey = ({ id, options }: CartLine) => JSON.stringify([id, options]);

export function TableOrder() {
  const { t, localize, language } = useLocale();
  const [selections, setSelections] = useState<Record<string, OrderOptions>>({});
  const [query, setQuery] = useState("");
  const [token, setToken] = useState<string | null>(null);
  // null: this code is not (or no longer) a table.
  const [menu, setMenu] = useState<TableMenu | null | "loading" | "error">("loading");
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  // The same basket keeps its order id, so sending again after a lost connection cannot order twice.
  const attempt = useRef({ basket: "", id: "" });
  const count = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format;

  const loadMenu = (table: string) => callOrders<TableMenu | null>("table_menu", { p_table: table }).then(setMenu);
  const loadOrders = async () => {
    const ids = savedOrders();
    const found = ids.length ? await callOrders<CustomerOrder[]>("my_orders", { p_orders: ids }) : [];
    setOrders(found);
    return found;
  };

  useEffect(() => {
    const table = new URLSearchParams(window.location.search).get("t");
    if (!ordersLive || !/^[0-9a-f-]{36}$/i.test(table ?? "")) return setMenu(null);
    setToken(table);
    loadMenu(table!).catch(() => setMenu("error"));
    loadOrders().catch(() => {});
  }, []);

  const waiting = orders.some(({ status }) => status === "new" || status === "preparing");
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => { if (!document.hidden) loadOrders().catch(() => {}); }, 15000);
    return () => clearInterval(timer);
  }, [waiting]);

  if (menu === "loading") return <Shell title={t("Order to your table", "اطلب إلى طاولتك")}><p role="status">{t("Loading the menu…", "جارٍ تحميل القائمة…")}</p></Shell>;
  if (menu === "error") return <Shell title={t("Order to your table", "اطلب إلى طاولتك")}>
    <p role="alert">{t("We couldn't load the menu. Check your connection and try again.", "تعذّر تحميل القائمة. تحقق من اتصالك وحاول مرة أخرى.")}</p>
    <button className="button" type="button" onClick={() => window.location.reload()}>{t("Try again", "حاول مرة أخرى")}</button>
  </Shell>;
  if (!menu || !token) return <Shell title={t("Scan your table's code", "امسح رمز طاولتك")}>
    <p>{t("To order, scan the QR code on your table. If it doesn't work, please ask our staff.", "للطلب، امسح رمز QR على طاولتك. إذا لم يعمل، يرجى سؤال موظفينا.")}</p>
    <div className="button-row">
      <Link className="button" href="/order">{t("Order for pickup", "اطلب للاستلام")}</Link>
      <Link className="button secondary" href="/menu">{t("View the menu", "عرض القائمة")}</Link>
    </div>
  </Shell>;

  const priceOf = (id: string, options: OrderOptions = {}) => {
    const product = findProduct(id);
    const size = product && choiceGroups(product).find((group) => group.id === "size")?.choices.find((choice) => choice.id === options.size);
    return size?.price ?? menu.prices[id];
  };
  const optionText = (id: string, options: OrderOptions) => {
    const product = findProduct(id);
    return Object.entries(options).map(([group, value]) =>
      localize((product && choiceGroups(product).find((item) => item.id === group)?.choices.find((choice) => choice.id === value)?.label) ?? optionLabel(value))).join(t(", ", "، "));
  };
  const change = (key: string, quantity: number) => setCart((lines) => lines.flatMap((line) =>
    lineKey(line) !== key ? [line] : quantity > 0 ? [{ ...line, quantity: Math.min(quantity, maxQuantity) }] : []));
  const quantityControl = (line: CartLine, name: string) => (
    <span className="bean-quantity">
      <button type="button" disabled={sending} onClick={() => change(lineKey(line), line.quantity - 1)} aria-label={t(`Remove one ${name}`, `أنقص واحداً من ${name}`)}>−</button>
      <output aria-live="polite">{count(line.quantity)}</output>
      <button type="button" disabled={sending || line.quantity >= maxQuantity} onClick={() => change(lineKey(line), line.quantity + 1)} aria-label={t(`Add one ${name}`, `أضف واحداً من ${name}`)}>+</button>
    </span>
  );
  const add = (line: CartLine, event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const key = lineKey(line);
    setCart((lines) => lines.some((item) => lineKey(item) === key)
      ? lines.map((item) => lineKey(item) === key ? { ...item, quantity: Math.min(item.quantity + 1, maxQuantity) } : item)
      : [...lines, line]);
    setError("");
  };

  const quantity = cart.reduce((sum, line) => sum + line.quantity, 0);
  const total = cart.reduce((sum, line) => sum + (priceOf(line.id, line.options) ?? 0) * line.quantity, 0);

  const send = async () => {
    const basket = JSON.stringify([cart, note]);
    if (attempt.current.basket !== basket) attempt.current = { basket, id: crypto.randomUUID() };
    const { id } = attempt.current;
    saveOrder(id);
    setSending(true);
    setError("");
    const sent = () => { setCart([]); setNote(""); document.getElementById("table-order-title")?.scrollIntoView(); };
    try {
      await callOrders("place_order", { p_table: token, p_order: id, p_items: cart, p_note: note, p_language: language });
      sent();
      await loadOrders().catch(() => {});
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      if (code.startsWith("unavailable:")) {
        const gone = code.slice("unavailable:".length);
        const product = findProduct(gone);
        setCart((lines) => lines.filter((line) => line.id !== gone));
        setError(t(`${product ? localize(product.name) : "An item"} just sold out, so we removed it. Check your order and send it again.`,
          `نفد ${product ? localize(product.name) : "أحد الأصناف"} للتو، فأزلناه من طلبك. راجع طلبك وأرسله مرة أخرى.`));
        loadMenu(token).catch(() => {});
      } else if (code === "unknown_table") setMenu(null);
      else if (code === "too_many_orders") setError(t("This table has a lot of open orders. Please ask our staff to help.", "لدى هذه الطاولة طلبات كثيرة مفتوحة. يرجى طلب المساعدة من موظفينا."));
      // The reply may have been lost after the order arrived.
      else if ((await loadOrders().catch(() => [])).some((order) => order.id === id)) sent();
      else setError(t("Your order wasn't sent. Check your connection and try again.", "لم يُرسل طلبك. تحقق من اتصالك وحاول مرة أخرى."));
    } finally { setSending(false); }
  };

  const statusText: Record<CustomerOrder["status"], string> = {
    new: t("Sent to the café", "وصل إلى المقهى"), preparing: t("Being prepared", "قيد التحضير"),
    served: t("Served", "تم التقديم"), cancelled: t("Cancelled. Please ask our staff.", "أُلغي. يرجى سؤال موظفينا."),
  };
  const filter = query.trim().toLowerCase();
  const groups = categories.map((category) => ({ ...category, items: products.filter((product) => product.category === category.id && product.source.id in menu.prices && product.name.some(name => name.toLowerCase().includes(filter))) })).filter(({ items }) => items.length);

  return <Shell title={t("Order to your table", "اطلب إلى طاولتك")} eyebrow={menu.table}>
    <p>{t("Choose your items and send the order. Pay at the counter.", "اختر الأصناف وأرسل الطلب. الدفع عند الكاونتر.")} {t("Tell our staff about any allergies before you order.", "أخبر موظفينا بأي حساسية قبل الطلب.")}</p>
    {orders.length > 0 && <section className="table-orders" aria-labelledby="table-orders-title" aria-live="polite">
      <h2 id="table-orders-title">{t("Your orders", "طلباتك")}</h2>
      {orders.map((order) => <article key={order.id} className="table-card">
        <header><strong>{t(`Order ${order.number}`, `طلب ${count(order.number)}`)}</strong><span className="table-status" data-status={order.status}>{statusText[order.status]}</span></header>
        <ul>{order.items.map((item, index) => <li key={index}>{count(item.quantity)} × {language === "ar" ? item.name_ar : item.name}{Object.keys(item.options).length > 0 && ` (${optionText(item.id, item.options)})`}</li>)}</ul>
        <Price amount={order.total} />
      </article>)}
    </section>}

    <div className="table-tools">
      <input type="search" value={query} onChange={event => setQuery(event.target.value)}
        aria-label={t("Search menu", "ابحث في القائمة")} placeholder={t("Search menu", "ابحث في القائمة")} />
      {groups.length > 1 && <nav aria-label={t("Categories", "الأقسام")}>
        {groups.map(group => <a key={group.id} href={`#order-${group.id}`}>{localize(group.name)}</a>)}
      </nav>}
      {!groups.length && <p role="status">{filter ? t("No matches. Try another name.", "لا توجد نتائج. جرّب اسماً آخر.") : t("Please ask at the counter.", "يرجى الاستفسار عند الكاونتر.")}</p>}
    </div>
    {groups.map(({ id, name, items }) => <section key={id} aria-labelledby={`order-${id}`}>
      <h2 id={`order-${id}`}>{localize(name)}</h2>
      {items.map((product) => {
        const choices = choiceGroups(product);
        const id = product.source.id;
        const options: OrderOptions = {};
        for (const group of choices) {
          const value = selections[id]?.[group.id] ?? (group.prompt ? "" : group.choices[0]?.id);
          if (value) options[group.id] = value;
        }
        const line = { id, options, quantity: 1 };
        const selected = cart.find(item => lineKey(item) === lineKey(line));
        return <form key={product.id} className="table-item" data-added={!!selected || undefined} onSubmit={event => add(line, event)}>
          {product.image && <span className="table-photo"><MenuPhoto name={product.image} sizes="72px" /></span>}
          <div>
            <h3>{localize(product.name)}</h3>
            <Price amount={priceOf(id, options)} />
            {choices.map((group) => <label key={group.id}>{localize(group.label)}
              <select name={group.id} required={group.required} value={options[group.id] ?? ""}
                onChange={event => {
                  const value = event.target.value;
                  setSelections(previous => ({ ...previous, [id]: { ...previous[id], [group.id]: value } }));
                }}>
                {group.prompt && <option value="">{localize(group.prompt)}</option>}
                {group.choices.map((choice) => <option key={choice.id} value={choice.id}>{localize(choice.label)}{choice.price !== undefined && t(` (QAR ${choice.price})`, ` (${count(choice.price)} ر.ق)`)}</option>)}
              </select>
            </label>)}
          </div>
          {selected ? quantityControl(selected, localize(product.name)) : <button disabled={sending} className="button secondary" aria-label={t(`Add ${product.name[0]}`, `أضف ${product.name[1]}`)}>{t("Add", "أضف")}</button>}
        </form>;
      })}
    </section>)}

    <section id="table-basket" className="table-card table-basket" aria-labelledby="table-basket-title">
      <h2 id="table-basket-title">{t("Your order", "طلبك")}</h2>
      {!cart.length && <p>{t("Nothing added yet.", "لم تضف شيئاً بعد.")}</p>}
      {cart.map((line) => {
        const product = findProduct(line.id);
        const name = product ? localize(product.name) : line.id;
        return <div key={lineKey(line)} className="table-line">
          <div><strong>{name}</strong>{Object.keys(line.options).length > 0 && <small>{optionText(line.id, line.options)}</small>}
            <Price amount={(priceOf(line.id, line.options) ?? 0) * line.quantity} /></div>
          {quantityControl(line, name)}
        </div>;
      })}
      {error && <p role="alert">{error}</p>}
      {cart.length > 0 && <>
        <label>{t("Note for the barista (optional)", "ملاحظة للباريستا (اختياري)")}<textarea rows={2} maxLength={300} value={note} disabled={sending} onChange={(event) => setNote(event.target.value)} /></label>
        <p className="table-total"><strong>{t("Total", "الإجمالي")}</strong> <Price amount={total} /></p>
        <button className="button" type="button" disabled={sending} onClick={() => void send()}>{sending ? t("Sending…", "جارٍ الإرسال…") : t("Send order", "أرسل الطلب")}</button>
      </>}
    </section>
    <p className="sr-only" role="status">{t(`Items in order: ${quantity}`, `عدد الأصناف في الطلب: ${count(quantity)}`)}</p>
    {quantity > 0 && <a className="button table-bar" href="#table-basket">{t(`Review order (${quantity})`, `راجع الطلب (${count(quantity)})`)} <Price amount={total} /></a>}
  </Shell>;
}

function Shell({ title, eyebrow, children }: { title: string; eyebrow?: string; children: React.ReactNode }) {
  return <section className="container inner-page table-page" aria-labelledby="table-order-title">
    <div className="page-title">{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1 id="table-order-title">{title}</h1></div>
    {children}
  </section>;
}
