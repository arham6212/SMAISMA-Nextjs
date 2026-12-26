"use client";

import Link from "next/link";
import { Check, Copy, ShoppingBag, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { findProduct } from "../lib/catalogue";
import { whatsappLink } from "../lib/contact";
import {
  addMenuOrderLine,
  MAX_ORDER_QUANTITY,
  menuOrderLineKey,
  optionTextOfOrderItem,
  parseMenuOrder,
  priceOfOrderItem,
  type MenuOrderLine,
} from "../lib/menu-order";
import { callOrders, optionLabel, ordersLive, type CustomerOrder, type OrderOptions } from "../lib/orders";
import { Arrow, MenuPhoto, Price, useLocale, WhatsAppIcon } from "./ui";

const storageKey = "smaisma-menu-order-v1";
const sentOrdersKey = "smaisma-website-orders";
const listeners = new Set<() => void>();
const emptySnapshot = "[]";
let memorySnapshot = emptySnapshot;
let storageDisabled = false;

function readSnapshot() {
  if (storageDisabled) return memorySnapshot;
  try {
    return localStorage.getItem(storageKey) ?? emptySnapshot;
  } catch {
    storageDisabled = true;
    return memorySnapshot;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) {
      memorySnapshot = event.newValue ?? emptySnapshot;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function write(lines: MenuOrderLine[]) {
  memorySnapshot = JSON.stringify(lines);
  try {
    localStorage.setItem(storageKey, memorySnapshot);
  } catch {
    storageDisabled = true;
  }
  listeners.forEach((listener) => listener());
}

const savedOrders = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(sentOrdersKey) ?? "[]");
  } catch {
    return [];
  }
};

const saveOrder = (id: string) => {
  try {
    localStorage.setItem(sentOrdersKey, JSON.stringify([id, ...savedOrders().filter((saved) => saved !== id)].slice(0, 20)));
  } catch {
    /* Tracking is optional. */
  }
};

export function useMenuOrder() {
  const snapshot = useSyncExternalStore(subscribe, readSnapshot, () => emptySnapshot);
  const lines = parseMenuOrder(snapshot);
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce((sum, line) => {
    const product = findProduct(line.id);
    return sum + (product ? (priceOfOrderItem(product, line.options) ?? 0) * line.quantity : 0);
  }, 0);

  return {
    lines,
    count,
    total,
    add(addition: MenuOrderLine) {
      const next = addMenuOrderLine(parseMenuOrder(readSnapshot()), addition);
      if (!next) return false;
      write(next);
      return true;
    },
    change(key: string, quantity: number) {
      if (quantity < 1 || quantity > MAX_ORDER_QUANTITY) return;
      write(
        parseMenuOrder(readSnapshot()).map((line) =>
          menuOrderLineKey(line) === key ? { ...line, quantity } : line,
        ),
      );
    },
    remove(key: string) {
      write(parseMenuOrder(readSnapshot()).filter((line) => menuOrderLineKey(line) !== key));
    },
    removeProduct(id: string) {
      write(parseMenuOrder(readSnapshot()).filter((line) => line.id !== id));
    },
    clear() {
      write([]);
    },
  };
}

export function MenuOrderLink({ className = "text-link" }: { className?: string }) {
  const { t, language } = useLocale();
  const { count } = useMenuOrder();
  const formatted = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(count);
  return (
    <Link className={className} href="/order">
      <ShoppingBag size={18} aria-hidden="true" />
      <span>{count > 0 ? t(`Order (${formatted})`, `الطلب (${formatted})`) : t("Order", "الطلب")}</span>
    </Link>
  );
}

export function MenuOrderBar() {
  const { t, language } = useLocale();
  const { count, total } = useMenuOrder();
  if (!count) return null;
  const formatted = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(count);
  return (
    <Link className="button order-bar" href="/order">
      <span>
        {t(`View order (${formatted})`, `عرض الطلب (${formatted})`)}
      </span>
      <Price amount={total} />
    </Link>
  );
}

