"use client";

import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Clock, Coffee, MapPin, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { brand, categories, featuredProducts, products, type Translation } from "../lib/catalogue";
import { defaultHours, siteSettings } from "../lib/site-settings";
import { Arrow, CompareDrinkLink, Photo, Price, StampRow, useLocale } from "./ui";
import { SpecialsBanner, VisitCard } from "./visit";
import { rewardsLive } from "./services";

const featuredDrinks = featuredProducts.map((product) => ({
  product,
  image: product.id === "spanish-latte" ? "featured-latte" : product.image!,
}));

// Matched dark/warm studio imagery in public/images/ so every category card shares one visual language.
const categoryThumbs: Record<string, string> = {
  "classic-coffee": "menu/cortado",
  "signature-coffee": "menu/pistachio-latte",
  "specialty-coffee": "preparation/v60/serve",
  "traditional-coffee": "menu/turkish-coffee",
  matcha: "matcha-latte",
  mojitos: "menu/mojitos",
  "iced-tea": "menu/peach-iced-tea",
  milkshakes: "menu/chocolate-milkshake",
  "other-drinks": "menu/hot-chocolate",
  water: "menu/mineral-water",
  desserts: "menu/honey-cake",
  "ice-cream": "menu/vanilla-saffron-ice-cream",
};

const footerLinks: { href: string; label: Translation }[] = [
  { href: "/story", label: ["Our Story", "قصتنا"] },
  { href: "/branches", label: ["Branches", "فروعنا"] },
  { href: "/events", label: ["Events & Catering", "الفعاليات والضيافة"] },
  { href: "/beans", label: ["Coffee Beans", "حبوب البن"] },
  { href: "/wholesale", label: ["Wholesale", "البيع بالجملة"] },
  { href: "/feedback", label: ["Feedback", "شاركنا رأيك"] },
];

function RollText({ children }: { children: string }) {
  return <span className="roll-text">
    <span className="roll-primary">{children}</span>
    <span className="roll-clone" aria-hidden="true">{children}</span>
  </span>;
}

function getNearestSlide(viewport: HTMLElement) {
  const box = viewport.getBoundingClientRect();
  const center = box.left + box.width / 2;
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < viewport.children.length; i++) {
    const child = viewport.children[i].getBoundingClientRect();
    const dist = Math.abs(child.left + child.width / 2 - center);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  return best;
}

