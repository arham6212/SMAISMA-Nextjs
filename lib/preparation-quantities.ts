import type { IngredientLayer, ReferenceQuantities } from "./menu-schema";

export function formatPreparationAmount(amount: number, unit: "mL" | "g", language: "en" | "ar") {
  const label = language === "ar" ? (unit === "mL" ? "مل" : "غ") : unit;
  return `${new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en", { maximumFractionDigits: amount < 10 ? 1 : 0 }).format(amount)} ${label}`;
}

export function referenceIngredientForLayer(ingredient: string, reference?: ReferenceQuantities) {
  const name = ingredient.endsWith(" flavour") ? ingredient.replace(/ flavour$/, " syrup") : ingredient;
  return reference?.ingredients.find((item) => item.name === name);
}

export function measuredLiquidLayers(layers: IngredientLayer[], reference?: ReferenceQuantities) {
  if (reference?.basis !== "drink_mix" || !layers.length) return undefined;
  const measured = layers.flatMap((layer) => {
    const ingredient = referenceIngredientForLayer(layer.ingredient, reference);
    return ingredient?.unit === "mL" && ingredient.amount !== null
      ? [{ ...layer, ingredient: ingredient.name, relativeVolume: ingredient.amount }]
      : [];
  });
  const layerTotal = measured.reduce((sum, layer) => sum + layer.relativeVolume, 0);
  if (measured.length !== layers.length || Math.abs(layerTotal - reference.per) > 0.5) return undefined;
  return measured;
}
