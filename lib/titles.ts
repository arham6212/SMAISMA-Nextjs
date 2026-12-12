import { findProduct, type Translation } from "./catalogue";

export const pages: Record<string, Translation> = {
  menu: ["Menu", "القائمة"], rewards: ["Rewards", "المكافآت"], more: ["More", "المزيد"],
  compare: ["Compare Drinks", "قارن المشروبات"], finder: ["Drink Finder", "دليل المشروبات"],
  "finder/result": ["Your Drink Match", "مشروبك المناسب"], "coffee-lab": ["Coffee Lab", "مختبر القهوة"], events: ["Events & Catering", "الفعاليات والضيافة"],
  "events/inquiry": ["Event Inquiry", "استفسار عن فعالية"], wholesale: ["Wholesale Coffee", "القهوة بالجملة"],
  "wholesale/inquiry": ["Wholesale Inquiry", "استفسار عن الجملة"], story: ["Our Story", "قصتنا"],
  branches: ["Our Branches", "فروعنا"], feedback: ["Feedback", "الملاحظات"],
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
