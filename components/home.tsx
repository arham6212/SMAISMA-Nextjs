"use client";

import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { featuredProducts, findProduct } from "../lib/catalogue";
import { coffeeOrigins } from "../lib/coffee-beans";
import { rewardsLive } from "./services";
import { SupplyPhoto } from "./supply-photo";
import { Arrow, Price, useLocale } from "./ui";
import { SpecialsBanner, VisitCard } from "./visit";
import styles from "./home.module.css";

function Origins() {
  const { t, localize } = useLocale();
  return <section className={styles.origins} aria-labelledby="origin-title">
    <div className={styles.scoop}>
      <Image src="/images/home/origins.webp" alt="" fill sizes="(min-width: 800px) 45vw, 100vw" />
    </div>
    <div>
      <span className="eyebrow">{t("Coffee beans", "حبوب البن")}</span>
      <h2 id="origin-title">{t("Choose by origin", "اختر حسب المنشأ")}</h2>
      <p>{t("Explore typical flavours, then ask us which beans are available.", "تعرّف على النكهات المميزة لكل منشأ واسألنا عن المحاصيل المتوفرة.")}</p>
      <div className={styles.guide}>
        {coffeeOrigins.map(({ id, name, notes, brewing, lot }) => (
          <details key={id} name="origins">
            <summary>
              <span>{localize(name)}</span>
              <small>{notes.map(localize).join(" · ")}</small>
              <Plus size={20} aria-hidden="true" />
            </summary>
            <p>{localize(brewing)}</p>
            <div className={styles.links}>
              <Link href={`/beans/${id}`}>{lot?.available ? t("View available lot", "عرض المحصول المتوفر") : t("Origin guide", "دليل المنشأ")} <Arrow /></Link>
              <Link href={`/wholesale/inquiry?origin=${id}`}>{t("Request a quote", "اطلب عرض سعر")} <Arrow /></Link>
            </div>
          </details>
        ))}
      </div>
      <div className={styles.links}>
        <Link href="/beans" className={styles.primary}>{t("Browse beans", "تصفّح البن")} <Arrow /></Link>
        <Link href="/beans/basket">{t("Coffee basket", "سلة البن")} <Arrow /></Link>
      </div>
    </div>
  </section>;
}

const brews = [
  { product: findProduct("v60"), image: "filter" },
  { product: findProduct("spanish-latte"), image: "latte" },
];

function CoffeeBar() {
  const { t, localize } = useLocale();
  const picks = featuredProducts.filter(item => item.source.available !== false);
  return <section className={styles.bar} data-theme="dark" aria-labelledby="bar-title">
    <div className={styles.spread}>
      <div>
        <span className="eyebrow">{t("At the café", "في المقهى")}</span>
        <h2 id="bar-title">{t("From the bar", "من البار")}</h2>
        {picks.map(({ id, name, price }) => (
          <Link className={styles.item} href={`/product/${id}`} key={id}>
            <span>{localize(name)}</span>
            {price !== undefined && <Price amount={price} />}
            <Arrow />
          </Link>
        ))}
        <div className={styles.links}>
          <Link href="/menu">{t("Full menu", "القائمة الكاملة")} <Arrow /></Link>
          <Link href="/menu/desserts">{t("Desserts", "الحلويات")} <Arrow /></Link>
          <Link href="/compare">{t("Compare drinks", "قارن المشروبات")} <Arrow /></Link>
        </div>
      </div>
      <div className={styles.brews}>
        {brews.map(({ product, image }) => product?.preparation && product.source.available !== false && (
          <Link key={product.id} href={`/prepare/${product.id}`}>
            <Image src={`/images/home/${image}.webp`} width={800} height={1000} alt="" sizes="(min-width: 800px) 26vw, 46vw" />
            <span>{localize(product.name)}</span>
            <small>{t("See how it’s made", "شاهد التحضير")} <Arrow /></small>
          </Link>
        ))}
      </div>
    </div>
  </section>;
}

