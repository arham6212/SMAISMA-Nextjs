# SMAISMA Specialty Coffee

A mobile-first Next.js customer experience based on the approved SMAISMA screens.

## Run locally

```sh
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run `npm run build` for a production build or `npm run typecheck` for TypeScript validation.

To use live menu, ordering, rewards and admin data, copy `.env.example` to `.env.local` and fill in the Supabase publishable key. This connects to the live café database, so test orders reach staff. Without it the site uses the checked-in menu, and ordering and rewards are off.

## Coding workflow

[AGENTS.md](AGENTS.md) applies Ponytail’s minimal-change approach and tells Codex when to consult the Graphify index. Run these commands from the project root to create and query a local source index.

```sh
uv tool install graphifyy
graphify extract . --code-only
graphify query "Where do the menu routes get their product data?"
```

## Implementation

- The homepage uses the bilingual souq photo essay in `components/home.tsx` and `components/home.module.css`. See [design research](docs/homepage.md).
- Supabase is the catalogue source after importing the existing menu. Staff maintain products in /admin; full product profiles, original prices, translations, and verification metadata are stored in menu_products. The checked-in smaisma-menu.json is the original seed and offline fallback. lib/menu-schema.ts defines the data contract; lib/catalogue.ts preserves stable product links and artwork mappings.
- The comparison and finder use editorial taste estimates. The finder asks about drink type, taste, and temperature, then shows printed base prices and labels serving temperatures that need confirmation.
- Product pages can show a reference preparation with reusable serving vessels. The Spanish Latte and V60 scroll sequences have tailored artwork in `lib/preparation-scenes.ts`. Verify recipes, serving sizes, variants, caffeine, and allergens with the café before treating them as confirmed. Approve allergen copy through the product’s verification fields.
- Add existing artwork mappings in `lib/catalogue.ts` when an approved asset is available. Products without a mapped image use a text card.
- Coffee beans and wholesale: `lib/coffee-beans.ts` contains bilingual educational origin profiles and optional verified lot records. Add a lot only after SMAISMA confirms source, roast, tasting notes, bag sizes, stock and prices. Retail uses a persistent multi-coffee basket and a single WhatsApp enquiry; illustrative coffee packets use the existing official wordmark until actual lot photographs are supplied. Wholesale supports multiple preferred origins and a WhatsApp draft, with inbox delivery available when configured. Origin examples are not confirmed inventory.
- Customers order from the menu without an account, by table QR code or for counter pickup, and pay at the counter. Staff handle orders in /admin or the staff Android app. Prices and stock always come from the database.
- Rewards are live: staff stamp a customer's digital card and send its link by WhatsApp or QR code. Without Supabase configured, the page shows a coming-soon preview.
- Inquiry and feedback screens send to the admin inbox. If Supabase is not configured or sending fails, they create a draft the customer can copy.
- Staff sign in at /admin to manage orders, tables, menu products, retail coffee lots, catering packages, wholesale supply terms, hours and banners, rewards and enquiries, and to see reports and the activity log. Edits are stored in Supabase and published at build time; orders, stock for ordering and rewards are live at once. Apply every file in `supabase/migrations` in order and configure the server-only deploy hook before deploying. See CLAUDE.md > Admin.
- Every live database change needs a file in `supabase/migrations` and a matching row in the live `supabase_migrations.schema_migrations` table.
- Routes are linkable directly for QR and NFC entry. The web manifest supports browser installation where available.

---

# SMAISMA — Design System & Implementation Guidelines

## 1. Design Philosophy

Create a premium, editorial, mobile-first digital experience for SMAISMA Specialty Coffee.

The application should feel like a luxury coffee brand experience rather than a conventional restaurant menu, e-commerce website or AI-generated application.

Design principles:

- Minimal, sophisticated and intentional.
- Product-first visual storytelling.
- Generous whitespace.
- Warm, natural colours.
- Realistic product imagery.
- Cinematic but purposeful animations.
- Strong typography hierarchy.
- Consistent visual language across every screen.
- No unnecessary cards, borders, gradients or decorative elements.
- Preserve the approved homepage design.

## 2. Colour System

### Light Mode — Editorial

- Background: `#F6EDE2`
- Surface: `#FBF5EC`
- Secondary surface: `#E9D8C4`
- Primary text: `#281B13`
- Secondary text: `#67594F`
- Accent: `#98501F`
- Border: `#DCCABB`
- Button background: `#281B13`
- Button text: `#FFFFFF`

