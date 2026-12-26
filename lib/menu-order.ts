import { findProduct, type Product, type Translation } from "./catalogue";
import { choiceGroups, optionLabel, type ChoiceGroup, type OrderOptions } from "./orders";

export const MAX_ORDER_LINES = 30;
export const MAX_ORDER_QUANTITY = 20;

export interface MenuOrderLine {
  id: string;
  quantity: number;
  options: OrderOptions;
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

export function priceOfOrderItem(product: Product, options: OrderOptions = {}): number | undefined {
  const size = choiceGroups(product)
    .find((group) => group.id === "size")
    ?.choices.find((choice) => choice.id === options.size);
  return size?.price ?? product.price;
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
