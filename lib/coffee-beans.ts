import type { Translation } from "./catalogue";
import { commerceValue } from "./commerce";

export type CoffeeTaste = "floral" | "balanced" | "rich";
export type BrewMethod = "filter" | "espresso" | "milk";

// Actual retail lots can be added here only after the owner verifies the bag and its price.
export interface CoffeeLot {
  name: Translation;
  region?: Translation;
  producer?: Translation;
  variety?: string;
  elevation?: string;
  process?: Translation;
  harvest?: string;
  roast?: Translation;
  roastDate?: string;
  notes?: Translation[];
  bags: { grams: number; price: number | null }[];
  available: boolean;
  image?: string;
}

export interface CoffeeOrigin {
  id: string;
  name: Translation;
  region: Translation;
  headline: Translation;
  introduction: Translation;
  taste: CoffeeTaste;
  notes: Translation[];
  acidity: Translation;
  body: Translation;
  processing: Translation;
  roast: Translation;
  brew: BrewMethod[];
  regions: { name: Translation; character: Translation }[];
  brewing: Translation;
  image: string;
  sources: { title: string; url: string }[];
  lot?: CoffeeLot;
}

const originGuide = { title: "Coffee origin flavour guide · Breville", url: "https://www.breville.com/au/en/coffee-journey/inspiration/origins/beans-taste.html" };