### Dark Mode — Cinematic

- Background: `#211810`
- Surface: `#302219`
- Primary text: `#F6EDE2`
- Secondary text: `#C9B6A2`
- Accent: `#E5C6A3`
- Border: `#503D2F`
- Button background: `#E5C6A3`
- Button text: `#281B13`

### Semantic Colours

- Success: `#356447`
- Error: `#A63E35`
- Warning: `#A76C24`

Use semantic CSS variables rather than hardcoded colours inside components.

## 3. Typography

### English

- Display and editorial headings: Cormorant Garamond.
- Body, navigation and controls: Manrope.
- Numeric information and pricing: Manrope with tabular numerals.

### Arabic

- Editorial headings: Noto Naskh Arabic.
- Body and controls: IBM Plex Sans Arabic.

Text sizes and spacing are fixed tokens in `app/theme.css`. Use them as described in [the theme](docs/theme.md).

Use responsive typography with CSS clamp.

Headings should generally use regular or medium font weights. Avoid excessive bold typography.

## 4. Spacing System

Use a 4px base spacing system.

Spacing tokens:

- 4px — Extra small
- 8px — Small
- 12px — Compact
- 16px — Standard
- 20px — Content spacing
- 24px — Comfortable
- 32px — Section spacing
- 48px — Large section spacing
- 64px — Editorial spacing
- 96px — Major section separation

Mobile horizontal padding: 20px.

Tablet horizontal padding: 32px.

Desktop horizontal padding: 48–80px.

Avoid placing every section inside a container or card. Use whitespace to establish hierarchy.

## 5. Shape and Elevation

- Small radius: 4px
- Medium radius: 8px
- Large radius: 12px
- Image radius: 12px
- Pill radius: 999px

Use rounded shapes selectively.

Avoid excessive rounded cards and nested containers.

Use thin 1px borders where necessary.

Avoid heavy shadows, glassmorphism, glowing elements and floating decorative cards.

## 6. Iconography

Use Lucide icons consistently.

- Small icon: 16px
- Standard icon: 20px
- Navigation icon: 24px
- Feature icon: 32px
- Stroke width: 1.5–1.75px

Prefer outlined icons.

Do not use emojis as interface icons.

## 7. Buttons and Controls

### Primary Button

- Minimum height: 48px
- Horizontal padding: 24px
- Medium font weight
- Espresso background in light mode
- Caramel background in dark mode
- Pill or subtly rounded shape

### Secondary Button

- Transparent background
- Thin border
- Minimal styling

### Text Button

- No container
- Accent-coloured text
- Optional directional arrow

### Icon Button

- Minimum touch target: 44 × 44px
- Minimal background
- Accessible label required

Support default, hover, pressed, disabled, loading and keyboard-focus states.

## 8. Product Imagery

Product imagery is the primary visual element.

Requirements:

- Photorealistic presentation.
- Consistent lighting and camera positioning.
- Realistic serving vessels.
- Natural shadows and reflections.
- Accurate ingredient colours.
- Consistent visual scale.
- No embedded text or interface elements.
- No exaggerated artificial effects.

Image types:

- Menu thumbnail: 1:1
- Product detail image: 4:5
- Editorial image: 4:3
- Homepage hero: Responsive full-bleed
- Preparation assets: Transparent or consistently staged

Use optimized WebP or AVIF images. Preserve transparency where required.

Generated assets must be visually reviewed against actual SMAISMA products before production use.

## 9. Product Cards

Product cards should remain simple and editorial.

Include:

- Product image
- Product name
- Short description where useful
- Price
- Optional comparison action

Avoid unnecessary tags, ratings, badges and decorative icons.

The image should dominate the card rather than the surrounding interface.

Use two columns for standard mobile product grids and larger editorial layouts for featured products.

## 10. Navigation

Use four primary bottom navigation items:

- Home
- Menu
- Rewards
- More

Navigation should remain lightweight, fixed near the bottom and respect device safe areas.

Use a subtle active indicator.

Hide bottom navigation during full-screen preparation and focused discovery experiences.

Use a simple back or close button to exit immersive screens.

Support English and Arabic with proper LTR and RTL layouts.

## 11. Screen-Specific Design Rules

### Homepage

- Open directly on the espresso photograph with menu, bean and wholesale links.
- Keep origin guidance distinct from confirmed stock. Carry origin choices into wholesale enquiries.
- Overlay the official SVG on illustrative packaging.
- Use catalogue-driven picks and link the brewing diptych to preparation routes.
- Close with catering, hours, directions, contact and rewards.

