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
  craft?: Translation;
  image: string;
  actionImage?: string;
  actionFrames?: string[];
  note?: Translation;
  scrollWeight?: number;
  reveal?: "rise" | "sink";
  ice?: boolean;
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
      craft: ["Paper rinse", "شطف الفلتر"],
      image: "preparation/v60/grounds",
      referenceIngredients: ["ground coffee"],
      note: ["Rinse the paper to remove papery notes, then level fresh SMAISMA grounds.", "اشطف الفلتر لإزالة طعم الورق، ثم سوِّ سطح البن الطازج من سميسمة."],
    },
    {
      name: ["Bloom", "التزهير"],
      craft: ["Degassing CO₂", "تحرير الغازات"],
      image: "preparation/v60/bloom",
      note: ["Wet all grounds evenly—tiny bubbles release trapped CO₂ for sweeter extraction.", "بلّل البن بالتساوي؛ تخرج الفقاعات الصغيرة الغاز المحبوس لاستخلاص أحلى."],
      scrollWeight: 1.2,
      kettle: "bloom",
    },
    {
      name: ["Spiral pour", "السكب الدائري"],
      craft: ["Even extraction", "استخلاص متوازن"],
      image: "preparation/v60/pour",
      referenceIngredients: ["water"],
      note: ["Pour in slow concentric circles away from the paper wall to keep flow steady.", "اسكب الماء بدوائر بطيئة بعيداً عن جدار الورق للحفاظ على ثبات التدفق."],
      scrollWeight: 1.75,
      kettle: "spiral",
    },
    {
      name: ["Drawdown", "التصفية"],
      craft: ["Gravity filter", "ترشيح هادئ"],
      image: "preparation/v60/drain",
      note: ["Let gravity draw the brew cleanly through the bed into the glass server.", "اترك الجاذبية ترشّح القهوة بنقاء عبر طبقة البن إلى الإبريق الزجاجي."],
      scrollWeight: 1.35,
      drain: true,
    },
    {
      name: ["Serve", "التقديم"],
      craft: ["Aromatic clarity", "نقاء العطرية"],
      image: "preparation/v60/serve",
      note: ["Lift the dripper once dripping slows and serve while aromatics peak.", "ارفع القمع عند تباطؤ التقطير وقدّم القهوة في ذروة عطريتها."],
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
  title: ["Barista Guide", "دليل الباريستا"],
  glassWordmark: true,
  showReferenceFill: true,
  stages: [
    {
      name: ["Chilled tumbler", "تجهيز الكوب"],
      craft: ["Heavy rocks glass", "كوب زجاجي مبرد"],
      image: "preparation/coffees/tumbler-empty",
      note: ["Begin with a chilled heavy-base rocks glass to keep ice crisp from first pour.", "نبدأ بكوب زجاجي ثقيل القاعدة ومبرّد للحفاظ على برودة المشروب."],
    },
    {
      name: ["Ice", "الثلج"],
      craft: ["Slow dilution", "ذوبان بطيء"],
      actionFrames: [
        "preparation/spanish-latte/frame-ice-01",
        "preparation/spanish-latte/frame-ice-02",
        "preparation/spanish-latte/frame-ice-03",
        "preparation/spanish-latte/frame-ice-04",
        "preparation/spanish-latte/frame-ice-05",
        "preparation/spanish-latte/frame-ice-06",
        "preparation/spanish-latte/frame-ice-07",
        "preparation/spanish-latte/frame-ice-08",
      ],
      image: "preparation/spanish-latte/soft-ice",
      note: ["Dense, large cubes chill fast while keeping dilution slow.", "المكعبات الكبيرة تبرّد المشروب بسرعة مع إبطاء الذوبان."],
      ice: true,
      scrollWeight: 1.25,
    },
    {
      name: ["Sweet milk", "الحليب المحلّى"],
      craft: ["Density layering", "تدرّج الكثافة"],
      actionImage: "preparation/spanish-latte/frame-milk-pour",
      image: "preparation/spanish-latte/frame-milk-filled",
      referenceIngredients: ["sweetened condensed milk", "milk"],
      note: ["Rich condensed milk anchors the base beneath cold milk.", "يستقر الحليب المكثف في القاع أسفل الحليب البارد لقوام متوازن."],
      scrollWeight: 1.15,
      reveal: "rise",
      pour: "milk",
    },
    {
      name: ["Espresso", "الإسبريسو"],
      craft: ["Crema marbling", "تموّج الكريما"],
      actionImage: "preparation/spanish-latte/frame-espresso-pour",
      image: "preparation/spanish-latte/frame-espresso-layered",
      referenceIngredients: ["espresso"],
      note: ["Pouring slowly over ice preserves crema and layers the roast.", "السكب البطيء فوق الثلج يحافظ على الكريما ويُظهر طبقات الإسبريسو."],
      scrollWeight: 1.25,
      reveal: "sink",
      pour: "espresso",
    },
    {
      name: ["Stir and serve", "حرّك وقدّم"],
      craft: ["Gentle fold", "مزج متناغم"],
      actionImage: "preparation/spanish-latte/frame-stirring",
      image: "preparation/spanish-latte/frame-finished-latte",
      note: ["One gentle stir folds sweetness and roast into caramel ribbons.", "تحريك هادئ واحد يمزج الحلاوة مع الإسبريسو في تموّجات كراميل متناغمة."],
      scrollWeight: 1.35,
      stir: true,
    },
  ],
} satisfies ProductPreparation;

