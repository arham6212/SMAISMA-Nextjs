"use client";

import { Clock, Instagram, MapPin, MessageCircle, Phone } from "lucide-react";
import { contact, whatsappLink } from "../lib/contact";
import { useLocale } from "./ui";

export function VisitCard() {
  const { t } = useLocale();
  return <section className="visit-card" aria-labelledby="visit-title">
    <h2 id="visit-title">{t("Visit us", "زورونا")}</h2>
    <p><MapPin size={17} aria-hidden="true" /> {t("Souq Al Wakrah, Al Wakrah", "سوق الوكرة، الوكرة")}</p>
    <p><Clock size={17} aria-hidden="true" /> {t("Open daily, 12 PM to 12 AM", "مفتوح يومياً من ١٢ ظهراً حتى ١٢ منتصف الليل")}</p>
    <div className="visit-actions">
      <a className="button" href={contact.map} target="_blank" rel="noreferrer"><MapPin size={17} aria-hidden="true" /> {t("Directions", "الاتجاهات")}</a>
      <a className="button secondary" href={whatsappLink()} target="_blank" rel="noreferrer"><MessageCircle size={17} aria-hidden="true" /> WhatsApp</a>
      <a className="button secondary" href={`tel:${contact.phone}`}><Phone size={17} aria-hidden="true" /> <bdi dir="ltr">{contact.phoneLabel}</bdi></a>
      <a className="button secondary" href={contact.instagram} target="_blank" rel="noreferrer"><Instagram size={17} aria-hidden="true" /> @smaismaqtr</a>
    </div>
  </section>;
}

export function OrderOnWhatsApp({ name }: { name: string }) {
  const { t } = useLocale();
  return <a className="button order-whatsapp" href={whatsappLink(t(`Hi Smaisma, I would like to order: ${name}`, `مرحباً سميسمة، أود طلب: ${name}`))}
    target="_blank" rel="noreferrer"><MessageCircle size={17} aria-hidden="true" /> {t("Order on WhatsApp", "اطلب عبر واتساب")}</a>;
}
