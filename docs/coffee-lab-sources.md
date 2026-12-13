# Coffee Lab sources

Copy in `lib/coffee-lab-content.ts` and `components/coffee-lab.tsx` is general coffee knowledge. It makes no claim about SMAISMA's own beans, roast or grind. Roast markers reuse the "typical" bean profiles in `lib/product-stories.ts` (sourced in `docs/product-stories-sources.md`).

## Derived from the menu data (no outside source)

- Ratio playground: each menu coffee's proportions come from `variants[0].ingredientLayers` (espresso, water, milk, milk foam, plus one sweet layer). The closest drink is the smallest difference in proportions; a different sweetener counts as a half mismatch. The readout and the espresso-to-milk ratio use `referenceQuantities` (reference estimates, pending SMAISMA confirmation). Layer heights are illustrative.
- Flavour wheel: families are grouped from `taste` scores (editorial 0 to 5 estimates), `tags` and `category` in `smaisma-menu.json`, over the comparable drinks.
- Hot V60 and iced V60 amounts and the water/ice bar: `referenceQuantities` and `referenceQuantitiesByTemperature.iced` of `filtered-coffee`.

## 1. From cherry to cup

| Claim | Source |
| --- | --- |
| A coffee bean is the seed of the coffee cherry | https://www.aboutcoffee.org/origins/what-is-coffee |
| Most cherries hold two seeds, flat sides together (peaberries hold one) | https://en.wikipedia.org/wiki/Coffee_bean, https://pages.uoregon.edu/chendon/coffee_literature/old_literature/2012%20Coffee%20Emerging%20Health%20Effects%20and%20Disease%20Prevention,%20Coffee%20Constituents,%20Chapter%202.pdf |
| Natural process dries the whole cherry; fuller body, sweet and fruity. Washed removes the pulp first; often described as clean, with floral or citrus notes | http://www.aboutcoffee.org/beans/processes, https://perfectdailygrind.com/2024/07/washed-vs-natural-processing-favouritism-in-specialty-coffee |
| Green beans are hard and smell grassy; roasting takes them over 400 °F (≈204 °C) | https://www.aboutcoffee.org/beans/roasts |
| Browning (Maillard) reactions create roasted aroma | https://sca.coffee/sca-news/coffee-decoded-9-fresh-coffee |
| Ground coffee loses CO₂ and aroma in minutes; "fresh" for about an hour after grinding | https://sca.coffee/sca-news/coffee-decoded-9-fresh-coffee |
| SCA brewing temperature 90 to 96 °C | https://sca.coffee/s/SCA_Standard_310-2021.pdf |

## 2. Roast slider

| Claim | Source |
| --- | --- |
| Light: light brown, matte, no oil, most acidic, roasted taste subtle; blonde or cinnamon roast | https://www.aboutcoffee.org/beans/roasts |
| Medium: medium brown, non-oily, stronger flavour; called American roast | https://www.aboutcoffee.org/beans/roasts |
| Dark: shiny black, oily, pronounced bitterness, less acidic; French and Italian roast | https://www.aboutcoffee.org/beans/roasts |
| City roast is a medium roast | https://uwyoextension.org/uwnutrition/newsletters/understanding-different-coffee-roasts |
| Typical notes: light fruity/floral/tea-like, medium caramel/nutty/chocolate, dark bittersweet chocolate/smoky/toasty; body light to full | http://tapestrycoffeemn.com/blogs/news/what-does-roast-level-in-coffee-really-mean, https://www.bbc.co.uk/food/articles/coffee_flavour |
| Lighter roasts keep more of a coffee's own (origin) character | https://www.aboutcoffee.org/beans/roasts |
| Roast level is the strongest driver of flavour | https://sca.coffee/sca-news/coffee-decoded-3-roast-level-consumers |
| Light roasts have slightly more caffeine; bold taste is not caffeine | https://www.aboutcoffee.org/beans/roasts |

The acidity, body, bitterness and origin bars are an illustrative straight-line scale between these descriptions, labelled as such on the page.

## 3. Grind size

| Claim | Source |
| --- | --- |
| Finer grounds expose more surface and extract faster; finer beds also slow the flow | https://www.drinktrade.com/blogs/how-to/coffee-grind-size-chart |
| Turkish: finest, powder; espresso: fine; pour-over: medium-fine; French press: coarse | https://www.drinktrade.com/blogs/how-to/coffee-grind-size-chart, https://coffeehow.co/coffee-grind-chart |
| Texture comparisons (flour, powdered sugar, table salt, sea salt) | https://jayarr.coffee/blog/coffee-grind-size-guide-what-grind-for-every-brew-method, https://www.kitchenaid.com/countertop-appliances/pinch-of-help/coffee-grind-size |
| Turkish coffee is simmered with the grounds, which stay in the cup | https://honestcoffeeguide.com/coffee-grind-size-chart/ |
| Espresso about 25 to 30 s; pour-over about 2½ to 3½ min; French press about 4 min | https://coffeehow.co/coffee-grind-chart, https://www.greenplantation.com/a/ground-as-a-basic-good-coffee, https://sca.training/howtocoffee/2018/7/21/introduction-to-coffee-module-posted |
| Sour and thin: grind finer. Bitter: grind coarser | https://www.drinktrade.com/blogs/how-to/coffee-grind-size-chart |

## 4. Myth or fact

| Card | Answer | Source |
| --- | --- | --- |
| Coffee beans are seeds of a fruit | Fact | https://www.aboutcoffee.org/origins/what-is-coffee |
| Darker roasts have much more caffeine | Myth | https://www.aboutcoffee.org/beans/roasts |
| One espresso shot has more caffeine than a cup of filter coffee | Myth: about 63 mg in 1 oz (30 mL) espresso vs about 96 mg in 8 oz (237 mL) brewed | https://www.mayoclinic.org/healthy-lifestyle/nutrition-and-healthy-eating/in-depth/caffeine/art-20049372 |
| Brew with water at a rolling boil | Myth: 90 to 96 °C | https://sca.coffee/s/SCA_Standard_310-2021.pdf |
| Robusta has about twice the caffeine of Arabica | Fact: green Arabica 0.9 to 1.3 %, Robusta 1.5 to 2.5 % dry weight (Farah) | https://pages.uoregon.edu/chendon/coffee_literature/old_literature/2012%20Coffee%20Emerging%20Health%20Effects%20and%20Disease%20Prevention,%20Coffee%20Constituents,%20Chapter%202.pdf, https://pmc.ncbi.nlm.nih.gov/articles/PMC8228209 |

## Kept from the previous Coffee Lab

The 1:2 espresso brew ratio lesson, the flat white versus cappuccino foam lesson, the flash brew explanation, the bloom tip and the three-pass tasting guide are unchanged copy from the earlier page.
