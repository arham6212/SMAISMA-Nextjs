# SMAISMA preparation motion

## First release

Spanish Latte is the first complete GSAP experience. The existing homepage feature and product-detail link both lead to `/prepare/spanish-latte`. It runs through ice, sweet milk, espresso and the finished drink. It uses four matched illustrated stills of the same glass (`soft-ice`, `soft-milk`, `soft-espresso`, `soft-latte`). Milk rises from the bottom and espresso spreads from the top through a soft reveal, with the vessel and countertop held in place. The last stage dissolves into the finished marbling. A quarter-second of GSAP scrub smoothing absorbs small wheel jumps. A visible flowing stream or moving pitcher would require matched footage or a rendered sequence.

The scroll position controls the playhead in both directions. Users can also move one stage at a time with the previous and next buttons. The caption follows the same stage. Arabic keeps the physical shot orientation and mirrors the interface. Reduced-motion and short viewports use the same images and controls in a step-by-step view.

## How products share the engine

| Piece | Responsibility |
| --- | --- |
| `lib/preparation-scenes.ts` (attached in `lib/catalogue.ts`) | Optional preparation entry with two or more ordered stages. Each has English and Arabic labels and a WebP name. Add a localized experience title for a product that needs its own heading, an incoming scroll weight for timing, a `rise` or `sink` reveal for a matched pair, or framing offsets for a crop that needs alignment. An omitted reveal uses a crossfade. |
| `components/preparation.tsx` | Shared portrait viewer, captions, navigation and fallback. Starts GSAP only on the selected preparation screen after its images can be decoded and the viewport and motion preference allow it. |
| `lib/preparation-motion.ts` | One reversible timeline and ScrollTrigger. Reveals matched frames using counter-moving transforms and a soft mask, or blends adjacent frames with opacity. It maps the playhead to the caption and reverts the animation and trigger when the component leaves the page. |
| Product detail and prepare route | A catalogue entry enables the product-detail link and its static preparation route. New stages use the existing component without product-specific timeline code. |

A regular stage weight of `1` is the baseline. A higher value gives the transition more scroll distance. The first shot starts at zero. The final shot holds after the last transition. Framing values are percentage offsets and a scale multiplier. Treat these as small alignment corrections during export review.

## Product storyboards

The café should confirm ingredients, order and product names before the storyboards go live.

| Product | Suggested sequence | What needs to stay aligned | Motion treatment |
| --- | --- | --- | --- |
| Spanish Latte | Ice → sweet milk → espresso → finished glass | Glass rim, glass base, ice position and countertop | Four matched stills with rising milk, sinking espresso and a final dissolve. |
| Mojito | Lime and mint → ice → carbonated pour → garnish → finished glass | Highball rim, fruit placement and liquid line | Reuse the upward reveal for a rising liquid line. Capture a short matched sequence if individual bubbles or a visible stream matter. |
| V60 | Rinsed filter and grounds → bloom → spiral pour → drawdown → served coffee | Dripper and server. Keep the overhead or three-quarter angle for the full brewing shot. | Give bloom and drawdown more scroll distance. Use matched footage for a spiral kettle stream that needs to be visible throughout. |
| Espresso-based coffee | Dose and tamp → extraction → milk or foam where applicable → finished cup | Portafilter, cup placement and rim profile | Give extraction the longest hold. A flat white or cappuccino can add a matched milk or foam sequence. |
| Arabic coffee | Dallah → pour into finjan → served cup | Dallah spout and finjan placement | Use a short sequence centered on the pour and serving ritual. |
| Matcha | Sift → whisk → pour or layer → finished glass | Whisk bowl and glass placement | Use a matched whisk sequence only if the motion adds detail the stills miss. |
| Mini Muhalla and other sweets | Base → layer or fill → drizzle or topping → plated reveal | Plate or dessert-cup center and work surface | Supply a localized title such as “How It’s Made”. Give the build and topping separate stages, with the plated result as the last frame. |
| Seasonal items | Setup → defining preparation action → serving reveal | Main object and camera angle | Three strong shots are enough for products with a short story. |

## Asset production

1. Pick the vessel or plate, a portrait crop close to 4:5, and a single lighting setup. Shoot a clean starting frame and a finished frame under the same conditions.
2. Lock tripod, lens, focus, exposure and white balance. Mark the rim and base of the glass or the center of the plate against a reference overlay. Frame hands, a kettle or a pitcher so each can enter without shifting the subject.
3. Capture the stable visual state before and after each action. For a hero pour, crack or drizzle, also capture a matched run of frames covering the action. Review neighboring stills overlaid at 50% opacity and correct common landmarks before export.
4. Export WebPs sized for the portrait panel. Start with the README standard budget of 300–700 KB for the entire selected sequence. Review real-device sharpness before increasing it. Spanish Latte currently uses four 561 × 701 WebPs totaling 67,710 bytes. Their uncompressed pixel data is about 6.3 MB at four bytes per pixel, before compositor overhead.
5. Add the catalogue record, confirm the product-detail link and direct route, and test forward, reverse and direct selection in both languages. Check the first frame on a slow connection and the final stage on a phone. Confirm the home and menu requests contain no preparation-image downloads.

