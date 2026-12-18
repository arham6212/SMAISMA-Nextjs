import { findCoffeeOrigin, type CoffeeOrigin } from "./coffee-beans";
import type { Translation } from "./catalogue";

export const bagSizes = (origin: CoffeeOrigin) => origin.lot?.bags.length ? origin.lot.bags.map(bag => bag.grams) : [250, 500, 1000];
export const grindLabels: Record<string, Translation> = {
  whole: ["Whole bean", "حبوب كاملة"], filter: ["Ground for filter", "مطحون للتقطير"], espresso: ["Ground for espresso", "مطحون للإسبريسو"],
};
export const roastLabels: Record<string, Translation> = {
  recommend: ["Recommend a roast", "اقترح تحميصاً"], light: ["Light", "خفيف"], medium: ["Medium", "متوسط"], dark: ["Dark", "داكن"],
};
export const MAX_BASKET_LINES = 20;
export const MAX_LINE_QUANTITY = 99;

export type BeanSelection = { originId: string; grams: number; grind: string; roast: string; quantity: number };
export const selectionKey = ({ originId, grams, grind, roast }: BeanSelection) => `${originId}:${grams}:${grind}:${roast}`;
export const selectionPrice = (line: BeanSelection) => {
  const lot = findCoffeeOrigin(line.originId)?.lot;
  return lot?.available ? lot.bags.find(bag => bag.grams === line.grams)?.price ?? undefined : undefined;
};

/** Validate persisted preferences against the current catalogue, not stored prices. */
export function parseBeanBasket(snapshot: string): BeanSelection[] {
  try {
    const data: unknown = JSON.parse(snapshot);
    if (!Array.isArray(data)) return [];
    const result: BeanSelection[] = [];
    for (const item of data) {
      if (!item || typeof item !== "object" || typeof item.originId !== "string") continue;
      const origin = findCoffeeOrigin(item.originId);
      if (!origin || !bagSizes(origin).includes(item.grams) || !Object.hasOwn(grindLabels, item.grind) || !Object.hasOwn(roastLabels, item.roast) || !Number.isInteger(item.quantity) || item.quantity < 1) continue;
      const line: BeanSelection = { originId: item.originId, grams: item.grams, grind: item.grind, roast: origin.lot ? "recommend" : item.roast, quantity: Math.min(item.quantity, MAX_LINE_QUANTITY) };
      const existing = result.find(entry => selectionKey(entry) === selectionKey(line));
      if (existing) existing.quantity = Math.min(existing.quantity + line.quantity, MAX_LINE_QUANTITY);
      else if (result.length < MAX_BASKET_LINES) result.push(line);
    }
    return result;
  } catch { return []; }
}

export function addSelection(lines: BeanSelection[], selection: BeanSelection): BeanSelection[] | null {
  const existing = lines.find(line => selectionKey(line) === selectionKey(selection));
  if (existing) {
    if (existing.quantity + selection.quantity > MAX_LINE_QUANTITY) return null;
    return lines.map(line => line === existing ? { ...line, quantity: line.quantity + selection.quantity } : line);
  }
  return lines.length < MAX_BASKET_LINES && selection.quantity <= MAX_LINE_QUANTITY ? [...lines, selection] : null;
}
