"use client";

import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Coffee, Gift, Home, LayoutGrid, MoreHorizontal, type LucideIcon } from "lucide-react";
import { createContext, useContext } from "react";
import { type Language, type Product, type Translation, brand, comparable, translate } from "../lib/catalogue";

export const Locale = createContext<{ language: Language; toggle: () => void }>({ language: "en", toggle: () => {} });
export function useLocale() {
  const context = useContext(Locale);
  return { ...context, t: (en: string, ar: string) => translate(context.language, [en, ar]),
    localize: (translation: Translation) => translate(context.language, translation) };
}

// Runs from the server HTML before paint; text/plain on the client stops React's <script> warning.
export function InlineScript({ html }: { html: string }) {
  return <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
    suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Photo({ name, alt = "", eager = false, className }: { name: string; alt?: string; eager?: boolean; className?: string }) {
  return <img className={className} src={name.startsWith("https://") ? name : `/images/${name}.webp`} alt={alt} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} />;
}

export function Wordmark({ decorative = false }: { decorative?: boolean } = {}) {
  const { t } = useLocale();
  const logo = <img src="/brand/smaisma-logo.svg" alt="" width={182} height={74} />;
  return decorative
    ? <span className="wordmark preparation-glass-wordmark" aria-hidden="true">{logo}</span>
    : <Link className="wordmark" href="/" aria-label={t("Smaisma, home", "سميسمة، الرئيسية")}>{logo}</Link>;
}

const nav: { href: string; text: Translation; icon: LucideIcon; area: string[] }[] = [
  { href: "/", text: ["Home", "الرئيسية"], icon: Home, area: [""] },
  { href: "/menu", text: ["Menu", "القائمة"], icon: LayoutGrid, area: ["menu", "product", "compare"] },
  { href: "/rewards", text: ["Rewards", "المكافآت"], icon: Gift, area: ["rewards"] },
  { href: "/more", text: ["More", "المزيد"], icon: MoreHorizontal, area: ["more", "events", "wholesale", "story", "branches", "feedback"] },
];

export function BottomNavigation({ section }: { section: string }) {
  const { t, localize } = useLocale();
  return <nav className="bottom-nav" aria-label={t("Main navigation", "التنقل الرئيسي")}>
    {nav.map(({ href, text, icon: Icon, area }) => <Link key={href} href={href} aria-current={area.includes(section) ? "page" : undefined}>
      <Icon aria-hidden="true" /><span>{localize(text)}</span>
    </Link>)}
  </nav>;
}

export function Arrow() {
  return <ArrowRight className="directional" aria-hidden="true" size={19} />;
}

export function StampRow({ compact = false, filled }: { compact?: boolean; filled?: number }) {
  return <div className={`stamps${compact ? " compact" : ""}${filled === undefined ? "" : " live"}`} aria-hidden="true">
    {Array.from({ length: brand.rewardTarget }, (_, index) => <span key={index} className={index < (filled ?? 0) ? "stamped" : undefined}><Coffee /></span>)}
    <span className="reward-stamp"><Gift /></span>
  </div>;
}

export function CompareDrinkLink({ product, compact = false }: { product: Product; compact?: boolean }) {
  const { t, localize } = useLocale();
  if (!comparable.includes(product)) return null;
  const name = localize(product.name);
  return <Link href={`/compare?left=${encodeURIComponent(product.id)}`}
    className={compact ? "text-link card-compare" : "button product-compare"}
    aria-label={t(`Compare ${name}`, `قارن ${name}`)}>
    <ArrowLeftRight size={16} aria-hidden="true" />{compact ? t("Compare", "قارن") : t("Compare this drink", "قارن هذا المشروب")}
  </Link>;
}

export function ProductCard({ product, heading: Heading = "h2", showCompare = false }: { product: Product; heading?: "h2" | "h3"; showCompare?: boolean }) {
  const { localize, t } = useLocale();
  return <article className="product-card">
    <Link href={`/product/${product.id}`}>
      {product.image && <Photo name={product.image} />}
      <Heading>{localize(product.name)}</Heading>
    </Link>
    {product.coffee && <p className="product-sourcing">{t("Sourced by SMAISMA", "من اختيار سميسمة")}</p>}
    {product.source.available === false && <p>{t("Unavailable", "غير متوفر")}</p>}
    <div className="product-card-footer">
      {product.price !== undefined && <Price amount={product.price} />}
      {showCompare && <CompareDrinkLink product={product} compact />}
    </div>
  </article>;
}

export function Price({ amount }: { amount: number }) {
  const { language } = useLocale();
  return <span className="price">{new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en-QA", {
    style: "currency", currency: "QAR", maximumFractionDigits: 2, minimumFractionDigits: 0,
  }).format(amount)}</span>;
}
