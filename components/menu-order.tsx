"use client";

import Link from "next/link";
import { CafeDiscovery } from "./cafe-discovery";
import { Check, CheckCircle2, Clock, Coffee, Copy, Pencil, Plus, RotateCcw, ShoppingBag, Trash2, Undo2, X, XCircle } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { findProduct, type Product, type Translation } from "../lib/catalogue";
import { whatsappLink } from "../lib/contact";
import {
  addMenuOrderLine,
  baristaNoteChips,
  defaultOrderOptions,
  emptyOrderDraft,
  formatOrderTableLabel,
  hasNotePhrase,
  isOrderProductAvailable,
  linesFromCustomerOrder,
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_ORDER_QUANTITY,
  MAX_TABLE_LENGTH,
  TABLE_SESSION_TTL_MS,
  menuOrderLineKey,
  mergeOrderIds,
  optionTextOfOrderItem,
  pairingsForOrder,
  parseMenuOrder,
  parseOrderDraft,
  parseTableSession,
  priceOfOrderItem,
  replaceMenuOrderLine,
  toggleNotePhrase,
  type MenuOrderLine,
  type OrderDraft,
  type TableSession,
} from "../lib/menu-order";
import { callOrders, choiceGroups, optionLabel, ordersLive, type ChoiceGroup, type CustomerOrder, type OrderOptions, type TableMenu } from "../lib/orders";
import { Arrow, MenuPhoto, Price, useLocale, WhatsAppIcon } from "./ui";

export const menuOrderStorageKey = "smaisma-menu-order-v1";
export const orderDraftStorageKey = "smaisma-menu-order-draft-v1";
export const sentOrdersKey = "smaisma-website-orders";
export const legacyTableOrdersKey = "smaisma-table-orders";
const tableSessionStorageKey = "smaisma-table-session-v1";
const emptySnapshot = "[]";
const emptyDraftSnapshot = JSON.stringify(emptyOrderDraft);
const emptySessionSnapshot = "null";

function createSyncedStore(key: string, fallback: string) {
  const listeners = new Set<() => void>();
  let memory = fallback;
  let disabled = false;

  const read = () => {
    if (disabled) return memory;
    try {
      return localStorage.getItem(key) ?? fallback;
    } catch {
      disabled = true;
      return memory;
    }
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) {
        memory = event.newValue ?? fallback;
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  const write = (value: string) => {
    memory = value;
    try {
      localStorage.setItem(key, memory);
    } catch {
      disabled = true;
    }
    listeners.forEach((listener) => listener());
  };

  return { read, subscribe, write };
}

const basketStore = createSyncedStore(menuOrderStorageKey, emptySnapshot);
const draftStore = createSyncedStore(orderDraftStorageKey, emptyDraftSnapshot);
const tableSessionStore = createSyncedStore(tableSessionStorageKey, emptySessionSnapshot);

const readOrderList = (key: string): string[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
};

export const loadSavedOrderIds = (): string[] =>
  mergeOrderIds(readOrderList(sentOrdersKey), readOrderList(legacyTableOrdersKey));

export const saveOrderId = (id: string) => {
  try {
    const next = mergeOrderIds([id], readOrderList(sentOrdersKey), readOrderList(legacyTableOrdersKey));
    localStorage.setItem(sentOrdersKey, JSON.stringify(next));
  } catch {
    /* Tracking is optional. */
  }
};

export const readTableSession = () => parseTableSession(tableSessionStore.read());

export function resetTableSelection() {
  tableSessionStore.write(emptySessionSnapshot);
  const draft = parseOrderDraft(draftStore.read());
  draftStore.write(JSON.stringify({ ...draft, orderType: "pickup", tableNumber: "" }));
}

export function useTableSession() {
  const snapshot = useSyncExternalStore(
    tableSessionStore.subscribe,
    tableSessionStore.read,
    () => emptySessionSnapshot,
  );
  useEffect(() => {
    if (snapshot === emptySessionSnapshot) return;
    const current = parseTableSession(snapshot);
    const expire = () => {
      if (tableSessionStore.read() === snapshot) resetTableSelection();
    };
    if (!current) return expire();
    const timer = setTimeout(expire, current.verifiedAt + TABLE_SESSION_TTL_MS - Date.now());
    return () => clearTimeout(timer);
  }, [snapshot]);
  const session = parseTableSession(snapshot);
  return {
    session,
    set(next: TableSession) {
      tableSessionStore.write(JSON.stringify(next));
    },
    clear() {
      tableSessionStore.write(emptySessionSnapshot);
    },
  };
}

export function useMenuOrder() {
  const snapshot = useSyncExternalStore(basketStore.subscribe, basketStore.read, () => emptySnapshot);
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
    quantityOf(productId: string) {
      const product = findProduct(productId);
      const sourceId = product?.source.id ?? productId;
      return lines.filter((line) => line.id === sourceId).reduce((sum, line) => sum + line.quantity, 0);
    },
    singleLineOf(productId: string) {
      const product = findProduct(productId);
      const sourceId = product?.source.id ?? productId;
      const matching = lines.filter((line) => line.id === sourceId);
      return matching.length === 1 ? matching[0] : undefined;
    },
    add(addition: MenuOrderLine) {
      const next = addMenuOrderLine(parseMenuOrder(basketStore.read()), addition);
      if (!next) return false;
      basketStore.write(JSON.stringify(next));
      return true;
    },
    replace(oldKey: string, replacement: MenuOrderLine) {
      const next = replaceMenuOrderLine(parseMenuOrder(basketStore.read()), oldKey, replacement);
      if (!next) return false;
      basketStore.write(JSON.stringify(next));
      return true;
    },
    change(key: string, quantity: number) {
      if (quantity < 1 || quantity > MAX_ORDER_QUANTITY) return;
      const next = parseMenuOrder(basketStore.read()).map((line) =>
        menuOrderLineKey(line) === key ? { ...line, quantity } : line,
      );
      basketStore.write(JSON.stringify(next));
    },
    remove(key: string) {
      const next = parseMenuOrder(basketStore.read()).filter((line) => menuOrderLineKey(line) !== key);
      basketStore.write(JSON.stringify(next));
    },
    removeProduct(id: string) {
      const next = parseMenuOrder(basketStore.read()).filter((line) => line.id !== id);
      basketStore.write(JSON.stringify(next));
    },
    restore(snapshotLines: MenuOrderLine[]) {
      basketStore.write(JSON.stringify(parseMenuOrder(JSON.stringify(snapshotLines))));
    },
    clear() {
      basketStore.write(emptySnapshot);
    },
  };
}

