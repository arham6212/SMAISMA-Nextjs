"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Pencil, RotateCcw, Search, ShoppingBag, Trash2, Undo2, X } from "lucide-react";
import { categories, findProduct, products, type Product, type Translation } from "../lib/catalogue";
import {
  addMenuOrderLine,
  baristaNoteChips,
  defaultOrderOptions,
  hasNotePhrase,
  linesFromCustomerOrder,
  MAX_NOTE_LENGTH,
  MAX_ORDER_QUANTITY,
  menuOrderLineKey,
  optionTextOfOrderItem,
  parseMenuOrder,
  priceOfOrderItem,
  replaceMenuOrderLine,
  toggleNotePhrase,
  type MenuOrderLine,
} from "../lib/menu-order";
import { callOrders, choiceGroups, optionLabel, ordersLive, type CustomerOrder, type OrderOptions, type TableMenu } from "../lib/orders";
import { OrderItemSheet, OrderProgress } from "./menu-order";
import { MenuPhoto, Price, useLocale } from "./ui";

const ordersKey = "smaisma-table-orders";
const cartStorageKey = (token: string) => `smaisma-table-cart-${token}`;
const noteStorageKey = (token: string) => `smaisma-table-note-${token}`;

const savedOrders = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(ordersKey) ?? "[]");
  } catch {
    return [];
  }
};

const saveOrder = (id: string) => {
  try {
    localStorage.setItem(ordersKey, JSON.stringify([id, ...savedOrders().filter((saved) => saved !== id)].slice(0, 20)));
  } catch {
    /* Tracking is optional. */
  }
};

const isOutsideDialog = (event: PointerEvent, dialog: HTMLDialogElement) => {
  const rect = dialog.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
};

type UndoAction =
  | { kind: "item"; label: Translation; snapshot: MenuOrderLine[] }
  | { kind: "clear"; count: number; snapshot: MenuOrderLine[] };

