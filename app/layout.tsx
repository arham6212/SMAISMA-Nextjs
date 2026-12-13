import type { Metadata, Viewport } from "next";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/manrope";
import "@fontsource/noto-naskh-arabic/arabic-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-600.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-700.css";
import "./globals.css";
import { InlineScript } from "../components/ui";

export const metadata: Metadata = {
  title: { default: "SMAISMA Specialty Coffee", template: "%s | SMAISMA" },
  description: "Discover Smaisma’s coffee, from Arabic coffee to specialty favourites.",
  applicationName: "SMAISMA",
  appleWebApp: { capable: true, title: "SMAISMA", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#211810", viewportFit: "cover" };

const showLaunchSplash = `
  if (window.location.pathname === "/" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let show = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    if (!show) {
      try {
        show = sessionStorage.getItem("smaisma-splash-seen") !== "1";
        sessionStorage.setItem("smaisma-splash-seen", "1");
      } catch {}
    }
    if (show) document.documentElement.setAttribute("data-launch-splash", "");
  }
`;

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
    <head><InlineScript html={applySavedLanguage} /><InlineScript html={showLaunchSplash} /></head>
    <body>
      <div className="launch-splash" aria-hidden="true" data-theme="dark">
        <div className="launch-brand">
          <img src="/brand/smaisma-mark.svg" alt="" width={58} height={54} />
          <p className="launch-name"><span lang="en">SMAISMA</span><span lang="ar">سميسمة</span></p>
          <p className="launch-tagline"><span lang="en">Specialty Coffee</span><span lang="ar">قهوة مختصة</span></p>
        </div>
      </div>
      {children}
    </body>
  </html>;
}