export function useOrderDraft() {
  const snapshot = useSyncExternalStore(draftStore.subscribe, draftStore.read, () => emptyDraftSnapshot);
  const draft = parseOrderDraft(snapshot);
  const update = (patch: Partial<OrderDraft>) => {
    const next: OrderDraft = { ...parseOrderDraft(draftStore.read()), ...patch };
    draftStore.write(JSON.stringify(next));
  };
  return { draft, update };
}

/** Shared accessible radio chips for product options (temperature, flavor, size, topping). */
export function OrderOptionsFields({
  groups,
  value,
  onChange,
  namePrefix,
  invalidGroupId,
}: {
  groups: ChoiceGroup[];
  value: OrderOptions;
  onChange: (groupId: string, choiceId: string) => void;
  namePrefix: string;
  invalidGroupId?: string | null;
}) {
  const { t, localize, language } = useLocale();
  const num = (n: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(n);

  return (
    <>
      {groups.map((group) => {
        const isInvalid = invalidGroupId === group.id;
        const selected = value[group.id] ?? "";
        const errorId = `${namePrefix}-${group.id}-error`;
        return (
          <fieldset
            className={`coffee-flavors order-choice-group${isInvalid ? " is-invalid" : ""}`}
            key={group.id}
            data-group-id={group.id}
            aria-invalid={isInvalid || undefined}
            aria-describedby={isInvalid ? errorId : undefined}
          >
            <legend>
              {localize(group.label)}
              {group.required && <span className="order-required"> {t("(Required)", "(مطلوب)")}</span>}
            </legend>
            <div className="coffee-flavor-options">
              {group.prompt && !group.required && (
                <label className="coffee-flavor">
                  <input
                    type="radio"
                    name={`${namePrefix}-${group.id}`}
                    value=""
                    checked={!selected}
                    onChange={() => onChange(group.id, "")}
                  />
                  <span>{localize(group.prompt)}</span>
                </label>
              )}
              {group.choices.map((choice) => (
                <label className="coffee-flavor" key={choice.id}>
                  <input
                    type="radio"
                    name={`${namePrefix}-${group.id}`}
                    value={choice.id}
                    checked={selected === choice.id}
                    onChange={() => onChange(group.id, choice.id)}
                  />
                  <span>
                    {choice.color && <i style={{ backgroundColor: choice.color }} aria-hidden="true" />}
                    {localize(choice.label)}
                    {choice.price !== undefined && ` · ${t(`QAR ${choice.price}`, `${num(choice.price)} ر.ق`)}`}
                  </span>
                </label>
              ))}
            </div>
            {isInvalid && (
              <p id={errorId} role="alert" className="product-order-feedback is-error">
                {localize(group.prompt ?? group.label)}
              </p>
            )}
          </fieldset>
        );
      })}
    </>
  );
}

const isOutsideDialog = (event: PointerEvent, dialog: HTMLDialogElement) => {
  const rect = dialog.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
};

/** Reusable native modal bottom sheet for quick-adding or editing item options. */
export function OrderItemSheet({
  product,
  initialOptions,
  initialQuantity = 1,
  livePrices,
  submitLabel,
  onSubmit,
  onClose,
}: {
  product: Product;
  initialOptions?: OrderOptions;
  initialQuantity?: number;
  livePrices?: Record<string, number> | null;
  submitLabel?: Translation;
  onSubmit: (line: MenuOrderLine) => boolean;
  onClose: () => void;
}) {
  const { t, localize, language } = useLocale();
  const titleId = useId();
  const namePrefix = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const pressedOutside = useRef(false);
  const groups = choiceGroups(product);
  const [options, setOptions] = useState<OrderOptions>(() => initialOptions ?? defaultOrderOptions(product));
  const [quantity, setQuantity] = useState(initialQuantity);
  const [error, setError] = useState<"none" | "limit">("none");
  const [missingGroup, setMissingGroup] = useState<string | null>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const onPointerDown = (event: PointerEvent) => {
      pressedOutside.current = isOutsideDialog(event, dialog);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pressedOutside.current && isOutsideDialog(event, dialog)) onClose();
      pressedOutside.current = false;
    };
    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
      if (dialog.open) dialog.close();
    };
  }, [onClose]);

  const num = (value: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(value);
  const unitPrice = priceOfOrderItem(product, options, livePrices) ?? 0;
  const name = localize(product.name);

  const submit = () => {
    const missing = groups.find((group) => group.required && !options[group.id]);
    if (missing) {
      setMissingGroup(missing.id);
      const firstRadio = bodyRef.current?.querySelector<HTMLInputElement>(`fieldset[data-group-id="${missing.id}"] input`);
      firstRadio?.focus();
      return;
    }
    const cleanOptions = Object.fromEntries(Object.entries(options).filter(([, value]) => Boolean(value)));
    const ok = onSubmit({ id: product.source.id, quantity, options: cleanOptions });
    if (ok) onClose();
    else setError("limit");
  };

  return (
    <dialog
      ref={dialogRef}
      className="order-sheet"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="order-sheet-inner" ref={bodyRef}>
        <header className="order-sheet-header">
          <div className="order-sheet-product">
            {product.image && (
              <span className="order-sheet-thumb">
                <MenuPhoto name={product.image} sizes="72px" />
              </span>
            )}
            <div>
              <h2 id={titleId}>{name}</h2>
              <Price amount={unitPrice} />
            </div>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label={t("Close", "إغلاق")}>
            <X aria-hidden="true" />
          </button>
        </header>

        <div className="order-sheet-body">
          {product.profile && <p className="order-sheet-desc">{localize(product.profile)}</p>}
          <OrderOptionsFields
            groups={groups}
            value={options}
            namePrefix={namePrefix}
            invalidGroupId={missingGroup}
            onChange={(groupId, choiceId) => {
              setOptions((prev) => {
                const next = { ...prev };
                if (choiceId) next[groupId] = choiceId;
                else delete next[groupId];
                return next;
              });
              if (missingGroup === groupId) setMissingGroup(null);
              setError("none");
            }}
          />
          {error === "limit" && (
            <p role="alert" className="product-order-feedback is-error">
              {t("Order limit reached. Review your order or reduce quantity.", "تم بلوغ حد الطلب. راجع طلبك أو قلّل الكمية.")}
            </p>
          )}
        </div>

        <footer className="order-sheet-footer">
          <div className="bean-quantity">
            <button
              type="button"
              disabled={quantity <= 1}
              onClick={() => {
                setQuantity((q) => Math.max(1, q - 1));
                setError("none");
              }}
              aria-label={t(`Remove one ${product.name[0]}`, `أنقص واحداً من ${product.name[1]}`)}
            >
              −
            </button>
            <output aria-live="polite">{num(quantity)}</output>
            <button
              type="button"
              disabled={quantity >= MAX_ORDER_QUANTITY}
              onClick={() => {
                setQuantity((q) => Math.min(MAX_ORDER_QUANTITY, q + 1));
                setError("none");
              }}
              aria-label={t(`Add one ${product.name[0]}`, `أضف واحداً من ${product.name[1]}`)}
            >
              +
            </button>
          </div>
          <button type="button" className="button" onClick={submit}>
            <span>{submitLabel ? localize(submitLabel) : t("Add to order", "أضف إلى الطلب")}</span>
            <Price amount={unitPrice * quantity} />
          </button>
        </footer>
      </div>
    </dialog>
  );
}

