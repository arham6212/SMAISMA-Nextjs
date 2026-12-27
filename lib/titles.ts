import { findProduct, type Translation } from "./catalogue";
import { coffeeOrigins } from "./coffee-beans";

export const pages: Record<string, Translation> = {
  menu: ["Menu", "القائمة"], order: ["Your Order", "طلبك"], rewards: ["Rewards", "المكافآت"], more: ["More", "المزيد"],
  compare: ["Compare Drinks", "قارن المشروبات"], finder: ["Drink Finder", "دليل المشروبات"],
  "finder/result": ["Your Drink Match", "مشروبك المناسب"], "coffee-lab": ["Coffee Lab", "مختبر القهوة"], events: ["Events & Catering", "الفعاليات والضيافة"],
  beans: ["Coffee Beans", "حبوب البن"], "beans/basket": ["Coffee Basket", "سلة القهوة"],
  ...Object.fromEntries(coffeeOrigins.map(origin => [`beans/${origin.id}`, origin.name])),
  "events/inquiry": ["Event Inquiry", "استفسار عن فعالية"], wholesale: ["Wholesale Coffee", "القهوة بالجملة"],
  "wholesale/inquiry": ["Wholesale Inquiry", "استفسار عن الجملة"], story: ["Our Story", "قصتنا"],
  branches: ["Our Branches", "فروعنا"], table: ["Order to Your Table", "اطلب إلى طاولتك"], feedback: ["Feedback", "الملاحظات"],
  privacy: ["Privacy Policy", "سياسة الخصوصية"], terms: ["Terms & Conditions", "الشروط والأحكام"],
};

const notFoundTitle: Translation = ["Page not found", "الصفحة غير موجودة"];

/** Page title for a route, without the site suffix. Undefined only for home. */
export function pageTitle([section, id, variant]: string[]): Translation | undefined {
  if (!section) return undefined;
  const product = findProduct(id);
  const variantTitle = section === "prepare" && product?.icedPreparation
    ? (variant === "iced" ? product.icedPreparation : variant === "hot" ? product.preparation : undefined)?.title
    : undefined;
  // Any other untitled path is about to 404.
  return pages[[section, id].filter(Boolean).join("/")] ?? variantTitle ?? product?.name ?? pages[section] ?? notFoundTitle;
}