Do not redesign the approved homepage without explicit approval.

### Menu

- Warm ivory background.
- Minimal search.
- Horizontal category navigation.
- Image-led product grid.
- Clear pricing.
- Easy access to comparison.
- No mandatory customer registration.

### Product Details

- Large product photograph.
- Product name and price.
- Short description.
- Taste characteristics.
- Ingredients and allergens.
- Preparation experience.
- Related products.
- Comparison action.

Use progressive disclosure instead of displaying everything simultaneously.

### Preparation Experience

- Full-screen dark cinematic background.
- Stationary product or serving vessel.
- Realistic preparation visuals.
- Scroll-controlled animation.
- Minimal editorial text.
- Stage number and progress indicator.
- Forward and reverse playback.
- Consistent camera position.
- No unnecessary navigation or overlays.

### Comparison

- Side-by-side product visuals.
- Consistent product scale.
- Clear names and pricing.
- Relevant ingredient differences.
- Category-specific taste characteristics.
- Concise explanations.

Use an ivory editorial layout or dark immersive layout depending on the approved screen reference.

Do not force coffee-related characteristics onto non-coffee products.

### Coffee Finder

- One question per screen.
- Minimal answer options.
- Clear selection states.
- Subtle progress indicator.
- Smooth transitions.
- Recommended products at completion.
- Explanation of why each product matches.

### Rewards

- Premium digital stamp card.
- Live stamp count from the customer's card link.
- Five qualifying stamps followed by a free coffee, subject to owner confirmation.
- Minimal reward animations.
- No mandatory registration or app installation.

### Events and Wholesale

- Editorial photography.
- Spacious content layout.
- Clear service descriptions.
- Minimal inquiry forms.
- Strong but restrained call to action.

### More

- Brand story.
- Branches.
- Contact information.
- Events.
- Wholesale.
- Feedback.
- Language selection.

Avoid overcrowding the primary navigation.

## 12. Animation Design System

Use GSAP and ScrollTrigger for complex animation and CSS transitions for simple interactions.

### Motion Tokens

- Instant: 100ms
- Fast: 180ms
- Standard: 280ms
- Slow: 450ms
- Cinematic: 700–1000ms

### Motion Principles

- Natural acceleration and deceleration.
- Subtle opacity transitions.
- Controlled product movement.
- No excessive bouncing or elastic effects.
- No decorative animations that distract from products.
- Scroll animation should remain reversible.
- Support reduced-motion preferences.

### Reusable Preparation Actions

- Pour
- Drop
- Fill
- Mix
- Swirl
- Dissolve
- Whisk
- Brew
- Extract
- Foam
- Sprinkle
- Drizzle
- Assemble
- Reveal

Use the shared animation engine for every product. See [SMAISMA preparation motion](MOTION-PLAN.md) for the Spanish Latte implementation, product storyboards, asset requirements and rollout.

## 13. Reusable Product Experience Engine

Support multiple experience categories:

- Espresso-based beverages
- Traditional and brewed beverages
- Mojitos and refreshments
- Matcha and non-coffee beverages
- Desserts

Each product should define:

- Product ID
- Category
- Localized name
- Localized description
- Price
- Product images
- Serving vessel
- Ingredients
- Allergens
- Taste characteristics
- Preparation stages
- Animation configuration
- Media assets
- Related products
- Recommendation attributes

The rendering engine should dynamically assemble the experience using this configuration.

Adding a new product should not require developing a new screen.

## 14. Visual Asset Architecture

Create reusable asset families:

- Glasses and cups.
- Dallah and traditional serving vessels.
- Milk pitchers.
- Espresso equipment.
- Kettles and whisks.
- Ice.
- Fruits and mint.
- Milk and coffee textures.
- Matcha and chocolate textures.
- Foam.
- Carbonation bubbles.
- Dessert toppings.
- Backgrounds and shadows.

Use a hybrid approach:

- High-quality 2.5D layered assets.
- Canvas compositing.
- GSAP animation timelines.
- Pre-rendered image sequences for complex liquid effects.

Do not use real-time fluid simulations unless there is a demonstrated requirement.

## 15. Performance Requirements

The website must remain lightweight even when the complete menu contains many animated products.