export function TableOrder() {
  const { t, localize, language } = useLocale();
  const [query, setQuery] = useState("");
  const [serving, setServing] = useState<"all" | "hot" | "cold">("all");
  const [token, setToken] = useState<string | null>(null);
  // null: this code is not (or no longer) a table.
  const [menu, setMenu] = useState<TableMenu | null | "loading" | "error">("loading");
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [cart, setCart] = useState<MenuOrderLine[]>([]);
  const cartRef = useRef<MenuOrderLine[]>([]);
  cartRef.current = cart;
  const commitCart = (next: MenuOrderLine[]) => {
    cartRef.current = next;
    setCart(next);
  };
  const [note, setNote] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [justSentId, setJustSentId] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [configuring, setConfiguring] = useState<Product | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [undo, setUndo] = useState<UndoAction | null>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const reviewDialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Same basket keeps its order id, so sending again after a lost connection cannot order twice.
  const attempt = useRef({ basket: "", id: "" });
  const ids = {
    reviewTitle: useId(),
    note: useId(),
    noteHint: useId(),
    error: useId(),
  };

  const num = (value: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(value);
  const sep = t(", ", "، ");

  const loadMenu = (table: string) => callOrders<TableMenu | null>("table_menu", { p_table: table }).then(setMenu);
  const loadOrders = async () => {
    const saved = savedOrders();
    const found = saved.length ? await callOrders<CustomerOrder[]>("my_orders", { p_orders: saved }) : [];
    setOrders(found);
    return found;
  };

  useEffect(() => {
    const table = new URLSearchParams(window.location.search).get("t");
    if (!ordersLive || !/^[0-9a-f-]{36}$/i.test(table ?? "")) return setMenu(null);
    const validTable = table!;
    setToken(validTable);
    try {
      const storedCart = localStorage.getItem(cartStorageKey(validTable));
      if (storedCart) commitCart(parseMenuOrder(storedCart));
      const storedNote = localStorage.getItem(noteStorageKey(validTable));
      if (storedNote) setNote(storedNote.slice(0, MAX_NOTE_LENGTH));
    } catch {
      /* Storage is optional. */
    }
    setHydrated(true);
    loadMenu(validTable).catch(() => setMenu("error"));
    loadOrders().catch(() => {});
  }, []);

  useEffect(() => {
    if (!token || !hydrated) return;
    try {
      localStorage.setItem(cartStorageKey(token), JSON.stringify(cart));
    } catch {
      /* Storage is optional. */
    }
  }, [token, cart, hydrated]);

  useEffect(() => {
    if (!token || !hydrated) return;
    try {
      localStorage.setItem(noteStorageKey(token), note);
    } catch {
      /* Storage is optional. */
    }
  }, [token, note, hydrated]);

  const waiting = orders.some(({ status }) => status === "new" || status === "preparing");
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => {
      if (!document.hidden) loadOrders().catch(() => {});
    }, 15000);
    return () => clearInterval(timer);
  }, [waiting]);

  useEffect(() => {
    return () => {
      if (undoTimer.current) clearTimeout(undoTimer.current);
    };
  }, []);

  useLayoutEffect(() => {
    const dialog = reviewDialogRef.current;
    if (!dialog) return;
    if (reviewOpen && !dialog.open) dialog.showModal();
    if (!reviewOpen && dialog.open) dialog.close();
    if (!reviewOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      pressedOutside.current = isOutsideDialog(event, dialog);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pressedOutside.current && isOutsideDialog(event, dialog)) setReviewOpen(false);
      pressedOutside.current = false;
    };
    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [reviewOpen]);

  if (menu === "loading") {
    return (
      <Shell title={t("Order to your table", "اطلب إلى طاولتك")}>
        <p role="status">{t("Loading the menu…", "جارٍ تحميل القائمة…")}</p>
      </Shell>
    );
  }
  if (menu === "error") {
    return (
      <Shell title={t("Order to your table", "اطلب إلى طاولتك")}>
        <p role="alert">{t("We couldn't load the menu. Check your connection and try again.", "تعذّر تحميل القائمة. تحقق من اتصالك وحاول مرة أخرى.")}</p>
        <button className="button" type="button" onClick={() => window.location.reload()}>
          {t("Try again", "حاول مرة أخرى")}
        </button>
      </Shell>
    );
  }
  if (!menu || !token) {
    return (
      <Shell title={t("Scan your table's code", "امسح رمز طاولتك")}>
        <p>{t("To order, scan the QR code on your table. If it doesn't work, please ask our staff.", "للطلب، امسح رمز QR على طاولتك. إذا لم يعمل، يرجى سؤال موظفينا.")}</p>
        <div className="button-row">
          <Link className="button" href="/order">{t("Order for pickup", "اطلب للاستلام")}</Link>
          <Link className="button secondary" href="/menu">{t("View the menu", "عرض القائمة")}</Link>
        </div>
      </Shell>
    );
  }

  const priceOf = (id: string, options: OrderOptions = {}) => {
    const product = findProduct(id);
    if (!product) return menu.prices[id];
    return priceOfOrderItem(product, options, menu.prices);
  };

  const optionText = (id: string, options: OrderOptions) => {
    const product = findProduct(id);
    if (product) return optionTextOfOrderItem(product, options, localize, sep);
    return Object.values(options).map((value) => localize(optionLabel(value))).join(sep);
  };

  const scheduleUndo = (action: UndoAction) => {
    if (undoTimer.current) clearTimeout(undoTimer.current);
    setUndo(action);
    undoTimer.current = setTimeout(() => setUndo(null), 6000);
  };

  const pauseUndo = () => {
    if (undoTimer.current) {
      clearTimeout(undoTimer.current);
      undoTimer.current = null;
    }
  };

  const change = (key: string, quantity: number) => {
    commitCart(
      cartRef.current.flatMap((line) =>
        menuOrderLineKey(line) !== key
          ? [line]
          : quantity > 0
            ? [{ ...line, quantity: Math.min(quantity, MAX_ORDER_QUANTITY) }]
            : [],
      ),
    );
  };

  const addLine = (addition: MenuOrderLine) => {
    const next = addMenuOrderLine(cartRef.current, addition);
    if (!next) {
      setNotice(t("Order limit reached. Review your order or reduce quantity.", "تم بلوغ حد الطلب. راجع طلبك أو قلّل الكمية."));
      return false;
    }
    commitCart(next);
    setError("");
    setJustSentId(null);
    return true;
  };

  const replaceLine = (oldKey: string, replacement: MenuOrderLine) => {
    const next = replaceMenuOrderLine(cartRef.current, oldKey, replacement);
    if (!next) return false;
    commitCart(next);
    setError("");
    return true;
  };

  const removeLine = (key: string, label: Translation) => {
    const snapshot = [...cartRef.current];
    commitCart(cartRef.current.filter((line) => menuOrderLineKey(line) !== key));
    setError("");
    scheduleUndo({ kind: "item", label, snapshot });
  };

  const quantity = cart.reduce((sum, line) => sum + line.quantity, 0);
  const total = cart.reduce((sum, line) => sum + (priceOf(line.id, line.options) ?? 0) * line.quantity, 0);
  const noteChips = baristaNoteChips(cart);

  const send = async () => {
    if (!cart.length || sending) return;
    const basket = JSON.stringify([cart, note]);
    if (attempt.current.basket !== basket) attempt.current = { basket, id: crypto.randomUUID() };
    const { id } = attempt.current;
    saveOrder(id);
    setSending(true);
    setError("");
    setNotice("");
    const sent = () => {
      attempt.current = { basket: "", id: "" };
      commitCart([]);
      setNote("");
      setUndo(null);
      setReviewOpen(false);
      setJustSentId(id);
      requestAnimationFrame(() => confirmRef.current?.focus());
    };
    try {
      await callOrders("place_order", { p_table: token, p_order: id, p_items: cart, p_note: note, p_language: language });
      sent();
      await loadOrders().catch(() => {});
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      if (code.startsWith("unavailable:")) {
        const gone = code.slice("unavailable:".length);
        const product = findProduct(gone);
        commitCart(cartRef.current.filter((line) => line.id !== gone));
        setError(
          t(
            `${product ? localize(product.name) : "An item"} just sold out, so we removed it. Check your order and send it again.`,
            `نفد ${product ? localize(product.name) : "أحد الأصناف"} للتو، فأزلناه من طلبك. راجع طلبك وأرسله مرة أخرى.`,
          ),
        );
        loadMenu(token).catch(() => {});
      } else if (code === "unknown_table") {
        setReviewOpen(false);
        setMenu(null);
      } else if (code === "too_many_orders") {
        setError(t("This table has a lot of open orders. Please ask our staff to help.", "لدى هذه الطاولة طلبات كثيرة مفتوحة. يرجى طلب المساعدة من موظفينا."));
      } else if (code === "invalid_order") {
        loadMenu(token).catch(() => {});
        setError(t("Please review the selected items and options, then try sending again.", "يرجى مراجعة الأصناف والخيارات المحددة ثم المحاولة مرة أخرى."));
      } else if ((await loadOrders().catch(() => [])).some((order) => order.id === id)) {
        sent();
      } else {
        setError(t("Your order wasn't sent. Check your connection and try again.", "لم يُرسل طلبك. تحقق من اتصالك وحاول مرة أخرى."));
      }
    } finally {
      setSending(false);
    }
  };

  const reorder = (order: CustomerOrder) => {
    const { lines: nextLines, skipped } = linesFromCustomerOrder(order, menu.prices);
    if (!nextLines.length) {
      setNotice(t("Those items are currently unavailable.", "هذه الأصناف غير متوفرة حالياً."));
      return;
    }
    let updated = cartRef.current;
    for (const line of nextLines) {
      const next = addMenuOrderLine(updated, line);
      if (next) updated = next;
    }
    commitCart(updated);
    setJustSentId(null);
    setReviewOpen(true);
    if (skipped.length > 0) {
      setNotice(
        t(
          `Added available items. Skipped unavailable: ${skipped.map(localize).join(", ")}.`,
          `أضفنا الأصناف المتوفرة. تم تخطي غير المتوفر: ${skipped.map(localize).join("، ")}.`,
        ),
      );
    }
  };

  const statusText: Record<CustomerOrder["status"], string> = {
    new: t("Sent to the café", "وصل إلى المقهى"),
    preparing: t("Being prepared", "قيد التحضير"),
    served: t("Served", "تم التقديم"),
    cancelled: t("Cancelled. Please ask our staff.", "أُلغي. يرجى سؤال موظفينا."),
  };

  const filter = query.trim().toLocaleLowerCase();
  const filtered = !!filter || serving !== "all";
  const groups = categories
    .map((category) => ({
      ...category,
      items: products.filter((product) => {
        if (product.category !== category.id || !(product.source.id in menu.prices)) return false;
        const temps = product.source.customerConfirmed?.temperatures ?? product.source.variants.map((v) => v.temperature);
        if (serving === "hot" && !temps.includes("hot")) return false;
        if (serving === "cold" && !temps.some((temp) => ["iced", "chilled", "frozen"].includes(temp))) return false;
        return !filter || [...product.name, ...product.profile].some((text) => text.toLocaleLowerCase().includes(filter));
      }),
    }))
    .filter(({ items }) => items.length);

  const confirmedOrder = justSentId ? orders.find((order) => order.id === justSentId) : undefined;
  const editingLine = editingKey ? cart.find((line) => menuOrderLineKey(line) === editingKey) : undefined;
  const editingProduct = editingLine ? findProduct(editingLine.id) : undefined;

  return (
    <Shell title={t("Order to your table", "اطلب إلى طاولتك")} eyebrow={menu.table}>
      <p>
        {t("Choose your items and send the order. Pay at the counter.", "اختر الأصناف وأرسل الطلب. الدفع عند الكاونتر.")}{" "}
        {t("Tell our staff about any allergies before you order.", "أخبر موظفينا بأي حساسية قبل الطلب.")}
      </p>

      {justSentId && (
        <div ref={confirmRef} tabIndex={-1} role="status" className="order-confirmation" aria-labelledby="table-confirm-title">
          <div className="order-confirmation-head">
            <CheckCircle2 size={24} aria-hidden="true" />
            <div>
              <h2 id="table-confirm-title">
                {confirmedOrder
                  ? t(`Order ${confirmedOrder.number} received`, `تم استلام الطلب ${num(confirmedOrder.number)}`)
                  : t("Order sent to the café", "تم إرسال طلبك إلى المقهى")}
              </h2>
              <p>{menu.table} · {t("Pay at the counter.", "الدفع عند الكاونتر.")}</p>
            </div>
          </div>
          {confirmedOrder && <OrderProgress status={confirmedOrder.status} />}
        </div>
      )}

      {undo && !reviewOpen && (
        <div className="order-undo-bar" role="status" onFocus={pauseUndo} onPointerEnter={pauseUndo}>
          <span>
            {undo.kind === "clear"
              ? t(`Cleared ${undo.count} items.`, `تم إفراغ ${num(undo.count)} أصناف.`)
              : t(`Removed ${localize(undo.label)}.`, `تم حذف ${localize(undo.label)}.`)}
          </span>
          <div className="order-undo-actions">
            <button
              type="button"
              className="text-link"
              onClick={() => {
                pauseUndo();
                commitCart(undo.snapshot);
                setUndo(null);
              }}
            >
              <Undo2 size={16} aria-hidden="true" />
              {t("Undo", "تراجع")}
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={() => {
                pauseUndo();
                setUndo(null);
              }}
              aria-label={t("Dismiss", "إخفاء")}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {notice && !reviewOpen && <p role="status" className="order-notice">{notice}</p>}

      {orders.length > 0 && (
        <section className="table-orders" aria-labelledby="table-orders-title" aria-live="polite">
          <h2 id="table-orders-title">{t("Your orders", "طلباتك")}</h2>
          {orders.map((order) => (
            <article key={order.id} className="table-card">
              <header>
                <strong>{t(`Order ${order.number}`, `طلب ${num(order.number)}`)}</strong>
                <span className="table-status" data-status={order.status}>
                  {statusText[order.status]}
                </span>
              </header>
              <OrderProgress status={order.status} />
              <ul>
                {order.items.map((item, index) => (
                  <li key={index}>
                    {num(item.quantity)} × {language === "ar" ? item.name_ar : item.name}
                    {Object.keys(item.options).length > 0 && ` (${optionText(item.id, item.options)})`}
                  </li>
                ))}
              </ul>
              <footer className="order-card-footer">
                <Price amount={order.total} />
                <button type="button" className="text-link" onClick={() => reorder(order)}>
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>{t("Order again", "اطلب مرة أخرى")}</span>
                </button>
              </footer>
            </article>
          ))}
        </section>
      )}

      <div className="table-tools">
        <div className="search catalogue-search" role="search">
          <Search size={18} aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={t("Search menu", "ابحث في القائمة")}
            placeholder={t("Search menu", "ابحث في القائمة")}
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              aria-label={t("Clear search", "مسح البحث")}
              onClick={() => {
                setQuery("");
                searchRef.current?.focus();
              }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="menu-refine" role="group" aria-label={t("Filter menu", "تصفية القائمة")}>
          {(["hot", "cold"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={serving === value}
              onClick={() => setServing(serving === value ? "all" : value)}
            >
              {value === "hot" ? t("Hot", "ساخن") : t("Cold", "بارد")}
            </button>
          ))}
          {filtered && (
            <button
              type="button"
              className="reset-filter"
              onClick={() => {
                setQuery("");
                setServing("all");
                searchRef.current?.focus();
              }}
            >
              {t("Reset", "مسح الكل")}
            </button>
          )}
        </div>
        {groups.length > 1 && (
          <nav aria-label={t("Categories", "الأقسام")}>
            {groups.map((group) => (
              <a key={group.id} href={`#order-${group.id}`}>
                {localize(group.name)}
              </a>
            ))}
          </nav>
        )}
        {!groups.length && (
          <p role="status">
            {filtered
              ? t("No matches. Try another search or clear filters.", "لا توجد نتائج. جرّب بحثاً آخر أو امسح التصفية.")
              : t("Please ask at the counter.", "يرجى الاستفسار عند الكاونتر.")}
          </p>
        )}
      </div>

      {groups.map(({ id, name, items }) => (
        <section key={id} aria-labelledby={`order-${id}`}>
          <h2 id={`order-${id}`}>{localize(name)}</h2>
          {items.map((product) => {
            const hasChoices = choiceGroups(product).length > 0;
            const sourceId = product.source.id;
            const productQty = cart.filter((line) => line.id === sourceId).reduce((sum, line) => sum + line.quantity, 0);
            const singleLine = !hasChoices ? cart.find((line) => line.id === sourceId) : undefined;
            const displayName = localize(product.name);
            const itemPrice = priceOf(sourceId);
            return (
              <article key={product.id} className="table-item" data-added={productQty > 0 || undefined}>
                {product.image && (
                  <span className="table-photo">
                    <MenuPhoto name={product.image} sizes="72px" />
                  </span>
                )}
                <div>
                  <h3>{displayName}</h3>
                  {product.profile && <p className="table-item-desc">{localize(product.profile)}</p>}
                  {itemPrice !== undefined && <Price amount={itemPrice} />}
                </div>
                {singleLine && !hasChoices ? (
                  <span className="bean-quantity">
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() =>
                        singleLine.quantity <= 1
                          ? removeLine(menuOrderLineKey(singleLine), product.name)
                          : change(menuOrderLineKey(singleLine), singleLine.quantity - 1)
                      }
                      aria-label={t(`Remove one ${product.name[0]}`, `أنقص واحداً من ${product.name[1]}`)}
                    >
                      −
                    </button>
                    <output aria-live="off">{num(singleLine.quantity)}</output>
                    <button
                      type="button"
                      disabled={sending || singleLine.quantity >= MAX_ORDER_QUANTITY}
                      onClick={() => change(menuOrderLineKey(singleLine), singleLine.quantity + 1)}
                      aria-label={t(`Add one ${product.name[0]}`, `أضف واحداً من ${product.name[1]}`)}
                    >
                      +
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={sending}
                    className={productQty > 0 ? "button" : "button secondary"}
                    onClick={() => {
                      if (hasChoices) setConfiguring(product);
                      else addLine({ id: sourceId, quantity: 1, options: defaultOrderOptions(product) });
                    }}
                    aria-label={
                      productQty > 0
                        ? t(`Add another ${product.name[0]}, ${productQty} in order`, `أضف ${product.name[1]} آخر، في الطلب ${num(productQty)}`)
                        : t(`Add ${product.name[0]}`, `أضف ${product.name[1]}`)
                    }
                  >
                    {productQty > 0 ? t(`Add (${productQty})`, `أضف (${num(productQty)})`) : hasChoices ? t("Choose", "اختر") : t("Add", "أضف")}
                  </button>
                )}
              </article>
            );
          })}
        </section>
      ))}

      <span className="sr-only" role="status" aria-atomic="true">
        {quantity === 1
          ? t("1 item in your order", "صنف واحد في طلبك")
          : t(`${num(quantity)} items in your order`, `${num(quantity)} أصناف في طلبك`)}
      </span>

      {quantity > 0 && (
        <button type="button" className="button table-bar" onClick={() => setReviewOpen(true)}>
          <span className="order-bar-label">
            <ShoppingBag size={18} aria-hidden="true" />
            <span>{t(`Review order (${quantity})`, `راجع الطلب (${num(quantity)})`)}</span>
          </span>
          <Price amount={total} />
        </button>
      )}

      <dialog
        ref={reviewDialogRef}
        className="order-sheet"
        aria-labelledby={ids.reviewTitle}
        onCancel={(event) => {
          event.preventDefault();
          setReviewOpen(false);
        }}
      >
        <div className="order-sheet-inner">
          <header className="order-sheet-header">
            <div>
              <h2 id={ids.reviewTitle}>{t("Your order", "طلبك")}</h2>
              <p className="order-field-hint">{menu.table}</p>
            </div>
            <button type="button" className="icon-button" onClick={() => setReviewOpen(false)} aria-label={t("Close", "إغلاق")}>
              <X aria-hidden="true" />
            </button>
          </header>

          <div className="order-sheet-body">
            {undo && (
              <div className="order-undo-bar" role="status" onFocus={pauseUndo} onPointerEnter={pauseUndo}>
                <span>
                  {undo.kind === "clear"
                    ? t(`Cleared ${undo.count} items.`, `تم إفراغ ${num(undo.count)} أصناف.`)
                    : t(`Removed ${localize(undo.label)}.`, `تم حذف ${localize(undo.label)}.`)}
                </span>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    pauseUndo();
                    setCart(undo.snapshot);
                    setUndo(null);
                  }}
                >
                  <Undo2 size={16} aria-hidden="true" />
                  {t("Undo", "تراجع")}
                </button>
              </div>
            )}

            {notice && <p role="status" className="order-notice">{notice}</p>}

            {!cart.length ? (
              <p>{t("Nothing added yet.", "لم تضف شيئاً بعد.")}</p>
            ) : (
              <>
                {cart.map((line) => {
                  const key = menuOrderLineKey(line);
                  const product = findProduct(line.id);
                  const displayName = product ? localize(product.name) : line.id;
                  const canEdit = Boolean(product && choiceGroups(product).length > 0);
                  return (
                    <div key={key} className="table-line">
                      <div>
                        <strong>{displayName}</strong>
                        {Object.keys(line.options).length > 0 && <small>{optionText(line.id, line.options)}</small>}
                        <Price amount={(priceOf(line.id, line.options) ?? 0) * line.quantity} />
                      </div>
                      <div className="bean-basket-line-actions">
                        <span className="bean-quantity">
                          <button
                            type="button"
                            disabled={sending}
                            onClick={() =>
                              line.quantity <= 1
                                ? removeLine(key, product ? product.name : [line.id, line.id])
                                : change(key, line.quantity - 1)
                            }
                            aria-label={t(`Remove one ${displayName}`, `أنقص واحداً من ${displayName}`)}
                          >
                            −
                          </button>
                          <output aria-live="polite">{num(line.quantity)}</output>
                          <button
                            type="button"
                            disabled={sending || line.quantity >= MAX_ORDER_QUANTITY}
                            onClick={() => change(key, line.quantity + 1)}
                            aria-label={t(`Add one ${displayName}`, `أضف واحداً من ${displayName}`)}
                          >
                            +
                          </button>
                        </span>
                        {canEdit && (
                          <button
                            type="button"
                            className="icon-button"
                            disabled={sending}
                            onClick={() => {
                              setReviewOpen(false);
                              setEditingKey(key);
                            }}
                            aria-label={t(`Edit options for ${displayName}`, `تعديل خيارات ${displayName}`)}
                          >
                            <Pencil size={16} aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          className="icon-button bean-remove"
                          disabled={sending}
                          onClick={() => removeLine(key, product ? product.name : [line.id, line.id])}
                          aria-label={t(`Remove ${displayName}`, `احذف ${displayName}`)}
                        >
                          <Trash2 size={17} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                <div className="table-sheet-clear">
                  <button
                    type="button"
                    className="text-link"
                    disabled={sending}
                    onClick={() => {
                      const snapshot = [...cartRef.current];
                      commitCart([]);
                      scheduleUndo({ kind: "clear", count: quantity, snapshot });
                    }}
                  >
                    {t("Clear order", "إفراغ الطلب")}
                  </button>
                </div>

                <div className="bean-input-label">
                  <label htmlFor={ids.note}>{t("Note for the barista (optional)", "ملاحظة للباريستا (اختياري)")}</label>
                  <span id={ids.noteHint} className="order-field-hint">
                    {t("Allergies, ice, sweetness, or special requests.", "حساسية أو ثلج أو حلاوة أو طلب خاص.")}
                  </span>
                  {noteChips.length > 0 && (
                    <div className="order-note-chips" role="group" aria-label={t("Quick preferences", "تفضيلات سريعة")}>
                      {noteChips.map((chip) => {
                        const phrase = localize(chip);
                        return (
                          <button
                            key={chip[0]}
                            type="button"
                            disabled={sending}
                            aria-pressed={hasNotePhrase(note, phrase)}
                            onClick={() => setNote((current) => toggleNotePhrase(current, phrase, sep))}
                          >
                            {phrase}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <textarea
                    id={ids.note}
                    rows={2}
                    maxLength={MAX_NOTE_LENGTH}
                    value={note}
                    disabled={sending}
                    aria-describedby={ids.noteHint}
                    onChange={(event) => setNote(event.target.value)}
                  />
                </div>
              </>
            )}

            {error && (
              <p id={ids.error} role="alert" className="product-order-feedback is-error">
                {error}
              </p>
            )}
          </div>

          {cart.length > 0 && (
            <footer className="order-sheet-footer table-sheet-footer">
              <p className="table-total">
                <strong>{t("Total", "الإجمالي")}</strong>
                <Price amount={total} />
              </p>
              <button
                className="button"
                type="button"
                disabled={sending}
                aria-describedby={error ? ids.error : undefined}
                onClick={() => void send()}
              >
                {sending ? t("Sending…", "جارٍ الإرسال…") : t("Send order to café", "أرسل الطلب إلى المقهى")}
                {!sending && <Price amount={total} />}
              </button>
            </footer>
          )}
        </div>
      </dialog>

      {configuring && (
        <OrderItemSheet
          product={configuring}
          livePrices={menu.prices}
          onSubmit={addLine}
          onClose={() => setConfiguring(null)}
        />
      )}

      {editingLine && editingProduct && (
        <OrderItemSheet
          product={editingProduct}
          initialOptions={editingLine.options}
          initialQuantity={editingLine.quantity}
          livePrices={menu.prices}
          submitLabel={["Save changes", "حفظ التعديلات"]}
          onSubmit={(next) => replaceLine(menuOrderLineKey(editingLine), next)}
          onClose={() => {
            setEditingKey(null);
            if (cartRef.current.length > 0) setReviewOpen(true);
          }}
        />
      )}
    </Shell>
  );
}

function Shell({ title, eyebrow, children }: { title: string; eyebrow?: string; children: React.ReactNode }) {
  return (
    <section className="container inner-page table-page" aria-labelledby="table-order-title">
      <div className="page-title">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1 id="table-order-title">{title}</h1>
      </div>
      {children}
    </section>
  );
}
