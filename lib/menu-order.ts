import { findProduct, type Language, type Product, type Translation } from "./catalogue";
import { choiceGroups, isUuid, optionLabel, type ChoiceGroup, type CustomerOrder, type OrderOptions } from "./orders";

export const MAX_ORDER_LINES = 30;
export const MAX_ORDER_QUANTITY = 20;
export const MAX_NOTE_LENGTH = 300;
export const MAX_NAME_LENGTH = 30;
export const MAX_TABLE_LENGTH = 40;
export const TABLE_SESSION_TTL_MS = 6 * 60 * 60 * 1000;

export interface TableSession {
  token: string;
  tableName: string;
  verifiedAt: number;
}

export function parseTableSession(snapshot: string, now = Date.now()): TableSession | null {
  try {
    const raw = JSON.parse(snapshot) as Partial<TableSession> | null;
    if (!raw || typeof raw !== "object") return null;
    if (!isUuid(raw.token) || typeof raw.tableName !== "string") return null;
    const tableName = raw.tableName.trim().slice(0, MAX_TABLE_LENGTH);
    if (!tableName || typeof raw.verifiedAt !== "number" || !Number.isFinite(raw.verifiedAt)) return null;
    if (now - raw.verifiedAt >= TABLE_SESSION_TTL_MS || raw.verifiedAt > now + 60_000) return null;
    return { token: raw.token, tableName, verifiedAt: raw.verifiedAt };
  } catch {
    return null;
  }
}

export function mergeOrderIds(...lists: string[][]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const list of lists) {
    for (const id of list) {
      if (!isUuid(id) || seen.has(id)) continue;
      seen.add(id);
      result.push(id);
      if (result.length >= 20) return result;
    }
  }
  return result;
}

export interface MenuOrderLine {
  id: string;
  quantity: number;
  options: OrderOptions;
}

export interface OrderDraft {
  orderType: "pickup" | "dine-in";
  tableNumber: string;
  customerName: string;
  note: string;
}

export const emptyOrderDraft: OrderDraft = {
  orderType: "pickup",
  tableNumber: "",
  customerName: "",
  note: "",
};

export function parseOrderDraft(snapshot: string): OrderDraft {
  try {
    const raw = JSON.parse(snapshot) as Partial<OrderDraft> | null;
    if (!raw || typeof raw !== "object") return emptyOrderDraft;
    return {
      orderType: raw.orderType === "dine-in" ? "dine-in" : "pickup",
      tableNumber: typeof raw.tableNumber === "string" ? raw.tableNumber.slice(0, MAX_TABLE_LENGTH) : "",
      customerName: typeof raw.customerName === "string" ? raw.customerName.slice(0, MAX_NAME_LENGTH) : "",
      note: typeof raw.note === "string" ? raw.note.slice(0, MAX_NOTE_LENGTH) : "",
    };
  } catch {
    return emptyOrderDraft;
  }
}

export const menuOrderLineKey = ({ id, options }: Pick<MenuOrderLine, "id" | "options">) => {
  const sorted = Object.keys(options).sort().reduce<OrderOptions>((acc, key) => {
    if (options[key]) acc[key] = options[key];
    return acc;
  }, {});
  return JSON.stringify([id, sorted]);
};

export function defaultOrderOptions(product: Product, initialFlavor?: string): OrderOptions {
  const options: OrderOptions = {};
  for (const group of choiceGroups(product)) {
    if (group.id === "flavor" && initialFlavor && group.choices.some((choice) => choice.id === initialFlavor)) {
      options[group.id] = initialFlavor;
    } else if (!group.prompt && group.choices[0]) {
      options[group.id] = group.choices[0].id;
    }
  }
  return options;
}

export function priceOfOrderItem(
  product: Product,
  options: OrderOptions = {},
  livePrices?: Record<string, number> | null,
): number | undefined {
  const size = choiceGroups(product)
    .find((group) => group.id === "size")
    ?.choices.find((choice) => choice.id === options.size);
  if (size?.price !== undefined) return size.price;
  if (livePrices && Object.hasOwn(livePrices, product.source.id)) return livePrices[product.source.id];
  return product.price;
}

