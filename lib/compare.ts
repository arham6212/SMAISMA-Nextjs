import type { Product } from "./catalogue";
import { tasteAttributes } from "./drink-discovery";
import type { IngredientLayer, ReferenceQuantities, TasteAttribute, Temperature } from "./menu-schema";

// Everything the compare page shows is derived here from the menu data. Nothing is estimated
// beyond what the data already holds: no calories, sugar grams or caffeine milligrams.

export interface RecipeItem { name: string; unit: "mL" | "g"; per100: number; serving: number }

export interface DrinkFacts {
  product: Product;
  basis?: ReferenceQuantities["basis"];
  yield?: number;
  yieldUnit?: "mL" | "g";
  items: RecipeItem[];
  unmeasured: string[];
  espresso?: RecipeItem;
  milk?: RecipeItem;
  /** Espresso share of the liquid drink, 0–1, from the reference model. */
  espressoShare?: number;
  /** Brewed drinks: dry coffee or tea (g) and brew water (mL). */
  grounds?: RecipeItem;
  water?: RecipeItem;
  sweeteners: RecipeItem[];
  layers: IngredientLayer[];
  temperature?: Temperature;
  volumeMl?: number;
  foamShare: number;
  shots?: number;
  caffeine: Product["source"]["caffeine"];
}

const SWEET = /syrup|condensed|sugar|sauce|spread|honey/i;

export function drinkFacts(product: Product): DrinkFacts {
  const { source } = product;
  const reference = source.referenceQuantities;
  const variant = source.variants[0];
  const yieldAmount = reference?.referenceYield;
  const items: RecipeItem[] = reference && yieldAmount ? reference.ingredients.flatMap(({ name, amount, unit }) =>
    amount == null ? [] : [{ name, unit, per100: amount, serving: amount * yieldAmount / 100 }]) : [];
  const liquid = items.filter(({ unit }) => unit === "mL").reduce((sum, { per100 }) => sum + per100, 0);
  const espresso = items.find(({ name }) => name === "espresso");
  const grounds = reference?.basis === "brewed_drink" ? items.find(({ unit, name }) => unit === "g" && /coffee|tea/.test(name)) : undefined;
  return {
    product,
    basis: reference?.basis,
    yield: yieldAmount,
    yieldUnit: reference?.basisUnit,
    items,
    unmeasured: reference?.ingredients.filter(({ amount }) => amount == null).map(({ name }) => name) ?? [],
    espresso,
    milk: items.find(({ name }) => name === "milk"),
    espressoShare: espresso && reference?.basis === "drink_mix" && liquid ? espresso.per100 / liquid : undefined,
    grounds,
    water: grounds && items.find(({ name }) => name === "water"),
    sweeteners: items.filter(({ name }) => SWEET.test(name)),
    layers: variant?.ingredientLayers ?? [],
    temperature: variant?.temperature,
    volumeMl: variant?.volumeMl ?? undefined,
    foamShare: variant?.ingredientLayers.find(({ ingredient }) => ingredient === "milk foam")?.relativeVolume ?? 0,
    shots: source.properties.espressoShots ?? undefined,
    caffeine: source.caffeine,
  };
}

export interface TasteRow { key: TasteAttribute; label: [string, string]; a: number | null; b: number | null; gap: number }

export function tasteRows(a: Product, b: Product): TasteRow[] {
  return tasteAttributes.map(([key, label]) => {
    const first = a.source.taste[key];
    const second = b.source.taste[key];
    return { key, label, a: first, b: second, gap: first == null || second == null ? 0 : Math.abs(first - second) };
  });
}

export const TASTE_WEIGHT = 0.7;
export const INGREDIENT_WEIGHT = 0.3;

export function similarity(a: Product, b: Product) {
  const scored = tasteRows(a, b).filter(({ a: x, b: y }) => x != null && y != null);
  const gapSum = scored.reduce((sum, { gap }) => sum + gap, 0);
  const maxGap = scored.length * 5;
  const taste = maxGap ? 1 - gapSum / maxGap : undefined;
  const first = new Set(a.source.ingredients);
  const second = new Set(b.source.ingredients);
  const union = new Set([...first, ...second]);
  const shared = [...first].filter((item) => second.has(item));
  const ingredients = union.size ? shared.length / union.size : 0;
  const overall = taste == null ? ingredients : TASTE_WEIGHT * taste + INGREDIENT_WEIGHT * ingredients;
  return { scored, gapSum, maxGap, taste, shared, union: [...union], ingredients, overall };
}

export type Reason =
  | { kind: "more" | "less"; key: TasteAttribute }
  | { kind: "foam"; share: number; other: number }
  | { kind: "cheaper"; amount: number };

const priority: TasteAttribute[] = ["intensity", "sweetness", "creaminess", "bitterness", "fruitiness", "tartness"];

/** Why someone would pick `self` over `other`, strongest first. */
export function reasons(self: Product, other: Product): Reason[] {
  const rows = tasteRows(self, other).filter(({ a, b }) => a != null && b != null);
  const order = (list: TasteRow[]) => list.sort((x, y) => y.gap - x.gap || priority.indexOf(x.key) - priority.indexOf(y.key));
  const out: Reason[] = order(rows.filter(({ a, b }) => a! > b!)).slice(0, 2).map(({ key }) => ({ kind: "more", key }));
  const foam = drinkFacts(self).foamShare;
  const otherFoam = drinkFacts(other).foamShare;
  if (foam - otherFoam >= 10) out.push({ kind: "foam", share: foam, other: otherFoam });
  if (self.price != null && other.price != null && self.price < other.price) out.push({ kind: "cheaper", amount: other.price - self.price });
  if (!out.length) out.push(...order(rows.filter(({ a, b }) => a! < b!)).slice(0, 2).map(({ key }) => ({ kind: "less" as const, key })));
  return out;
}

export const isCoffeeDrink = ({ category, source }: Product) => category.endsWith("-coffee") ||
  source.ingredients.some((item) => /\b(coffee|espresso)\b/i.test(item));
