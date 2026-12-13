"use client";

import Link from "next/link";
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Coffee, CupSoda } from "lucide-react";
import { useRef, useState } from "react";
import { categories, featuredProducts } from "../lib/catalogue";
import { Arrow, Photo, Price, StampRow, useLocale } from "./ui";
import { SpecialsBanner, VisitCard } from "./visit";
import { rewardsLive } from "./services";

const featuredDrinks = featuredProducts.map((product) => ({ product, image: product.id === "spanish-latte" ? "featured-latte" : product.image! }));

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
  return <section className="home-featured" aria-labelledby="featured-title">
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
      {featuredDrinks.map(({ product, image }) => <article className="home-feature" key={product.id}>
        <div className="feature-copy">
          <h3>{localize(product.name)}</h3>
          {product.price !== undefined && <Price amount={product.price} />}
          <p>{localize(product.profile)}</p>
          <Link href={product.preparation ? `/prepare/${product.id}` : `/product/${product.id}`} className="text-link">
            {product.preparation ? t("See how it’s made", "شاهد طريقة التحضير") : t("View drink", "عرض المشروب")} <Arrow />
          </Link>
        </div>
        <div className="feature-media"><Photo name={image} className="feature-image" /></div>
      </article>)}
    </div>
  </section>;
}

export function HomePage({ header }: { header: React.ReactNode }) {
  const { t, localize } = useLocale();
  return <>
    <section className="home-hero" data-theme="dark">
      <Photo name="hero-mobile" eager className="hero-image" />
      {header}
      <div className="hero-copy">
        <h1>{t("Coffee,", "قهوة")}<br />{t("crafted", "تُحضّر")}<br /><em>{t("with care.", "بعناية.")}</em></h1>
        <p>{t("From Arabic coffee to specialty favourites.", "من القهوة العربية إلى مشروباتك المختصة المفضّلة.")}</p>
        <Link href="/menu" className="button">{t("Explore menu", "استكشف القائمة")} <Arrow /></Link>
      </div>
    </section>
    <div className="home-content container">
      <SpecialsBanner />
      <details className="home-categories">
        <summary>{t("Browse menu categories", "تصفّح أقسام القائمة")} <ChevronDown size={18} aria-hidden="true" /></summary>
        <nav aria-label={t("Menu categories", "أقسام القائمة")}>
          {categories.map((category) => <Link key={category.id} href={`/menu/${category.id}`}>
            {category.image ? <Photo name={category.image} /> :
              category.id === "specialty-coffee" ? <Coffee aria-hidden="true" /> : <CupSoda aria-hidden="true" />}
            <span>{localize(category.name)}</span>
          </Link>)}
        </nav>
      </details>

      <FeaturedCarousel />
      <Link className="home-lab-link" href="/coffee-lab">
        <div>
          <h2>{t("Coffee Lab", "مختبر القهوة")}</h2>
          <p>{t("Explore espresso, milk texture, and how V60 is brewed.", "اكتشف الإسبريسو وقوام الحليب وطريقة تحضير في ٦٠.")}</p>
        </div>
        <Arrow />
      </Link>

      <div className="home-discovery">
        <article className="home-finder">
          <div>
            <h2>{t("Not sure what to drink?", "ماذا تشرب اليوم؟")}</h2>
            <p>{t("Tell us what you like and we’ll find it for you.", "أخبرنا بذوقك وسنقترح عليك قهوتك.")}</p>
            <Link href="/finder" className="text-link">{t("Find your coffee", "اعثر على قهوتك")} <Arrow /></Link>
          </div>
          <Photo name="finder-leaves" />
        </article>
        <Link className="home-dessert" href="/menu/desserts">
          <div>
            <span className="eyebrow">{t("Try our", "جرّب")}</span>
            <h2>{t("Desserts", "حلويات")}</h2>
            <span className="text-link">{t("Explore sweets", "تصفّح الحلويات")} <ArrowUpRight size={16} /></span>
          </div>
          <Photo name="mini-muhalla" />
        </Link>
      </div>

      <Link className="home-reward" href="/rewards" data-theme="dark">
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