export function HomePage({ header }: { header: React.ReactNode }) {
  const { t } = useLocale();
  return <div className={styles.home}>
    <div data-theme="dark">{header}</div>
    <section className={styles.cover} aria-labelledby="home-title">
      <div className={styles.photo}>
        <Image src="/images/home/espresso.webp" alt="" fill sizes="(min-width: 800px) 50vw, 100vw" loading="eager" fetchPriority="high" />
      </div>
      <div className={styles.lead}>
        <span className="eyebrow">{t("Al Wakra Souq · Qatar", "سوق الوكرة · قطر")}</span>
        <h1 id="home-title">{t("Specialty", "قهوة")} <em>{t("coffee.", "مختصة.")}</em></h1>
        <nav className={styles.destinations} aria-label={t("Start here", "ابدأ هنا")}>
          <Link href="/menu">{t("Café menu", "قائمة المقهى")} <Arrow /></Link>
          <Link href="/beans">{t("Coffee for home", "بن للمنزل")} <Arrow /></Link>
          <Link href="/wholesale">{t("Wholesale supply", "توريد بالجملة")} <Arrow /></Link>
          <Link href="/events">{t("Event catering", "ضيافة المناسبات")} <Arrow /></Link>
        </nav>
      </div>
    </section>
    <div className="container"><SpecialsBanner /></div>
    <nav className={styles.shortcuts} aria-label={t("Discover coffee", "اكتشف القهوة")}>
      <Link href="/finder">{t("Find my drink", "اختر مشروبي")} <Arrow /></Link>
      <Link href="/coffee-lab">{t("Coffee Lab", "مختبر القهوة")} <Arrow /></Link>
      <Link href="/branches">{t("Visit us", "زورونا")} <Arrow /></Link>
    </nav>
    <Origins />
    <section className={styles.trade} aria-labelledby="trade-title">
      <div>
        <span className="eyebrow">{t("Wholesale", "البيع بالجملة")}</span>
        <h2 id="trade-title">{t("Beans for your business", "بنّ لمشروعك")}</h2>
        <p>{t("Tell us how many kilos you use and how often you need them. Choose an origin or ask us to recommend one.", "أخبرنا بالكمية التي تحتاجها بالكيلوغرام ومواعيد التوريد. اختر المنشأ أو دعنا نقترح عليك ما يناسبك.")}</p>
        <div className={styles.links}>
          <Link className={styles.primary} href="/wholesale/inquiry">{t("Request a quote", "اطلب عرض سعر")} <Arrow /></Link>
          <Link href="/wholesale">{t("Supply details", "تفاصيل التوريد")} <Arrow /></Link>
        </div>
      </div>
      <div className={styles.packet}><SupplyPhoto /></div>
    </section>
    <CoffeeBar />
    <section className={styles.events} aria-labelledby="events-title">
      <Image src="/images/home/dallah.webp" width={1440} height={720} sizes="(min-width: 800px) 60vw, 100vw" alt="" />
      <div>
        <span className="eyebrow">{t("Catering", "الضيافة")}</span>
        <h2 id="events-title">{t("Coffee for your guests", "قهوة لضيوفك")}</h2>
        <p>{t("Planning a gathering in Qatar? Choose a coffee service by guest count and share your date with us.", "هل تخطط لمناسبة في قطر؟ اختر باقة القهوة حسب عدد الضيوف وأرسل لنا موعد مناسبتك.")}</p>
        <Link className="text-link" href="/events">{t("Explore catering packages", "تصفّح باقات الضيافة")} <Arrow /></Link>
      </div>
    </section>
    <footer className={styles.footer}>
      <VisitCard />
      <nav className={styles.links} aria-label={t("More from Smaisma", "المزيد من سميسمة")}>
        <Link href="/story">{t("Our story", "قصتنا")}</Link>
        <Link href="/branches">{t("Branches", "فروعنا")}</Link>
        <Link href="/coffee-lab">{t("Coffee Lab", "مختبر القهوة")}</Link>
        <Link href="/rewards">{rewardsLive ? t("Rewards", "المكافآت") : t("Rewards · Coming soon", "المكافآت · قريباً")}</Link>
        <Link href="/feedback">{t("Feedback", "شاركنا رأيك")}</Link>
        <Link href="/terms">{t("Terms & Conditions", "الشروط والأحكام")}</Link>
      </nav>
    </footer>
  </div>;
}
