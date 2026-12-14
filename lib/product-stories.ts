import type { Translation } from "./menu-schema";

// Editorial "craving" copy for product pages. Standard profiles of each drink or dessert type,
// not SMAISMA's own recipes or beans. Facts are sourced in docs/product-stories-sources.md.
// Keyed by catalogue product id (filtered-coffee is exposed as "v60").

export interface FlavorNote { name: Translation; from: Translation; color: string }

export interface ProductStory {
  headline: Translation;
  notes: FlavorNote[];
  journey: [first: Translation, middle: Translation, finish: Translation];
  fact?: Translation; // no longer shown on product pages; kept with its sources in docs/product-stories-sources.md
  insideTitle: Translation;
  pairWith?: string;
  pairNote?: Translation;
}

export type BeanProfile = "espresso" | "turkish" | "arabic" | "pour-over";

export const beanProfiles: Record<BeanProfile, {
  title: Translation;
  stats: [label: Translation, value: Translation][];
  roast: number;
}> = {
  espresso: {
    title: ["Typical espresso blend for this drink", "خلطة إسبريسو نموذجية لهذا المشروب"],
    stats: [
      [["Common origins", "مصادر شائعة"], ["Brazil, Colombia", "البرازيل، كولومبيا"]],
      [["Typical roast", "تحميص نموذجي"], ["Medium to dark", "متوسط إلى داكن"]],
      [["Typical notes", "إيحاءات نموذجية"], ["Cocoa, nuts", "كاكاو، مكسرات"]],
      [["Body", "القوام"], ["Full, low acidity", "كامل، حموضة منخفضة"]],
    ],
    roast: 65,
  },
  turkish: {
    title: ["Typical beans for Turkish coffee", "حبوب نموذجية للقهوة التركية"],
    stats: [
      [["Common base", "أساس شائع"], ["Brazil", "البرازيل"]],
      [["Typical roast", "تحميص نموذجي"], ["Medium to medium-dark", "متوسط إلى متوسط الداكن"]],
      [["Grind", "الطحن"], ["Powder fine", "ناعم كالبودرة"]],
      [["Typical notes", "إيحاءات نموذجية"], ["Cocoa, roasted nuts", "كاكاو، مكسرات محمّصة"]],
    ],
    roast: 60,
  },
  arabic: {
    title: ["Typical beans for Gulf Arabic coffee", "حبوب نموذجية للقهوة العربية الخليجية"],
    stats: [
      [["Bean", "الحبوب"], ["Arabica", "أرابيكا"]],
      [["Typical roast", "تحميص نموذجي"], ["Light, golden", "خفيف، ذهبي"]],
      [["Spice", "التوابل"], ["Cardamom", "الهيل"]],
      [["Body", "القوام"], ["Light, tea-like", "خفيف يشبه الشاي"]],
    ],
    roast: 14,
  },
  "pour-over": {
    title: ["Typical beans for pour-over", "حبوب نموذجية للتقطير اليدوي"],
    stats: [
      [["Often", "غالباً"], ["Single origin", "من مصدر واحد"]],
      [["Typical roast", "تحميص نموذجي"], ["Light to medium", "خفيف إلى متوسط"]],
      [["Typical notes", "إيحاءات نموذجية"], ["Fruit, florals", "فاكهة، زهور"]],
      [["Body", "القوام"], ["Light, clean", "خفيف وصافٍ"]],
    ],
    roast: 30,
  },
};

export const beanProfileFor: Record<string, BeanProfile> = {
  "turkish-coffee": "turkish", "arabic-coffee": "arabic", v60: "pour-over",
};

const milk: FlavorNote = { name: ["Steamed milk", "حليب مبخّر"], from: ["smooth and mellow", "ناعم وهادئ"], color: "#f1e7d5" };
const espresso = (from: Translation): FlavorNote => ({ name: ["Espresso", "إسبريسو"], from, color: "#6b3822" });
const lime: FlavorNote = { name: ["Lime", "ليمون أخضر"], from: ["bright and zesty", "مشرق ومنعش"], color: "#b5cf74" };
const mint: FlavorNote = { name: ["Mint", "نعناع"], from: ["cool and fresh", "بارد ومنعش"], color: "#4f9a6b" };
const blackTea: FlavorNote = { name: ["Black tea", "شاي أسود"], from: ["light and brisk", "خفيف ومنعش"], color: "#aa6b32" };
const lemon: FlavorNote = { name: ["Lemon", "ليمون"], from: ["a bright touch", "لمسة مشرقة"], color: "#e8d36a" };
const coldMilk: FlavorNote = { name: ["Cold milk", "حليب بارد"], from: ["for a smooth blend", "لخفق ناعم"], color: "#f1e7d5" };