function FeaturedCarousel() {
  const { t, localize, language } = useLocale();
  const formatNum = useCallback(
    (n: number) => new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(n),
    [language],
  );
  const rail = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const pendingTargetRef = useRef<number | null>(null);
  const settledIndexRef = useRef(0);
  const userInteractedRef = useRef(false);

  const [active, setActive] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  const handleSettle = useCallback(() => {
    const viewport = rail.current;
    if (!viewport) return;
    const settled = getNearestSlide(viewport);
    pendingTargetRef.current = null;
    setActive(settled);
    if (userInteractedRef.current && settled !== settledIndexRef.current) {
      settledIndexRef.current = settled;
      const item = featuredDrinks[settled];
      if (item) {
        setAnnouncement(
          `${localize(item.product.name)} · ${t(`${settled + 1} of ${featuredDrinks.length}`, `${formatNum(settled + 1)} من ${formatNum(featuredDrinks.length)}`)}`,
        );
      }
    }
  }, [formatNum, localize, t]);

  useEffect(() => {
    const viewport = rail.current;
    if (!viewport) return;
    const hasScrollEnd = "onscrollend" in window;

    const onScroll = () => {
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          if (pendingTargetRef.current === null && rail.current) {
            setActive(getNearestSlide(rail.current));
          }
        });
      }
      if (!hasScrollEnd) {
        if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = window.setTimeout(handleSettle, 140);
      }
    };

    viewport.addEventListener("scroll", onScroll, { passive: true });
    if (hasScrollEnd) viewport.addEventListener("scrollend", handleSettle);

    return () => {
      viewport.removeEventListener("scroll", onScroll);
      if (hasScrollEnd) viewport.removeEventListener("scrollend", handleSettle);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
    };
  }, [handleSettle]);

  function goTo(targetIndex: number) {
    const viewport = rail.current;
    if (!viewport || featuredDrinks.length === 0) return;
    const total = featuredDrinks.length;
    const wrapped = ((targetIndex % total) + total) % total;
    const slide = viewport.children.item(wrapped);
    if (!slide) return;

    userInteractedRef.current = true;
    pendingTargetRef.current = wrapped;
    setActive(wrapped);

    const vBox = viewport.getBoundingClientRect();
    const sBox = slide.getBoundingClientRect();
    const delta = (sBox.left + sBox.width / 2) - (vBox.left + vBox.width / 2);
    if (Math.abs(delta) < 1) {
      handleSettle();
      return;
    }
    viewport.scrollTo({ left: viewport.scrollLeft + delta });

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      handleSettle();
    }
  }

  if (!featuredDrinks.length) return null;

  return <section className="home-featured" data-reveal-in aria-roledescription="carousel" aria-labelledby="featured-title">
    <div className="featured-header">
      <div>
        <span className="eyebrow">{t("Curated from the bar", "مختارات البار")}</span>
        <h2 id="featured-title">{t("Featured drinks", "مشروبات مختارة")}</h2>
      </div>
      {featuredDrinks.length > 1 && <div className="featured-controls">
        <button type="button" className="icon-button" aria-controls="featured-drinks"
          aria-label={t("Previous featured drink", "المشروب المختار السابق")}
          onClick={() => goTo((pendingTargetRef.current ?? active) - 1)}>
          <ChevronLeft size={19} className="directional" aria-hidden="true" />
        </button>
        <span className="featured-position" aria-hidden="true">
          {formatNum(active + 1)} / {formatNum(featuredDrinks.length)}
        </span>
        <button type="button" className="icon-button" aria-controls="featured-drinks"
          aria-label={t("Next featured drink", "المشروب المختار التالي")}
          onClick={() => goTo((pendingTargetRef.current ?? active) + 1)}>
          <ChevronRight size={19} className="directional" aria-hidden="true" />
        </button>
      </div>}
    </div>

    <div className="featured-rail" id="featured-drinks" ref={rail} role="group"
      aria-label={t("Featured drinks slides", "شرائح المشروبات المختارة")}
      onPointerDown={() => { userInteractedRef.current = true; }}
      onWheel={() => { userInteractedRef.current = true; }}>
      {featuredDrinks.map(({ product, image }, index) => {
        const href = product.preparation ? `/prepare/${product.id}` : `/product/${product.id}`;
        const label = product.preparation ? t("See how it’s made", "شاهد طريقة التحضير") : t("View drink", "عرض المشروب");
        const category = categories.find((item) => item.id === product.category);
        return <article className="home-feature" key={product.id} data-product={product.id} data-active={index === active}
          role="group" aria-roledescription="slide"
          aria-label={`${localize(product.name)} · ${t(`${index + 1} of ${featuredDrinks.length}`, `${formatNum(index + 1)} من ${formatNum(featuredDrinks.length)}`)}`}>
          <Link href={href} className="feature-media" aria-hidden="true" tabIndex={-1}>
            <Photo name={image} className="feature-image" />
          </Link>
          <div className="feature-copy">
            <div className="feature-tags">
              {category && <span className="eyebrow">{localize(category.name)}</span>}
              {product.preparation && <span className="feature-prep-tag">
                <Sparkles size={13} aria-hidden="true" />
                {t("Interactive brew", "تحضير تفاعلي")}
              </span>}
            </div>
            <h3>{localize(product.name)}</h3>
            <div className="feature-meta-row">
              {product.price !== undefined && <Price amount={product.price} />}
            </div>
            <p>{localize(product.profile)}</p>
            <div className="feature-actions">
              <Link href={href} className="button">
                <RollText>{label}</RollText> <Arrow />
              </Link>
              <CompareDrinkLink product={product} compact />
            </div>
          </div>
        </article>;
      })}
    </div>

    <p className="sr-only" role="status" aria-live="polite">{announcement}</p>

    {featuredDrinks.length > 1 && <nav className="featured-markers" aria-label={t("Choose a featured drink", "اختر مشروباً مختاراً")}>
      {featuredDrinks.map(({ product }, index) => (
        <button key={product.id} type="button" className="featured-marker"
          aria-current={index === active ? "true" : undefined}
          aria-label={`${localize(product.name)} (${t(`${index + 1} of ${featuredDrinks.length}`, `${formatNum(index + 1)} من ${formatNum(featuredDrinks.length)}`)})`}
          onClick={() => goTo(index)}>
          <span className="featured-marker-bar" aria-hidden="true" />
          <span className="featured-marker-name">{localize(product.name)}</span>
        </button>
      ))}
    </nav>}
  </section>;
}

