"use client";

import { Clock, Instagram, MapPin, MessageCircle, Phone, Sparkles } from "lucide-react";
import { contact, whatsappLink } from "../lib/contact";
import { defaultHours, siteSettings } from "../lib/site-settings";
import { useLocale } from "./ui";

export function VisitCard() {
  const { t } = useLocale();
  return <section className="visit-card" aria-labelledby="visit-title">
    <h2 id="visit-title">{t("Visit us", "زورونا")}</h2>
    <p><MapPin size={17} aria-hidden="true" /> {t("Souq Al Wakrah, Al Wakrah", "سوق الوكرة، الوكرة")}</p>
    <p><Clock size={17} aria-hidden="true" /> {t(siteSettings.hours_en || defaultHours.en, siteSettings.hours_ar || defaultHours.ar)}</p>
    <div className="visit-actions">
      <a className="button" href={contact.map} target="_blank" rel="noreferrer"><MapPin size={17} aria-hidden="true" /> {t("Directions", "الاتجاهات")}</a>
      <a className="button secondary" href={whatsappLink()} target="_blank" rel="noreferrer"><MessageCircle size={17} aria-hidden="true" /> WhatsApp</a>
      <a className="button secondary" href={`tel:${contact.phone}`}><Phone size={17} aria-hidden="true" /> <bdi dir="ltr">{contact.phoneLabel}</bdi></a>
      <a className="button secondary" href={contact.instagram} target="_blank" rel="noreferrer"><Instagram size={17} aria-hidden="true" /> <bdi dir="ltr">@smaismaqtr</bdi></a>
    </div>
  </section>;
}

// Staff set this in the admin; either language falls back to the other so a half-filled banner still shows.
export function SpecialsBanner() {
  const { t } = useLocale();
  const en = siteSettings.banner_en?.trim(), ar = siteSettings.banner_ar?.trim();
  if (!en && !ar) return null;
  return <p className="specials-banner"><Sparkles size={17} aria-hidden="true" /> <span dir="auto">{t(en || ar!, ar || en!)}</span></p>;
}

export function OrderOnWhatsApp({ name }: { name: string }) {
  const { t } = useLocale();
  return <a className="button order-whatsapp" href={whatsappLink(t(`Hi Smaisma, I would like to order: ${name}`, `مرحباً سميسمة، أود طلب: ${name}`))}
    target="_blank" rel="noreferrer"><MessageCircle size={17} aria-hidden="true" /> {t("Order on WhatsApp", "اطلب عبر واتساب")}</a>;
}
