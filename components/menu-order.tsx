"use client";

import Link from "next/link";
import { Check, Copy, ShoppingBag, Trash2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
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
import { Arrow, MenuPhoto, Price, useLocale, WhatsAppIcon } from "./ui";

const storageKey = "smaisma-menu-order-v1";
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
  const { lines, count, total, change, remove, clear } = useMenuOrder();
  const [orderType, setOrderType] = useState<"pickup" | "dine-in">("pickup");
  const [tableNumber, setTableNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);

  const num = (value: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(value);
  const sep = t(", ", "، ");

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
                          disabled={line.quantity <= 1}
                          onClick={() => change(key, line.quantity - 1)}
                          aria-label={t(`Remove one ${name}`, `أنقص واحداً من ${name}`)}
                        >
                          −
                        </button>
                        <output aria-live="polite">{num(line.quantity)}</output>
                        <button
                          type="button"
                          disabled={line.quantity >= MAX_ORDER_QUANTITY}
                          onClick={() => change(key, line.quantity + 1)}
                          aria-label={t(`Add one ${name}`, `أضف واحداً من ${name}`)}
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="icon-button bean-remove"
                        type="button"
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
              <button type="button" className="text-link" onClick={clear}>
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
              <select value={orderType} onChange={(e) => setOrderType(e.target.value as "pickup" | "dine-in")}>
                <option value="pickup">{t("Pick up at café (Al Wakra Souq)", "استلام من المقهى (سوق الوكرة)")}</option>
                <option value="dine-in">{t("Dine in (at a table)", "داخل المقهى (على الطاولة)")}</option>
              </select>
            </label>

            {orderType === "dine-in" && (
              <label className="bean-input-label">
                {t("Table number (optional)", "رقم الطاولة (اختياري)")}
                <input
                  value={tableNumber}
                  maxLength={40}
                  placeholder={t("e.g. Table 4", "مثلاً طاولة ٤")}
                  onChange={(e) => setTableNumber(e.target.value)}
                />
              </label>
            )}

            <label className="bean-input-label">
              {t("Your name (optional)", "اسمك (اختياري)")}
              <input
                value={customerName}
                maxLength={80}
                autoComplete="name"
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </label>

            <label className="bean-input-label">
              {t("Note for the barista (optional)", "ملاحظة للباريستا (اختياري)")}
              <textarea
                rows={2}
                maxLength={300}
                placeholder={t("Less ice, allergies, or special request", "ثلج أقل، حساسية، أو طلب خاص")}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>

            <div className="menu-order-submit-group">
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
            </div>

            <p className="bean-note">
              {t(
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