/** Single continuous 3-step order progress rail shared by counter and table tickets. */
export function OrderProgress({ status }: { status: CustomerOrder["status"] }) {
  const { t } = useLocale();
  if (status === "cancelled") {
    return (
      <p className="order-status-note is-error">
        <XCircle size={16} aria-hidden="true" />
        <span>{t("Cancelled. Please ask our staff.", "أُلغي. يرجى سؤال موظفينا.")}</span>
      </p>
    );
  }
  const activeIndex = status === "new" ? 0 : status === "preparing" ? 1 : 2;
  const fillPercent = activeIndex === 0 ? "0%" : activeIndex === 1 ? "50%" : "100%";
  const steps = [
    { key: "new", label: t("Received", "تم الاستلام") },
    { key: "preparing", label: t("Preparing", "قيد التحضير") },
    { key: "served", label: t("Served", "تم التقديم") },
  ];
  return (
    <div className="order-progress-wrap">
      <div className="order-progress-track" aria-hidden="true">
        <span style={{ inlineSize: fillPercent }} />
      </div>
      <ol className="order-progress" aria-label={t("Order status", "حالة الطلب")}>
        {steps.map(({ key, label }, index) => {
          const state = index < activeIndex ? "done" : index === activeIndex ? "current" : "todo";
          return (
            <li key={key} data-state={state} aria-current={state === "current" ? "step" : undefined}>
              <span className="order-progress-dot" aria-hidden="true">
                {index <= activeIndex && <Check size={12} strokeWidth={2.5} />}
              </span>
              <span>{label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Dark-espresso in-café order ticket shown while waiting for an order. */
export function OrderTicket({
  order,
  titleId,
  ticketRef,
  placeLabel,
  optionText,
  onOrderMore,
}: {
  order?: CustomerOrder;
  titleId: string;
  ticketRef?: React.RefObject<HTMLElement | null>;
  placeLabel?: string;
  optionText: (id: string, options: OrderOptions) => string;
  onOrderMore?: React.ReactNode;
}) {
  const { t, language } = useLocale();
  const num = (value: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(value);
  const status = order?.status ?? "new";
  const statusCopy: Record<CustomerOrder["status"], { label: string; headline: string }> = {
    new: {
      label: t("Sent to the bar", "وصل إلى البار"),
      headline: t("Order received", "تم استلام طلبك"),
    },
    preparing: {
      label: t("Preparing now", "قيد التحضير الآن"),
      headline: t("Being prepared", "جارٍ تحضير طلبك"),
    },
    served: {
      label: t("Served", "تم التقديم"),
      headline: t("Enjoy your coffee", "بالعافية"),
    },
    cancelled: {
      label: t("Cancelled", "ملغى"),
      headline: t("Order cancelled", "تم إلغاء الطلب"),
    },
  };
  const where = order ? formatOrderTableLabel(order.table, language) : placeLabel;
  const guestName = order?.customer_name?.trim();
  const metaParts = order
    ? [statusCopy[status].headline, where, guestName].filter(Boolean)
    : [where || t("Show our staff if it doesn’t appear shortly.", "أخبر موظفينا إن لم يظهر طلبك بعد قليل.")];
  const StatusIcon = status === "cancelled" ? XCircle : status === "preparing" ? Clock : status === "served" ? Coffee : CheckCircle2;

  return (
    <article
      ref={ticketRef}
      tabIndex={-1}
      data-theme="dark"
      data-status={status}
      role="status"
      aria-labelledby={titleId}
      className="order-ticket"
    >
      <header className="order-ticket-head">
        <span className="order-ticket-badge">
          <StatusIcon size={16} aria-hidden="true" />
          <span>{statusCopy[status].label}</span>
        </span>
        <span className="order-ticket-pay">{t("Pay at the counter", "الدفع عند الكاونتر")}</span>
      </header>

      <div className="order-ticket-hero">
        <h2 id={titleId} className="order-ticket-number">
          {order ? t(`Order ${order.number}`, `طلب ${num(order.number)}`) : statusCopy[status].headline}
        </h2>
        <p className="order-ticket-meta">{metaParts.join(" · ")}</p>
      </div>

      <OrderProgress status={status} />

      {order && (
        <ul className="order-ticket-items">
          {order.items.map((item, index) => (
            <li key={index}>
              <span className="order-ticket-qty">{num(item.quantity)}×</span>
              <span className="order-ticket-item-name">
                <strong>{language === "ar" ? item.name_ar : item.name}</strong>
                {Object.keys(item.options).length > 0 && <small>{optionText(item.id, item.options)}</small>}
              </span>
              <Price amount={item.price * item.quantity} />
            </li>
          ))}
        </ul>
      )}

      <footer className="order-ticket-footer">
        {order ? (
          <div className="order-ticket-total">
            <span>{t("Total", "الإجمالي")}</span>
            <Price amount={order.total} />
          </div>
        ) : <span />}
        {onOrderMore}
      </footer>
    </article>
  );
}

export function MenuOrderLink({ className = "text-link" }: { className?: string }) {
  const { t, language } = useLocale();
  const { count } = useMenuOrder();
  const formatted = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(count);
  return (
    <Link
      className={className}
      href="/order"
      aria-label={count > 0 ? t(`Order, ${count} items`, `الطلب، ${formatted} أصناف`) : t("Order", "الطلب")}
    >
      <ShoppingBag size={18} aria-hidden="true" />
      <span>{count > 0 ? t(`Order (${formatted})`, `الطلب (${formatted})`) : t("Order", "الطلب")}</span>
    </Link>
  );
}

export function MenuOrderBar({ placement = "menu" }: { placement?: "menu" | "standalone" }) {
  const { t, language } = useLocale();
  const { count, total } = useMenuOrder();
  if (!count) return null;
  const formatted = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(count);
  const summary =
    count === 1
      ? t("1 item in your order", "صنف واحد في طلبك")
      : t(`${formatted} items in your order`, `${formatted} أصناف في طلبك`);
  return (
    <>
      <span className="sr-only" role="status" aria-atomic="true">
        {summary}
      </span>
      <Link className={`button order-bar${placement === "standalone" ? " is-standalone" : ""}`} href="/order">
        <span className="order-bar-label">
          <ShoppingBag size={18} aria-hidden="true" />
          <span>{t(`View order (${formatted})`, `عرض الطلب (${formatted})`)}</span>
        </span>
        <Price amount={total} />
      </Link>
    </>
  );
}

type UndoAction =
  | { kind: "item"; label: Translation; snapshot: MenuOrderLine[] }
  | { kind: "clear"; count: number; snapshot: MenuOrderLine[] };

export function MenuOrderPage() {
  const { t, localize, language } = useLocale();
  const { lines, add, change, replace, remove, removeProduct, restore, clear } = useMenuOrder();
  const { draft, update: updateDraft } = useOrderDraft();
  const { session, set: setTableSession } = useTableSession();
  const [livePrices, setLivePrices] = useState<Record<string, number> | null>(null);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const [justSentId, setJustSentId] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingTable, setEditingTable] = useState(false);
  const [pairingProduct, setPairingProduct] = useState<Product | null>(null);
  const [undo, setUndo] = useState<UndoAction | null>(null);
  const confirmRef = useRef<HTMLElement>(null);
  const tableInputRef = useRef<HTMLInputElement>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Same basket keeps its order id, so retrying after a lost connection cannot order twice.
  const attempt = useRef({ basket: "", id: "" });
  const ids = {
    table: useId(),
    name: useId(),
    note: useId(),
    noteHint: useId(),
    error: useId(),
  };

  const num = (value: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(value);
  const sep = t(", ", "، ");
  const activeToken = session?.token ?? null;
  const effectiveTable = draft.tableNumber.trim() || session?.tableName || "";
  const isTableEdited = Boolean(session && draft.tableNumber.trim() && draft.tableNumber.trim() !== session.tableName);

  const loadOrders = async () => {
    if (!ordersLive) return [];
    const saved = loadSavedOrderIds();
    const found = saved.length ? await callOrders<CustomerOrder[]>("my_orders", { p_orders: saved }) : [];
    setOrders(found);
    return found;
  };

  const loadLiveMenu = async (token: string | null = activeToken) => {
    if (!ordersLive) return;
    try {
      if (token) {
        const data = await callOrders<TableMenu | null>("table_menu", { p_table: token });
        if (readTableSession()?.token !== token) return;
        if (data?.prices && typeof data.prices === "object") {
          setLivePrices(data.prices);
          if (session && data.table !== session.tableName) {
            setTableSession({ ...session, tableName: data.table });
          }
          return;
        }
        resetTableSelection();
        setNotice(
          t(
            "Table code expired. Counter pickup selected. Choose a table again for dine-in.",
            "انتهت صلاحية رمز الطاولة. تم اختيار الاستلام من الكاونتر. اختر طاولة مجدداً للطلب داخل المقهى.",
          ),
        );
        return;
      }
      const data = await callOrders<{ prices: Record<string, number> }>("website_menu", {});
      if (data?.prices && typeof data.prices === "object") setLivePrices(data.prices);
    } catch {
      /* Fallback to catalogue prices until submission. */
    }
  };

  useEffect(() => {
    if (!ordersLive) return;
    loadOrders().catch(() => {});
    void loadLiveMenu(activeToken);
  }, [activeToken]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (editingTable) tableInputRef.current?.focus();
  }, [editingTable]);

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

  const applyUndo = () => {
    if (!undo) return;
    pauseUndo();
    restore(undo.snapshot);
    setUndo(null);
    setError("");
    setNotice(t("Restored to your order.", "تمت استعادة الأصناف إلى طلبك."));
  };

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

  const unavailableLines = lines.filter((line) => {
    const product = findProduct(line.id);
    return !product || !isOrderProductAvailable(product, livePrices);
  });
  const liveCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const liveTotal = lines.reduce((sum, line) => {
    const product = findProduct(line.id);
    if (!product || !isOrderProductAvailable(product, livePrices)) return sum;
    return sum + (priceOfOrderItem(product, line.options, livePrices) ?? 0) * line.quantity;
  }, 0);
  const hasPriceChange = lines.some((line) => {
    const product = findProduct(line.id);
    if (!product || !isOrderProductAvailable(product, livePrices)) return false;
    return priceOfOrderItem(product, line.options, livePrices) !== priceOfOrderItem(product, line.options);
  });

  const noteChips = baristaNoteChips(lines);
  const pairings = pairingsForOrder(lines, livePrices);

  const buildMessage = (targetLines: MenuOrderLine[], targetDraft: OrderDraft, targetTotal: number) => {
    const targetCount = targetLines.reduce((sum, line) => sum + line.quantity, 0);
    return [
      t("Hello SMAISMA, I would like to place an order from the menu:", "مرحباً سميسمة، أود إرسال الطلب التالي من القائمة:"),
      "",
      ...targetLines.map((line, index) => {
        const product = findProduct(line.id);
        const label = product ? localize(product.name) : line.id;
        const unit = product ? priceOfOrderItem(product, line.options, livePrices) ?? 0 : 0;
        const opts = product ? optionTextOfOrderItem(product, line.options, localize, sep) : "";
        return `${num(index + 1)}. ${num(line.quantity)} × ${label}${opts ? ` (${opts})` : ""} — QAR ${num(unit * line.quantity)}`;
      }),
      "",
      `${t("Total items", "إجمالي الأصناف")}: ${num(targetCount)}`,
      `${t("Total", "الإجمالي")}: QAR ${num(targetTotal)}`,
      `${t("Order type", "نوع الطلب")}: ${targetDraft.orderType === "pickup" ? t("At the counter", "عند الكاونتر") : t("At a table", "على الطاولة")}`,
      ...(targetDraft.orderType === "dine-in" && targetDraft.tableNumber.trim() ? [`${t("Table", "الطاولة")}: ${targetDraft.tableNumber.trim()}`] : []),
      ...(targetDraft.customerName.trim() ? [`${t("Name", "الاسم")}: ${targetDraft.customerName.trim()}`] : []),
      ...(targetDraft.note.trim() ? [`${t("Barista note", "ملاحظة للباريستا")}: ${targetDraft.note.trim()}`] : []),
      "",
      t("Please confirm when the order is ready. Payment at the counter.", "يرجى التأكيد عند جاهزية الطلب. الدفع عند الكاونتر."),
    ].join("\n");
  };

  const message = buildMessage(lines, draft, liveTotal);

  const sendDirect = async () => {
    if (!lines.length || sending || unavailableLines.length > 0) return;
    if ((readTableSession()?.token ?? null) !== activeToken) {
      setError(t("Your table changed. Review your order before sending.", "تغيّرت طاولتك. راجع طلبك قبل الإرسال."));
      return;
    }
    const usingTableQr = Boolean(session && draft.orderType === "dine-in");
    const tableOverride = usingTableQr && session && draft.tableNumber.trim() && draft.tableNumber.trim() !== session.tableName
      ? draft.tableNumber.trim()
      : null;
    const basket = JSON.stringify([
      usingTableQr ? session?.token ?? "" : "",
      lines,
      draft.orderType,
      usingTableQr ? effectiveTable : draft.tableNumber,
      draft.customerName,
      draft.note,
    ]);
    if (attempt.current.basket !== basket) attempt.current = { basket, id: crypto.randomUUID() };
    const { id } = attempt.current;
    saveOrderId(id);
    setSending(true);
    setError("");
    setNotice("");
    const sent = () => {
      // Clear idempotency key so placing the exact same order again creates a new order.
      attempt.current = { basket: "", id: "" };
      clear();
      setUndo(null);
      setEditingTable(false);
      updateDraft({ note: "" });
      setJustSentId(id);
      requestAnimationFrame(() => confirmRef.current?.focus());
    };
    try {
      if (usingTableQr && session) {
        await callOrders("place_order", {
          p_table: session.token,
          p_order: id,
          p_items: lines,
          p_note: draft.note,
          p_language: language,
          p_customer_name: draft.customerName,
          p_table_override: tableOverride,
        });
      } else {
        await callOrders("place_website_order", {
          p_order: id,
          p_items: lines,
          p_note: draft.note,
          p_language: language,
          p_fulfilment: draft.orderType,
          p_customer_name: draft.customerName,
          p_table_label: draft.tableNumber,
        });
      }
      sent();
      await loadOrders().catch(() => {});
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      if (code.startsWith("unavailable:")) {
        const gone = code.slice("unavailable:".length);
        const product = findProduct(gone);
        removeProduct(gone);
        void loadLiveMenu();
        setError(
          t(
            `${product ? localize(product.name) : "An item"} just sold out, so we removed it. Check your order and send it again.`,
            `نفد ${product ? localize(product.name) : "أحد الأصناف"} للتو، فأزلناه من طلبك. راجع طلبك وأرسله مرة أخرى.`,
          ),
        );
      } else if (code === "unknown_table") {
        resetTableSelection();
        void loadLiveMenu(null);
        setError(
          t(
            "Table code expired. Check your pickup or table selection before resending.",
            "انتهت صلاحية رمز الطاولة. راجع اختيار الاستلام أو الطاولة قبل إعادة الإرسال.",
          ),
        );
      } else if (code === "too_many_orders") {
        setError(
          t(
            "Too many open orders right now. Please try again shortly or send via WhatsApp.",
            "هناك طلبات كثيرة مفتوحة حالياً. يرجى المحاولة بعد قليل أو الإرسال عبر واتساب.",
          ),
        );
      } else if (code === "invalid_order") {
        void loadLiveMenu();
        setError(
          t(
            "Please review the selected items and options, then try sending again.",
            "يرجى مراجعة الأصناف والخيارات المحددة ثم المحاولة مرة أخرى.",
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

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  };

  const reorder = (order: CustomerOrder) => {
    const { lines: nextLines, skipped } = linesFromCustomerOrder(order, livePrices);
    if (!nextLines.length) {
      setNotice(t("Those items are currently unavailable.", "هذه الأصناف غير متوفرة حالياً."));
      return;
    }
    let addedCount = 0;
    for (const line of nextLines) {
      if (add(line)) addedCount += line.quantity;
    }
    setJustSentId(null);
    setError("");
    if (skipped.length > 0) {
      setNotice(
        t(
          `Added available items. Skipped unavailable: ${skipped.map(localize).join(", ")}.`,
          `أضفنا الأصناف المتوفرة. تم تخطي غير المتوفر: ${skipped.map(localize).join("، ")}.`,
        ),
      );
    } else if (addedCount > 0) {
      setNotice(
        t(
          `Added ${addedCount} ${addedCount === 1 ? "item" : "items"} from Order ${order.number}.`,
          `تمت إضافة ${num(addedCount)} من طلب ${num(order.number)}.`,
        ),
      );
    }
  };

  const editingLine = editingKey ? lines.find((line) => menuOrderLineKey(line) === editingKey) : undefined;
  const editingProduct = editingLine ? findProduct(editingLine.id) : undefined;
  // Feature the just-sent order or the latest open order as the single hero ticket — never duplicate it below.
  const openOrder = orders.find(({ status }) => status === "new" || status === "preparing");
  const featuredOrder = justSentId ? orders.find((order) => order.id === justSentId) : openOrder;
  const showHeroTicket = Boolean(justSentId || (!lines.length && openOrder));
  const earlierOrders = showHeroTicket && featuredOrder
    ? orders.filter((order) => order.id !== featuredOrder.id)
    : orders;

  return (
    <section className="container inner-page bean-basket" aria-labelledby="menu-order-title">
      <div className="bean-basket-heading">
        <h1 id="menu-order-title">{t("Your order", "طلبك")}</h1>
        {lines.length > 0 && (
          <Link href="/menu" className="text-link">
            {t("Add more items", "أضف أصنافاً أخرى")} <Arrow />
          </Link>
        )}
      </div>

      {showHeroTicket && (
        <OrderTicket
          order={featuredOrder}
          titleId="order-confirm-title"
          ticketRef={confirmRef}
          placeLabel={
            draft.orderType === "dine-in"
              ? (effectiveTable || t("At a table", "على الطاولة"))
              : t("Counter pickup", "الاستلام من الكاونتر")
          }
          optionText={optionText}
          onOrderMore={
            <Link href="/menu" className="button order-ticket-more">
              {t("Order more", "اطلب المزيد")} <Arrow />
            </Link>
          }
        />
      )}

      {showHeroTicket && !lines.length && featuredOrder?.status !== "cancelled" && featuredOrder?.status !== "served" && <CafeDiscovery waiting />}

      {undo && (
        <div
          className="order-undo-bar"
          role="status"
          onFocus={pauseUndo}
          onPointerEnter={pauseUndo}
        >
          <span>
            {undo.kind === "clear"
              ? t(`Cleared ${undo.count} items.`, `تم إفراغ ${num(undo.count)} أصناف.`)
              : t(`Removed ${localize(undo.label)}.`, `تم حذف ${localize(undo.label)}.`)}
          </span>
          <div className="order-undo-actions">
            <button type="button" className="text-link" onClick={applyUndo}>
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

      {notice && !undo && (
        <p role="status" className="order-notice">
          {notice}
        </p>
      )}

      {!lines.length ? (
        !showHeroTicket && (
          <div className="bean-basket-empty">
            <ShoppingBag size={36} aria-hidden="true" />
            <h2>{t("Your order is empty", "طلبك فارغ")}</h2>
            <p>{t("Browse the menu, choose your drinks or desserts, and send your order to the café.", "تصفّح القائمة، اختر مشروباتك أو حلوياتك، وأرسل طلبك إلى المقهى.")}</p>
            <Link href="/menu" className="button">
              {t("Browse menu", "تصفّح القائمة")} <Arrow />
            </Link>
          </div>
        )
      ) : (
        <div className="bean-basket-layout">
          <div className="bean-basket-lines">
            <p className="bean-note">{t("Tell our staff about any allergies in your note before sending.", "أخبر موظفينا بأي حساسية في الملاحظة قبل الإرسال.")}</p>
            {hasPriceChange && (
              <p role="status" className="order-notice">
                {t("One or more prices were updated to match today's menu.", "تم تحديث سعر صنف أو أكثر ليطابق القائمة الحالية.")}
              </p>
            )}
            {unavailableLines.length > 0 && (
              <p role="alert" className="product-order-feedback is-error">
                {t("Remove sold-out items before sending your order.", "احذف الأصناف غير المتوفرة قبل إرسال طلبك.")}
              </p>
            )}
            {lines.map((line) => {
              const key = menuOrderLineKey(line);
              const product = findProduct(line.id);
              if (!product) return null;
              const name = localize(product.name);
              const opts = optionTextOfOrderItem(product, line.options, localize, sep);
              const soldOut = !isOrderProductAvailable(product, livePrices);
              const unit = priceOfOrderItem(product, line.options, livePrices) ?? 0;
              const canEdit = choiceGroups(product).length > 0 && !soldOut;
              return (
                <article className={`bean-basket-line menu-order-line${soldOut ? " is-sold-out" : ""}`} key={key}>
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
                    {soldOut ? (
                      <p className="product-order-feedback is-error">{t("Sold out", "نفد حالياً")}</p>
                    ) : (
                      <span className="bean-line-price">
                        <Price amount={unit * line.quantity} />
                      </span>
                    )}
                    <div className="bean-basket-line-actions">
                      {!soldOut && (
                        <div className="bean-quantity">
                          <button
                            type="button"
                            disabled={sending || line.quantity <= 1}
                            onClick={() => change(key, line.quantity - 1)}
                            aria-label={t(`Remove one ${product.name[0]}`, `أنقص واحداً من ${product.name[1]}`)}
                          >
                            −
                          </button>
                          <output aria-live="polite">{num(line.quantity)}</output>
                          <button
                            type="button"
                            disabled={sending || line.quantity >= MAX_ORDER_QUANTITY}
                            onClick={() => change(key, line.quantity + 1)}
                            aria-label={t(`Add one ${product.name[0]}`, `أضف واحداً من ${product.name[1]}`)}
                          >
                            +
                          </button>
                        </div>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          className="text-link order-edit-link"
                          disabled={sending}
                          onClick={() => setEditingKey(key)}
                          aria-label={t(`Edit options for ${product.name[0]}`, `تعديل خيارات ${product.name[1]}`)}
                        >
                          <Pencil size={15} aria-hidden="true" />
                          <span>{t("Edit", "تعديل")}</span>
                        </button>
                      )}
                      <button
                        className="icon-button bean-remove"
                        type="button"
                        disabled={sending}
                        onClick={() => {
                          const snapshot = [...lines];
                          remove(key);
                          setError("");
                          setNotice("");
                          scheduleUndo({ kind: "item", label: product.name, snapshot });
                        }}
                        aria-label={t(`Remove ${product.name[0]}`, `احذف ${product.name[1]}`)}
                      >
                        <Trash2 size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}

            <div className="menu-order-footer-actions">
              <button
                type="button"
                className="text-link"
                disabled={sending}
                onClick={() => {
                  const snapshot = [...lines];
                  const prevCount = liveCount;
                  clear();
                  setError("");
                  setNotice("");
                  scheduleUndo({ kind: "clear", count: prevCount, snapshot });
                }}
              >
                {t("Clear order", "إفراغ الطلب")}
              </button>
            </div>

            {pairings.length > 0 && (
              <section className="order-pairings" aria-labelledby="order-pairings-title">
                <h2 id="order-pairings-title">{t("Often paired with", "يُقدّم غالباً مع")}</h2>
                <ul>
                  {pairings.map((item) => {
                    const price = priceOfOrderItem(item, {}, livePrices);
                    const hasChoices = choiceGroups(item).length > 0;
                    return (
                      <li key={item.id}>
                        {item.image && (
                          <span className="order-pairing-thumb">
                            <MenuPhoto name={item.image} sizes="56px" />
                          </span>
                        )}
                        <div className="order-pairing-copy">
                          <Link href={`/product/${item.id}`}>{localize(item.name)}</Link>
                          {price !== undefined && <Price amount={price} />}
                        </div>
                        <button
                          type="button"
                          className="button secondary order-pairing-add"
                          disabled={sending}
                          aria-label={t(`Add ${item.name[0]}`, `أضف ${item.name[1]}`)}
                          onClick={() => {
                            if (hasChoices) {
                              setPairingProduct(item);
                              return;
                            }
                            const ok = add({ id: item.source.id, quantity: 1, options: {} });
                            setNotice(
                              ok
                                ? t(`Added ${localize(item.name)}.`, `تمت إضافة ${localize(item.name)}.`)
                                : t("Order limit reached.", "تم بلوغ حد الطلب."),
                            );
                          }}
                        >
                          <Plus size={16} aria-hidden="true" />
                          <span>{t("Add", "أضف")}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </div>

          <section className="bean-basket-summary" aria-labelledby="menu-order-summary-title">
            <h2 id="menu-order-summary-title">{t("Order summary", "ملخص الطلب")}</h2>
            <dl>
              <div>
                <dt>{t("Items", "الأصناف")}</dt>
                <dd>{num(liveCount)}</dd>
              </div>
              <div>
                <dt>{t("Total", "الإجمالي")}</dt>
                <dd><Price amount={liveTotal} /></dd>
              </div>
            </dl>

            <fieldset className="order-type-fieldset">
              <legend>{t("Where are you?", "أين تجلس؟")}</legend>
              <div className="order-segmented">
                <label>
                  <input
                    type="radio"
                    name="order-type"
                    value="pickup"
                    disabled={sending}
                    checked={draft.orderType === "pickup"}
                    onChange={() => updateDraft({ orderType: "pickup" })}
                  />
                  <span>{t("At the counter", "عند الكاونتر")}</span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="order-type"
                    value="dine-in"
                    disabled={sending}
                    checked={draft.orderType === "dine-in"}
                    onChange={() => updateDraft({ orderType: "dine-in" })}
                  />
                  <span>{t("At a table", "على الطاولة")}</span>
                </label>
              </div>
            </fieldset>

            {draft.orderType === "dine-in" && (
              session && !editingTable ? (
                <div className="order-table-summary">
                  <div>
                    <span className="order-table-label">{t("Table", "الطاولة")}</span>
                    <strong>{effectiveTable}</strong>
                    <small className="order-field-hint">
                      {isTableEdited
                        ? t(`Edited · QR: ${session.tableName}`, `معدّل · رمز الطاولة: ${session.tableName}`)
                        : t("From QR code", "من رمز QR")}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="text-link order-edit-link"
                    disabled={sending}
                    onClick={() => setEditingTable(true)}
                  >
                    <Pencil size={15} aria-hidden="true" />
                    <span>{t("Edit", "تعديل")}</span>
                  </button>
                </div>
              ) : (
                <div className="bean-input-label" id="table-field">
                  <label htmlFor={ids.table}>
                    {session
                      ? t("Table number", "رقم الطاولة")
                      : t("Table number (optional)", "رقم الطاولة (اختياري)")}
                  </label>
                  <input
                    ref={tableInputRef}
                    id={ids.table}
                    value={draft.tableNumber}
                    maxLength={MAX_TABLE_LENGTH}
                    disabled={sending}
                    enterKeyHint="next"
                    placeholder={session ? session.tableName : t("e.g. Table 4", "مثلاً طاولة ٤")}
                    onChange={(e) => updateDraft({ tableNumber: e.target.value })}
                  />
                  {session && (
                    <div className="order-table-edit-actions">
                      {isTableEdited && (
                        <button
                          type="button"
                          className="text-link"
                          disabled={sending}
                          onClick={() => updateDraft({ tableNumber: session.tableName })}
                        >
                          {t(`Reset to ${session.tableName}`, `إرجاع إلى ${session.tableName}`)}
                        </button>
                      )}
                      <button
                        type="button"
                        className="text-link"
                        disabled={sending}
                        onClick={() => {
                          if (!draft.tableNumber.trim()) updateDraft({ tableNumber: session.tableName });
                          setEditingTable(false);
                        }}
                      >
                        {t("Done", "تم")}
                      </button>
                    </div>
                  )}
                </div>
              )
            )}

            <div className="bean-input-label">
              <label htmlFor={ids.name}>{t("Your name (optional)", "اسمك (اختياري)")}</label>
              <input
                id={ids.name}
                value={draft.customerName}
                maxLength={MAX_NAME_LENGTH}
                disabled={sending}
                autoComplete="name"
                enterKeyHint="next"
                onChange={(e) => updateDraft({ customerName: e.target.value })}
              />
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
                    const pressed = hasNotePhrase(draft.note, phrase);
                    return (
                      <button
                        key={chip[0]}
                        type="button"
                        disabled={sending}
                        aria-pressed={pressed}
                        onClick={() => updateDraft({ note: toggleNotePhrase(draft.note, phrase, sep) })}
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
                disabled={sending}
                aria-describedby={ids.noteHint}
                placeholder={t("Less ice, allergies, or special request", "ثلج أقل، حساسية، أو طلب خاص")}
                value={draft.note}
                onChange={(e) => updateDraft({ note: e.target.value })}
              />
              {draft.note.length >= 220 && (
                <small className="order-char-count">
                  {num(draft.note.length)} / {num(MAX_NOTE_LENGTH)}
                </small>
              )}
            </div>

            {error && (
              <p id={ids.error} role="alert" className="product-order-feedback is-error">
                {error}
              </p>
            )}

            <div className="menu-order-submit-group">
              {ordersLive ? (
                <>
                  <button
                    type="button"
                    className="button"
                    disabled={sending || unavailableLines.length > 0}
                    aria-describedby={error ? ids.error : undefined}
                    onClick={() => void sendDirect()}
                  >
                    {sending ? t("Sending order…", "جارٍ إرسال الطلب…") : t("Send order to café", "أرسل الطلب إلى المقهى")}
                    {!sending && <Price amount={liveTotal} />}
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
                  <button type="button" className="button secondary" onClick={() => void copyText(message)}>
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
              {" "}
              {t("By sending your order, you agree to our ", "بإرسال طلبك فإنك توافق على ")}
              <Link className="privacy-contact" href="/terms">{t("Terms & Conditions", "الشروط والأحكام")}</Link>.
            </p>
          </section>
        </div>
      )}

      {earlierOrders.length > 0 && (
        <section className="order-history" aria-labelledby="website-orders-title" aria-live="polite">
          <h2 id="website-orders-title">
            {showHeroTicket ? t("Earlier orders", "طلباتك السابقة") : t("Your recent orders", "طلباتك الأخيرة")}
          </h2>
          <ul>
            {earlierOrders.map((order) => (
              <li key={order.id} className="order-history-row">
                <div className="order-history-head">
                  <strong>
                    {t(`Order ${order.number}`, `طلب ${num(order.number)}`)}
                    <span className="order-history-place">
                      {" · "}
                      {formatOrderTableLabel(order.table, language)}
                      {order.customer_name ? ` · ${order.customer_name}` : ""}
                    </span>
                  </strong>
                  <span className="table-status" data-status={order.status}>
                    {statusText[order.status]}
                  </span>
                </div>
                <p className="order-history-items">
                  {order.items
                    .map((item) => `${num(item.quantity)}× ${language === "ar" ? item.name_ar : item.name}${Object.keys(item.options).length > 0 ? ` (${optionText(item.id, item.options)})` : ""}`)
                    .join(sep)}
                </p>
                <div className="order-card-footer">
                  <Price amount={order.total} />
                  <button type="button" className="text-link" onClick={() => reorder(order)}>
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>{t("Order again", "اطلب مرة أخرى")}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {editingLine && editingProduct && (
        <OrderItemSheet
          product={editingProduct}
          initialOptions={editingLine.options}
          initialQuantity={editingLine.quantity}
          livePrices={livePrices}
          submitLabel={["Save changes", "حفظ التعديلات"]}
          onSubmit={(next) => replace(menuOrderLineKey(editingLine), next)}
          onClose={() => setEditingKey(null)}
        />
      )}

      {pairingProduct && (
        <OrderItemSheet
          product={pairingProduct}
          livePrices={livePrices}
          onSubmit={(next) => {
            const ok = add(next);
            if (ok) setNotice(t(`Added ${localize(pairingProduct.name)}.`, `تمت إضافة ${localize(pairingProduct.name)}.`));
            return ok;
          }}
          onClose={() => setPairingProduct(null)}
        />
      )}
    </section>
  );
}
