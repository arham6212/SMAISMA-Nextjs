import type { Translation } from "./menu-schema";

// Coffee Lab copy. General coffee knowledge, never claims about SMAISMA's own beans.
// Every fact is sourced in docs/coffee-lab-sources.md.

export type JourneyIcon = "cherry" | "process" | "roast" | "grind" | "brew";

export const journey: { icon: JourneyIcon; title: Translation; fact: Translation }[] = [
  {
    icon: "cherry",
    title: ["The cherry", "ثمرة البن"],
    fact: ["A coffee bean is the seed of a fruit called the coffee cherry. Most cherries hold two seeds, pressed flat side to flat side.",
      "حبة البن هي بذرة ثمرة تُسمّى كرزة البن. تحتوي معظم الثمار على بذرتين متلاصقتين من جانبهما المسطّح."],
  },
  {
    icon: "process",
    title: ["Processing", "المعالجة"],
    fact: ["Natural coffee dries inside the whole fruit and often tastes fuller and fruitier. Washed coffee loses its fruit first and often tastes cleaner and brighter.",
      "في المعالجة الطبيعية تجفّ البذور داخل الثمرة كاملة، فتأتي القهوة غالباً أغنى قواماً وأكثر طابعاً فاكهياً. أما المغسولة فتُزال ثمرتها أولاً، فتأتي غالباً أصفى وأكثر انتعاشاً."],
  },
  {
    icon: "roast",
    title: ["Roasting", "التحميص"],
    fact: ["Green beans are rock hard and smell grassy. Heat above 200 °C sets off browning reactions that create the aroma we know as coffee.",
      "الحبوب الخضراء صلبة كالحجر ورائحتها عشبية. الحرارة التي تتجاوز ٢٠٠ درجة مئوية تُطلق تفاعلات التحمير التي تصنع رائحة القهوة المعروفة."],
  },
  {
    icon: "grind",
    title: ["Grinding", "الطحن"],
    fact: ["Grinding opens up the bean so water can reach its flavour. It also lets aroma escape fast: the SCA calls ground coffee fresh for only about an hour.",
      "يفتح الطحن الحبة ليصل الماء إلى نكهتها، لكنه يُطلق رائحتها بسرعة أيضاً: ترى جمعية القهوة المختصة أن البن المطحون يبقى طازجاً نحو ساعة فقط."],
  },
  {
    icon: "brew",
    title: ["Brewing", "التحضير"],
    fact: ["Hot water dissolves the flavour out of the grounds. The SCA brewing standard keeps that water between 90 and 96 °C, just off the boil.",
      "يُذيب الماء الساخن النكهة من البن المطحون. ويحدّد معيار جمعية القهوة المختصة حرارة هذا الماء بين ٩٠ و٩٦ درجة مئوية، أي دون الغليان بقليل."],
  },
];

export interface RoastStage {
  name: Translation;
  labels: Translation;
  surface: Translation;
  notes: Translation;
}

export const roastStages: RoastStage[] = [
  {
    name: ["Light roast", "تحميص خفيف"],
    labels: ["Often sold as blonde or cinnamon roast", "يُباع غالباً باسم التحميص الأشقر أو القرفي"],
    surface: ["Light brown and matte, no oil", "بنّي فاتح وسطح مطفأ بلا زيت"],
    notes: ["Bright fruit, florals, tea-like", "فاكهة منعشة، زهور، طابع يشبه الشاي"],
  },
  {
    name: ["Medium roast", "تحميص متوسط"],
    labels: ["Often sold as city or American roast", "يُباع غالباً باسم تحميص سيتي أو الأمريكي"],
    surface: ["Medium brown, dry surface", "بنّي متوسط وسطح جاف"],
    notes: ["Caramel, nuts, milk chocolate", "كراميل، مكسرات، شوكولاتة بالحليب"],
  },
  {
    name: ["Dark roast", "تحميص داكن"],
    labels: ["Often sold as French or Italian roast", "يُباع غالباً باسم التحميص الفرنسي أو الإيطالي"],
    surface: ["Shiny, almost black, oily", "لامع يكاد يكون أسود ودهني"],
    notes: ["Bittersweet cocoa, smoky, toasty", "كاكاو مُرّ حلو، مدخّن، محمّص"],
  },
];