export function MenuOrderPage() {
  const { t, localize, language } = useLocale();
  const { lines, count, total, change, remove, removeProduct, clear } = useMenuOrder();
  const [orderType, setOrderType] = useState<"pickup" | "dine-in">("pickup");
  const [tableNumber, setTableNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [note, setNote] = useState("");
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  // Same basket keeps its order id, so retrying after a lost connection cannot order twice.
  const attempt = useRef({ basket: "", id: "" });

  const num = (value: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(value);
  const sep = t(", ", "، ");

  const loadOrders = async () => {
    if (!ordersLive) return [];
    const ids = savedOrders();
    const found = ids.length ? await callOrders<CustomerOrder[]>("my_orders", { p_orders: ids }) : [];
    setOrders(found);
    return found;
  };

  useEffect(() => {
    if (!ordersLive) return;
    loadOrders().catch(() => {});
  }, []);

  const waiting = orders.some(({ status }) => status === "new" || status === "preparing");
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => {
      if (!document.hidden) loadOrders().catch(() => {});
    }, 15000);
    return () => clearInterval(timer);
  }, [waiting]);

  const optionText = (id: string, options: OrderOptions) => {
    const product = findProduct(id);
    if (product) return optionTextOfOrderItem(product, options, localize, sep);
    return Object.values(options).map((value) => localize(optionLabel(value))).join(sep);
  };

  const statusText: Record<CustomerOrder["status"], string> = {
    new: t("Sent to the café", "وصل إلى المقهى"),
    preparing: t("Being prepared", "قيد التحضير"),
    served: t("Served", "تم التقديم"),
    cancelled: t("Cancelled. Please ask our staff.", "أُلغي. يرجى سؤال موظفينا."),
  };

  const sendDirect = async () => {
    if (!lines.length || sending) return;
    const basket = JSON.stringify([lines, orderType, tableNumber, customerName, note]);
    if (attempt.current.basket !== basket) attempt.current = { basket, id: crypto.randomUUID() };
    const { id } = attempt.current;
    saveOrder(id);
    setSending(true);
    setError("");
    const sent = () => {
      clear();
      setNote("");
      document.getElementById("menu-order-title")?.scrollIntoView();
    };
    try {
      await callOrders("place_website_order", {
        p_order: id,
        p_items: lines,
        p_note: note,
        p_language: language,
        p_fulfilment: orderType,
        p_customer_name: customerName,
        p_table_label: tableNumber,
      });
      sent();
      await loadOrders().catch(() => {});
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      if (code.startsWith("unavailable:")) {
        const gone = code.slice("unavailable:".length);
        const product = findProduct(gone);
        removeProduct(gone);
        setError(
          t(
            `${product ? localize(product.name) : "An item"} just sold out, so we removed it. Check your order and send it again.`,
            `نفد ${product ? localize(product.name) : "أحد الأصناف"} للتو، فأزلناه من طلبك. راجع طلبك وأرسله مرة أخرى.`,
          ),
        );
      } else if (code === "too_many_orders") {
        setError(
          t(
            "Too many open orders right now. Please try again shortly or send via WhatsApp.",
            "هناك طلبات كثيرة مفتوحة حالياً. يرجى المحاولة بعد قليل أو الإرسال عبر واتساب.",
          ),
        );
      } else if ((await loadOrders().catch(() => [])).some((order) => order.id === id)) {
        sent();
      } else {
        setError(
          t(
            "Could not send directly. Check your connection and try again, or send via WhatsApp below.",
            "تعذّر الإرسال المباشر. تحقق من اتصالك وحاول مرة أخرى، أو أرسل عبر واتساب أدناه.",
          ),
        );
      }
    } finally {
      setSending(false);
    }
  };

  const message = [
    t("Hello SMAISMA, I would like to place an order from the menu:", "مرحباً سميسمة، أود إرسال الطلب التالي من القائمة:"),
    "",
    ...lines.map((line, index) => {
      const product = findProduct(line.id)!;
      const unit = priceOfOrderItem(product, line.options) ?? 0;
      const opts = optionTextOfOrderItem(product, line.options, localize, sep);
      return `${num(index + 1)}. ${num(line.quantity)} × ${localize(product.name)}${opts ? ` (${opts})` : ""} — QAR ${num(unit * line.quantity)}`;
    }),
    "",
    `${t("Total items", "إجمالي الأصناف")}: ${num(count)}`,
    `${t("Total", "الإجمالي")}: QAR ${num(total)}`,
    `${t("Order type", "نوع الطلب")}: ${orderType === "pickup" ? t("Pick up at café (Al Wakra Souq)", "استلام من المقهى (سوق الوكرة)") : t("Dine in at café", "داخل المقهى")}`,
    ...(orderType === "dine-in" && tableNumber.trim() ? [`${t("Table", "الطاولة")}: ${tableNumber.trim()}`] : []),
    ...(customerName.trim() ? [`${t("Name", "الاسم")}: ${customerName.trim()}`] : []),
    ...(note.trim() ? [`${t("Barista note", "ملاحظة للباريستا")}: ${note.trim()}`] : []),
    "",
    t("Please confirm when the order is ready. Payment at the counter.", "يرجى التأكيد عند جاهزية الطلب. الدفع عند الكاونتر."),
  ].join("\n");

  const copyOrder = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="container inner-page bean-basket" aria-labelledby="menu-order-title">
      <div className="bean-basket-heading">
        <h1 id="menu-order-title">{t("Your order", "طلبك")}</h1>
        <Link href="/menu" className="text-link">
          {t("Add more items", "أضف أصنافاً أخرى")} <Arrow />
        </Link>
      </div>

      {orders.length > 0 && (
        <section className="table-orders menu-live-orders" aria-labelledby="website-orders-title" aria-live="polite">
          <h2 id="website-orders-title">{t("Your recent orders", "طلباتك الأخيرة")}</h2>
          {orders.map((order) => (
            <article key={order.id} className="table-card">
              <header>
                <strong>
                  {t(`Order ${order.number}`, `طلب ${num(order.number)}`)} · {order.table}
                </strong>
                <span className="table-status" data-status={order.status}>
                  {statusText[order.status]}
                </span>
              </header>
              <ul>
                {order.items.map((item, index) => (
                  <li key={index}>
                    {num(item.quantity)} × {language === "ar" ? item.name_ar : item.name}
                    {Object.keys(item.options).length > 0 && ` (${optionText(item.id, item.options)})`}
                  </li>
                ))}
              </ul>
              <Price amount={order.total} />
            </article>
          ))}
        </section>
      )}

      {!lines.length ? (
        <div className="bean-basket-empty">
          <ShoppingBag size={36} aria-hidden="true" />
          <h2>{t("Your order is empty", "طلبك فارغ")}</h2>
          <p>{t("Browse the menu, choose your drinks or desserts, and send your order to the café.", "تصفّح القائمة، اختر مشروباتك أو حلوياتك، وأرسل طلبك إلى المقهى.")}</p>
          <Link href="/menu" className="button">
            {t("Browse menu", "تصفّح القائمة")} <Arrow />
          </Link>
        </div>
      ) : (
        <div className="bean-basket-layout">
          <div className="bean-basket-lines">
            <p className="bean-note">{t("Tell our staff about any allergies in your note before sending.", "أخبر موظفينا بأي حساسية في الملاحظة قبل الإرسال.")}</p>
            {lines.map((line) => {
              const key = menuOrderLineKey(line);
              const product = findProduct(line.id);
              if (!product) return null;
              const name = localize(product.name);
              const opts = optionTextOfOrderItem(product, line.options, localize, sep);
              const unit = priceOfOrderItem(product, line.options) ?? 0;
              return (
                <article className="bean-basket-line menu-order-line" key={key}>
                  <Link href={`/product/${product.id}`} className="menu-order-photo" aria-label={name}>
                    {product.image ? (
                      <MenuPhoto name={product.image} sizes="110px" />
                    ) : (
                      <span className="menu-order-placeholder" aria-hidden="true">{name.slice(0, 1)}</span>
                    )}
                  </Link>
                  <div className="bean-basket-line-copy">
                    <h2>
                      <Link href={`/product/${product.id}`}>{name}</Link>
                    </h2>
                    {opts && <p>{opts}</p>}
                    <span className="bean-line-price">
                      <Price amount={unit * line.quantity} />
                    </span>
                    <div className="bean-basket-line-actions">
                      <div className="bean-quantity">
                        <button
                          type="button"
                          disabled={sending || line.quantity <= 1}
                          onClick={() => change(key, line.quantity - 1)}
                          aria-label={t(`Remove one ${name}`, `أنقص واحداً من ${name}`)}
                        >
                          −
                        </button>
                        <output aria-live="polite">{num(line.quantity)}</output>
                        <button
                          type="button"
                          disabled={sending || line.quantity >= MAX_ORDER_QUANTITY}
                          onClick={() => change(key, line.quantity + 1)}
                          aria-label={t(`Add one ${name}`, `أضف واحداً من ${name}`)}
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="icon-button bean-remove"
                        type="button"
                        disabled={sending}
                        onClick={() => remove(key)}
                        aria-label={t(`Remove ${name}`, `احذف ${name}`)}
                      >
                        <Trash2 size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
            <div className="menu-order-footer-actions">
              <button type="button" className="text-link" disabled={sending} onClick={clear}>
                {t("Clear order", "إفراغ الطلب")}
              </button>
            </div>
          </div>

          <section className="bean-basket-summary" aria-labelledby="menu-order-summary-title">
            <h2 id="menu-order-summary-title">{t("Order summary", "ملخص الطلب")}</h2>
            <dl>
              <div>
                <dt>{t("Items", "الأصناف")}</dt>
                <dd>{num(count)}</dd>
              </div>
              <div>
                <dt>{t("Total", "الإجمالي")}</dt>
                <dd><Price amount={total} /></dd>
              </div>
            </dl>

            <label className="bean-input-label">
              {t("Order type", "نوع الطلب")}
              <select value={orderType} disabled={sending} onChange={(e) => setOrderType(e.target.value as "pickup" | "dine-in")}>
                <option value="pickup">{t("Pick up at café (Al Wakra Souq)", "استلام من المقهى (سوق الوكرة)")}</option>
                <option value="dine-in">{t("Dine in (at a table)", "داخل المقهى (على الطاولة)")}</option>
              </select>
            </label>

            {orderType === "dine-in" && (
              <label className="bean-input-label">
                {t("Table number (optional)", "رقم الطاولة (اختياري)")}
                <input
                  value={tableNumber}
                  maxLength={30}
                  disabled={sending}
                  placeholder={t("e.g. Table 4", "مثلاً طاولة ٤")}
                  onChange={(e) => setTableNumber(e.target.value)}
                />
              </label>
            )}

            <label className="bean-input-label">
              {t("Your name (optional)", "اسمك (اختياري)")}
              <input
                value={customerName}
                maxLength={30}
                disabled={sending}
                autoComplete="name"
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </label>

            <label className="bean-input-label">
              {t("Note for the barista (optional)", "ملاحظة للباريستا (اختياري)")}
              <textarea
                rows={2}
                maxLength={300}
                disabled={sending}
                placeholder={t("Less ice, allergies, or special request", "ثلج أقل، حساسية، أو طلب خاص")}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>

            {error && <p role="alert" className="product-order-feedback is-error">{error}</p>}

            <div className="menu-order-submit-group">
              {ordersLive ? (
                <>
                  <button
                    type="button"
                    className="button"
                    disabled={sending}
                    onClick={() => void sendDirect()}
                  >
                    {sending ? t("Sending order…", "جارٍ إرسال الطلب…") : t("Send order to café", "أرسل الطلب إلى المقهى")}
                  </button>
                  {error && (
                    <a
                      href={whatsappLink(message)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="button secondary"
                    >
                      <WhatsAppIcon />
                      {t("Send via WhatsApp instead", "أرسل عبر واتساب بدلاً من ذلك")}
                    </a>
                  )}
                </>
              ) : (
                <>
                  <a
                    href={whatsappLink(message)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="button"
                  >
                    <WhatsAppIcon />
                    {t("Send order via WhatsApp", "أرسل الطلب عبر واتساب")}
                  </a>
                  <button type="button" className="button secondary" onClick={() => void copyOrder()}>
                    {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
                    {copied ? t("Order copied", "تم نسخ الطلب") : t("Copy order", "انسخ الطلب")}
                  </button>
                </>
              )}
            </div>

            <p className="bean-note">
              {ordersLive
                ? t(
                    "Your order goes straight to the café counter. Pay at the counter.",
                    "يصل طلبك مباشرة إلى كاونتر المقهى. الدفع عند الكاونتر.",
                  )
                : t(
                    "WhatsApp opens with your order details. Tap Send to place your order with the café. Pay at the counter.",
                    "يفتح واتساب مع تفاصيل طلبك. اضغط إرسال لتأكيد طلبك مع المقهى. الدفع عند الكاونتر.",
                  )}
            </p>
          </section>
        </div>
      )}
    </section>
  );
}
