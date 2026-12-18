import source from "../smaisma-menu.json";
import savedOverrides from "./menu-overrides.json";
import addedRows from "./menu-products.json";
import { arabicDescriptions } from "./menu-copy";
import { commerceValue } from "./commerce";
import type { MenuDataset, MenuProduct, Translation } from "./menu-schema";
import { coffeePreparations, icedV60, type ProductPreparation } from "./preparation-scenes";

export type Language = "en" | "ar";
export type { CoffeeFlavor, Translation } from "./menu-schema";
export type { ProductPreparation } from "./preparation-scenes";

export interface Product {
  id: string;
  category: string;
  name: Translation;
  image?: string;
  price?: number;
  profile: Translation;
  coffee?: NonNullable<MenuProduct["customerConfirmed"]>["coffee"];
  flavors?: NonNullable<MenuProduct["customerConfirmed"]>["flavors"];
  preparation?: ProductPreparation;
  icedPreparation?: ProductPreparation;
  source: MenuProduct;
}

// Database catalogue records, pulled before each build. Seeded rows retain their complete product profile.
export interface AddedProduct {
  id: string;
  category: string;
  kind: "drink" | "dessert";
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  price: number | null;
  photo_url: string | null;
  created_at: string;
  details?: MenuProduct | null;
  sort_order?: number | null;
}

// Added products start with a blank recipe record: no taste, allergen or comparison claims until someone verifies them.
export function toMenuProduct(row: AddedProduct): MenuProduct {
  if (row.details) return {
    ...row.details,
    id: row.id, category: row.category, kind: row.kind, name: row.name_en, arabicName: row.name_ar,
    menuLabel: row.details.menuLabel, description: row.description_en, price: row.price,
    visual: { ...row.details.visual, photograph: row.photo_url ?? row.details.visual.photograph },
  };
  return {
    id: row.id, name: row.name_en, arabicName: row.name_ar, menuLabel: row.name_en, kind: row.kind, category: row.category,
    price: row.price, currency: "QAR", description: row.description_en, ingredients: [],
    allergens: null, estimatedAllergens: [], allergenStatus: "unverified",
    caffeine: "unknown", caffeineStatus: "unverified", caffeineMg: null,
    taste: { sweetness: null, bitterness: null, creaminess: null, intensity: null, fruitiness: null, tartness: null },
    tags: [], available: true, listedOnMenu: true, bestseller: null, signature: null, serves: null, variants: [],
    visual: { svg: null, photograph: row.photo_url, assetKey: row.id, vesselId: "", logoPolicy: "", status: row.photo_url ? "admin-upload" : "reference-required" },
    properties: {}, preparation: [], pairings: [], options: [], comparisonEligible: false,
    verification: {
      nameAndBasePrice: "admin", arabicName: "admin", recipe: "unverified", taste: "unverified", visualAndPairings: "admin",
      sources: [], notes: "Added in the menu admin.", menuSource: "admin", requiresBaristaReview: true, safeForPublicAllergenClaims: false,
    },
  };
}

const databaseProducts = addedRows as AddedProduct[];
const printed = source as MenuDataset;
const localProducts = new Map(printed.products.map(item => [item.id, item]));
export const isPrintedProduct = (id: string) => localProducts.has(id);
const databaseById = new Map(databaseProducts.map(row => [row.id, row]));
type CatalogueMetadata = Omit<MenuDataset, "products"> & {
  featured?: Record<string, number>;
  categoryPresentation?: Record<string, { arabic: string; image?: string }>;
};
const metadata = commerceValue<CatalogueMetadata>("menu", "metadata");
const catalogueBase = metadata ?? printed;
export const hasSeededCatalogue = metadata != null || databaseProducts.some(row => row.details != null);
// Once seeded, the database catalogue is authoritative. Keep the printed JSON for unconfigured and pre-migration development.
export const menuDataset: MenuDataset = {
  ...catalogueBase,
  products: hasSeededCatalogue
    ? databaseProducts.map(toMenuProduct)
    : [...printed.products.map(item => {
      const row = databaseById.get(item.id);
      return row ? toMenuProduct({ ...row, details: row.details ?? item }) : item;
    }), ...databaseProducts.filter(row => !localProducts.has(row.id)).map(toMenuProduct)],
};
export const arabicDescription = (id: string) =>
  databaseById.get(id)?.description_ar || arabicDescriptions[id];

// Admin edits from Supabase, pulled before each build. Null fields keep the printed value.
export interface MenuOverride {
  product_id: string;
  price: number | null;
  available: boolean | null;
  listed: boolean | null;
  name_en: string | null;
  name_ar: string | null;
  description_en: string | null;
  description_ar: string | null;
  featured: number | null;
  photo_url: string | null;
  updated_at: string;
}
const overrides = savedOverrides as Record<string, MenuOverride>;
export const brand = { name: menuDataset.brand, rewardTarget: 5 };
export const translate = (language: Language, text: Translation) => text[language === "ar" ? 1 : 0];

