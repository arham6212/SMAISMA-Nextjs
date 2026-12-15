"use client";

import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Coffee, CupSoda } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { categories, featuredProducts } from "../lib/catalogue";
import { Arrow, Photo, Price, StampRow, useLocale } from "./ui";
import { SpecialsBanner, VisitCard } from "./visit";
import { rewardsLive } from "./services";

const featuredDrinks = featuredProducts.map((product) => ({ product, image: product.id === "spanish-latte" ? "featured-latte" : product.image! }));

function RollText({ children }: { children: string }) {
  return <span className="roll-text">
    <span className="roll-primary">{children}</span>
    <span className="roll-clone" aria-hidden="true">{children}</span>
  </span>;
}

function FeaturedCarousel() {
  const { t, localize, language } = useLocale();
  const count = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format;
  const rail = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  function goTo(index: number) {
    const viewport = rail.current;
    const slide = viewport?.children.item(index);
    if (!viewport || !slide) return;
    const offset = slide.getBoundingClientRect().left - viewport.getBoundingClientRect().left;
    viewport.scrollTo({ left: viewport.scrollLeft + offset });
  }

  if (!featuredDrinks.length) return null;
  return <section className="home-featured" data-reveal-in aria-labelledby="featured-title">
    <div className="featured-header">
      <h2 id="featured-title" className="eyebrow">{t("Featured drinks", "مشروبات مختارة")}</h2>
      {featuredDrinks.length > 1 && <div className="featured-controls">
        <button type="button" className="icon-button" aria-controls="featured-drinks" aria-disabled={active === 0}
          aria-label={t("Previous featured drink", "المشروب المختار السابق")} onClick={() => goTo(active - 1)}>
          <ChevronLeft size={19} className="directional" aria-hidden="true" />
        </button>
        <span className="featured-position" aria-live="polite">
          <span aria-hidden="true">{count(active + 1)} / {count(featuredDrinks.length)}</span>
          <span className="sr-only">{localize(featuredDrinks[active].product.name)} · {t(`${active + 1} of ${featuredDrinks.length}`, `${count(active + 1)} من ${count(featuredDrinks.length)}`)}</span>
        </span>
        <button type="button" className="icon-button" aria-controls="featured-drinks" aria-disabled={active === featuredDrinks.length - 1}
          aria-label={t("Next featured drink", "المشروب المختار التالي")} onClick={() => goTo(active + 1)}>
          <ChevronRight size={19} className="directional" aria-hidden="true" />
        </button>
      </div>}
    </div>
    <div className="featured-rail" id="featured-drinks" ref={rail} onScroll={(event) => {
      const { scrollLeft, clientWidth } = event.currentTarget;
      if (clientWidth) setActive(Math.min(featuredDrinks.length - 1, Math.round(Math.abs(scrollLeft) / clientWidth)));
    }}>
      {featuredDrinks.map(({ product, image }, index) => {
        const href = product.preparation ? `/prepare/${product.id}` : `/product/${product.id}`;
        const label = product.preparation ? t("See how it’s made", "شاهد طريقة التحضير") : t("View drink", "عرض المشروب");
        return <article className="home-feature" key={product.id} data-product={product.id} data-active={index === active}>
          <Link href={href} className="feature-media" aria-label={`${localize(product.name)} — ${label}`}><Photo name={image} className="feature-image" /></Link>
          <div className="feature-copy">
            <h3>{localize(product.name)}</h3>
            {product.price !== undefined && <Price amount={product.price} />}
            <p>{localize(product.profile)}</p>
            <Link href={href} className="text-link">
              <RollText>{label}</RollText> <Arrow />
            </Link>
          </div>
        </article>;
      })}
    </div>
  </section>;
}