export function isOrderProductAvailable(product: Product, livePrices?: Record<string, number> | null): boolean {
  if (product.source.available === false || product.price === undefined) return false;
  if (livePrices && !Object.hasOwn(livePrices, product.source.id)) return false;
  return true;
}

export function optionTextOfOrderItem(
  product: Product,
  options: OrderOptions,
  localize: (text: Translation) => string,
  separator = ", ",
): string {
  const groups = choiceGroups(product);
  return Object.entries(options)
    .filter(([, value]) => Boolean(value))
    .map(([groupId, value]) => {
      const choice = groups.find((group) => group.id === groupId)?.choices.find((item) => item.id === value);
      return localize(choice?.label ?? optionLabel(value));
    })
    .join(separator);
}

function sanitizeOptions(groups: ChoiceGroup[], raw: unknown): OrderOptions | null {
  if (raw != null && typeof raw !== "object") return null;
  const input = (raw ?? {}) as Record<string, unknown>;
  const clean: OrderOptions = {};
  for (const group of groups) {
    const value = input[group.id];
    if (typeof value === "string" && group.choices.some((choice) => choice.id === value)) {
      clean[group.id] = value;
    } else if (group.required) {
      return null;
    } else if (!group.prompt && group.choices[0]) {
      clean[group.id] = group.choices[0].id;
    }
  }
  return clean;
}

/** Validate persisted order lines against the current catalogue, never trusting stored prices. */
export function parseMenuOrder(snapshot: string): MenuOrderLine[] {
  try {
    const data: unknown = JSON.parse(snapshot);
    if (!Array.isArray(data)) return [];
    const result: MenuOrderLine[] = [];
    for (const item of data) {
      if (!item || typeof item !== "object" || typeof item.id !== "string") continue;
      const product = findProduct(item.id);
      if (!product || product.source.available === false || product.price === undefined) continue;
      if (!Number.isInteger(item.quantity) || item.quantity < 1) continue;
      const options = sanitizeOptions(choiceGroups(product), item.options);
      if (!options) continue;
      const line: MenuOrderLine = {
        id: product.source.id,
        quantity: Math.min(item.quantity, MAX_ORDER_QUANTITY),
        options,
      };
      const existing = result.find((entry) => menuOrderLineKey(entry) === menuOrderLineKey(line));
      if (existing) existing.quantity = Math.min(existing.quantity + line.quantity, MAX_ORDER_QUANTITY);
      else if (result.length < MAX_ORDER_LINES) result.push(line);
    }
    return result;
  } catch {
    return [];
  }
}

export function addMenuOrderLine(lines: MenuOrderLine[], addition: MenuOrderLine): MenuOrderLine[] | null {
  const key = menuOrderLineKey(addition);
  const existing = lines.find((line) => menuOrderLineKey(line) === key);
  if (existing) {
    if (existing.quantity + addition.quantity > MAX_ORDER_QUANTITY) return null;
    return lines.map((line) =>
      line === existing ? { ...line, quantity: line.quantity + addition.quantity } : line,
    );
  }
  return lines.length < MAX_ORDER_LINES && addition.quantity <= MAX_ORDER_QUANTITY
    ? [...lines, addition]
    : null;
}

export function replaceMenuOrderLine(
  lines: MenuOrderLine[],
  oldKey: string,
  next: MenuOrderLine,
): MenuOrderLine[] | null {
  const nextKey = menuOrderLineKey(next);
  if (oldKey === nextKey) {
    return lines.map((line) => (menuOrderLineKey(line) === oldKey ? next : line));
  }
  const withoutOld = lines.filter((line) => menuOrderLineKey(line) !== oldKey);
  return addMenuOrderLine(withoutOld, next);
}

