import type { Translation } from "./menu-schema";

export type ProductPreparation = {
  title?: Translation;
  glassWordmark?: boolean;
  referenceTemperature?: "hot" | "iced";
  showReferenceFill?: boolean;
  stages: [PreparationStage, PreparationStage, ...PreparationStage[]];
};

type PreparationStage = {
  name: Translation;
  image: string;
  note?: Translation;
  scrollWeight?: number;
  reveal?: "rise" | "sink";
  pour?: "milk" | "espresso";
  kettle?: "bloom" | "spiral";
  drain?: boolean;
  lift?: boolean;
  stir?: boolean;
  referenceIngredients?: string[];
  framing?: { x: number; y: number; scale: number };
};

export const hotV60 = {
  title: ["Hot V60", "في ٦٠ ساخنة"],
  glassWordmark: true,
  referenceTemperature: "hot",
  stages: [
    {
      name: ["Prepare the filter", "جهّز الفلتر"],
      image: "preparation/v60/grounds",
      referenceIngredients: ["ground coffee"],
      note: ["Rinse the paper, discard the rinse water, then level the grounds made from SMAISMA-sourced beans.", "اشطف الفلتر وتخلّص من ماء الشطف، ثم سوِّ سطح البن المطحون من حبوب سميسمة."],
    },
    {
      name: ["Bloom", "التزهير"],
      image: "preparation/v60/bloom",
      note: ["Wet all the grounds. The small bubbles are gas escaping from the coffee.", "بلّل البن بالتساوي. تتكوّن الفقاعات الصغيرة مع خروج الغاز من البن."],
      scrollWeight: 1.2,
      kettle: "bloom",
    },
    {
      name: ["Spiral pour", "السكب الدائري"],
      image: "preparation/v60/pour",
      referenceIngredients: ["water"],
      note: ["Pour in slow circles over the coffee bed, keeping the stream away from the paper.", "اسكب الماء ببطء في دوائر فوق البن، وأبقِ تدفّق الماء بعيدًا عن الورق."],
      scrollWeight: 1.75,
      kettle: "spiral",
    },
    {
      name: ["Drawdown", "التصفية"],
      image: "preparation/v60/drain",
      note: ["Watch the water fall in the cone as brewed coffee collects in the server.", "لاحظ انخفاض الماء في القمع بينما تتجمّع القهوة في الإبريق."],
      scrollWeight: 1.35,
      drain: true,
    },
    {
      name: ["Serve", "التقديم"],
      image: "preparation/v60/serve",
      note: ["When the dripping slows, lift the dripper and serve the coffee.", "عندما يبطؤ التقطير، ارفع القمع وقدّم القهوة."],
      scrollWeight: 0.85,
      lift: true,
    },
  ],
} satisfies ProductPreparation;

const [v60Grounds, v60Bloom, v60Pour, v60Drain, v60Serve] = hotV60.stages;
export const icedV60: ProductPreparation = {
  title: ["Iced V60", "في ٦٠ مثلجة"],
  glassWordmark: true,
  referenceTemperature: "iced",
  stages: [
    {
      ...v60Grounds,
      name: ["Ice in the server", "الثلج في الإبريق"],
      image: "preparation/v60/iced-grounds",
      referenceIngredients: ["ground coffee", "ice"],
      note: ["Rinse the filter, discard the rinse water, then put ice in the server below the SMAISMA coffee grounds.", "اشطف الفلتر وتخلّص من ماء الشطف، ثم ضع الثلج في الإبريق أسفل بن سميسمة."],
    },
    { ...v60Bloom, image: "preparation/v60/iced-bloom" },
    {
      ...v60Pour,
      image: "preparation/v60/iced-pour",
      note: ["Pour hot water in slow circles. The coffee cools as it drips onto the ice below.", "اسكب الماء الساخن بدوائر بطيئة. تبرد القهوة حين تتقطّر فوق الثلج في الإبريق."],
    },
    {
      ...v60Drain,
      image: "preparation/v60/iced-drain",
      note: ["Let the last drops drain. As the ice melts, it chills and dilutes the brew.", "دع القطرات الأخيرة تتصفّى. يبرّد الثلج القهوة ويخفّف تركيزها أثناء ذوبانه."],
    },
    {
      ...v60Serve,
      name: ["Serve cold", "قدّمها باردة"],
      image: "preparation/v60/iced-serve",
      note: ["Lift the dripper, swirl the server gently, and serve the coffee cold.", "ارفع القمع، وحرّك الإبريق برفق، ثم قدّم القهوة باردة."],
    },
  ],
};

export const spanishLatte = {
  glassWordmark: true,
  showReferenceFill: true,
  stages: [
    {
      name: ["Ice", "الثلج"],
      image: "preparation/spanish-latte/soft-ice",
      note: ["Large cubes melt slowly and keep the drink from watering down too quickly.", "تذوب المكعبات الكبيرة ببطء، فلا يصبح المشروب مخففًا بسرعة."],
    },
    {
      name: ["Sweet milk", "الحليب المحلّى"],
      image: "preparation/spanish-latte/soft-milk",
      referenceIngredients: ["sweetened condensed milk", "milk"],
      note: ["Stir sweetened condensed milk into cold milk for a creamy base.", "اخلط الحليب المكثف المحلّى مع الحليب البارد لتحضير قاعدة كريمية."],
      scrollWeight: 1.05,
      reveal: "rise",
      pour: "milk",
    },
    {
      name: ["Espresso", "الإسبريسو"],
      image: "preparation/spanish-latte/soft-espresso",
      referenceIngredients: ["espresso"],
      note: ["Pour espresso from SMAISMA-sourced beans slowly over ice to see it ribbon through the milk.", "اسكب إسبريسو سميسمة ببطء فوق الثلج لترى تموّجاته في الحليب."],
      scrollWeight: 1.3,
      reveal: "rise",
      pour: "espresso",
    },
    {
      name: ["Stir and serve", "حرّك وقدّم"],
      image: "preparation/spanish-latte/soft-latte",
      note: ["Stir gently with a long bar spoon to blend the espresso and sweet milk.", "حرّك برفق بملعقة طويلة لمزج الإسبريسو مع الحليب المحلّى."],
      scrollWeight: 1.2,
      stir: true,
    },
  ],
} satisfies ProductPreparation;