const mugEmptyStage: PreparationStage = {
  name: ["Warmed glass mug", "كوب زجاجي دافئ"],
  craft: ["Thermal stability", "ثبات حراري"],
  image: "preparation/coffees/mug-empty",
  note: ["Start with a pre-warmed clear café mug so aromas and temperature stay steady.", "نبدأ بكوب زجاجي دافئ للحفاظ على ثبات الحرارة والعطرية من أول قطرة."],
};

const tumblerEmptyStage: PreparationStage = spanishLatte.stages[0];
const tumblerIceStage: PreparationStage = spanishLatte.stages[1];

const gibraltarEmptyStage: PreparationStage = {
  name: ["Warmed Gibraltar glass", "كوب جبل طارق دافئ"],
  craft: ["Faceted vessel", "زجاج مضلّع"],
  image: "preparation/coffees/gibraltar-empty",
  note: ["Warm heavy faceted glass holds a compact 1:1 espresso balance at ideal sipping heat.", "كوب مضلّع دافئ يحافظ على توازن الإسبريسو والحليب بدرجة مثالية."],
};

export const coffeePreparations: Record<string, ProductPreparation> = {
  "spanish-latte": spanishLatte,
  "filtered-coffee": hotV60,
  espresso: {
    title: ["Barista Guide", "دليل الباريستا"],
    glassWordmark: true,
    showReferenceFill: true,
    stages: [
      mugEmptyStage,
      {
        name: ["9-bar extraction", "استخلاص ٩ بار"],
        craft: ["Dense golden crema", "كريما ذهبية كثيفة"],
        image: "preparation/coffees/glass-mug-espresso",
        referenceIngredients: ["espresso"],
        pour: "espresso",
        scrollWeight: 1.1,
        note: ["High pressure emulsifies coffee oils into a velvety hazelnut crema—sip while aromatics peak.", "الضغط العالي يستخلص الزيوت العطرية في كريما ذهبية كثيفة تُرتشف في ذروتها."],
      },
    ],
  },
  americano: {
    title: ["Barista Guide", "دليل الباريستا"],
    glassWordmark: true,
    showReferenceFill: true,
    stages: [
      mugEmptyStage,
      {
        name: ["Steaming hot water", "ماء ساخن نقي"],
        craft: ["85% base", "٨٥٪ ماء"],
        image: "preparation/coffees/mug-water",
        referenceIngredients: ["water"],
        reveal: "rise",
        scrollWeight: 1.05,
        note: ["Fill the warmed mug with steaming hot water before pulling the double shot.", "يُسكب الماء الساخن أولاً في الكوب الزجاجي قبل استخلاص الإسبريسو."],
      },
      {
        name: ["Double espresso & serve", "إضافة الإسبريسو وتقديم"],
        craft: ["Clean clarity", "صفاء النكهة"],
        image: "preparation/coffees/mug-americano",
        referenceIngredients: ["espresso"],
        reveal: "sink",
        pour: "espresso",
        scrollWeight: 1.15,
        note: ["Adding fresh espresso over hot water preserves crema warmth with filter-like clarity.", "إضافة الإسبريسو فوق الماء الساخن تحافظ على الكريما مع صفاء النكهة."],
      },
    ],
  },
  "flat-white": {
    title: ["Barista Guide", "دليل الباريستا"],
    glassWordmark: true,
    showReferenceFill: true,
    stages: [
      mugEmptyStage,
      {
        name: ["Double espresso", "إسبريسو مزدوج"],
        craft: ["Concentrated shot", "استخلاص مركّز"],
        image: "preparation/coffees/glass-mug-espresso",
        referenceIngredients: ["espresso"],
        pour: "espresso",
        note: ["Start with a concentrated double shot crowned in dense hazelnut crema.", "نبدأ بشوت إسبريسو مزدوج مركّز مغطى بكريما ذهبية."],
      },
      {
        name: ["Silky microfoam finish", "رغوة حليب مخملية"],
        craft: ["Thin 4mm meniscus", "طبقة رقيقة ناعمة"],
        image: "preparation/coffees/mug-flat-white",
        referenceIngredients: ["milk", "milk foam"],
        reveal: "rise",
        pour: "milk",
        stir: true,
        scrollWeight: 1.15,
        note: ["Steamed milk folded with ultra-thin microfoam keeps the roast bold and velvety.", "حليب مبخّر برغوة دقيقة جداً يحافظ على وضوح الإسبريسو وقوامه المخملي."],
      },
    ],
  },
  cappuccino: {
    title: ["Barista Guide", "دليل الباريستا"],
    glassWordmark: true,
    showReferenceFill: true,
    stages: [
      mugEmptyStage,
      {
        name: ["Espresso base", "قاعدة الإسبريسو"],
        craft: ["25% roast", "٢٥٪ إسبريسو"],
        image: "preparation/coffees/glass-mug-espresso",
        referenceIngredients: ["espresso"],
        pour: "espresso",
        note: ["Fresh espresso forms the aromatic foundation at the base of the mug.", "يشكّل الإسبريسو الطازج القاعدة العطرية في قاع الكوب."],
      },
      {
        name: ["Three-layer balance", "توازن ثلاثي"],
        craft: ["30% dense foam", "٣٠٪ رغوة كثيفة"],
        image: "preparation/coffees/glass-mug-cappuccino",
        referenceIngredients: ["milk", "milk foam"],
        reveal: "rise",
        pour: "milk",
        scrollWeight: 1.2,
        note: ["Steamed milk and a tall cloud-like ivory foam crown create the classic three-band structure.", "حليب مبخّر تعلوه قبة رغوة كثيفة يصنع التوازن الكلاسيكي من ثلاث طبقات."],
      },
    ],
  },
  "caffe-latte": {
    title: ["Barista Guide", "دليل الباريستا"],
    glassWordmark: true,
    showReferenceFill: true,
    stages: [
      mugEmptyStage,
      {
        name: ["Espresso shot", "إسبريسو طازج"],
        craft: ["15% roast", "١٥٪ إسبريسو"],
        image: "preparation/coffees/glass-mug-espresso",
        referenceIngredients: ["espresso"],
        pour: "espresso",
        note: ["Single-origin or house espresso sets a mellow roasted heart.", "شوت إسبريسو يضع قلب النكهة المحمّصة الدافئة."],
      },
      {
        name: ["Generous steamed milk", "حليب مبخّر وافر"],
        craft: ["Creamy sweetness", "قوام كريمي"],
        image: "preparation/coffees/mug-latte",
        referenceIngredients: ["milk", "milk foam"],
        reveal: "rise",
        pour: "milk",
        stir: true,
        scrollWeight: 1.15,
        note: ["Generous silky steamed milk and a soft 8mm microfoam cap bring out natural sweetness.", "كمية وافرة من الحليب المبخّر مع طبقة رغوة ناعمة تبرز الحلاوة الطبيعية."],
      },
    ],
  },
  cortado: {
    title: ["Barista Guide", "دليل الباريستا"],
    glassWordmark: true,
    showReferenceFill: true,
    stages: [
      gibraltarEmptyStage,
      {
        name: ["Equal espresso & warm milk", "توازن ١:١ مع الحليب"],
        craft: ["50:50 harmony", "نصف بنصف"],
        image: "preparation/coffees/cortado-glass",
        referenceIngredients: ["espresso", "milk"],
        reveal: "rise",
        pour: "milk",
        scrollWeight: 1.15,
        note: ["Equal parts double espresso and silky warm milk cut acidity without masking roast body.", "أجزاء متساوية من الإسبريسو والحليب الدافئ توازن الحموضة وتبرز قوام القهوة."],
      },
    ],
  },
  "spanish-cortado": {
    title: ["Barista Guide", "دليل الباريستا"],
    glassWordmark: true,
    showReferenceFill: true,
    stages: [
      gibraltarEmptyStage,
      {
        name: ["Condensed milk, espresso & warm milk", "حليب مكثف وإسبريسو وحليب"],
        craft: ["Compact caramelized blend", "مزيج كراميل مركّز"],
        image: "preparation/coffees/cortado-glass",
        referenceIngredients: ["sweetened condensed milk", "espresso", "milk"],
        reveal: "rise",
        pour: "milk",
        scrollWeight: 1.15,
        note: ["Sweetened condensed milk meets short double espresso and warm milk in a rich 1:1 finish.", "يمتزج الحليب المكثف مع الإسبريسو والحليب الدافئ في كوب غني ومركّز."],
      },
    ],
  },
  "pistachio-latte": {
    title: ["Barista Guide", "دليل الباريستا"],
    glassWordmark: true,
    showReferenceFill: true,
    stages: [
      tumblerEmptyStage,
      tumblerIceStage,
      {
        name: ["Pistachio & milk", "الفستق والحليب"],
        craft: ["Nutty cream base", "قاعدة فستق كريمية"],
        image: "preparation/coffees/pistachio-milk",
        referenceIngredients: ["pistachio sauce", "pistachio syrup", "milk"],
        reveal: "rise",
        pour: "milk",
        scrollWeight: 1.15,
        note: ["Roasted pistachio cream blends into chilled milk around crystal-clear ice.", "تندمج كريمة الفستق المحمّص مع الحليب البارد حول مكعبات الثلج."],
      },
      {
        name: ["Espresso & crushed pistachio", "إسبريسو وفستق مجروش"],
        craft: ["Roasted contrast", "تباين محمّص"],
        image: "preparation/coffees/pistachio-espresso",
        referenceIngredients: ["espresso"],
        reveal: "sink",
        pour: "espresso",
        scrollWeight: 1.2,
        note: ["Fresh espresso ribbons through pistachio milk, finished with finely crushed pistachio.", "ينساب الإسبريسو فوق حليب الفستق مع رشة فستق مجروش في الأعلى."],
      },
    ],
  },
  "lotus-latte": {
    title: ["Barista Guide", "دليل الباريستا"],
    glassWordmark: true,
    showReferenceFill: true,
    stages: [
      tumblerEmptyStage,
      tumblerIceStage,
      {
        name: ["Biscoff & milk", "لوتس وحليب"],
        craft: ["Caramel spice", "كراميل متبّل"],
        image: "preparation/coffees/lotus-base",
        referenceIngredients: ["Biscoff spread", "milk"],
        reveal: "rise",
        pour: "milk",
        scrollWeight: 1.1,
        note: ["Caramelized biscuit spread ribbons smoothly into cold milk over ice.", "يتموّج صوص البسكويت المكرمل بنعومة داخل الحليب البارد فوق الثلج."],
      },
      {
        name: ["Espresso pour", "سكب الإسبريسو"],
        craft: ["Crema marbling", "تموّج الكريما"],
        image: "preparation/coffees/lotus-espresso",
        referenceIngredients: ["espresso"],
        reveal: "sink",
        pour: "espresso",
        scrollWeight: 1.25,
        note: ["Espresso cascades over ice to balance warm cinnamon caramel.", "ينساب الإسبريسو فوق الثلج ليوازن حلاوة القرفة والكراميل."],
      },
      {
        name: ["Stir and serve", "حرّك وقدّم"],
        craft: ["Velvet spiced blend", "مزيج مخملي متبّل"],
        image: "preparation/coffees/lotus-latte",
        stir: true,
        scrollWeight: 1.05,
        note: ["Gentle stirring unifies spiced biscuit, chilled milk, and espresso crema.", "التحريك الهادئ يوحد نكهة البسكويت المتبّل والحليب وكريما الإسبريسو."],
      },
    ],
  },
  mocha: {
    title: ["Barista Guide", "دليل الباريستا"],
    glassWordmark: true,
    showReferenceFill: true,
    stages: [
      mugEmptyStage,
      {
        name: ["Cocoa & espresso", "الكاكاو والإسبريسو"],
        craft: ["Dark chocolate melt", "ذوبان الشوكولاتة"],
        image: "preparation/coffees/mug-mocha-base",
        referenceIngredients: ["chocolate sauce", "espresso"],
        pour: "espresso",
        note: ["Hot espresso melts dark chocolate sauce into a rich glossy base.", "يذيب الإسبريسو الساخن صوص الشوكولاتة الداكنة في قاعدة غنية."],
      },
      {
        name: ["Steamed milk & cocoa swirl", "الحليب المبخّر وتموّجات الكاكاو"],
        craft: ["Velvety cocoa finish", "قوام شوكولاتة مخملي"],
        image: "preparation/coffees/mug-mocha",
        referenceIngredients: ["milk"],
        reveal: "rise",
        pour: "milk",
        stir: true,
        scrollWeight: 1.15,
        note: ["Silky steamed milk folds through the dark chocolate base, finished with a delicate cocoa drizzle.", "يمتزج الحليب المبخّر مع الشوكولاتة الداكنة ويُختتم بتموّجات الكاكاو."],
      },
    ],
  },
  "white-mocha": {
    title: ["Barista Guide", "دليل الباريستا"],
    glassWordmark: true,
    showReferenceFill: true,
    stages: [
      mugEmptyStage,
      {
        name: ["White chocolate & espresso", "الشوكولاتة البيضاء والإسبريسو"],
        craft: ["Cocoa butter melt", "ذوبان ناعم"],
        image: "preparation/coffees/mug-white-mocha-base",
        referenceIngredients: ["white chocolate sauce", "espresso"],
        pour: "espresso",
        note: ["Fresh espresso melts white chocolate sauce into creamy caramel warmth.", "يمتزج الإسبريسو الطازج مع الشوكولاتة البيضاء لقوام كريمي دافئ."],
      },
      {
        name: ["Creamy steamed milk", "حليب مبخّر كريمي"],
        craft: ["Silky ivory finish", "لمسة حريرية"],
        image: "preparation/coffees/mug-white-mocha",
        referenceIngredients: ["milk"],
        reveal: "rise",
        pour: "milk",
        stir: true,
        scrollWeight: 1.15,
        note: ["Microfoam softens roast edges so sweet cocoa butter shines through every sip.", "الحليب المبخّر يبرز نعومة زبدة الكاكاو الحلوة مع عطرية الإسبريسو."],
      },
    ],
  },
  "turkish-coffee": {
    title: ["Traditional Guide", "التحضير التقليدي"],
    glassWordmark: true,
    showReferenceFill: true,
    stages: [
      {
        name: ["Warmed glass demitasse", "كوب تقديم زجاجي دافئ"],
        craft: ["Double-walled glass", "زجاج مزدوج الجدار"],
        image: "preparation/coffees/turkish-empty",
        note: ["Double-walled clear glass keeps traditional unfiltered coffee piping hot on the palate.", "كوب زجاجي مزدوج الجدار يحفظ حرارة القهوة التركية وقوامها الأصيل."],
      },
      {
        name: ["Slow simmer & foam crest", "غلي هادئ ورغوة الوجه"],
        craft: ["Velvety kaimak crest", "رغوة تقليدية كثيفة"],
        image: "preparation/coffees/turkish-cup",
        referenceIngredients: ["Turkish coffee", "finely ground coffee", "water"],
        reveal: "rise",
        scrollWeight: 1.1,
        note: ["Extra-fine coffee brewed slowly in the cezve pours with intact kaimak foam as grounds settle.", "تُسكب القهوة ببطء للحفاظ على رغوة الوجه الكثيفة بينما يترسب البن في القاع."],
      },
    ],
  },
  "arabic-coffee": {
    title: ["Qatari Hospitality", "الضيافة القطرية"],
    glassWordmark: true,
    showReferenceFill: true,
    stages: [
      {
        name: ["Warmed Qatari finjan", "فنجان الضيافة الدافئ"],
        craft: ["Traditional porcelain", "فنجان تقليدي"],
        image: "preparation/coffees/finjan-empty",
        note: ["Serve in a traditional porcelain finjan warmed ahead of pouring from the dallah.", "يُجهّز الفنجان القطري المذهّب دافئاً قبل سكب القهوة من الدلّة."],
      },
      {
        name: ["Golden cardamom infusion", "القهوة الذهبية بالهيل"],
        craft: ["Light roast & spice", "تحميص فاتح وهيل"],
        image: "preparation/coffees/arabic-finjan",
        referenceIngredients: ["Arabic coffee", "ground coffee", "water", "cardamom"],
        reveal: "rise",
        scrollWeight: 1.1,
        note: ["Lightly roasted coffee simmered with crushed green cardamom is served shallow and fragrant alongside dates.", "تُقدّم القهوة الذهبية المعطّرة بالهيل الأخضر دافئة إلى جانب التمر الطازج."],
      },
    ],
  },
};
