# SMAISMA preparation motion

## First release

Spanish Latte has five stops covering the chilled glass, ice, sweet milk, espresso and stir. The sweet milk stage includes two distinct pours. GSAP maps native scroll to the Canvas 2D compositor in `lib/spanish-latte.ts`.

The scroll position controls the playhead in both directions. Users can also move one stage at a time with the previous and next buttons. The caption follows the same stage. Play and pause are available in the animated view; scrolling or swiping interrupts playback. Arabic keeps the physical shot orientation and mirrors the interface. Reduced-motion and short viewports use the same images and controls in a step-by-step view.

## Hot and iced V60

Both V60 routes use the same weighted scroll and playback controls as Spanish Latte. The five positions in `lib/v60.ts` follow the prepared filter, bloom, spiral pour, drawdown and serve steps. The iced recipe starts with ice already in the server. Each temperature uses its own 32-frame fill sheet in `public/images/preparation/v60/studio`. Each tile measures 360 × 256 pixels, four per row. Shared artwork includes the four cone states, gooseneck kettle, reflection and steam. The server moves up 120 pixels after the lift. The official wordmark follows the same offset. Static images numbered 0–4 handle reduced motion and small screens.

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
| Spanish Latte | Ice → sweet milk → espresso → finished glass | Glass rim, glass base, ice position and countertop | Cropped liquid frames and independent ice, pour and spoon layers. |
| Mojito | Lime and mint → ice → carbonated pour → garnish → finished glass | Highball rim, fruit placement and liquid line | Reuse the upward reveal for a rising liquid line. Capture a short matched sequence if individual bubbles or a visible stream matter. |
| V60 | Rinsed filter and grounds → bloom → spiral pour → drawdown → served coffee | Dripper and server. Keep the overhead or three-quarter angle for the full brewing shot. | Move the kettle and water together. Let the drips slow, lift the dripper and centre the server. |
| Espresso-based coffee | Dose and tamp → extraction → milk or foam where applicable → finished cup | Portafilter, cup placement and rim profile | Give extraction the longest hold. A flat white or cappuccino can add a matched milk or foam sequence. |
| Arabic coffee | Dallah → pour into finjan → served cup | Dallah spout and finjan placement | Use a short sequence centered on the pour and serving ritual. |
| Matcha | Sift → whisk → pour or layer → finished glass | Whisk bowl and glass placement | Use a matched whisk sequence only if the motion adds detail the stills miss. |
| Mini Muhalla and other sweets | Base → layer or fill → drizzle or topping → plated reveal | Plate or dessert-cup center and work surface | Supply a localized title such as “How It’s Made”. Give the build and topping separate stages, with the plated result as the last frame. |
| Seasonal items | Setup → defining preparation action → serving reveal | Main object and camera angle | Three strong shots are enough for products with a short story. |

## Asset production

1. Pick the vessel or plate, a portrait crop close to 4:5, and a single lighting setup. Shoot a clean starting frame and a finished frame under the same conditions.
2. Lock tripod, lens, focus, exposure and white balance. Mark the rim and base of the glass or the center of the plate against a reference overlay. Frame hands, a kettle or a pitcher so each can enter without shifting the subject.
3. Capture the stable visual state before and after each action. For a hero pour, crack or drizzle, also capture a matched run of frames covering the action. Review neighboring stills overlaid at 50% opacity and correct common landmarks before export.
4. Export WebPs sized for the portrait panel. Start with the README standard budget of 300–700 KB for the entire selected sequence. Review real-device sharpness before increasing it. Spanish Latte uses a base plate and two compact sheets.
5. Add the catalogue record, confirm the product-detail link and direct route, and test forward, reverse and direct selection in both languages. Check the first frame on a slow connection and the final stage on a phone. Confirm the home and menu requests contain no preparation-image downloads.

## Why this playback works

| Approach | When to use it | Cost and limits |
| --- | --- | --- |
| Crossfade matched stills | Finishing, serving and transitions between stable states | Small payload and smooth opacity. Camera or subject drift becomes a visible double edge during the blend. |
| Directional reveal between matched stills | A rising liquid line, a dark layer entering from above, or a dessert layer building in place | Matched stills can show a continuous transition under a fixed camera. The effect depends on alignment and cannot reproduce a moving pitcher or natural turbulence. |
| Pre-rendered frame sequence on canvas | Visible pouring, large garnish movement, V60 spirals or other changing geometry | Gives scroll precise frame control in both directions. Needs more transfer and decode memory. Start with a poster and a compact mobile sequence. Measure decoded memory, dropped frames, and first-load behavior before using it across the catalogue. |
| Video scrubbing | A hero sequence already available as footage | Benchmark seeking and reverse playback on iOS Safari and Android before choosing it. The first Spanish Latte release has no video dependency. |

