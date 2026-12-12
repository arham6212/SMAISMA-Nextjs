"use client";

import Link from "next/link";
import { ArrowUpRight, ChevronDown, Coffee, CupSoda } from "lucide-react";
import { categories, findProduct } from "../lib/catalogue";
import { Arrow, Photo, StampRow, useLocale } from "./ui";

export function HomePage({ header }: { header: React.ReactNode }) {
  const { t, localize } = useLocale();
  const featured = findProduct("spanish-latte");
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

      {featured?.preparation && <article className="home-feature">
        <div className="feature-copy">
          <span className="eyebrow">{t("Featured", "مختاراتنا")}</span>
          <h2>{localize(featured.name)}</h2>
          <p>{localize(featured.profile)}</p>
          <Link href={`/prepare/${featured.id}`} className="text-link">
            {t("See how it’s made", "شاهد طريقة التحضير")} <Arrow />
          </Link>
        </div>
        <Photo name="featured-latte" className="feature-image" />
      </article>}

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
          <span className="eyebrow">{t("Coming soon", "قريباً")}</span>
          <h2>{t("Your sixth coffee is on us.", "قهوتك السادسة علينا.")}</h2>
        </div>
        <StampRow compact />
      </Link>
    </div>
  </>;
}
