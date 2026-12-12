import { comparable } from "./catalogue";
import type { Taste, TasteAttribute, Temperature, Translation } from "./menu-schema";

export const tasteAttributes: [TasteAttribute, Translation][] = [
  ["sweetness", ["Sweetness", "الحلاوة"]],
  ["bitterness", ["Bitterness", "المرارة"]],
  ["creaminess", ["Creaminess", "القوام الكريمي"]],
  ["intensity", ["Intensity", "قوة النكهة"]],
  ["fruitiness", ["Fruitiness", "الطابع الفاكهي"]],
  ["tartness", ["Tartness", "الحموضة"]],
];

type Preference = "creamy" | "bold" | "fruity";
export type Serving = "hot" | "cold" | "any";
export type DrinkFamily = "coffee" | "other" | "any";
export type OtherDrinkStyle = "mojito" | "tea" | "creamy";
export type TeaStyle = "hot-tea" | "fruit-iced-tea" | "matcha" | "any";

export const mojitoFlavors = [...new Set(comparable.flatMap(({ category, source }) =>
  category === "mojitos" && source.properties.fruitFlavour ? [source.properties.fruitFlavour] : []))];

const profiles: Record<Preference, { taste: Partial<Taste>; tags: string[] }> = {
  creamy: { taste: { sweetness: 4, creaminess: 5, bitterness: 1 }, tags: ["sweet", "creamy"] },
  bold: { taste: { sweetness: 0, bitterness: 4, intensity: 5 }, tags: ["bold", "bitter", "less-sweet"] },
  fruity: { taste: { fruitiness: 5, tartness: 3, bitterness: 0 }, tags: ["fruity", "refreshing"] },
};

export function recommendDrinks(preference: Preference | undefined, serving: Serving, family: DrinkFamily = "any",
  other?: { style: OtherDrinkStyle; fruit?: string; tea?: TeaStyle }) {
  const profile = preference ? profiles[preference] : undefined;
  const attributes = Object.entries(profile?.taste ?? {}) as [TasteAttribute, number][];
  const wanted: Temperature[] = serving === "cold" ? ["iced", "chilled"] : ["hot"];
  return comparable.flatMap((product) => {
    const isCoffee = product.category.endsWith("-coffee") ||
      product.source.ingredients.some((ingredient) => /\b(coffee|espresso)\b/i.test(ingredient));
    if (family !== "any" && isCoffee !== (family === "coffee")) return [];
    if (family === "other" && other) {
      const hotTea = product.source.properties.teaBase != null && product.category !== "iced-tea";
      const teaStyle = other.tea ?? "any";
      const matchesTea = teaStyle === "hot-tea" ? hotTea : teaStyle === "fruit-iced-tea" ? product.category === "iced-tea" :
        teaStyle === "matcha" ? product.category === "matcha" : hotTea || ["iced-tea", "matcha"].includes(product.category);
      const shake = product.category === "milkshakes";
      const cocoa = product.source.properties.chocolateIntensity != null;
      const matchesStyle = other.style === "mojito" ? product.category === "mojitos" :
        other.style === "tea" ? matchesTea : serving === "hot" ? cocoa : serving === "cold" ? shake : shake || cocoa;
      if (!matchesStyle || (other.style === "mojito" && other.fruit && product.source.properties.fruitFlavour !== other.fruit)) return [];
    }
    const confirmed = product.source.customerConfirmed?.temperatures?.some((temperature) => wanted.includes(temperature)) ?? false;
    const reference = product.source.variants.some(({ temperature }) => wanted.includes(temperature));
    if (serving !== "any" && !confirmed && !reference) return [];

    const score = attributes.reduce((total, [key, target]) => {
      const estimate = product.source.taste[key];
      return total + (estimate == null ? 0 : 5 - Math.abs(estimate - target));
    }, 0) + product.source.tags.filter((tag) => profile?.tags.includes(tag)).length * 2
      + (serving !== "any" && confirmed ? 2 : 0);

    return [{ product, score, estimatedTemperature: serving !== "any" && !confirmed }];
  }).sort((a, b) => b.score - a.score || (a.product.price ?? Infinity) - (b.product.price ?? Infinity)
    || a.product.id.localeCompare(b.product.id, "en"));
}
