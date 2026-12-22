"use client";

import Link from "next/link";
import { Arrow, Photo, useLocale } from "./ui";
import "./pour.css";

export function Pour({ header }: { header: React.ReactNode }) {
  const { t } = useLocale();

  return <section className="pour" aria-labelledby="home-title">
    {header}
    <div className="pour-layout container">
      <div className="pour-copy">
        <h1 id="home-title">{t("Coffee, crafted", "قهوة تُحضّر")}<em>{t("with care.", "بعناية.")}</em></h1>
        <p className="pour-description">{t("From Arabic coffee to specialty favourites.", "من القهوة العربية إلى مشروباتك المختصة المفضّلة.")}</p>
        <div className="pour-links">
          <Link href="/menu" className="button">{t("Explore menu", "استكشف القائمة")} <Arrow /></Link>
          <Link href="/finder" className="text-link">{t("Find your drink", "اعثر على مشروبك")} <Arrow /></Link>
        </div>
        <p className="pour-place">{t("Al Wakra Souq · Specialty Coffee", "سوق الوكرة · قهوة مختصة")}</p>
      </div>
      <figure className="pour-photo">
        <Photo name="hero-mobile" eager alt={t("Arabic coffee poured from a brass dallah into a traditional cup, with dates alongside.", "قهوة عربية تُسكب من دلة نحاسية في فنجان تقليدي، وبجانبه تمر.")} />
      </figure>
    </div>
  </section>;
}