- Never load all preparation assets upfront.
- Lazy-load GSAP and Canvas where appropriate.
- Load only the selected product's preparation assets.
- Reuse shared visual assets.
- Use responsive image sizes.
- Use CDN caching.
- Release animation resources when leaving a screen.
- Maintain one active preparation experience at a time.
- Provide static fallbacks for slower devices and connections.

Proposed performance budgets:

- Menu thumbnail: 15–40 KB
- Product image: 80–150 KB
- Hero image: 150–300 KB
- Standard preparation experience: 300–700 KB
- Premium preparation experience: 1–3 MB
- Initial page transfer: Under 1 MB where achievable
- Largest Contentful Paint: Under 2.5 seconds
- Interaction to Next Paint: Under 200ms
- Cumulative Layout Shift: Under 0.1
- Animation target: 60 FPS on capable devices

Measure these targets on actual mobile devices.

## 16. Technical Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- CSS custom properties
- GSAP
- ScrollTrigger
- Canvas 2D
- SVG where appropriate
- Lucide icons
- Supabase
- PostgreSQL
- Cloudflare R2 or equivalent asset storage
- Progressive Web App

Maintain a clean separation between presentation, product configuration, animation logic, business logic and data access.

## 17. Reusable Components

Create shared components for:

- Button
- IconButton
- Typography
- AppHeader
- BottomNavigation
- SectionHeading
- ProductCard
- ProductGrid
- CategoryNavigation
- ProductImage
- ProductPrice
- IngredientList
- TasteIndicator
- ComparisonTable
- ProductComparison
- PreparationExperience
- ScrollMediaPlayer
- PreparationProgress
- DiscoveryQuestion
- SelectionOption
- RecommendationCard
- LoyaltyCard
- LoyaltyStamp
- RewardVoucher
- BranchCard
- InquiryForm
- BottomSheet
- Dialog
- Skeleton
- EmptyState
- ErrorState
- LanguageSelector

Avoid unnecessary wrappers, abstractions and third-party dependencies.

## 18. Customer Access

Use a mobile-first PWA accessible through:

- QR codes.
- NFC tags.
- Direct website links.
- Social media.
- Optional home-screen installation.

Do not require customers to install a native application, create an account or authenticate before exploring the menu.

## 19. Accessibility

- WCAG AA colour contrast.
- Minimum 44px interactive touch targets.
- Keyboard accessibility.
- Visible focus indicators.
- Accessible labels.
- Semantic HTML.
- Alternative image descriptions.
- Reduced-motion support.
- Proper Arabic and English localization.
- Safe-area support.
- Responsive text scaling.

Provide accessible alternatives to scroll-controlled animations.

## 20. Multi-Tenant Readiness

SMAISMA is the first implementation of a potentially reusable commercial platform.

Keep the following configurable:

- Brand identity
- Logo
- Colours
- Typography
- Product catalogue
- Categories
- Taste characteristics
- Preparation configurations
- Media assets
- Loyalty rules
- Branches
- Languages
- Contact information
- Custom domains

Avoid hardcoding SMAISMA-specific business information into reusable components.

Maintain proper tenant-level data isolation.

Do not introduce unnecessary multi-tenant infrastructure before the first implementation is validated.

## 21. Strict Anti-AI-Slop Guidelines

Do not use:

- Generic SaaS landing-page layouts.
- Excessive gradients.
- Glassmorphism.
- Neon colours.
- Random decorative shapes.
- Excessive pill-shaped badges.
- Unnecessary icon containers.
- Repetitive card-based layouts.
- Excessive rounded corners.
- Oversized marketing headlines without purpose.
- Generic AI-generated illustrations.
- Fake testimonials.
- Fabricated product information.
- Excessive animations.
- Generic promotional copy.
- Unnecessary registration flows.

Every visual element must have a functional or brand-related purpose.

The finished application should feel like it was designed by an experienced premium hospitality design studio.

## 22. Implementation Rules

- Preserve approved visual references.
- Build shared design tokens before individual screens.
- Build reusable components before feature implementations.
- Keep product experiences configuration-driven.
- Maintain consistent spacing and typography.
- Validate every screen at mobile dimensions first.
- Support tablet and desktop layouts.
- Do not invent menu items, prices, ingredients or recipes.
- Do not implement online payment or POS integration without approval.
- Prioritize customer experience, maintainability and performance.
- Seek approval before making significant changes to the established design direction.

The final objective is a premium, fast, scalable and reusable interactive product discovery platform, with SMAISMA as its flagship implementation.
