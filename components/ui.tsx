"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Bean, Coffee, Gift, Home, LayoutGrid, MoreHorizontal, type LucideIcon } from "lucide-react";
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

// WhatsApp brand mark from Bootstrap Icons (MIT): https://icons.getbootstrap.com/icons/whatsapp/
/** Sits by every button that sends the customer's details. Opens a new tab so a half-filled form isn't lost. */
export function TermsNote() {
  const { t } = useLocale();
  return <p className="bean-note">{t("By sending, you agree to our ", "بالإرسال فإنك توافق على ")}
    <a className="privacy-contact" href="/terms" target="_blank">{t("Terms & Conditions", "الشروط والأحكام")}</a>.</p>;
}

export function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return <svg viewBox="0 0 16 16" width={size} height={size} fill="currentColor" aria-hidden="true" focusable="false" style={{ flexShrink: 0 }}>
    <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
  </svg>;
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
  { href: "/menu", text: ["Menu", "القائمة"], icon: LayoutGrid, area: ["menu", "product", "compare", "finder", "order"] },
  { href: "/beans", text: ["Beans", "البن"], icon: Bean, area: ["beans", "wholesale"] },
  { href: "/rewards", text: ["Rewards", "المكافآت"], icon: Gift, area: ["rewards"] },
  { href: "/more", text: ["More", "المزيد"], icon: MoreHorizontal, area: ["more", "events", "coffee-lab", "story", "branches", "feedback", "privacy", "terms"] },
];

export function BottomNavigation({ section }: { section: string }) {
  const { t, localize } = useLocale();
  return <nav className="bottom-nav" aria-label={t("Main navigation", "التنقل الرئيسي")}>
    {nav.map(({ href, text, icon: Icon, area }) => <Link key={href} href={href} aria-current={area.includes(section) ? "location" : undefined}>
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

// Only substitute the original catalogue artwork. Staff photographs take precedence.
const menuShots: Record<string, string> = {
  "spanish-latte": "home/latte",
  "preparation/v60/serve": "home/filter",
  "espresso-detail": "home/espresso",
};

export function MenuPhoto({ name, sizes, eager = false }: { name: string; sizes: string; eager?: boolean }) {
  if (name.startsWith("https://")) return <Photo name={name} eager={eager} />;
  return <Image src={`/images/${menuShots[name] ?? name}.webp`} width={720} height={720} sizes={sizes}
    loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} alt="" />;
}

export function ProductCard({ product, compact = false, heading: Heading = "h2", menuReturn, unavailable, priceOverride }: { menuReturn?: string; product: Product; compact?: boolean; heading?: "h2" | "h3"; unavailable?: boolean; priceOverride?: number }) {
  const { localize, t } = useLocale();
  const isUnavailable = unavailable ?? product.source.available === false;
  const price = priceOverride ?? product.price;
  return <article className="product-card">
    <Link href={`/product/${product.id}${menuReturn ? "?from=" + encodeURIComponent(menuReturn) : ""}`}>
      {product.image && <span className="menu-image"><MenuPhoto name={product.image} sizes={compact ? "84px" : "(min-width: 1240px) 282px, (min-width: 1024px) 24vw, (min-width: 700px) 32vw, 46vw"} /></span>}
      <Heading>{localize(product.name)}</Heading>
      {isUnavailable && <p>{t("Unavailable", "غير متوفر")}</p>}
      {price !== undefined && <div className="product-card-footer"><Price amount={price} /></div>}
    </Link>
  </article>;
}

export function Price({ amount }: { amount: number }) {
  const { language } = useLocale();
  return <span className="price">{new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en-QA", {
    style: "currency", currency: "QAR", maximumFractionDigits: 2, minimumFractionDigits: 0,
  }).format(amount)}</span>;
}
