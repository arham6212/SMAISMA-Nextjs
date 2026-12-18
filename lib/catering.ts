import type { Translation } from "./catalogue";
import { commerceValue } from "./commerce";

// Menu examples and formats are proposals, not confirmed package inclusions.
export interface CateringPlan {
  id: string;
  name: Translation;
  description: Translation;
  suitableFor: Translation;
  menu: string[];
  image: string;
  available?: boolean;
  priceFrom?: number;
  guests?: Translation;
  duration?: Translation;
  inclusions?: Translation;
}

export const baseCateringPlans: CateringPlan[] = [
  {
    id: "coffee-bar",
    name: ["Coffee bar", "بار القهوة"],
    description: ["An espresso-led café experience, from classic coffees to Smaisma signatures.", "تجربة مقهى بالإسبريسو، من القهوة الكلاسيكية إلى مشروبات سميسمة المميزة."],
    suitableFor: ["Corporate events, celebrations, receptions", "فعاليات الشركات والاحتفالات والاستقبالات"],
    menu: ["espresso", "spanish-latte", "cappuccino"],
    image: "spanish-latte",
  },
  {
    id: "specialty-brew",
    name: ["Specialty brew", "القهوة المقطّرة"],
    description: ["A slower experience centred on the craft and flavour of V60. Discuss hot or iced brewing and bean preferences.", "تجربة هادئة تتمحور حول فن قهوة V60 ونكهاتها. ناقش خيارات التحضير الساخن أو البارد وتفضيلات حبوب القهوة."],
    suitableFor: ["Private gatherings, tastings, coffee enthusiasts", "اللقاءات الخاصة والتذوق ومحبي القهوة"],
    menu: ["v60"],
    image: "preparation/v60/serve",
  },
  {
    id: "coffee-and-sweets",
    name: ["Coffee & sweets", "قهوة وحلويات"],
    description: ["Specialty drinks alongside sweet pairings, curated for your guests.", "مشروبات مختصة مع تشكيلة حلويات تناسب ضيوفك."],
    suitableFor: ["Weddings, family occasions, receptions", "حفلات الزفاف والمناسبات العائلية والاستقبالات"],
    menu: ["spanish-latte", "honey-cake", "belgian-waffle"],
    image: "menu/honey-cake",
  },
];

export const cateringPlans = baseCateringPlans.map(plan => ({ ...plan, ...commerceValue<Partial<Omit<CateringPlan, "id">>>("catering", plan.id), id: plan.id }));

export const cateringChoices = [
  ...cateringPlans.filter(plan => plan.available !== false).map(({ id, name }) => ({ id, name })),
  { id: "custom", name: ["Help me choose", "ساعدني في الاختيار"] as Translation },
];

export const eventTypes: { id: string; name: Translation }[] = [
  { id: "corporate", name: ["Corporate", "فعالية شركة"] },
  { id: "wedding", name: ["Wedding", "زفاف"] },
  { id: "private", name: ["Private gathering", "لقاء خاص"] },
  { id: "exhibition", name: ["Exhibition", "معرض"] },
  { id: "other", name: ["Other", "أخرى"] },
];

export const cateringExtras: { id: string; name: Translation }[] = [
  { id: "non-coffee", name: ["Non-coffee drinks", "مشروبات بدون قهوة"] },
  { id: "desserts", name: ["Dessert selection", "تشكيلة حلويات"] },
  { id: "custom-menu", name: ["Custom drink menu", "قائمة مشروبات مخصصة"] },
  { id: "setup", name: ["Custom serving setup", "تجهيز ضيافة مخصص"] },
];