GSAP ScrollTrigger ties playback to native scroll and supports a short catch-up time. The shared viewer animates transforms and opacity so motion can avoid repainting the layout on each scroll step. For footage-driven scenes, GSAP's image-sequence example draws the requested frame to a single canvas. [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) · [Animation performance](https://web.dev/articles/animations-overview) · [GSAP canvas sequence](https://gsap.com/docs/v3/HelperFunctions/helpers/imageSequenceScrub/)

For a real café shoot, use a locked tripod, one lens and exposure, continuous lighting, and position marks for the vessel. Record a clean starting and ending plate before moving props. [Food photography guide](https://www.manfrotto.com/media/downloadable/manual/Manfrotto_Food_Photography_Ebook.pdf#page=14) · [Glass beverage lighting](https://digitalfoodworks.com/food-photography/2018/small-glass-beverage-lighting.asp)

## Spanish Latte production notes

Two original image sheets supply the six locked-camera drink states and four transparent props. The previous ice photo remains available to other drinks under coffees/tumbler-ice. The official SVG stays in the shared Wordmark component. Only the liquid interior changes between frames, so the camera and glass edges remain fixed. Earlier full-photo dissolves doubled the falling ice and skipped the condensed milk pour.

- `pour-sequence.webp` stores 64 crops, eight across, each 240 × 230. Draw at (104, 208) with size 300 × 288 on the 512 × 640 glass. Frames 0, 9, 29, 46 and 63 correspond to ice, condensed milk, cold milk, espresso and the finished drink. The syrup and milk share one caption. The fill line follows the curved glass base. The espresso plume expands downwards, then curls during the stir. These are authored approximations of fluid movement.
- The five falling cubes use individual masks from frame zero of the pour sheet. They settle at their original coordinates. The first cube borrows a partially hidden top face from its neighbor. `pour-tools.webp` contains condensed milk, fresh milk, espresso and a steel bar spoon. Condensation is part of the glass artwork. The separate stream, ice and spoon layers move at the display cadence. The timeline owns time in both directions, with no independent animation loop.
- The normal animated path requests about 615 KiB of WebPs, including the glass. Decoded RGBA pixels for the two sheets, the glass and one canvas cost about 16.4 MiB before browser overhead. Reduced motion and short screens skip the sheets and use individual stills. The selected product alone imports the compositor.
- For another beverage, reuse the weighted GSAP playhead and supply a renderer for its stage positions. Capture the empty vessel first, register every frame to the same rim and base, and keep the logo separate. Recheck coordinates if changing the vessel.

### Technique selection

| Method | Decision for this shot |
| --- | --- |
| GSAP with separate photos | Good timing and simple controls. Whole-frame opacity creates ghosting when the ice moves. |
| Three.js and WebGL | Strong refraction in moving cameras. A fixed angle gives little return for the geometry, material tuning and mobile GPU work. |
| Transparent pre-rendered sequence | Good detail and arbitrary seeking. Full-size RGBA frames cost more memory than cropped opaque liquid and a shared transparent prop sheet. |
| Scroll-controlled video | Suitable for filmed motion. Frame-accurate backward seeking adds encoding and device testing work. |
| Procedural Canvas 2D | Good for object trajectories. Drawing the crema and reflections entirely from primitives loses photographic detail. |
| GSAP, Canvas 2D and cropped WebPs | Selected for direct seeking, a stationary camera, bounded image memory and no new runtime dependency. |

### Reference review

Mobile cost and implementation effort are estimates for reproducing the technique. No performance benchmarks were run. Case studies and galleries are visual references only. No third-party assets or demo code were imported.

| Reference | Visual direction and realism | Mobile cost / effort | Availability and rights |
| --- | --- | --- | --- |
| [Bellevoye, PHA5E](https://www.pha5e.com/en/projects/bellevoye/) | Luminous whisky reveal with frame-by-frame detail. Closest product pacing. | Medium / medium | Case study only |
| [Espresso over ice, Nguyen Duc Toan](https://www.pexels.com/photo/pouring-fresh-espresso-over-iced-latte-32681655/) | Photographic reference for stream contact and coffee contrast. Single angle. | Low / high to animate | Download, Pexels license |
| [GSAP sequence, CodePen](https://codepen.io/GreenSock/pen/QWYdgjG) | Canvas playhead pattern. Realism depends on frame capture. | Medium / low | Public demo, supply own imagery |
| [Awwwards coffee collection](https://www.awwwards.com/websites/coffee/) | Art direction and spacing across coffee sites. Mixed fidelity. | Varies / varies | Gallery only |
| [Ceremony Coffee, Drexler](https://drxlr.com/ceremony-coffee-nominated-for-awwwards-ecommerce-of-the-year/) | Editorial coffee merchandising. Useful for keeping the product dominant. | Low / medium | Case study only |
| [Mount, Wexora](https://www.wexora.io/work/mount) | A dimensional café narrative. More scene movement than a recipe needs. | High / high | Case study only |
| [GSAP Showcase](https://gsap.com/showcase/) | Product choreography, especially the Walkman feature. Fidelity varies by project. | Varies / varies | Showcase only |
| [Anatomy of Dreams, Colla](https://work.collastudio.com/work/anatomy-of-dreams/) | Fine reflective perfume detail and guided exploration. | High / high | Case study only |
| [Barrier+, NG+](https://ngplus.studio/works/barrier-plus) | Sculpted skincare bottle, scroll rotation and fluid distortion. | High / high | Case study only |
| [Three.js transmission](https://threejs.org/examples/webgl_materials_physical_transmission.html) | Clear glass response to light. Needs custom ice and liquid. | High / high | Example, check individual asset rights |
| [Codrops, multiside refraction](https://tympanus.net/codrops/2019/10/29/real-time-multiside-refraction-in-three-steps/) | Convincing depth through multiple surfaces. | High / high | Tutorial, no beverage assets |
| [Codrops, glass and plastic](https://tympanus.net/codrops/2021/10/27/creating-the-effect-of-transparent-glass-and-plastic-in-three-js/) | Controlled highlights and transparency. Useful for the tumbler lip. | Medium–high / high | Tutorial, verify demo rights before reuse |
| [Codrops, fluid distortion](https://tympanus.net/codrops/2022/04/11/creating-a-fluid-distortion-animation-with-three-js/) | Expressive displacement. Restrict to the liquid to preserve straight glass edges. | Medium / medium | Tutorial only |
| [Codrops, WebGPU fluids](https://tympanus.net/codrops/2025/02/26/webgpu-fluid-simulations-high-performance-real-time-rendering/) | Detailed water motion. Milk needs different shading and viscosity. | High / high | Technical article only |
| [Blender diffusion](https://docs.blender.org/manual/en/latest/physics/fluid/type/domain/liquid/diffusion.html) | Viscosity and surface tension for thicker pours. | Low after baking / high | Manual, no assets. Search-indexed page, direct retrieval failed |
| [Sketchfab, Piano_miles](https://sketchfab.com/3d-models/ice-cubes-b93e0a52aa9148908ebcdfbea6141f82) | Ice geometry needs matching light and glass materials. | Medium / medium | Download, CC BY |
| [Poly Haven Studio Small 08](https://polyhaven.com/a/studio_small_08) | Softbox reflections and warm, soft studio illumination. | Low baked / medium | HDRI, CC0 |
| [BlenderKit / Blendkit ice](https://www.blendkit.com/asset-gallery-detail/4affcfc8-c1fe-4a56-8988-9aeeee6cb000/) | Frost and internal cracks. Cool tint would need grading. | Low baked / medium | Free material listing, verify license before use |
| [Coffee Loader, Rive](https://rive.app/marketplace/3744-7840-coffee-loader/) | Independent layers and blend states. Stylized illustration. | Low / medium | Remix and download, CC BY |
| [Coffee cup, LottieFiles](https://lottiefiles.com/free-animation/coffeecup-587HUQd1mY) | Clear pour loop, limited glass realism. | Low / low | Download, Lottie Simple License |


## Rollout and acceptance

1. **Spanish Latte.** Approve the glass alignment and pacing on a phone and desktop. Confirm wheel, touch or trackpad scrolling, keyboard controls, reverse playback, reduced motion and a clean remount after going Back.
2. **Mojito.** Validate the same implementation with a different vessel, stage count and emphasis. Reuse the default viewer and set only the images, bilingual captions, timing and the optional reveal.
3. **V60 and Mini Muhalla.** Validate a brewing tool and a plated or layered dessert using the same viewer. This checks the crop and copy across different subjects.
4. **Remaining coffees and seasonal products.** Prioritize the café's most important products. Publish each preparation link once that product has a complete, approved set of visuals.
5. **Premium motion if justified by the footage.** Extend the shared renderer to accept a pre-rendered frame sequence inside a stage, driven by the same GSAP playhead. Keep a first and last still for reduced-motion playback. Use separate transparent assets for garnish or toppings only where they improve depth. Check decoded memory and frame rate on a mid-range phone before expanding the format. The README premium budget is 1–3 MB for the selected experience.

Keep one active timeline. Leave the product and home entry points lightweight. Check that the image or GSAP failure path still offers step controls, and that revisiting a preparation route does not leave duplicate triggers or stale caption state.