// These are educational origin profiles, not a claim that SMAISMA currently stocks them.
export const baseCoffeeOrigins: CoffeeOrigin[] = [
  {
    id: "ethiopia", name: ["Ethiopia", "إثيوبيا"], region: ["East Africa", "شرق أفريقيا"],
    headline: ["Fragrant, floral & bright", "عطرية وزهرية ومشرقة"],
    introduction: ["Arabica's ancestral home. Ethiopia's diverse coffee genetics and processing traditions yield an unusually wide range of aromas, from delicate floral cups to ripe berry-like flavours.", "الموطن الأصلي للأرابيكا. يمنح تنوّع أصناف البن وطرق معالجته في إثيوبيا نطاقاً واسعاً من الروائح، من النكهات الزهرية الرقيقة إلى إيحاءات التوت الناضج."],
    taste: "floral", notes: [["Jasmine", "ياسمين"], ["Citrus", "حمضيات"], ["Berries", "توت"]],
    acidity: ["Often bright", "غالباً مشرقة"], body: ["Light to medium", "خفيف إلى متوسط"],
    processing: ["Washed and natural are common. Washed coffees can emphasise clarity; natural lots can be fruitier.", "المعالجة المغسولة والطبيعية شائعتان. قد تبرز المغسولة النقاء، بينما قد تكون الطبيعية أكثر فاكهية."],
    roast: ["Try a light or medium roast to preserve delicate aromas.", "جرّب التحميص الخفيف أو المتوسط للحفاظ على الروائح الرقيقة."],
    brew: ["filter", "espresso"],
    regions: [{ name: ["Yirgacheffe", "يرغاتشيف"], character: ["Often tea-like and perfumed.", "غالباً بطابع شبيه بالشاي وعطري."] }, { name: ["Sidama", "سيداما"], character: ["May offer juicy berry and floral character.", "قد تحمل طابع التوت العصيري والزهور."] }],
    brewing: ["Start with a pour-over to explore the aromatics. Try a 1:16 coffee-to-water ratio and adjust the grind to taste.", "ابدأ بالقهوة المقطّرة لاستكشاف الروائح. جرّب نسبة بن إلى ماء ١:١٦ واضبط الطحن حسب الذوق."],
    image: "preparation/v60/serve", sources: [{ title: "World Coffee Research · Ethiopia", url: "https://worldcoffeeresearch.org/countries/ethiopia" }, originGuide],
  },
  {
    id: "colombia", name: ["Colombia", "كولومبيا"], region: ["South America", "أمريكا الجنوبية"],
    headline: ["Sweet, rounded & versatile", "حلوة ومتوازنة ومتعددة الاستخدامات"],
    introduction: ["Colombia's mountain growing areas deliver diverse cup styles. A washed Colombian coffee can make an approachable everyday brew with fruit, caramel-like sweetness and a creamy texture.", "تنتج المناطق الجبلية في كولومبيا أنماطاً متنوعة، وقد تقدم القهوة المغسولة كوباً يومياً متوازناً بطابع فاكهي وحلاوة تشبه الكراميل وقوام كريمي."],
    taste: "balanced", notes: [["Caramel", "كراميل"], ["Red fruit", "فاكهة حمراء"], ["Citrus", "حمضيات"]],
    acidity: ["Often medium to bright", "غالباً متوسطة إلى مشرقة"], body: ["Medium, often creamy", "متوسط وغالباً كريمي"],
    processing: ["Washed processing is widespread, although other methods also exist.", "المعالجة المغسولة واسعة الانتشار، وتوجد طرق أخرى أيضاً."],
    roast: ["A light-medium to medium roast is a versatile starting preference.", "التحميص الخفيف المتوسط إلى المتوسط خيار مبدئي متعدد الاستخدامات."],
    brew: ["filter", "espresso", "milk"],
    regions: [{ name: ["Huila", "هويلا"], character: ["Fruit and caramel nuances with lively citrus acidity.", "إيحاءات فاكهية وكراميل مع حموضة حمضيات حيوية."] }, { name: ["Nariño", "نارينيو"], character: ["Sweet fruit and floral possibilities.", "إيحاءات محتملة من الفاكهة الحلوة والزهور."] }],
    brewing: ["Try filter brewing for clarity, or a medium roast as a balanced espresso that works with or without milk.", "جرّب التقطير لنقاء النكهات، أو التحميص المتوسط لإسبريسو متوازن مع الحليب أو بدونه."],
    image: "flat-white", sources: [{ title: "Café de Colombia · Growing regions", url: "https://cafedecolombia.com/en/coffee-growing-regions/" }, originGuide],
  },
  {
    id: "brazil", name: ["Brazil", "البرازيل"], region: ["South America", "أمريكا الجنوبية"],
    headline: ["Chocolatey, nutty & smooth", "شوكولاتية ومكسرات وناعمة"],
    introduction: ["Brazil grows coffee across many landscapes and climates. Familiar chocolate and nut-like profiles can provide a rounded espresso base, while some lots offer more surprising fruit notes.", "تزرع البرازيل البن في تضاريس ومناخات مختلفة. يمكن أن تشكّل نكهات الشوكولاتة والمكسرات قاعدة إسبريسو متوازنة، بينما تحمل بعض المحاصيل إيحاءات فاكهية مميزة."],
    taste: "rich", notes: [["Cocoa", "كاكاو"], ["Nuts", "مكسرات"], ["Malt", "مالت"]],
    acidity: ["Often softer", "غالباً ألطف"], body: ["Medium to full", "متوسط إلى ممتلئ"],
    processing: ["Dry (natural) and pulped-natural processing are widely used.", "تُستخدم المعالجة الجافة (الطبيعية) والطبيعية منزوعة القشرة على نطاق واسع."],
    roast: ["Try a medium roast for a round espresso or milk-based drink.", "جرّب التحميص المتوسط لإسبريسو متوازن أو مشروب بالحليب."],
    brew: ["espresso", "milk"],
    regions: [{ name: ["Minas Gerais", "ميناس جيرايس"], character: ["Known for approachable chocolate and nut-like profiles.", "تشتهر بطابع مألوف من الشوكولاتة والمكسرات."] }, { name: ["Sul de Minas", "سول دي ميناس"], character: ["Can show brighter fruit and citrus.", "قد تُظهر فاكهة وحمضيات أكثر إشراقاً."] }],
    brewing: ["A useful starting point for espresso is 18 g of coffee to about 36 g of beverage. Adjust the extraction to the actual roast and taste.", "نقطة بداية للإسبريسو هي ١٨ غ من البن مقابل نحو ٣٦ غ من المشروب. اضبط الاستخلاص حسب التحميص والمذاق الفعلي."],
    image: "espresso-detail", sources: [originGuide],
  },
];

export const coffeeOriginGuides = baseCoffeeOrigins.map(origin => commerceValue<CoffeeOrigin>("coffee-origin", origin.id) ?? origin);
export const coffeeOrigins = coffeeOriginGuides.map(origin => ({ ...origin, lot: commerceValue<CoffeeLot>("coffee", origin.id) ?? origin.lot }));

export const tasteLabels: Record<CoffeeTaste, Translation> = {
  floral: ["Floral & fruity", "زهري وفاكهي"], balanced: ["Sweet & balanced", "حلو ومتوازن"], rich: ["Rich & roasted", "غني ومحمّص"],
};
export const brewLabels: Record<BrewMethod, Translation> = {
  filter: ["Filter / V60", "تقطير / V60"], espresso: ["Espresso", "إسبريسو"], milk: ["Milk drinks", "مشروبات بالحليب"],
};
export const findCoffeeOrigin = (id?: string) => coffeeOrigins.find(origin => origin.id === id);