## Why this playback works

| Approach | When to use it | Cost and limits |
| --- | --- | --- |
| Crossfade matched stills | Finishing, serving and transitions between stable states | Small payload and smooth opacity. Camera or subject drift becomes a visible double edge during the blend. |
| Directional reveal between matched stills | A rising liquid line, a dark layer entering from above, or a dessert layer building in place | Four Spanish Latte assets can show a continuous transition under a fixed camera. The effect depends on alignment and cannot reproduce a moving pitcher or natural turbulence. |
| Pre-rendered frame sequence on canvas | Visible pouring, large garnish movement, V60 spirals or other changing geometry | Gives scroll precise frame control in both directions. Needs more transfer and decode memory. Start with a poster and a compact mobile sequence. Measure decoded memory, dropped frames, and first-load behavior before using it across the catalogue. |
| Video scrubbing | A hero sequence already available as footage | Benchmark seeking and reverse playback on iOS Safari and Android before choosing it. The first Spanish Latte release has no video dependency. |

GSAP ScrollTrigger ties playback to native scroll and supports a short catch-up time. The shared viewer animates transforms and opacity so motion can avoid repainting the layout on each scroll step. For footage-driven scenes, GSAP's image-sequence example draws the requested frame to a single canvas. [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) · [Animation performance](https://web.dev/articles/animations-overview) · [GSAP canvas sequence](https://gsap.com/docs/v3/HelperFunctions/helpers/imageSequenceScrub/)

For a real café shoot, use a locked tripod, one lens and exposure, continuous lighting, and position marks for the vessel. Record a clean starting and ending plate before moving props. [Food photography guide](https://www.manfrotto.com/media/downloadable/manual/Manfrotto_Food_Photography_Ebook.pdf#page=14) · [Glass beverage lighting](https://digitalfoodworks.com/food-photography/2018/small-glass-beverage-lighting.asp)

## Spanish Latte art direction

The source sheet was created with built-in image generation and saved as `generated_images/exec-e538adec-4dd9-401c-ab08-e239c42b22b1.png`. That sheet produced the earlier photographic set, which has since been replaced by the illustrated `soft-*` WebPs under `public/images/preparation/spanish-latte/`.

> Create a high-resolution 2 × 2 contact sheet of four macro photographs from the same locked cinema camera and dark walnut café set. Give it four equal panels with no gutters, outlines, labels, or lettering. Keep the camera position, backdrop, lighting, counter, glass, rim, base, and ice aligned. Use a centered clear heavy-bottom rocks tumbler, seen from slightly above the rim, with the whole base visible. Use a low-key espresso-brown wall, warm directional light, subdued walnut reflections, restrained ivory and caramel, natural condensation, and realistic refraction. Show ice in the upper left, sweet ivory milk around the ice in the upper right, espresso tendrils entering the cream in the lower left, and a finished caramel-marble Spanish Latte in the lower right. Use one unbranded vessel per panel, with no hands, pitcher, saucer, or camera change.

## Rollout and acceptance

1. **Spanish Latte.** Approve the glass alignment and pacing on a phone and desktop. Confirm wheel, touch or trackpad scrolling, keyboard controls, reverse playback, reduced motion and a clean remount after going Back.
2. **Mojito.** Validate the same implementation with a different vessel, stage count and emphasis. Reuse the default viewer and set only the images, bilingual captions, timing and the optional reveal.
3. **V60 and Mini Muhalla.** Validate a brewing tool and a plated or layered dessert using the same viewer. This checks the crop and copy across different subjects.
4. **Remaining coffees and seasonal products.** Prioritize the café's most important products. Publish each preparation link once that product has a complete, approved set of visuals.
5. **Premium motion if justified by the footage.** Extend the shared renderer to accept a pre-rendered frame sequence inside a stage, driven by the same GSAP playhead. Keep a first and last still for reduced-motion playback. Use separate transparent assets for garnish or toppings only where they improve depth. Check decoded memory and frame rate on a mid-range phone before expanding the format. The README premium budget is 1–3 MB for the selected experience.

Keep one active timeline. Leave the product and home entry points lightweight. Check that the image or GSAP failure path still offers step controls, and that revisiting a preparation route does not leave duplicate triggers or stale caption state.
