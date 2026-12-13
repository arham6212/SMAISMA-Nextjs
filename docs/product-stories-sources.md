# Product story sources

Copy in `lib/product-stories.ts` describes the standard profile of each drink or dessert type. It is not SMAISMA's own recipe and makes no claim about SMAISMA's beans. The bean card is labelled as typical and points guests to the barista.

## Derived from the menu data (no outside source)

- Taste rings: `taste` and `properties` scores in `smaisma-menu.json` (editorial 0 to 5 estimates).
- Chips: temperatures from `customerConfirmed.temperatures`, else the reference `variants`; size from variant `volumeMl` (estimates); "Contains ..." hints from the listed `ingredients` and reference recipe only. Never a "free from" claim.
- What is inside: shares computed from `referenceQuantities` (external recipe models, pending SMAISMA confirmation). Ice and unmeasured items are left out; more than five items are grouped as "Other".
- Perfect with: the product's own `pairings` (editorial).

## Typical bean profiles

- Espresso blends are usually built on Brazilian coffee, often with Colombian or Central American coffees; chocolate and nut notes, low acidity, medium to dark roast: https://coffeeresearch.org/espresso/espressoblending.htm, https://www.craftcoffeeguru.com/what-are-espresso-blends/, https://www.espressoklinik.ch/en/guides/coffee-beans-roast-and-origin/
- Turkish coffee: powder-fine grind, medium or medium-dark roast; Brazil is a common base: https://en.wikipedia.org/wiki/Turkish_coffee, https://library.sweetmarias.com/blending/
- Gulf Arabic coffee: Arabica, light golden roast, cardamom, light tea-like body: https://en.wikipedia.org/wiki/Arabic_coffee, https://www.qatartourism.com/en/news-and-media/press-releases/qntc-reveals-10-surprising-facts-about-arabic-coffee, https://yasmacoffee.ca/blogs/news/lebanese-vs-turkish-vs-arabic-coffee
- Pour-over: lighter roasts and single origins show fruit and floral notes: https://www.espressoklinik.ch/en/guides/coffee-beans-roast-and-origin/

## Did you know facts

| Product | Fact | Source |
| --- | --- | --- |
| Espresso | Angelo Moriondo, Turin, espresso machine patent 1884 | https://en.wikipedia.org/wiki/Espresso_machine |
| Americano | Means American coffee; popular WWII GI story | https://en.wikipedia.org/wiki/Caff%C3%A8_americano |
| Flat white | Australia and New Zealand, 1980s; Sydney review 1983 | https://en.wikipedia.org/wiki/Flat_white |
| Cortado | From Spanish cortar, to cut | https://en.wikipedia.org/wiki/Cortado |
| Turkish coffee | UNESCO Intangible Cultural Heritage | https://en.wikipedia.org/wiki/Turkish_coffee |
| Cappuccino | Named after the Capuchin friars' habits | https://en.wikipedia.org/wiki/Cappuccino |
| Caffe latte | Latte means milk; ordering a latte in Italy gets milk | https://en.wikipedia.org/wiki/Latte |
| V60 | V-shaped cone with a 60 degree angle | https://global.hario.com/v60/v60series.html |
| Spanish latte | Gail Borden's first condensed milk factory, 1856 | https://en.wikipedia.org/wiki/Condensed_milk |
| Spanish cortado | Cafe bombon, espresso with condensed milk, Valencia | https://www.tasteatlas.com/cafe-bombon, https://www.foodrepublic.com/1736275/spain-coffee-bombon-sweetened-condensed-milk |
| Pistachio latte | Ripe pistachio shells split partly open with a pop | https://en.wikipedia.org/wiki/Pistachio |
| Lotus latte | Lotus Bakeries founded 1932 in Belgium | https://en.wikipedia.org/wiki/Lotus_Bakeries |
| White mocha | White chocolate has no cocoa solids | https://en.wikipedia.org/wiki/White_chocolate |
| Mocha | Named after the Yemeni port of Mokha | https://en.wikipedia.org/wiki/Caff%C3%A8_mocha |
| Hot chocolate | Maya drank cacao 2,500 to 3,000 years ago | https://en.wikipedia.org/wiki/Hot_chocolate |
| Matcha | Shade-grown leaves; colour and umami | https://en.wikipedia.org/wiki/Matcha |
| Boba coffee | Taiwan, 1980s; tapioca from cassava | https://en.wikipedia.org/wiki/Bubble_tea, https://en.wikipedia.org/wiki/Tapioca |
| Arabic coffee | UNESCO 2015, Qatar among nominating states | https://ich.unesco.org/en/RL/arabic-coffee-a-symbol-of-generosity-02111 |
| Teapot | Black and green tea from Camellia sinensis; black is more oxidised | https://en.wikipedia.org/wiki/Black_tea |
| Mineral water | Calcium and magnesium in water | https://en.wikipedia.org/wiki/Mineral_water |
| Strawberry mojito | Strawberry "seeds" are achenes | https://en.wikipedia.org/wiki/Strawberry |
| Blueberry mojito | Commercial blueberries native to North America | https://en.wikipedia.org/wiki/Blueberry |
| Watermelon mojito | Mojito is a Cuban drink | https://en.wikipedia.org/wiki/Mojito |
| Pomegranate mojito | Domesticated on the Iranian plateau about 5,000 years ago | https://en.wikipedia.org/wiki/Pomegranate |
| Peach iced tea | Peaches first domesticated in China, Neolithic | https://en.wikipedia.org/wiki/Peach |
| Strawberry iced tea | Blechynden, 1904 World's Fair, St. Louis | https://en.wikipedia.org/wiki/Iced_tea |
| Passion fruit iced tea | Native to southern Brazil, Paraguay, northern Argentina | https://en.wikipedia.org/wiki/Passiflora_edulis |
| Chocolate milkshake | US origin around 1900; electric blenders | https://en.wikipedia.org/wiki/Milkshake |
| Strawberry milkshake | Strawberry is an accessory fruit, not a botanical berry | https://en.wikipedia.org/wiki/Strawberry |
| Vanilla milkshake | Second most expensive spice after saffron | https://en.wikipedia.org/wiki/Vanilla |
| Honey cake | Medovik tradition, Empress Elizabeth Alexeievna | https://en.wikipedia.org/wiki/Medovik |
| Cheesecake | Cream cheese mass produced around 1873, Chester, New York | https://en.wikipedia.org/wiki/Cream_cheese |
| Mini pancake | Poffertjes pan with shallow indentations | https://en.wikipedia.org/wiki/Poffertjes |
| Crepe with ice cream | Crepes on La Chandeleur, 2 February | https://en.wikipedia.org/wiki/Cr%C3%AApe |
| Waffle | From Dutch wafel | https://en.wikipedia.org/wiki/Waffle |
| Belgian waffle | Popularised at the 1964 New York World's Fair | https://en.wikipedia.org/wiki/Belgian_waffle |
| Vanilla ice cream | Edmond Albius, hand pollination, 1841 | https://en.wikipedia.org/wiki/Edmond_Albius |
| Vanilla saffron ice cream | Bastani: saffron, rose water, pistachios | https://en.wikipedia.org/wiki/Bastani |