const categoryPresentation: Record<string, { arabic: string; image?: string }> = {
  "classic-coffee": { arabic: "قهوة كلاسيكية", image: "cat-espresso" },
  "signature-coffee": { arabic: "قهوة مميزة", image: "cat-signature" },
  "specialty-coffee": { arabic: "قهوة مختصة", image: "preparation/v60/serve" },
  "traditional-coffee": { arabic: "قهوة تقليدية", image: "cat-arabic-coffee" },
  matcha: { arabic: "ماتشا", image: "cat-matcha" },
  mojitos: { arabic: "موهيتو", image: "menu/mojitos" },
  "iced-tea": { arabic: "شاي مثلج", image: "menu/peach-iced-tea" },
  milkshakes: { arabic: "ميلك شيك", image: "menu/chocolate-milkshake" },
  "other-drinks": { arabic: "مشروبات أخرى", image: "menu/hot-chocolate" },
  water: { arabic: "مياه", image: "menu/mineral-water" },
  desserts: { arabic: "حلويات", image: "cat-sweets" },
  "ice-cream": { arabic: "آيس كريم", image: "menu/vanilla-saffron-ice-cream" },
};

export const categories = menuDataset.categories.map(({ id, name }) => ({
  id,
  name: [name, (metadata?.categoryPresentation ?? categoryPresentation)[id]?.arabic ?? name] as Translation,
  image: (metadata?.categoryPresentation ?? categoryPresentation)[id]?.image,
}));

// Maps semantic keys to artwork already in this project. Unmapped products use a text card.
const productImages: Record<string, string> = {
  espresso: "espresso-detail",
  americano: "menu/americano",
  "flat-white": "flat-white",
  cortado: "menu/cortado",
  "turkish-coffee": "menu/turkish-coffee",
  cappuccino: "cappuccino",
  "caffe-latte": "menu/caffe-latte",
  "filtered-coffee": "preparation/v60/serve",
  "spanish-latte": "spanish-latte",
  "spanish-cortado": "menu/spanish-cortado",
  "pistachio-latte": "menu/pistachio-latte",
  "lotus-latte": "menu/lotus-latte",
  "white-mocha": "menu/white-mocha",
  mocha: "menu/mocha",
  matcha: "matcha-latte",
  "arabic-coffee": "arabic-coffee-detail",
  "hot-chocolate": "menu/hot-chocolate",
  "boba-coffee": "menu/boba-coffee",
  "teapot": "menu/teapot",
  "mineral-water": "menu/mineral-water",
  "strawberry-mojito": "menu/strawberry-mojito",
  "blueberry-mojito": "menu/blueberry-mojito",
  "watermelon-mojito": "menu/watermelon-mojito",
  "pomegranate-mojito": "menu/pomegranate-mojito",
  "peach-iced-tea": "menu/peach-iced-tea",
  "strawberry-iced-tea": "menu/strawberry-iced-tea",
  "passion-fruit-iced-tea": "menu/passion-fruit-iced-tea",
  "chocolate-milkshake": "menu/chocolate-milkshake",
  "strawberry-milkshake": "menu/strawberry-milkshake",
  "vanilla-milkshake": "menu/vanilla-milkshake",
  "honey-cake": "menu/honey-cake",
  "cheesecake": "menu/cheesecake",
  "mini-pancake": "menu/mini-pancake",
  "crepe-ice-cream": "menu/crepe-ice-cream",
  "waffle": "menu/waffle",
  "belgian-waffle": "menu/belgian-waffle",
  "vanilla-ice-cream": "menu/vanilla-ice-cream",
  "vanilla-saffron-ice-cream": "menu/vanilla-saffron-ice-cream",
};

export const productImage = (item: MenuProduct) => item.visual.photograph ?? productImages[item.visual.assetKey];

export const products: Product[] = menuDataset.products.filter((item) => overrides[item.id]?.listed ?? item.listedOnMenu).map((item) => {
  const edit = overrides[item.id];
  return {
  id: item.id === "filtered-coffee" ? "v60" : item.id,
  category: item.category,
  name: [edit?.name_en ?? item.name, edit?.name_ar ?? item.arabicName],
  price: (edit?.price ?? item.price) ?? undefined,
  profile: [edit?.description_en ?? item.description, edit?.description_ar ?? arabicDescription(item.id) ?? item.description],
  image: edit?.photo_url ?? productImage(item),
  coffee: item.customerConfirmed?.coffee,
  flavors: item.customerConfirmed?.flavors,
  preparation: coffeePreparations[item.id],
  icedPreparation: item.id === "filtered-coffee" && item.customerConfirmed?.temperatures?.includes("iced") ? icedV60 : undefined,
  source: edit?.available == null ? item : { ...item, available: edit.available },
  };
});

// Homepage carousel order until the admin changes it. Keyed by menu id, so the V60 is "filtered-coffee".
const printedFeatured: Record<string, number> = { "spanish-latte": 1, "filtered-coffee": 2, matcha: 3, "strawberry-mojito": 4 };

export const defaultFeatured = metadata?.featured ?? printedFeatured;

// The carousel needs a photo, so drinks without one are skipped.
export const featuredProducts = products
  .map((product) => ({ product, rank: overrides[product.source.id]?.featured ?? defaultFeatured[product.source.id] ?? 0 }))
  .filter(({ product, rank }) => rank > 0 && product.image)
  .sort((a, b) => a.rank - b.rank)
  .map(({ product }) => product);

export const comparable = products.filter(({ source }) => source.kind === "drink" && source.comparisonEligible && source.available !== false);

export function findProduct(id?: string) {
  return products.find((item) => item.id === id || item.source.id === id);
}

const previousCategories: Record<string, string> = {
  "arabic-coffee": "traditional-coffee",
  signature: "signature-coffee",
  espresso: "classic-coffee",
  filter: "specialty-coffee",
  sweets: "desserts",
};

export function resolveCategory(id?: string) {
  return id && (Object.hasOwn(previousCategories, id) ? previousCategories[id] : id);
}
