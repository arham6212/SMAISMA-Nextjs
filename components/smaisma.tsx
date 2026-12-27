"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronLeft, Menu, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { findProduct, type Language } from "../lib/catalogue";
import { pages, pageTitle } from "../lib/titles";
import { BottomNavigation, Locale, Wordmark, useLocale } from "./ui";
import { HomePage } from "./home";
import { CoffeeLabPage } from "./coffee-lab";
import { Catalogue, ProductPage } from "./menu";
import { Compare } from "./compare";
import { Finder, FinderBack } from "./finder";
import { BrandPage, Inquiry, NotFound, PrivacyPolicy, Rewards } from "./services";
import { EventInquiry } from "./catering-inquiry";
import { CoffeeBeansPage, CoffeeOriginPage, WholesalePage } from "./coffee-beans";
import { WholesaleInquiry } from "./wholesale-inquiry";
import { BeanBasketPage } from "./bean-basket";
import { MenuOrderLink, MenuOrderPage, resetTableSelection, useOrderDraft, useTableSession } from "./menu-order";
import { TableOrder } from "./table-order";
import { TermsPage } from "./terms";
import { findCoffeeOrigin } from "../lib/coffee-beans";

const Preparation = dynamic(() => import("./preparation"));
const PreparationTemperature = dynamic(() => import("./preparation").then((module) => module.PreparationTemperature));

function TableReturn() {
  const { t } = useLocale();
  const { session } = useTableSession();
  const { draft } = useOrderDraft();
  if (!session) return null;
  return <div className="container cafe-return">
    <Link href="/menu">{t("Menu", "القائمة")} · <bdi>{draft.orderType === "pickup"
      ? t("Counter pickup", "الاستلام من الكاونتر") : draft.tableNumber.trim() || session.tableName}</bdi></Link>
    <MenuOrderLink />
  </div>;
}

const primaryRoutes = ["menu", "beans", "wholesale", "events", "rewards"];
const directory = [
  ["menu", "order", "finder", "compare", "coffee-lab", "menu/mojitos"],
  ["beans", "beans/basket", "wholesale", "events"],
  ["branches", "story", "rewards", "feedback", "more"],
];

function Header({ section, immersive, back }: { section: string; immersive: boolean; back?: string }) {
  const home = !section;
  const dialog = useRef<HTMLDialogElement>(null);
  const { t, localize, language, toggle } = useLocale();
  const headings = [t("At the café", "في المقهى"), t("Beans & catering", "البن والضيافة"), t("Smaisma", "سميسمة")];
  const link = (path: string) => <Link key={path} href={`/${path}`} prefetch={false}
    aria-current={section === path ? "location" : undefined}>
    {path === "menu/mojitos" ? t("Mojitos", "موهيتو") : localize(pages[path])}
  </Link>;

  return <header className={`app-header${home ? " home-header" : ""}${immersive ? " immersive-header" : ""}`}>
    <div className="header-inner">
      {section === "finder" ? <FinderBack /> : back && <Link href={back} className="icon-button header-back" aria-label={t("Back", "رجوع")}><ChevronLeft className="directional" /></Link>}
      <Wordmark />
      {!immersive && section !== "table" && <nav className="desktop-links" aria-label={t("Main navigation", "التنقل الرئيسي")}>
        {primaryRoutes.map(link)}
      </nav>}
      <div className="header-actions">
        <button className="language" onClick={toggle} aria-label={language === "en" ? "Switch to Arabic" : "التبديل إلى الإنجليزية"}><span dir="ltr" lang="en">EN</span><span aria-hidden="true">/</span><span lang="ar">العربية</span></button>
        {!immersive && <button type="button" className="icon-button" aria-label={t("Open navigation", "افتح التنقل")}
          aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><Menu /></button>}
      </div>
      {!immersive && <dialog ref={dialog} className="directory" aria-label={t("Explore Smaisma", "استكشف سميسمة")}
        onClick={({ target, currentTarget }) => {
          if (target === currentTarget || (target instanceof Element && target.closest("a"))) currentTarget.close();
        }}>
        <div className="directory-body">
          <div className="directory-top">
            <Wordmark />
            <button className="icon-button" type="button" aria-label={t("Close navigation", "أغلق التنقل")} onClick={() => dialog.current?.close()}><X /></button>
          </div>
          {directory.map((paths, index) => <nav key={paths[0]} aria-label={headings[index]}>
            <h2 className="eyebrow">{headings[index]}</h2>
            {paths.map(link)}
          </nav>)}
        </div>
      </dialog>}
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
  useEffect(() => {
    if (section !== "finder" && section !== "compare") return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("walkin") !== "1") return;
    // Storefront scans must not inherit a table from an earlier visit.
    resetTableSelection();
    url.searchParams.delete("walkin");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }, [section]);
  const [menuReturn, setMenuReturn] = useState("/menu");
  useEffect(() => {
    if (section !== "product") return;
    const from = new URLSearchParams(window.location.search).get("from");
    if (from && /^\/menu(?:\/[a-z0-9-]+)?(?:\?.*)?$/.test(from)) setMenuReturn(from);
  }, [section, id]);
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
  if (section === "coffee-lab") back = "/";
  if (section === "product") back = menuReturn;
  if (section === "order") back = "/menu";
  if (section === "compare") back = "/menu";
  if (section === "beans") back = id ? "/beans" : "/more";
  if (["story", "branches", "events", "wholesale", "feedback", "privacy", "terms"].includes(section)) back = id === "inquiry" ? `/${section}` : "/more";
  const coffeeOrigin = section === "beans" ? findCoffeeOrigin(id) : undefined;
  const header = <Header section={section} immersive={immersive} back={back} />;

  return <Locale.Provider value={{ language, toggle }}>
    <div className={`app${immersive ? " immersive" : ""}`} data-screen={section || "home"} data-theme={section === "prepare" ? "dark" : undefined}>
      <a className="skip-link" href="#main-content">{language === "ar" ? "انتقل إلى المحتوى" : "Skip to content"}</a>
      {section && header}
      <main id="main-content" tabIndex={-1}>
        {["compare", "beans", "coffee-lab", "rewards", "more"].includes(section) && <TableReturn />}
        {!section && <HomePage header={header} />}
        {section === "menu" && <Catalogue category={id} />}
        {section === "order" && <MenuOrderPage />}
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
        {section === "privacy" && <PrivacyPolicy />}
        {section === "terms" && <TermsPage />}
        {["more", "story", "branches", "events"].includes(section) && !id && <BrandPage section={section} />}
      </main>
      {!immersive && section !== "table" && <BottomNavigation section={section} />}
    </div>
  </Locale.Provider>;
}