export const productStories: Record<string, ProductStory> = {
  espresso: {
    headline: ["Short, bold, roasty", "قصير وجريء ومحمّص"],
    notes: [
      { name: ["Dark cocoa", "كاكاو داكن"], from: ["from the roast", "من التحميص"], color: "#4a2a1a" },
      { name: ["Toasted nuts", "مكسرات محمّصة"], from: ["a classic espresso note", "إيحاء كلاسيكي في الإسبريسو"], color: "#8a5634" },
      { name: ["Crema", "الكريما"], from: ["the golden foam on top", "الرغوة الذهبية في الأعلى"], color: "#c98d4f" },
    ],
    journey: [
      ["The crema comes first, light and foamy.", "تصل الكريما أولاً، خفيفة ورغوية."],
      ["Then the full body: dense, roasty and bold.", "ثم القوام الكامل: كثيف ومحمّص وقوي."],
      ["A long, dry finish of cocoa and toast.", "نهاية طويلة وجافة بلمسة كاكاو وتحميص."],
    ],
    fact: ["Angelo Moriondo of Turin patented an early espresso machine in 1884.", "سجّل أنجيلو موريوندو من مدينة تورينو براءة اختراع لآلة إسبريسو مبكرة عام ١٨٨٤."],
    insideTitle: ["Just one thing", "مكوّن واحد فقط"],
    pairWith: "honey-cake",
    pairNote: ["A soft, sweet slice tames the bitter edge.", "شريحة طرية وحلوة تلطّف حدة المرارة."],
  },
  americano: {
    headline: ["Clean, long, gently bold", "صافية وطويلة وقوية بلطف"],
    notes: [
      { name: ["Roasted coffee", "قهوة محمّصة"], from: ["from the espresso", "من الإسبريسو"], color: "#5b331f" },
      { name: ["Light cocoa", "كاكاو خفيف"], from: ["softened by water", "يلطّفه الماء"], color: "#8a5634" },
      { name: ["A little brightness", "لمسة إشراق"], from: ["gentle acidity", "حموضة خفيفة"], color: "#c9a05a" },
    ],
    journey: [
      ["Smooth and lighter than an espresso.", "ناعمة وأخف من الإسبريسو."],
      ["Roasty coffee flavour opens up as you sip.", "تتفتح نكهة القهوة المحمّصة مع كل رشفة."],
      ["A clean, slightly bitter finish.", "نهاية صافية بمرارة خفيفة."],
    ],
    fact: ["Americano means American coffee in Italian. A popular story says US soldiers in Italy during World War II added hot water to espresso.",
      "أمريكانو تعني القهوة الأمريكية بالإيطالية. وتقول قصة شائعة إن جنوداً أمريكيين في إيطاليا خلال الحرب العالمية الثانية أضافوا الماء الساخن إلى الإسبريسو."],
    insideTitle: ["Espresso, opened up with water", "إسبريسو يخففه الماء"],
    pairWith: "cheesecake",
    pairNote: ["Black coffee cuts through rich, creamy cheesecake.", "القهوة السوداء توازن غنى التشيز كيك الكريمي."],
  },
  "flat-white": {
    headline: ["Silky, strong, not too milky", "حريري وقوي دون كثرة حليب"],
    notes: [
      { name: ["Velvet microfoam", "رغوة مخملية"], from: ["thin and glossy", "رقيقة ولامعة"], color: "#f3e6d0" },
      espresso(["forward and clear", "واضح وحاضر"]),
      { name: ["Milk chocolate", "شوكولاتة بالحليب"], from: ["where the two meet", "حيث يلتقيان"], color: "#a0673f" },
    ],
    journey: [
      ["Glossy, thin microfoam, smooth on the lips.", "رغوة رقيقة ولامعة، ناعمة على الشفاه."],
      ["Espresso comes through clearly, not hidden by milk.", "يظهر الإسبريسو بوضوح دون أن يغطيه الحليب."],
      ["A warm, cocoa-like finish.", "نهاية دافئة بطابع الكاكاو."],
    ],
    fact: ["The flat white is traced to Australia and New Zealand in the 1980s. A Sydney cafe review mentioned one in 1983.",
      "تعود جذور الفلات وايت إلى أستراليا ونيوزيلندا في الثمانينيات، وقد ذكرته مراجعة لمقهى في سيدني عام ١٩٨٣."],
    insideTitle: ["Mostly milk, led by espresso", "حليب في الغالب والإسبريسو في المقدمة"],
    pairWith: "cheesecake",
    pairNote: ["Its strong coffee note balances creamy cheesecake.", "نكهة القهوة القوية فيه توازن التشيز كيك الكريمي."],
  },
  cortado: {
    headline: ["Half coffee, half milk, all balance", "نصف قهوة ونصف حليب وتوازن كامل"],
    notes: [
      espresso(["bold and roasty", "قوي ومحمّص"]),
      { name: ["Warm milk", "حليب دافئ"], from: ["softens the edge", "يلطّف الحدة"], color: "#f1e7d5" },
      { name: ["Caramel tones", "إيحاءات كراميل"], from: ["common in espresso", "شائعة في الإسبريسو"], color: "#b9783f" },
    ],
    journey: [
      ["Small and warm, the milk arrives first.", "صغير ودافئ، يصل الحليب أولاً."],
      ["Espresso pushes through, bold but rounded.", "يبرز الإسبريسو قوياً لكن متوازناً."],
      ["A short, roasty finish.", "نهاية قصيرة بطعم التحميص."],
    ],
    fact: ["Cortado comes from the Spanish verb cortar, to cut. The milk cuts the espresso.",
      "كلمة كورتادو من الفعل الإسباني cortar أي يقطع، فالحليب يقطع حدة الإسبريسو."],
    insideTitle: ["Espresso and milk, near equal", "إسبريسو وحليب بقدر متقارب"],
    pairWith: "honey-cake",
    pairNote: ["Honey sweetness meets a short, strong coffee.", "حلاوة العسل تلتقي بقهوة قصيرة وقوية."],
  },
  "turkish-coffee": {
    headline: ["Thick, intense, unfiltered", "كثيفة وقوية وغير مصفّاة"],
    notes: [
      { name: ["Deep roast", "تحميص عميق"], from: ["bold and smoky", "جريء ودخاني"], color: "#3d2216" },
      { name: ["Foam", "الرغوة"], from: ["the prized top layer", "الطبقة العليا المحبوبة"], color: "#a3764c" },
      { name: ["Fine grounds", "بن ناعم جداً"], from: ["rest in the cup", "يستقر في الفنجان"], color: "#5a3a26" },
    ],
    journey: [
      ["Velvety foam first, light and warm.", "رغوة مخملية أولاً، خفيفة ودافئة."],
      ["Then a thick, full body with a strong roast.", "ثم قوام كثيف وكامل بتحميص قوي."],
      ["A bold, lingering finish. Stop before the grounds.", "نهاية جريئة وطويلة. توقّف قبل التفل."],
    ],
    fact: ["UNESCO lists Turkish coffee culture and tradition as Intangible Cultural Heritage of Humanity.",
      "أدرجت اليونسكو ثقافة القهوة التركية وتقاليدها في القائمة التمثيلية للتراث الثقافي غير المادي للبشرية."],
    insideTitle: ["Fine coffee and water", "بن ناعم وماء"],
    pairWith: "honey-cake",
    pairNote: ["A sweet bite is the classic partner for strong coffee.", "اللقمة الحلوة رفيقة تقليدية للقهوة القوية."],
  },
  cappuccino: {
    headline: ["Foamy, balanced, classic", "رغوي ومتوازن وكلاسيكي"],
    notes: [
      { name: ["Airy foam", "رغوة هوائية"], from: ["a light, thick cap", "طبقة كثيفة وخفيفة"], color: "#f9eedd" },
      espresso(["a roasty middle", "قلب محمّص"]),
      milk,
    ],
    journey: [
      ["A soft, airy cap of foam.", "طبقة رغوة ناعمة وهوائية."],
      ["Warm milk and espresso meet in the middle.", "يلتقي الحليب الدافئ والإسبريسو في المنتصف."],
      ["A gentle, roasty finish.", "نهاية لطيفة بطعم التحميص."],
    ],
    fact: ["Its name comes from the Capuchin friars and the brown colour of their robes.",
      "يعود اسمه إلى رهبان الكبوشيين ولون أرديتهم البني."],
    insideTitle: ["Espresso, milk and foam", "إسبريسو وحليب ورغوة"],
    pairWith: "cheesecake",
    pairNote: ["Light foam and creamy cheesecake, an easy match.", "رغوة خفيفة وتشيز كيك كريمي، ثنائي سهل."],
  },
  "caffe-latte": {
    headline: ["Mellow, milky, comforting", "هادئ وحليبي ومريح"],
    notes: [
      { name: ["Steamed milk", "حليب مبخّر"], from: ["naturally sweet", "حلو بطبيعته"], color: "#f1e7d5" },
      espresso(["soft, in the background", "ناعم في الخلفية"]),
      { name: ["Light foam", "رغوة خفيفة"], from: ["a thin top", "طبقة رقيقة"], color: "#f9eedd" },
    ],
    journey: [
      ["Creamy and smooth from the start.", "كريمي وناعم من البداية."],
      ["Milk sweetness carries a gentle coffee flavour.", "حلاوة الحليب تحمل نكهة قهوة لطيفة."],
      ["A soft, mild coffee finish.", "نهاية ناعمة بقهوة خفيفة."],
    ],
    fact: ["Latte means milk in Italian. Order just a latte in Italy and you may get a glass of milk.",
      "كلمة لاتيه تعني الحليب بالإيطالية، فإذا طلبت لاتيه فقط في إيطاليا قد تحصل على كوب حليب."],
    insideTitle: ["Mostly milk, a little espresso", "حليب في الغالب وقليل من الإسبريسو"],
    pairWith: "honey-cake",
    pairNote: ["Gentle coffee lets the honey flavour shine.", "القهوة اللطيفة تترك نكهة العسل تتألق."],
  },
  v60: {
    headline: ["Clean, bright, bean-led", "صافية ومشرقة وتقودها الحبوب"],
    notes: [
      { name: ["Bright acidity", "حموضة مشرقة"], from: ["lively, not sour", "حيوية لا لاذعة"], color: "#d9a441" },
      { name: ["Fruit notes", "إيحاءات فاكهية"], from: ["depend on the beans", "تعتمد على الحبوب"], color: "#b4515a" },
      { name: ["Clean body", "قوام صافٍ"], from: ["thanks to the paper filter", "بفضل الفلتر الورقي"], color: "#c9a37a" },
    ],
    journey: [
      ["Light and clear, with a bright first note.", "خفيفة وصافية بنغمة أولى مشرقة."],
      ["The flavours of the beans open up as it cools.", "تتفتح نكهات الحبوب كلما بردت قليلاً."],
      ["A clean, dry finish.", "نهاية صافية وجافة."],
    ],
    fact: ["Hario named the V60 after its V-shaped cone and its 60 degree angle.",
      "سمّت شركة هاريو اليابانية أداة V60 نسبة إلى مخروطها على شكل حرف V وزاويته البالغة ٦٠ درجة."],
    insideTitle: ["Coffee and water, that is all", "قهوة وماء فقط"],
    pairWith: "cheesecake",
    pairNote: ["Its brightness lifts a rich, creamy slice.", "إشراقها ينعش شريحة غنية وكريمية."],
  },
  "spanish-latte": {
    headline: ["Sweet, creamy, gently bold", "حلو وكريمي وقوي بلطف"],
    notes: [
      { name: ["Caramel", "كراميل"], from: ["from condensed milk", "من الحليب المكثّف"], color: "#c98d4f" },
      { name: ["Fresh milk", "حليب طازج"], from: ["smooth and light", "ناعم وخفيف"], color: "#f1e7d5" },
      { name: ["Dark chocolate", "شوكولاتة داكنة"], from: ["espresso finish", "في ختام الإسبريسو"], color: "#4a2a1a" },
    ],
    journey: [
      ["Velvety and milky, gently sweet.", "مخملي وحليبي بحلاوة لطيفة."],
      ["The toffee sweetness of condensed milk takes over.", "تسيطر حلاوة الحليب المكثّف بطابع التوفي."],
      ["Espresso arrives, roasty and warm, so it never feels too sweet.", "يصل الإسبريسو محمّصاً ودافئاً، فلا يبدو مفرط الحلاوة."],
    ],
    fact: ["Gail Borden opened the first condensed milk factory in 1856. With most of the water removed and sugar added, it keeps for months unopened.",
      "افتتح غيل بوردن أول مصنع للحليب المكثّف عام ١٨٥٦. وبعد إزالة معظم الماء وإضافة السكر، يبقى صالحاً لأشهر قبل فتحه."],
    insideTitle: ["Three things, balanced", "ثلاثة مكونات بتوازن"],
    pairWith: "honey-cake",
    pairNote: ["Soft honey layers next to a sweet, creamy coffee.", "طبقات العسل الطرية بجانب قهوة حلوة وكريمية."],
  },
  "spanish-cortado": {
    headline: ["Small, sweet and strong", "صغير وحلو وقوي"],
    notes: [
      { name: ["Condensed milk", "حليب مكثّف"], from: ["toffee sweet", "بحلاوة التوفي"], color: "#d9bd8d" },
      espresso(["a bold share", "حضور جريء"]),
      { name: ["Warm milk", "حليب دافئ"], from: ["rounds it off", "يكمل التوازن"], color: "#f1e7d5" },
    ],
    journey: [
      ["Sweet and creamy on the first sip.", "حلو وكريمي في الرشفة الأولى."],
      ["Strong espresso rises quickly through the milk.", "يرتفع الإسبريسو القوي سريعاً عبر الحليب."],
      ["A short, sweet and roasty finish.", "نهاية قصيرة وحلوة ومحمّصة."],
    ],
    fact: ["In Spain, espresso with condensed milk is called cafe bombon. It is linked to the Valencia region.",
      "في إسبانيا يسمى الإسبريسو مع الحليب المكثّف كافيه بومبون، ويرتبط بمنطقة فالنسيا."],
    insideTitle: ["More coffee, less milk", "قهوة أكثر وحليب أقل"],
    pairWith: "cheesecake",
    pairNote: ["Creamy cheesecake softens its strong coffee.", "التشيز كيك الكريمي يلطّف قوة قهوته."],
  },
  "pistachio-latte": {
    headline: ["Nutty, creamy, softly sweet", "بطعم المكسرات وكريمي وحلو بلطف"],
    notes: [
      { name: ["Pistachio", "فستق"], from: ["nutty and buttery", "مكسرات بطابع زبدي"], color: "#a2a970" },
      { name: ["Creamy milk", "حليب كريمي"], from: ["a smooth body", "قوام ناعم"], color: "#f1e7d5" },
      espresso(["a warm base", "قاعدة دافئة"]),
    ],
    journey: [
      ["Creamy milk with a nutty aroma.", "حليب كريمي برائحة المكسرات."],
      ["Pistachio sweetness fills the middle.", "تملأ حلاوة الفستق منتصف الرشفة."],
      ["Espresso closes it with a gentle roast.", "يختمها الإسبريسو بتحميص لطيف."],
    ],
    fact: ["As a pistachio ripens, its shell splits partly open on its own, often with an audible pop.",
      "عندما تنضج ثمرة الفستق تنشق قشرتها جزئياً من تلقاء نفسها، وغالباً مع صوت فرقعة مسموع."],
    insideTitle: ["Milk, espresso and pistachio", "حليب وإسبريسو وفستق"],
    pairWith: "cheesecake",
    pairNote: ["Nutty and creamy, a soft and rich pairing.", "مكسرات وكريمة، ثنائي ناعم وغني."],
  },
  "lotus-latte": {
    headline: ["Biscuit sweet and creamy", "حلو بطعم البسكويت وكريمي"],
    notes: [
      { name: ["Caramelised biscuit", "بسكويت مكرمل"], from: ["with warm spice", "بتوابل دافئة"], color: "#b97a48" },
      { name: ["Creamy milk", "حليب كريمي"], from: ["a soft body", "قوام ناعم"], color: "#f1e7d5" },
      espresso(["a roasty base", "قاعدة محمّصة"]),
    ],
    journey: [
      ["Sweet biscuit aroma and creamy milk.", "رائحة بسكويت حلوة وحليب كريمي."],
      ["Caramel and warm spice build in the middle.", "يتصاعد الكراميل والتوابل الدافئة في المنتصف."],
      ["Espresso keeps the finish from getting too sweet.", "يمنع الإسبريسو النهاية من أن تصبح شديدة الحلاوة."],
    ],
    fact: ["Lotus Bakeries was founded in Belgium in 1932. Its spiced caramelised biscuit is the base of Biscoff spread.",
      "تأسست شركة لوتس في بلجيكا عام ١٩٣٢، وبسكويتها المكرمل المتبّل هو أساس كريمة بسكوف."],
    insideTitle: ["Milk, espresso and biscuit spread", "حليب وإسبريسو وكريمة بسكويت"],
    pairWith: "cheesecake",
    pairNote: ["Biscuit notes echo the cheesecake base.", "نكهة البسكويت تتناغم مع قاعدة التشيز كيك."],
  },
  "white-mocha": {
    headline: ["Sweet, silky, vanilla-like", "حلو وحريري بطابع الفانيليا"],
    notes: [
      { name: ["White chocolate", "شوكولاتة بيضاء"], from: ["creamy and sweet", "كريمية وحلوة"], color: "#e5d5b0" },
      { name: ["Steamed milk", "حليب مبخّر"], from: ["a rich body", "قوام غني"], color: "#f1e7d5" },
      espresso(["a gentle coffee note", "لمسة قهوة لطيفة"]),
    ],
    journey: [
      ["Silky and sweet from the first sip.", "حريري وحلو من الرشفة الأولى."],
      ["White chocolate gives a creamy, vanilla-like middle.", "تمنح الشوكولاتة البيضاء منتصفاً كريمياً بطابع الفانيليا."],
      ["A soft coffee note at the end.", "لمسة قهوة ناعمة في النهاية."],
    ],
    fact: ["White chocolate has no cocoa solids. It is made from cocoa butter, sugar and milk solids.",
      "لا تحتوي الشوكولاتة البيضاء على مواد الكاكاو الصلبة، فهي تُصنع من زبدة الكاكاو والسكر ومواد الحليب الصلبة."],
    insideTitle: ["Milk, espresso and white chocolate", "حليب وإسبريسو وشوكولاتة بيضاء"],
    pairWith: "cheesecake",
    pairNote: ["Creamy on creamy, for a true sweet tooth.", "كريمي مع كريمي، لعشاق الحلو."],
  },
  mocha: {
    headline: ["Chocolate and coffee, together", "شوكولاتة وقهوة معاً"],
    notes: [
      { name: ["Chocolate", "شوكولاتة"], from: ["rich and round", "غنية ومتكاملة"], color: "#69402b" },
      espresso(["roasty depth", "عمق محمّص"]),
      { name: ["Milk", "حليب"], from: ["a smooth body", "قوام ناعم"], color: "#f1e7d5" },
    ],
    journey: [
      ["Creamy milk with a cocoa aroma.", "حليب كريمي برائحة الكاكاو."],
      ["Chocolate and coffee blend into one rich flavour.", "تمتزج الشوكولاتة والقهوة في نكهة واحدة غنية."],
      ["A bittersweet, chocolatey finish.", "نهاية بين المرارة والحلاوة بطعم الشوكولاتة."],
    ],
    fact: ["Mocha is named after Mokha, a port in Yemen known for the coffee trade from the 15th to the 17th century.",
      "سُمّيت الموكا نسبة إلى ميناء المخا في اليمن، الذي اشتهر بتجارة القهوة بين القرنين الخامس عشر والسابع عشر."],
    insideTitle: ["Milk, espresso and chocolate", "حليب وإسبريسو وشوكولاتة"],
    pairWith: "honey-cake",
    pairNote: ["Chocolate and honey, a warm and rich match.", "الشوكولاتة والعسل، ثنائي دافئ وغني."],
  },
  "hot-chocolate": {
    headline: ["Warm, creamy, chocolatey", "دافئ وكريمي بطعم الشوكولاتة"],
    notes: [
      { name: ["Cocoa", "كاكاو"], from: ["deep and round", "عميق ومتكامل"], color: "#69402b" },
      { name: ["Warm milk", "حليب دافئ"], from: ["a creamy body", "قوام كريمي"], color: "#f1e7d5" },
      { name: ["Sweetness", "حلاوة"], from: ["soft, like dessert", "ناعمة كالحلوى"], color: "#c98d4f" },
    ],
    journey: [
      ["A warm cocoa aroma.", "رائحة كاكاو دافئة."],
      ["Creamy milk and chocolate fill every sip.", "يملأ الحليب الكريمي والشوكولاتة كل رشفة."],
      ["A soft, gently bitter cocoa finish.", "نهاية ناعمة بمرارة كاكاو خفيفة."],
    ],
    fact: ["The Maya were drinking cacao 2,500 to 3,000 years ago.", "كان شعب المايا يشرب الكاكاو قبل ٢٥٠٠ إلى ٣٠٠٠ عام."],
    insideTitle: ["Milk, cocoa and sugar", "حليب وكاكاو وسكر"],
    pairWith: "cheesecake",
    pairNote: ["Chocolate and creamy cheesecake, pure comfort.", "شوكولاتة وتشيز كيك كريمي، راحة خالصة."],
  },
  matcha: {
    headline: ["Earthy, creamy, softly green", "ترابي وكريمي بطابع أخضر لطيف"],
    notes: [
      { name: ["Matcha", "ماتشا"], from: ["grassy and umami", "عشبية مع أومامي"], color: "#718d42" },
      { name: ["Milk", "حليب"], from: ["creamy and mild", "كريمي وهادئ"], color: "#f1e7d5" },
      { name: ["Light sweetness", "حلاوة خفيفة"], from: ["just a touch", "لمسة فقط"], color: "#d9bd8d" },
    ],
    journey: [
      ["Creamy milk and a fresh green aroma.", "حليب كريمي ورائحة خضراء منعشة."],
      ["Earthy, grassy matcha with a savoury umami note.", "ماتشا ترابية وعشبية بلمسة أومامي."],
      ["A clean, slightly bitter green tea finish.", "نهاية صافية بمرارة شاي أخضر خفيفة."],
    ],
    fact: ["Matcha is made from tea leaves grown in shade. Shade gives its bright green colour and umami taste.",
      "تُصنع الماتشا من أوراق شاي تُزرع في الظل، والظل يمنحها لونها الأخضر الزاهي وطعم الأومامي."],
    insideTitle: ["Matcha, water and milk", "ماتشا وماء وحليب"],
    pairWith: "cheesecake",
    pairNote: ["Earthy matcha and sweet cream balance well.", "الماتشا الترابية والكريمة الحلوة تتوازنان جيداً."],
  },
  "boba-coffee": {
    headline: ["Sweet, cold and chewy", "حلو وبارد بقوام مطاطي"],
    notes: [
      { name: ["Tapioca pearls", "حبيبات التابيوكا"], from: ["soft and chewy", "طرية ومطاطية"], color: "#38231d" },
      { name: ["Cold milk", "حليب بارد"], from: ["creamy", "كريمي"], color: "#f1e7d5" },
      espresso(["the coffee kick", "دفعة القهوة"]),
    ],
    journey: [
      ["Cold, creamy and sweet coffee.", "قهوة باردة وكريمية وحلوة."],
      ["Chewy pearls come up through the straw.", "تصعد حبيبات التابيوكا المطاطية عبر الشفاطة."],
      ["A gentle espresso finish.", "نهاية لطيفة بطعم الإسبريسو."],
    ],
    fact: ["Boba drinks started in Taiwan in the 1980s. The pearls are made from tapioca, a starch from cassava root.",
      "بدأت مشروبات البوبا في تايوان في الثمانينيات، وتُصنع حبيباتها من التابيوكا، وهو نشا جذور الكسافا."],
    insideTitle: ["Milk, espresso, pearls and syrup", "حليب وإسبريسو وحبيبات وشراب"],
    pairWith: "cheesecake",
    pairNote: ["A cold, sweet coffee with a creamy slice.", "قهوة باردة وحلوة مع شريحة كريمية."],
  },
  "arabic-coffee": {
    headline: ["Light, spiced, welcoming", "خفيفة ومتبّلة ومرحّبة"],
    notes: [
      { name: ["Cardamom", "هيل"], from: ["the signature spice", "التوابل الأساسية"], color: "#9fae6a" },
      { name: ["Light roast", "تحميص خفيف"], from: ["golden and delicate", "ذهبي ورقيق"], color: "#c9a05a" },
      { name: ["Gentle bitterness", "مرارة لطيفة"], from: ["balanced by sweets", "توازنها الحلوى"], color: "#7a5a33" },
    ],
    journey: [
      ["A warm cardamom aroma first.", "رائحة الهيل الدافئة أولاً."],
      ["A light body with soft coffee flavour.", "قوام خفيف ونكهة قهوة ناعمة."],
      ["A gently bitter, spiced finish.", "نهاية متبّلة بمرارة لطيفة."],
    ],
    fact: ["In 2015 UNESCO listed Arabic coffee, a symbol of generosity, as Intangible Cultural Heritage. Qatar was one of the nominating countries.",
      "في عام ٢٠١٥ أدرجت اليونسكو القهوة العربية، رمز الكرم، في قائمة التراث الثقافي غير المادي، وكانت قطر من الدول التي رشّحتها."],
    insideTitle: ["Coffee, water and cardamom", "قهوة وماء وهيل"],
    pairWith: "honey-cake",
    pairNote: ["Gahwa is traditionally served with something sweet.", "تُقدَّم القهوة العربية تقليدياً مع شيء حلو."],
  },
  teapot: {
    headline: ["Brisk, warm, for sharing", "منعش ودافئ للمشاركة"],
    notes: [
      { name: ["Black tea", "شاي أسود"], from: ["malty and brisk", "منعش بطابع الشعير"], color: "#aa6b32" },
      { name: ["Gentle tannin", "تانين لطيف"], from: ["a dry edge", "لمسة جفاف"], color: "#7a4a26" },
    ],
    journey: [
      ["A warm, malty aroma.", "رائحة دافئة بطابع الشعير."],
      ["Brisk tea flavour with a light body.", "نكهة شاي منعشة بقوام خفيف."],
      ["A dry, clean finish.", "نهاية جافة وصافية."],
    ],
    fact: ["Black tea and green tea come from the same plant, Camellia sinensis. Black tea is simply more oxidised.",
      "الشاي الأسود والأخضر من النبتة نفسها، كاميليا سينينسيس، لكن الشاي الأسود أكثر أكسدة."],
    insideTitle: ["Black tea and water", "شاي أسود وماء"],
    pairWith: "honey-cake",
    pairNote: ["Tea and honey, an old friendship.", "الشاي والعسل صداقة قديمة."],
  },
  "mineral-water": {
    headline: ["Cold, clean, refreshing", "باردة وصافية ومنعشة"],
    notes: [
      { name: ["Clean taste", "طعم صافٍ"], from: ["nothing added", "بلا إضافات"], color: "#b9d6de" },
      { name: ["Minerals", "معادن"], from: ["light and natural", "خفيفة وطبيعية"], color: "#d9e6e3" },
    ],
    journey: [
      ["Cold and crisp.", "باردة ومنعشة."],
      ["Clean and neutral.", "صافية ومحايدة."],
      ["Leaves the palate fresh.", "تترك الفم منتعشاً."],
    ],
    fact: ["Mineral waters taste slightly different by source, because of dissolved minerals such as calcium and magnesium.",
      "يختلف طعم المياه المعدنية قليلاً حسب مصدرها، بسبب المعادن الذائبة مثل الكالسيوم والمغنيسيوم."],
    insideTitle: ["Just water", "ماء فقط"],
    pairWith: "honey-cake",
    pairNote: ["Cold water clears the palate between sweet bites.", "الماء البارد ينعش الفم بين اللقمات الحلوة."],
  },
  "strawberry-mojito": {
    headline: ["Fizzy, fruity, minty fresh", "فوّار وفاكهي بانتعاش النعناع"],
    notes: [{ name: ["Strawberry", "فراولة"], from: ["ripe and sweet", "ناضجة وحلوة"], color: "#da5265" }, lime, mint],
    journey: [
      ["Cold bubbles and fresh mint.", "فقاعات باردة ونعناع منعش."],
      ["Sweet strawberry fills the middle.", "تملأ الفراولة الحلوة منتصف الرشفة."],
      ["Lime gives a bright, tangy finish.", "يمنح الليمون نهاية مشرقة وحامضة."],
    ],
    fact: ["The little seeds on a strawberry are its true fruits. Each one is an achene with a seed inside.",
      "البذور الصغيرة على سطح الفراولة هي ثمارها الحقيقية، فكل واحدة منها ثمرة صغيرة بداخلها بذرة."],
    insideTitle: ["Fruit, lime, mint and bubbles", "فاكهة وليمون ونعناع وفقاعات"],
    pairWith: "cheesecake",
    pairNote: ["Strawberry and cheesecake, a classic duo.", "الفراولة والتشيز كيك ثنائي كلاسيكي."],
  },
  "blueberry-mojito": {
    headline: ["Berry, lime and bubbles", "توت وليمون وفقاعات"],
    notes: [{ name: ["Blueberry", "توت أزرق"], from: ["deep and jammy", "عميق كالمربى"], color: "#4d67ba" }, lime, mint],
    journey: [
      ["Cool mint and lively bubbles.", "نعناع بارد وفقاعات حيوية."],
      ["Sweet, jammy blueberry in the middle.", "توت أزرق حلو كالمربى في المنتصف."],
      ["A zesty lime finish.", "نهاية منعشة بالليمون."],
    ],
    fact: ["Commercial blueberries, wild and cultivated, are all native to North America.",
      "التوت الأزرق التجاري، البري منه والمزروع، موطنه الأصلي أمريكا الشمالية."],
    insideTitle: ["Fruit, lime, mint and bubbles", "فاكهة وليمون ونعناع وفقاعات"],
    pairWith: "cheesecake",
    pairNote: ["Berries and cream cheese go hand in hand.", "التوت والجبن الكريمي يسيران معاً."],
  },
  "watermelon-mojito": {
    headline: ["Light, juicy, cooling", "خفيف وعصيري ومبرّد"],
    notes: [{ name: ["Watermelon", "بطيخ"], from: ["juicy and light", "عصيري وخفيف"], color: "#e16a75" }, mint, lime],
    journey: [
      ["Ice cold with light bubbles.", "بارد جداً مع فقاعات خفيفة."],
      ["Juicy watermelon, soft and sweet.", "بطيخ عصيري وناعم وحلو."],
      ["Mint and lime keep it fresh.", "النعناع والليمون يبقيانه منعشاً."],
    ],
    fact: ["The mojito comes from Cuba. This kind of refresher keeps its lime, mint and bubbles.",
      "أصل الموهيتو من كوبا، وهذا النوع من المشروبات المنعشة يحتفظ بالليمون والنعناع والفقاعات."],
    insideTitle: ["Fruit, lime, mint and bubbles", "فاكهة وليمون ونعناع وفقاعات"],
    pairWith: "honey-cake",
    pairNote: ["A cool, light drink next to a soft, sweet slice.", "مشروب بارد وخفيف بجانب شريحة طرية وحلوة."],
  },
  "pomegranate-mojito": {
    headline: ["Tangy, ruby, refreshing", "حامض وياقوتي ومنعش"],
    notes: [{ name: ["Pomegranate", "رمان"], from: ["tart and deep", "حامض وعميق"], color: "#b63754" }, lime, mint],
    journey: [
      ["Sparkling and cool, with fresh mint.", "فوّار وبارد مع نعناع منعش."],
      ["Tart pomegranate gives a deep fruit flavour.", "يمنح الرمان الحامض نكهة فاكهة عميقة."],
      ["A tangy, lime-bright finish.", "نهاية حامضة ومشرقة بالليمون."],
    ],
    fact: ["Pomegranates were first domesticated about 5,000 years ago on the Iranian plateau.",
      "استُؤنس الرمان لأول مرة قبل نحو ٥٠٠٠ عام في الهضبة الإيرانية."],
    insideTitle: ["Fruit, lime, mint and bubbles", "فاكهة وليمون ونعناع وفقاعات"],
    pairWith: "cheesecake",
    pairNote: ["Its tang cuts through creamy cheesecake.", "حموضته توازن التشيز كيك الكريمي."],
  },
  "peach-iced-tea": {
    headline: ["Soft peach, cool tea", "خوخ ناعم وشاي بارد"],
    notes: [{ name: ["Peach", "خوخ"], from: ["soft and juicy", "ناعم وعصيري"], color: "#d9984f" }, blackTea, lemon],
    journey: [
      ["Cold and refreshing.", "بارد ومنعش."],
      ["Sweet peach over a light tea base.", "خوخ حلو فوق قاعدة شاي خفيفة."],
      ["A clean, lemony finish.", "نهاية صافية بلمسة ليمون."],
    ],
    fact: ["Peaches were first grown in China, as far back as the Neolithic period.", "زُرع الخوخ أولاً في الصين منذ العصر الحجري الحديث."],
    insideTitle: ["Tea, fruit and lemon", "شاي وفاكهة وليمون"],
    pairWith: "cheesecake",
    pairNote: ["Fruity tea brightens a creamy slice.", "الشاي الفاكهي ينعش شريحة كريمية."],
  },
  "strawberry-iced-tea": {
    headline: ["Berry sweet and refreshing", "حلو بطعم التوت ومنعش"],
    notes: [{ name: ["Strawberry", "فراولة"], from: ["sweet and fragrant", "حلوة وعطرة"], color: "#da5265" }, blackTea, lemon],
    journey: [
      ["Ice cold, with a strawberry aroma.", "بارد جداً برائحة الفراولة."],
      ["Sweet berry flavour over light tea.", "نكهة توت حلوة فوق شاي خفيف."],
      ["A gently tangy finish.", "نهاية بحموضة لطيفة."],
    ],
    fact: ["Iced tea became famous after Richard Blechynden served it at the 1904 World Fair in St. Louis.",
      "اشتهر الشاي المثلج بعد أن قدّمه ريتشارد بليتشيندن في المعرض العالمي في سانت لويس عام ١٩٠٤."],
    insideTitle: ["Tea, fruit and lemon", "شاي وفاكهة وليمون"],
    pairWith: "honey-cake",
    pairNote: ["A cold, fruity sip between soft honey layers.", "رشفة باردة وفاكهية بين طبقات العسل الطرية."],
  },
  "passion-fruit-iced-tea": {
    headline: ["Tropical, tangy, bright", "استوائي وحامض ومشرق"],
    notes: [{ name: ["Passion fruit", "باشن فروت"], from: ["tropical and tart", "استوائي وحامض"], color: "#e9a43c" }, blackTea, lemon],
    journey: [
      ["Cold, with a tropical aroma.", "بارد برائحة استوائية."],
      ["Tangy passion fruit over a tea base.", "باشن فروت حامض فوق قاعدة شاي."],
      ["A bright, tart finish.", "نهاية مشرقة وحامضة."],
    ],
    fact: ["Passion fruit is native to southern Brazil, Paraguay and northern Argentina.",
      "موطن الباشن فروت الأصلي جنوب البرازيل والباراغواي وشمال الأرجنتين."],
    insideTitle: ["Tea, fruit and lemon", "شاي وفاكهة وليمون"],
    pairWith: "cheesecake",
    pairNote: ["Tropical tang with creamy cheesecake.", "حموضة استوائية مع تشيز كيك كريمي."],
  },
  "chocolate-milkshake": {
    headline: ["Thick, cold, chocolate rich", "كثيف وبارد وغني بالشوكولاتة"],
    notes: [
      { name: ["Chocolate ice cream", "آيس كريم الشوكولاتة"], from: ["deep and sweet", "عميق وحلو"], color: "#69402b" },
      coldMilk,
    ],
    journey: [
      ["Thick and ice cold.", "كثيف وبارد جداً."],
      ["Creamy chocolate fills every sip.", "تملأ الشوكولاتة الكريمية كل رشفة."],
      ["A rich cocoa finish.", "نهاية غنية بالكاكاو."],
    ],
    fact: ["Milkshakes began in the United States around 1900 and took off once electric blenders arrived.",
      "ظهر الميلك شيك في الولايات المتحدة حوالي عام ١٩٠٠، وانتشر مع ظهور الخلاطات الكهربائية."],
    insideTitle: ["Ice cream and milk", "آيس كريم وحليب"],
    pairWith: "cheesecake",
    pairNote: ["For a full dessert moment.", "للحظة حلوى كاملة."],
  },
  "strawberry-milkshake": {
    headline: ["Thick, fruity, creamy", "كثيف وفاكهي وكريمي"],
    notes: [
      { name: ["Strawberry", "فراولة"], from: ["fresh and fruity", "طازجة وفاكهية"], color: "#da5265" },
      { name: ["Vanilla ice cream", "آيس كريم الفانيليا"], from: ["creamy base", "قاعدة كريمية"], color: "#f0e3c6" },
      coldMilk,
    ],
    journey: [
      ["Thick, cold and pink.", "كثيف وبارد ووردي."],
      ["Strawberry and vanilla cream together.", "الفراولة وكريمة الفانيليا معاً."],
      ["A soft, fruity finish.", "نهاية ناعمة وفاكهية."],
    ],
    fact: ["Botanically, a strawberry is not a berry. It is an accessory fruit.",
      "من الناحية النباتية، الفراولة ليست من التوتيات الحقيقية، بل هي ثمرة كاذبة."],
    insideTitle: ["Ice cream, fruit and milk", "آيس كريم وفاكهة وحليب"],
    pairWith: "cheesecake",
    pairNote: ["Strawberries and cream, in two forms.", "الفراولة والكريمة بشكلين."],
  },
  "vanilla-milkshake": {
    headline: ["Thick, smooth, simply vanilla", "كثيف وناعم بالفانيليا"],
    notes: [
      { name: ["Vanilla ice cream", "آيس كريم الفانيليا"], from: ["sweet and floral", "حلو بطابع زهري"], color: "#f0e3c6" },
      coldMilk,
    ],
    journey: [
      ["Thick and ice cold.", "كثيف وبارد جداً."],
      ["Smooth, creamy vanilla.", "فانيليا ناعمة وكريمية."],
      ["A clean, sweet finish.", "نهاية صافية وحلوة."],
    ],
    fact: ["By weight, vanilla is the second most expensive spice in the world, after saffron.",
      "الفانيليا ثاني أغلى بهار في العالم من حيث الوزن، بعد الزعفران."],
    insideTitle: ["Ice cream and milk", "آيس كريم وحليب"],
    pairWith: "honey-cake",
    pairNote: ["Vanilla and honey, soft and sweet.", "الفانيليا والعسل، ناعمان وحلوان."],
  },
  "honey-cake": {
    headline: ["Honey layers, soft cream", "طبقات عسل وكريمة ناعمة"],
    notes: [
      { name: ["Honey", "عسل"], from: ["warm and floral", "دافئ وزهري"], color: "#d9a441" },
      { name: ["Soft cream", "كريمة ناعمة"], from: ["between the layers", "بين الطبقات"], color: "#f3e6d0" },
      { name: ["Caramel", "كراميل"], from: ["from baked honey", "من العسل المخبوز"], color: "#b9783f" },
    ],
    journey: [
      ["Soft, tender layers.", "طبقات طرية وناعمة."],
      ["Honey sweetness with a creamy filling.", "حلاوة العسل مع حشوة كريمية."],
      ["A warm, caramel finish.", "نهاية دافئة بطعم الكراميل."],
    ],
    fact: ["Layered honey cake is best known as medovik, a Russian classic. Tradition says it was first made for Empress Elizabeth Alexeievna in the 19th century.",
      "تُعرف كيكة العسل ذات الطبقات باسم ميدوفيك، وهي حلوى روسية كلاسيكية، ويُروى أنها صُنعت أول مرة للإمبراطورة إليزابيث ألكسييفنا في القرن التاسع عشر."],
    insideTitle: ["Baked from simple things", "مكونات بسيطة مخبوزة بعناية"],
    pairWith: "americano",
    pairNote: ["Black coffee balances the honey sweetness.", "القهوة السوداء توازن حلاوة العسل."],
  },
  cheesecake: {
    headline: ["Creamy, rich, gently tangy", "كريمي وغني بحموضة لطيفة"],
    notes: [
      { name: ["Cream cheese", "جبن كريمي"], from: ["rich and tangy", "غني وحامض قليلاً"], color: "#f3e6d0" },
      { name: ["Biscuit base", "قاعدة بسكويت"], from: ["crumbly and buttery", "هشة وزبدية"], color: "#b9783f" },
      { name: ["Vanilla", "فانيليا"], from: ["soft and sweet", "ناعمة وحلوة"], color: "#e5d5b0" },
    ],
    journey: [
      ["Crumbly biscuit and cool cream.", "بسكويت هش وكريمة باردة."],
      ["A dense, creamy cheese filling.", "حشوة جبن كثيفة وكريمية."],
      ["A gentle tang at the end.", "حموضة لطيفة في النهاية."],
    ],
    fact: ["Cream cheese was first mass produced around 1873 by William Lawrence, a dairyman in Chester, New York.",
      "بدأ الإنتاج الواسع للجبن الكريمي حوالي عام ١٨٧٣ على يد ويليام لورنس، مربي الأبقار في بلدة تشستر بولاية نيويورك."],
    insideTitle: ["Mostly cream cheese", "جبن كريمي في الغالب"],
    pairWith: "americano",
    pairNote: ["Black coffee cuts through the richness.", "القهوة السوداء توازن الغنى."],
  },
  "mini-pancake": {
    headline: ["Fluffy, small, sweet", "هشة وصغيرة وحلوة"],
    notes: [
      { name: ["Golden batter", "عجينة ذهبية"], from: ["soft and buttery", "طرية وزبدية"], color: "#d9a441" },
      { name: ["Your topping", "إضافتك المفضلة"], from: ["pick your favourite", "اختر ما تحب"], color: "#8a5634" },
    ],
    journey: [
      ["Warm and fluffy.", "دافئة وهشة."],
      ["Soft batter meets your sweet topping.", "تلتقي العجينة الطرية بإضافتك الحلوة."],
      ["A buttery finish.", "نهاية زبدية."],
    ],
    fact: ["In the Netherlands, mini pancakes called poffertjes are cooked in a special pan with shallow round dips.",
      "في هولندا تُطهى فطائر صغيرة تسمى بوفرتيس في مقلاة خاصة ذات تجاويف دائرية ضحلة."],
    insideTitle: ["Flour, milk and eggs", "دقيق وحليب وبيض"],
    pairWith: "caffe-latte",
    pairNote: ["A mellow latte with warm pancakes.", "لاتيه هادئ مع فطائر دافئة."],
  },
  "crepe-ice-cream": {
    headline: ["Soft crepe, cold ice cream", "كريب طري وآيس كريم بارد"],
    notes: [
      { name: ["Thin crepe", "كريب رقيق"], from: ["soft and delicate", "طري ورقيق"], color: "#e2b878" },
      { name: ["Ice cream", "آيس كريم"], from: ["cold and creamy", "بارد وكريمي"], color: "#f3e6d0" },
      { name: ["Sweet toppings", "إضافات حلوة"], from: ["the final touch", "اللمسة الأخيرة"], color: "#8a5634" },
    ],
    journey: [
      ["A thin, soft crepe.", "كريب رقيق وطري."],
      ["Cold, creamy ice cream melts into it.", "يذوب فيه آيس كريم بارد وكريمي."],
      ["A sweet finish from the toppings.", "نهاية حلوة من الإضافات."],
    ],
    fact: ["In France, crepes are traditionally eaten on La Chandeleur, on 2 February.",
      "في فرنسا تُؤكل الكريب تقليدياً في عيد لا شانديلور يوم ٢ فبراير."],
    insideTitle: ["Ice cream wrapped in crepe", "آيس كريم ملفوف بالكريب"],
    pairWith: "americano",
    pairNote: ["Black coffee keeps a sweet dessert light.", "القهوة السوداء تخفف الحلوى الغنية."],
  },
  waffle: {
    headline: ["Golden, crisp, sweet", "ذهبي ومقرمش وحلو"],
    notes: [
      { name: ["Crisp edges", "أطراف مقرمشة"], from: ["golden from the iron", "ذهبية من القالب"], color: "#c98d4f" },
      { name: ["Soft centre", "قلب طري"], from: ["light and warm", "خفيف ودافئ"], color: "#e8cf9a" },
      { name: ["Toppings", "إضافات"], from: ["your choice", "حسب اختيارك"], color: "#69402b" },
    ],
    journey: [
      ["A crisp, golden bite.", "قضمة ذهبية مقرمشة."],
      ["A soft, warm centre.", "قلب طري ودافئ."],
      ["A sweet finish from the toppings.", "نهاية حلوة من الإضافات."],
    ],
    fact: ["The word waffle comes from the Dutch wafel.", "كلمة وافل مأخوذة من الكلمة الهولندية wafel."],
    insideTitle: ["Batter of flour, buttermilk and eggs", "عجينة من الدقيق واللبن والبيض"],
    pairWith: "caffe-latte",
    pairNote: ["A creamy latte with a warm waffle.", "لاتيه كريمي مع وافل دافئ."],
  },
  "belgian-waffle": {
    headline: ["Deep pockets, crisp outside", "تجاويف عميقة وقشرة مقرمشة"],
    notes: [
      { name: ["Crisp crust", "قشرة مقرمشة"], from: ["deep golden", "ذهبية عميقة"], color: "#c98d4f" },
      { name: ["Airy inside", "داخل هش"], from: ["light and fluffy", "خفيف ومنفوش"], color: "#e8cf9a" },
      { name: ["Vanilla", "فانيليا"], from: ["a soft aroma", "رائحة ناعمة"], color: "#e5d5b0" },
    ],
    journey: [
      ["A crisp, deep golden crust.", "قشرة ذهبية مقرمشة."],
      ["A light, airy inside.", "داخل خفيف وهش."],
      ["A soft, sweet finish.", "نهاية ناعمة وحلوة."],
    ],
    fact: ["Belgian waffles became famous in the United States at the 1964 New York World Fair.",
      "اشتهر الوافل البلجيكي في الولايات المتحدة في معرض نيويورك العالمي عام ١٩٦٤."],
    insideTitle: ["Flour, milk and eggs", "دقيق وحليب وبيض"],
    pairWith: "americano",
    pairNote: ["Black coffee and a crisp waffle, simple and good.", "قهوة سوداء ووافل مقرمش، بساطة لذيذة."],
  },
  "vanilla-ice-cream": {
    headline: ["Cold, creamy, classic", "بارد وكريمي وكلاسيكي"],
    notes: [
      { name: ["Vanilla", "فانيليا"], from: ["sweet and floral", "حلوة بطابع زهري"], color: "#e5d5b0" },
      { name: ["Cream", "كريمة"], from: ["rich and smooth", "غنية وناعمة"], color: "#f3e6d0" },
    ],
    journey: [
      ["Ice cold on the tongue.", "بارد جداً على اللسان."],
      ["It melts into smooth, sweet cream.", "يذوب إلى كريمة ناعمة وحلوة."],
      ["A soft vanilla finish.", "نهاية ناعمة بالفانيليا."],
    ],
    fact: ["In 1841, a 12 year old named Edmond Albius found a quick way to hand-pollinate vanilla orchids. Growers still use it.",
      "في عام ١٨٤١ ابتكر إدمون ألبيوس، وكان في الثانية عشرة، طريقة سريعة لتلقيح زهرة الفانيليا يدوياً، وما زال المزارعون يستخدمونها."],
    insideTitle: ["Cream, milk and sugar", "كريمة وحليب وسكر"],
    pairWith: "caffe-latte",
    pairNote: ["Ice cream and coffee, an easy classic.", "آيس كريم وقهوة، ثنائي كلاسيكي سهل."],
  },
  "vanilla-saffron-ice-cream": {
    headline: ["Floral saffron, creamy vanilla", "زعفران زهري وفانيليا كريمية"],
    notes: [
      { name: ["Saffron", "زعفران"], from: ["floral and golden", "زهري وذهبي"], color: "#e0a23a" },
      { name: ["Vanilla", "فانيليا"], from: ["soft and sweet", "ناعمة وحلوة"], color: "#e5d5b0" },
      { name: ["Cream", "كريمة"], from: ["rich and smooth", "غنية وناعمة"], color: "#f3e6d0" },
    ],
    journey: [
      ["Ice cold, with a golden aroma.", "بارد جداً برائحة ذهبية."],
      ["Creamy vanilla with floral saffron.", "فانيليا كريمية مع زعفران زهري."],
      ["A warm, fragrant finish.", "نهاية دافئة وعطرة."],
    ],
    fact: ["Saffron ice cream is a Persian classic called bastani, often made with rose water and pistachios.",
      "آيس كريم الزعفران حلوى فارسية كلاسيكية تسمى بستني، وغالباً ما تُحضّر بماء الورد والفستق."],
    insideTitle: ["Cream, milk, sugar and saffron", "كريمة وحليب وسكر وزعفران"],
    pairWith: "americano",
    pairNote: ["Black coffee next to a fragrant scoop.", "قهوة سوداء بجانب كرة عطرة."],
  },
};