export function HomePage({ header }: { header: React.ReactNode }) {
  const { t, localize } = useLocale();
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
    }, { threshold: 0.12, rootMargin: "0px 0px -24px 0px" });

    for (const el of targets) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return <>
    <section className="home-hero" data-theme="dark">
      <Photo name="hero-mobile" eager className="hero-image" />
      <div className="hero-steam" aria-hidden="true"><span /><span /></div>
      {header}
      <div className="hero-copy">
        <span className="hero-eyebrow">{t("Al Wakra Souq · Specialty Coffee", "سوق الوكرة · قهوة مختصة")}</span>
        <h1>
          <span className="hero-line-mask"><span className="hero-line" style={{ "--line-delay": "0ms" } as React.CSSProperties}>{t("Coffee,", "قهوة")}</span></span>
          <span className="hero-line-mask"><span className="hero-line" style={{ "--line-delay": "85ms" } as React.CSSProperties}>{t("crafted", "تُحضّر")}</span></span>
          <span className="hero-line-mask"><span className="hero-line" style={{ "--line-delay": "170ms" } as React.CSSProperties}><em>{t("with care.", "بعناية.")}</em></span></span>
        </h1>
        <p>{t("From Arabic coffee to specialty favourites.", "من القهوة العربية إلى مشروباتك المختصة المفضّلة.")}</p>
        <div className="hero-actions">
          <Link href="/menu" className="button"><RollText>{t("Explore menu", "استكشف القائمة")}</RollText> <Arrow /></Link>
          <Link href="/finder" className="hero-secondary"><RollText>{t("Find your drink", "اعثر على مشروبك")}</RollText></Link>
        </div>
      </div>
    </section>
    <div className="home-content container" ref={contentRef}>
      <SpecialsBanner />
      <section className="home-categories" data-reveal-in aria-labelledby="categories-title">
        <div className="home-section-head">
          <h2 id="categories-title" className="eyebrow">{t("The Menu", "القائمة")}</h2>
          <Link href="/menu" className="text-link"><RollText>{t("View all", "عرض الكل")}</RollText> <Arrow /></Link>
        </div>
        <nav className="home-categories-rail" aria-label={t("Menu categories", "أقسام القائمة")}>
          {categories.map((category, idx) => <Link key={category.id} href={`/menu/${category.id}`} style={{ "--pill-delay": `${Math.min(idx, 7) * 32}ms` } as React.CSSProperties}>
            {category.image ? <Photo name={category.image} /> :
              category.id === "specialty-coffee" ? <Coffee aria-hidden="true" /> : <CupSoda aria-hidden="true" />}
            <span>{localize(category.name)}</span>
          </Link>)}
        </nav>
      </section>

      <FeaturedCarousel />
      <Link className="home-lab-link" data-reveal-in href="/coffee-lab">
        <div>
          <span className="eyebrow">{t("Brewing & Texture", "التحضير والقوام")}</span>
          <h2>{t("Coffee Lab", "مختبر القهوة")}</h2>
          <p>{t("Explore espresso, milk texture, and how V60 is brewed.", "اكتشف الإسبريسو وقوام الحليب وطريقة تحضير في ٦٠.")}</p>
        </div>
        <Arrow />
      </Link>

      <div className="home-discovery" data-reveal-in>
        <article className="home-finder">
          <div>
            <h2>{t("Not sure what to drink?", "ماذا تشرب اليوم؟")}</h2>
            <p>{t("Tell us what you like and we’ll find it for you.", "أخبرنا بذوقك وسنقترح عليك قهوتك.")}</p>
            <Link href="/finder" className="text-link"><RollText>{t("Find your coffee", "اعثر على قهوتك")}</RollText> <Arrow /></Link>
          </div>
          <Photo name="finder-leaves" />
        </article>
        <Link className="home-dessert" href="/menu/desserts">
          <div>
            <span className="eyebrow">{t("Try our", "جرّب")}</span>
            <h2>{t("Desserts", "حلويات")}</h2>
            <span className="text-link"><RollText>{t("Explore sweets", "تصفّح الحلويات")}</RollText> <ArrowUpRight size={16} className="directional" /></span>
          </div>
          <Photo name="mini-muhalla" />
        </Link>
      </div>

      <Link className="home-reward" data-reveal-in href="/rewards" data-theme="dark">
        <Coffee className="reward-cup" size={27} />
        <div className="home-reward-copy">
          <span className="eyebrow">{rewardsLive ? t("Rewards", "المكافآت") : t("Coming soon", "قريباً")}</span>
          <h2>{t("Your sixth coffee is on us.", "قهوتك السادسة علينا.")}</h2>
        </div>
        <StampRow compact />
      </Link>
      <VisitCard />
    </div>
  </>;
}