export function HomePage({ header }: { header: React.ReactNode }) {
  const { t, localize, language } = useLocale();
  const count = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format;
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;
    if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;

    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal-in], .visit-card"));
    root.dataset.animate = "true";

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.in = "true";
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.01, rootMargin: "0px 0px -8px 0px" });

    for (const el of targets) {
      if (el.getBoundingClientRect().top < window.innerHeight) {
        el.dataset.in = "true";
      } else {
        observer.observe(el);
      }
    }
    return () => observer.disconnect();
  }, []);

  const hoursText = t(siteSettings.hours_en || defaultHours.en, siteSettings.hours_ar || defaultHours.ar);
  const categoryCounts = new Map<string, number>();
  for (const item of products) categoryCounts.set(item.category, (categoryCounts.get(item.category) ?? 0) + 1);

  return <>
    <section className="home-hero" data-theme="dark">
      <div className="hero-media" aria-hidden="true">
        <Photo name="hero-mobile" eager className="hero-image" />
        <div className="hero-steam"><span /><span /></div>
      </div>
      {header}
      <div className="hero-layout container">
        <div className="hero-copy">
          <span className="hero-eyebrow">{t("Al Wakra Souq · Specialty Coffee", "سوق الوكرة · قهوة مختصة")}</span>
          <h1>
            <span className="hero-line-mask"><span className="hero-line" style={{ "--line-delay": "0ms" } as React.CSSProperties}>{t("Coffee,", "قهوة")}</span></span>
            <span className="hero-line-mask"><span className="hero-line" style={{ "--line-delay": "85ms" } as React.CSSProperties}>{t("crafted", "تُحضّر")}</span></span>
            <span className="hero-line-mask"><span className="hero-line" style={{ "--line-delay": "170ms" } as React.CSSProperties}><em>{t("with care.", "بعناية.")}</em></span></span>
          </h1>
          <p className="hero-lead">{t("From Arabic coffee to specialty favourites.", "من القهوة العربية إلى مشروباتك المختصة المفضّلة.")}</p>
          <div className="hero-actions">
            <Link href="/menu" className="button hero-cta"><RollText>{t("Explore menu", "استكشف القائمة")}</RollText> <Arrow /></Link>
            <Link href="/finder" className="button secondary hero-secondary-btn"><RollText>{t("Find your drink", "اعثر على مشروبك")}</RollText></Link>
          </div>
        </div>
        <dl className="hero-meta">
          <div>
            <dt><MapPin size={14} aria-hidden="true" /> {t("Location", "الموقع")}</dt>
            <dd>{t("Souq Al Wakrah", "سوق الوكرة")}</dd>
          </div>
          <div>
            <dt><Coffee size={14} aria-hidden="true" /> {t("Crafted Menu", "القائمة")}</dt>
            <dd>{t(`${count(products.length)} drinks & sweets`, `${count(products.length)} مشروباً وحلوى`)}</dd>
          </div>
          <div>
            <dt><Clock size={14} aria-hidden="true" /> {t("Hours", "ساعات العمل")}</dt>
            <dd>{hoursText}</dd>
          </div>
        </dl>
      </div>
    </section>

    <div className="home-content container" ref={contentRef}>
      <SpecialsBanner />

      <section className="home-categories" data-reveal-in aria-labelledby="categories-title">
        <div className="home-section-head">
          <div>
            <span className="eyebrow">{t("Browse", "تصفّح")}</span>
            <h2 id="categories-title">{t("The Menu", "القائمة")}</h2>
          </div>
          <Link href="/menu" className="text-link">
            <RollText>{t("View all", "عرض الكل")}</RollText> <Arrow />
          </Link>
        </div>
        <nav className="home-categories-rail" aria-label={t("Menu categories", "أقسام القائمة")}>
          {categories.map((category, idx) => {
            const total = categoryCounts.get(category.id) ?? 0;
            const thumb = categoryThumbs[category.id] ?? category.image;
            return <Link key={category.id} href={`/menu/${category.id}`} className="home-cat-card"
              data-category={category.id}
              style={{ "--pill-delay": `${Math.min(idx, 11) * 28}ms` } as React.CSSProperties}>
              <div className="home-cat-thumb">
                {thumb ? <Photo name={thumb} /> : <Coffee aria-hidden="true" />}
              </div>
              <div className="home-cat-meta">
                <strong>{localize(category.name)}</strong>
                <span>{total === 1 ? t("1 item", "صنف واحد") : t(`${count(total)} items`, `${count(total)} أصناف`)}</span>
              </div>
            </Link>;
          })}
        </nav>
      </section>

      <FeaturedCarousel />

      <section className="home-bento" aria-label={t("Craft & Discovery", "الحرفة والاكتشاف")}>
        <article className="home-lab-card" data-theme="dark" data-reveal-in>
          <div className="home-lab-copy">
            <span className="eyebrow">{t("Brewing & Texture", "التحضير والقوام")}</span>
            <h2>{t("Coffee Lab", "مختبر القهوة")}</h2>
            <p>{t("Explore espresso, milk texture, and how V60 is brewed.", "اكتشف الإسبريسو وقوام الحليب وطريقة تحضير في ٦٠.")}</p>
            <ul className="home-lab-topics" aria-label={t("Interactive chapters", "أقسام تفاعلية")}>
              <li>{t("Roast", "التحميص")}</li>
              <li>{t("Grind", "الطحن")}</li>
              <li>{t("Build a drink", "حضّر مشروبك")}</li>
              <li>{t("Flavours", "النكهات")}</li>
            </ul>
            <Link href="/coffee-lab" className="button home-lab-cta">
              <RollText>{t("Open Coffee Lab", "افتح مختبر القهوة")}</RollText> <Arrow />
            </Link>
          </div>
          <div className="home-lab-media" aria-hidden="true">
            <Photo name="preparation/v60/pour" />
          </div>
        </article>

        <div className="home-discovery" data-reveal-in>
          <article className="home-finder">
            <div className="home-discovery-copy">
              <span className="eyebrow">{t("Coffee Finder", "مكتشف القهوة")}</span>
              <h2>{t("Not sure what to drink?", "ماذا تشرب اليوم؟")}</h2>
              <p>{t("Pick a mood or answer three quick questions.", "اختر مزاجك أو أجب عن ثلاثة أسئلة سريعة.")}</p>
              <nav className="home-finder-moods" aria-label={t("Quick taste moods", "نكهات سريعة")}>
                <Link href="/finder?mood=creamy">{t("Creamy", "كريمي")}</Link>
                <Link href="/finder?mood=bold">{t("Bold", "قوي")}</Link>
                <Link href="/finder?mood=fruity">{t("Fruity", "فاكهي")}</Link>
              </nav>
              <Link href="/finder" className="button home-discovery-cta">
                <RollText>{t("Find my coffee", "اعثر على قهوتي")}</RollText> <Arrow />
              </Link>
            </div>
            <div className="home-discovery-media" aria-hidden="true">
              <Photo name="finder-leaves" />
            </div>
          </article>

          <article className="home-dessert">
            <div className="home-discovery-copy">
              <span className="eyebrow">{t("Try our", "جرّب")}</span>
              <h2>{t("Desserts", "حلويات")}</h2>
              <p>{t("Waffles, honey cake, and sweet pairings for your cup.", "الوافل وكيكة العسل وحلويات تكمّل قهوتك.")}</p>
              <Link href="/menu/desserts" className="text-link">
                <RollText>{t("Explore sweets", "تصفّح الحلويات")}</RollText> <ArrowUpRight size={16} className="directional" />
              </Link>
            </div>
            <div className="home-discovery-media home-discovery-media-dark" aria-hidden="true">
              <Photo name="menu/honey-cake" />
            </div>
          </article>
        </div>
      </section>

      <Link className="home-reward" data-reveal-in href="/rewards" data-theme="dark">
        <div className="home-reward-copy">
          <span className="eyebrow">{rewardsLive ? t("Rewards", "المكافآت") : t("Coming soon", "قريباً")}</span>
          <h2>{t("Your sixth coffee is on us.", "قهوتك السادسة علينا.")}</h2>
          <p>{t(`Collect ${count(brand.rewardTarget)} stamps on qualifying coffees at Al Wakra Souq.`, `اجمع ${count(brand.rewardTarget)} أختام على القهوة المؤهلة في سوق الوكرة.`)}</p>
        </div>
        <div className="home-reward-side">
          <StampRow compact />
          <span className="home-reward-link">{t("View card", "عرض البطاقة")} <Arrow /></span>
        </div>
      </Link>

      <Link className="home-catering" href="/events" data-reveal-in>
        <Photo name="events" />
        <div>
          <h2>{t("Coffee for your occasion", "قهوة لمناسبتك")}</h2>
          <p>{t("Explore catering for private and corporate events.", "استكشف الضيافة للمناسبات الخاصة وفعاليات الشركات.")}</p>
          <span className="text-link">{t("Explore catering", "استكشف الضيافة")} <Arrow /></span>
        </div>
      </Link>

      <div className="home-beans" data-reveal-in>
        <Photo name="wholesale" />
        <div><h2>{t("Specialty coffee beans", "حبوب القهوة المختصة")}</h2><p>{t("Explore coffee origins for your home or business.", "استكشف مناشئ البن لمنزلك أو نشاطك التجاري.")}</p><div className="home-beans-actions"><Link className="button" href="/beans">{t("For home", "للمنزل")} <Arrow /></Link><Link className="text-link" href="/wholesale">{t("For business", "للأعمال")} <Arrow /></Link></div></div>
      </div>
      <VisitCard />

      <nav className="home-footer" aria-label={t("Explore Smaisma", "استكشف سميسمة")}>
        <div className="home-footer-brand">
          <span className="eyebrow">{t("Al Wakra Souq · Est. 2011", "سوق الوكرة · قهوة مختصة")}</span>
          <p>{t("Qatari hospitality, from the traditional dallah to specialty brews.", "ضيافة قطرية أصيلة، من الدلّة التقليدية إلى القهوة المختصة.")}</p>
        </div>
        <div className="home-footer-links">
          {footerLinks.map(({ href, label }) => <Link key={href} href={href}>{localize(label)}</Link>)}
        </div>
      </nav>
    </div>
  </>;
}