/** Rebuild order lines from a past order, skipping anything no longer available. */
export function linesFromCustomerOrder(
  order: CustomerOrder,
  livePrices?: Record<string, number> | null,
): { lines: MenuOrderLine[]; skipped: Translation[] } {
  const lines: MenuOrderLine[] = [];
  const skipped: Translation[] = [];
  for (const item of order.items) {
    const product = findProduct(item.id);
    if (!product || !isOrderProductAvailable(product, livePrices)) {
      skipped.push([item.name, item.name_ar || item.name]);
      continue;
    }
    const options = sanitizeOptions(choiceGroups(product), item.options);
    if (!options) {
      skipped.push([item.name, item.name_ar || item.name]);
      continue;
    }
    const next = addMenuOrderLine(lines, {
      id: product.source.id,
      quantity: Math.min(Math.max(1, item.quantity), MAX_ORDER_QUANTITY),
      options,
    });
    if (next) lines.splice(0, lines.length, ...next);
  }
  return { lines, skipped };
}

/** Up to 3 real catalogue pairings not already in the customer's order. */
export function pairingsForOrder(
  lines: MenuOrderLine[],
  livePrices?: Record<string, number> | null,
  limit = 3,
): Product[] {
  const inOrder = new Set(lines.map((line) => line.id));
  const picks: Product[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    const product = findProduct(line.id);
    if (!product) continue;
    for (const pairingId of product.source.pairings) {
      const candidate = findProduct(pairingId);
      if (!candidate || inOrder.has(candidate.source.id) || seen.has(candidate.source.id)) continue;
      if (!isOrderProductAvailable(candidate, livePrices)) continue;
      seen.add(candidate.source.id);
      picks.push(candidate);
      if (picks.length >= limit) return picks;
    }
  }
  return picks;
}

/** Barista preparation note shortcuts derived from the items actually in the order. */
export function baristaNoteChips(lines: MenuOrderLine[]): Translation[] {
  let hasCold = false;
  let hasHot = false;
  let hasDrink = false;
  for (const line of lines) {
    const product = findProduct(line.id);
    if (!product || product.source.kind !== "drink") continue;
    hasDrink = true;
    const temp = line.options.temperature;
    if (temp === "iced") hasCold = true;
    else if (temp === "hot") hasHot = true;
    else {
      const temps = product.source.customerConfirmed?.temperatures ?? product.source.variants.map((v) => v.temperature);
      if (temps.some((t) => t === "iced" || t === "chilled" || t === "frozen")) hasCold = true;
      if (temps.includes("hot")) hasHot = true;
    }
  }
  if (!hasDrink) return [];
  return [
    ...(hasCold ? ([["Less ice", "ثلج أقل"]] as Translation[]) : []),
    ...(hasHot ? ([["Extra hot", "أكثر سخونة"]] as Translation[]) : []),
    ["Less sweet", "حلاوة أقل"],
    ["No sugar", "بدون سكر"],
  ];
}

export function hasNotePhrase(note: string, phrase: string): boolean {
  const target = phrase.toLocaleLowerCase();
  return note.split(/[,،\n]/).some((part) => part.trim().toLocaleLowerCase() === target);
}

export function toggleNotePhrase(note: string, phrase: string, separator = ", "): string {
  const target = phrase.toLocaleLowerCase();
  const parts = note.split(/[,،\n]/).map((part) => part.trim()).filter(Boolean);
  const exists = parts.some((part) => part.toLocaleLowerCase() === target);
  const next = exists
    ? parts.filter((part) => part.toLocaleLowerCase() !== target)
    : [...parts, phrase];
  return next.join(separator).slice(0, MAX_NOTE_LENGTH);
}

/** Localizes stored labels from place_website_order / place_order into natural in-café copy without changing DB rows. */
export function formatOrderTableLabel(raw: string, language: Language): string {
  const isAr = language === "ar";
  if (raw === "Counter pickup" || raw === "Website · Pickup") return isAr ? "الاستلام من الكاونتر" : "Counter pickup";
  if (raw === "Dine-in" || raw === "Website · Dine-in") return isAr ? "داخل المقهى" : "Dine in";
  if (raw.startsWith("Pickup · ")) {
    const rest = raw.slice("Pickup · ".length);
    return isAr ? `الكاونتر · ${rest}` : `Counter · ${rest}`;
  }
  if (raw.startsWith("Dine-in · ")) {
    const rest = raw.slice("Dine-in · ".length);
    return isAr ? `داخل المقهى · ${rest}` : `Dine in · ${rest}`;
  }
  if (raw.startsWith("Website · ")) {
    return raw.slice("Website · ".length);
  }
  return raw;
}
