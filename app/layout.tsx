import type { Metadata, Viewport } from "next";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/manrope";
import "@fontsource/noto-naskh-arabic/arabic-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-600.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-700.css";
import "./theme.css";
import "./globals.css";
import "./interface.css";
import { InlineScript } from "../components/ui";
import { contact } from "../lib/contact";

export const metadata: Metadata = {
  title: { default: "SMAISMA Specialty Coffee", template: "%s | SMAISMA" },
  description: "Discover Smaisma’s coffee, from Arabic coffee to specialty favourites.",
  applicationName: "SMAISMA",
  appleWebApp: { capable: true, title: "SMAISMA", statusBarStyle: "default" },
  metadataBase: new URL(contact.site),
  openGraph: { siteName: "SMAISMA", type: "website", images: ["/images/featured-latte.webp"] },
};

// Café details for search results (schema.org). Hours are left out: staff edit them as free text in the admin.
const cafe = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "CafeOrCoffeeShop",
  name: "SMAISMA Specialty Coffee",
  alternateName: "سميسمة",
  url: contact.site,
  image: `${contact.site}/images/featured-latte.webp`,
  telephone: contact.phone,
  address: { "@type": "PostalAddress", streetAddress: "Souq Al Wakrah", addressLocality: "Al Wakrah", addressCountry: "QA" },
  hasMap: contact.map,
  sameAs: [contact.instagram],
  servesCuisine: "Coffee",
  menu: `${contact.site}/menu`,
}).replace(/</g, "\\u003c");
export const viewport: Viewport = { themeColor: "#211810", viewportFit: "cover" };

// The server renders English. For a saved Arabic choice, flip direction now and hide the English copy until React applies Arabic.
const applySavedLanguage = `
  try {
    if (localStorage.getItem("smaisma-language") === "ar") {
      const root = document.documentElement;
      root.lang = "ar";
      root.dir = "rtl";
      root.setAttribute("data-language-pending", "");
    }
  } catch {}
`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" dir="ltr" suppressHydrationWarning>
    <head><InlineScript html={applySavedLanguage} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: cafe }} /></head>
    <body>{children}</body>
  </html>;
}
