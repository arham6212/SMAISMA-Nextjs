export type Temperature = "hot" | "iced" | "chilled" | "served" | "frozen";
export type TasteAttribute = "sweetness" | "bitterness" | "creaminess" | "intensity" | "fruitiness" | "tartness";
export type Taste = Record<TasteAttribute, number | null>;
export type Translation = [english: string, arabic: string];

export interface CoffeeFlavor {
  id: string;
  name: Translation;
  color: string;
}

export interface IngredientLayer {
  ingredient: string;
  relativeVolume: number;
  color: string;
}

export interface ReferenceQuantities {
  status: "reference_estimate";
  basis: "drink_mix" | "brewed_drink" | "blended_drink" | "food_inputs";
  per: 100;
  basisUnit: "mL" | "g";
  referenceYield: number;
  sourceIds: string[];
  ingredients: { name: string; amount: number | null; unit: "mL" | "g" }[];
  note?: Translation;
}

export interface RecipeStep {
  order: number;
  action: string;
}

export interface MenuVariant {
  id: string;
  temperature: Temperature;
  price: number | null;
  priceStatus: string;
  volumeMl: number | null;
  volumeStatus: string;
  availabilityStatus: string;
  vesselId: string;
  ingredientLayers: IngredientLayer[];
  preparation: RecipeStep[];
}

export interface MenuOption {
  name: string;
  choices: (string | { id: string; price: number })[];
  price?: number | null;
  status: string;
  maxSelections?: number;
}

export interface Verification {
  nameAndBasePrice: string;
  arabicName: string;
  recipe: string;
  taste: string;
  visualAndPairings: string;
  sources: string[];
  notes: string;
  menuSource: string;
  requiresBaristaReview: boolean;
  safeForPublicAllergenClaims: boolean;
}

export interface ProductProperties {
  espressoShots?: number | null;
  coffeeIntensity?: number | null;
  brewingMethod?: string | null;
  foam?: string | null;
  sugarOption?: string | null;
  coffeeWaterRatio?: string | null;
  beanOrigin?: string | null;
  roastLevel?: string | null;
  tastingNotes?: string[] | null;
  chocolateIntensity?: number | null;
  caffeineNote?: string | null;
  matchaIntensity?: number | null;
  earthiness?: number | null;
  texture?: string | null;
  spices?: string[] | null;
  volumeBasis?: string | null;
  teaBase?: string | null;
  teaIntensity?: number | null;
  carbonation?: number | null;
  fruitFlavour?: string | null;
  mintFreshness?: number | null;
  garnish?: string | null;
  recipeStyle?: string | null;
  thickness?: number | null;
  richness?: number | null;
  primaryFlavour?: string | null;
}

export interface MenuProduct {
  id: string;
  name: string;
  arabicName: string;
  menuLabel: string;
  kind: "drink" | "dessert";
  category: string;
  price: number | null;
  currency: "QAR";
  description: string;
  ingredients: string[];
  referenceQuantities?: ReferenceQuantities;
  referenceQuantitiesByTemperature?: Partial<Record<Temperature, ReferenceQuantities>>;
  allergens: string[] | null;
  estimatedAllergens: string[];
  allergenStatus: string;
  caffeine: "yes" | "no" | "unknown";
  caffeineStatus: string;
  caffeineMg: number | null;
  taste: Taste;
  tags: string[];
  available: boolean | null;
  listedOnMenu: boolean;
  bestseller: boolean | null;
  signature: boolean | null;
  serves: number | null;
  variants: MenuVariant[];
  visual: { svg: string | null; photograph: string | null; assetKey: string; vesselId: string; logoPolicy: string; status: string };
  properties: ProductProperties;
  preparation: RecipeStep[];
  pairings: string[];
  options: MenuOption[];
  comparisonEligible: boolean;
  verification: Verification;
  customerConfirmed?: { temperatures?: Temperature[]; flavors?: CoffeeFlavor[]; coffee?: { ingredient: Translation; description: Translation }; source: string };
}

export interface MenuDataset {
  schemaVersion: string;
  brand: string;
  currency: "QAR";
  datasetStatus: string;
  menuSources: string[];
  scope: string;
  conventions: Record<string, string>;
  categories: { id: string; name: string }[];
  sources: Record<string, string>;
  products: MenuProduct[];
}
