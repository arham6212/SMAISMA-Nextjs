"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronLeft, Menu, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { findProduct, type Language } from "../lib/catalogue";
import { pageTitle } from "../lib/titles";
import { BottomNavigation, Locale, Wordmark, useLocale } from "./ui";
import { HomePage } from "./home";
import { CoffeeLabPage } from "./coffee-lab";
import { Catalogue, ProductPage } from "./menu";
import { Compare } from "./compare";
import { Finder } from "./finder";
import { BrandPage, Inquiry, NotFound, Rewards } from "./services";
import { EventInquiry } from "./catering-inquiry";
import { CoffeeBeansPage, CoffeeOriginPage, WholesalePage } from "./coffee-beans";
import { WholesaleInquiry } from "./wholesale-inquiry";
import { BeanBasketPage } from "./bean-basket";
import { TableOrder } from "./table-order";
import { findCoffeeOrigin } from "../lib/coffee-beans";

const Preparation = dynamic(() => import("./preparation"));
const PreparationTemperature = dynamic(() => import("./preparation").then((module) => module.PreparationTemperature));

function Header({ home, immersive, back }: { home?: boolean; immersive?: boolean; back?: string }) {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const { t, language, toggle } = useLocale();

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus(); // focus may be on a link that is about to be hidden

    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return <header className={`app-header${home ? " home-header" : ""}${immersive ? " immersive-header" : ""}`}>
    <div className="header-inner">
      {back && <Link href={back} className="icon-button header-back" aria-label={t("Back", "رجوع")}><ChevronLeft className="directional" /></Link>}
      <Wordmark />
      {home && <span className="header-location">{t("Al Wakra Souq", "سوق الوكرة")}</span>}
      <div className="header-actions">
        <button className="language" onClick={toggle} aria-label={language === "en" ? "Switch to Arabic" : "التبديل إلى الإنجليزية"}><span dir="ltr" lang="en">EN</span><span aria-hidden="true">/</span><span lang="ar">العربية</span></button>
        {!immersive && <button ref={menuButton} type="button" className="icon-button" aria-label={open ? t("Close navigation", "أغلق التنقل") : t("Open navigation", "افتح التنقل")} aria-expanded={open} aria-controls="header-menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>}
      </div>
      {!immersive && <nav className="header-menu" id="header-menu" hidden={!open} aria-label={t("Explore Smaisma", "استكشف سميسمة")}>
        <Link href="/menu" onClick={() => setOpen(false)}>{t("Menu", "القائمة")}</Link>
        <Link href="/menu/mojitos" onClick={() => setOpen(false)}>{t("Mojitos", "موهيتو")}</Link>
        <Link href="/finder" onClick={() => setOpen(false)}>{t("Coffee Finder", "اعثر على قهوتك")}</Link>
        <Link href="/coffee-lab" onClick={() => setOpen(false)}>{t("Coffee Lab", "مختبر القهوة")}</Link>
        <Link href="/rewards" onClick={() => setOpen(false)}>{t("Rewards", "المكافآت")}</Link>
        <Link href="/events" onClick={() => setOpen(false)}>{t("Events & Catering", "الفعاليات والضيافة")}</Link>
        <Link href="/beans" onClick={() => setOpen(false)}>{t("Coffee Beans", "حبوب البن")}</Link>
        <Link href="/wholesale" onClick={() => setOpen(false)}>{t("Wholesale", "البيع بالجملة")}</Link>
        <Link href="/story" onClick={() => setOpen(false)}>{t("Our Story", "قصتنا")}</Link>
        <Link href="/more" onClick={() => setOpen(false)}>{t("More", "المزيد")}</Link>
      </nav>}
    </div>
  </header>;
}

// Read the saved language during render so each page remount starts in it, not in English.
const languageListeners = new Set<() => void>();
const subscribeLanguage = (listener: () => void) => {
  languageListeners.add(listener);
  return () => { languageListeners.delete(listener); };
};
const savedLanguage = (): Language => localStorage.getItem("smaisma-language") === "ar" ? "ar" : "en";

export function FlavoredSmaisma({ slug }: { slug: string[] }) {
  const search = useSearchParams();
  return <Smaisma slug={slug} flavorId={search.get("flavor")} />;
}

export function Smaisma({ slug, flavorId }: { slug: string[]; flavorId?: string | null }) {
  const [section = "", id, variant] = slug;
  const language = useSyncExternalStore(subscribeLanguage, savedLanguage, (): Language => "en");
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.documentElement.removeAttribute("data-language-pending");
  }, [language]);
  // Server metadata only knows English (the language lives in localStorage), and Next writes its <title> after this effect.
  const title = pageTitle(slug);
  const titleText = language === "ar"
    ? (title ? `${title[1]} | سميسمة` : "سميسمة للقهوة المختصة")
    : (title ? `${title[0]} | SMAISMA` : "SMAISMA Specialty Coffee");
  useEffect(() => {
    const apply = () => { if (document.title !== titleText) document.title = titleText; };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [titleText]);

  const toggle = () => {
    const nextLanguage = language === "en" ? "ar" : "en";
    localStorage.setItem("smaisma-language", nextLanguage);
    languageListeners.forEach((listener) => listener());
  };
  const product = findProduct(id);
  const flavor = product?.flavors?.find((option) => option.id === flavorId);
  const flavorQuery = flavor ? `?flavor=${flavor.id}` : "";
  const preparation = variant === "iced" ? product?.icedPreparation : product?.preparation;
  const immersive = section === "prepare" || section === "finder";
  let back: string | undefined;
  if (section === "prepare") back = (variant ? `/prepare/${id}` : `/product/${id}`) + flavorQuery;
  if (section === "finder") back = id === "result" ? "/finder?edit=1" : "/";
  if (section === "coffee-lab") back = "/";
  if (section === "product" || section === "compare") back = "/menu";
  if (section === "beans") back = id ? "/beans" : "/more";
  if (["story", "branches", "events", "wholesale", "feedback"].includes(section)) back = id === "inquiry" ? `/${section}` : "/more";
  const coffeeOrigin = section === "beans" ? findCoffeeOrigin(id) : undefined;
  const header = <Header home={!section} immersive={immersive} back={back} />;

  return <Locale.Provider value={{ language, toggle }}>
    <div className={`app${immersive ? " immersive" : ""}`} data-theme={section === "prepare" ? "dark" : undefined}>
      <a className="skip-link" href="#main-content">{language === "ar" ? "انتقل إلى المحتوى" : "Skip to content"}</a>
      {section && header}
      <main id="main-content" tabIndex={-1}>
        {!section && <HomePage header={header} />}
        {section === "menu" && <Catalogue category={id} />}
        {section === "product" && product && <ProductPage key={flavor?.id} product={product} initialFlavor={flavor?.id} />}
        {section === "compare" && <Compare />}
        {section === "finder" && <Finder key={id} showResult={id === "result"} />}
        {section === "coffee-lab" && <CoffeeLabPage />}
        {section === "prepare" && product && preparation && (
          product.icedPreparation && !variant
            ? <PreparationTemperature product={product} hot={preparation} iced={product.icedPreparation} flavor={flavor} />
            : <Preparation product={product} preparation={preparation} flavor={flavor} />
        )}
        {section === "rewards" && <Rewards />}
        {section === "table" && <TableOrder />}
        {section === "not-found" && <NotFound />}
        {section === "events" && id === "inquiry" && <EventInquiry />}
        {section === "wholesale" && id === "inquiry" && <WholesaleInquiry />}
        {section === "wholesale" && !id && <WholesalePage />}
        {section === "beans" && (id === "basket" ? <BeanBasketPage /> : coffeeOrigin ? <CoffeeOriginPage key={coffeeOrigin.id} origin={coffeeOrigin} /> : <CoffeeBeansPage />)}
        {section === "feedback" && <Inquiry kind={section} />}
        {["more", "story", "branches", "events"].includes(section) && !id && <BrandPage section={section} />}
      </main>
      {!immersive && section !== "table" && <BottomNavigation section={section} />}
    </div>
  </Locale.Provider>;
}