export type GrindId = "turkish" | "espresso" | "v60" | "press";

export const grinds: { id: GrindId; method: Translation; size: Translation; contact: Translation; particle: number; product?: string }[] = [
  {
    id: "turkish", method: ["Turkish coffee", "القهوة التركية"], particle: 2.2, product: "turkish-coffee",
    size: ["Powder fine, like flour", "ناعم كالبودرة، مثل الدقيق"],
    contact: ["Simmered with the grounds and served unfiltered", "يُحضَّر على نار هادئة مع البن ويُقدَّم دون تصفية"],
  },
  {
    id: "espresso", method: ["Espresso", "إسبريسو"], particle: 3.4, product: "espresso",
    size: ["Fine, like powdered sugar", "ناعم، مثل السكر البودرة"],
    contact: ["About 25 to 30 seconds, pushed through under pressure", "نحو ٢٥ إلى ٣٠ ثانية، يُدفع فيها الماء تحت الضغط"],
  },
  {
    id: "v60", method: ["V60 pour-over", "في ٦٠ بالتقطير اليدوي"], particle: 5.2, product: "v60",
    size: ["Medium fine, like table salt", "متوسط النعومة، مثل ملح الطعام"],
    contact: ["About 2½ to 3½ minutes of pouring and draining", "نحو دقيقتين ونصف إلى ثلاث دقائق ونصف من السكب والتصفية"],
  },
  {
    id: "press", method: ["French press", "المكبس الفرنسي"], particle: 7.6,
    size: ["Coarse, like sea salt", "خشن، مثل ملح البحر"],
    contact: ["About 4 minutes of steeping", "نحو ٤ دقائق من النقع"],
  },
];

export const quiz: { claim: Translation; fact: boolean; why: Translation }[] = [
  {
    claim: ["Coffee beans are the seeds of a fruit.", "حبوب البن هي بذور ثمرة."],
    fact: true,
    why: ["They grow inside the coffee cherry, usually two to a fruit.", "تنمو داخل كرزة البن، وغالباً بذرتان في كل ثمرة."],
  },
  {
    claim: ["Darker roasts have much more caffeine.", "التحميص الداكن يحتوي على كافيين أكثر بكثير."],
    fact: false,
    why: ["A bold taste is not caffeine. Light roasts actually have slightly more, says the US National Coffee Association.",
      "المذاق القوي لا يعني كافيين أكثر. بل إن التحميص الخفيف يحتوي على كمية أعلى قليلاً، بحسب الجمعية الوطنية الأمريكية للقهوة."],
  },
  {
    claim: ["One espresso shot has more caffeine than a cup of filter coffee.", "جرعة إسبريسو واحدة فيها كافيين أكثر من كوب قهوة مفلترة."],
    fact: false,
    why: ["Espresso is stronger per sip, but the cup is bigger. Mayo Clinic lists about 63 mg in a 30 mL shot and about 96 mg in a 237 mL cup.",
      "الإسبريسو أقوى في كل رشفة، لكن الكوب أكبر. تذكر مايو كلينك نحو ٦٣ ملغ في جرعة ٣٠ مل، ونحو ٩٦ ملغ في كوب ٢٣٧ مل."],
  },
  {
    claim: ["Coffee should be brewed with water at a rolling boil.", "يجب تحضير القهوة بماء في ذروة الغليان."],
    fact: false,
    why: ["The SCA brewing standard asks for 90 to 96 °C, just off the boil.", "يطلب معيار جمعية القهوة المختصة حرارة بين ٩٠ و٩٦ درجة مئوية، أي دون الغليان بقليل."],
  },
  {
    claim: ["Robusta beans carry about twice the caffeine of Arabica.", "حبوب الروبوستا تحمل نحو ضعف كافيين الأرابيكا."],
    fact: true,
    why: ["Green Arabica holds roughly 0.9 to 1.3% caffeine by dry weight, Robusta roughly 1.5 to 2.5%.",
      "تحتوي الأرابيكا الخضراء على نحو ٠٫٩ إلى ١٫٣٪ كافيين من وزنها الجاف، والروبوستا على نحو ١٫٥ إلى ٢٫٥٪."],
  },
];
