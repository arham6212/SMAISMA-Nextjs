"use client";

import Link from "next/link";
import { ArrowUpRight, CalendarDays, ChevronDown, Coffee, MapPin, Users } from "lucide-react";
import { useState } from "react";
import { Arrow, Photo, useLocale } from "./ui";
import { cateringPlans } from "../lib/catering";
import { findProduct } from "../lib/catalogue";

export function CateringMenu({ ids }: { ids: string[] }) {
  const { t, localize } = useLocale();
  const items = ids.flatMap(id => {
    const product = findProduct(id);
    return product && product.source.available !== false ? [product] : [];
  });
  if (!items.length) return null;
  return <div className="catering-sample-menu">
    <h3>{t("Sample menu", "أمثلة من القائمة")}</h3>
    <ul>{items.map(product => <li key={product.id}>
      {product.image && <Photo name={product.image} />}
      <span>{localize(product.name)}</span>
    </li>)}</ul>
  </div>;
}

export function CateringPage() {
  const { t, localize } = useLocale();
  const [selected, setSelected] = useState((cateringPlans.find(item => item.available !== false) ?? cateringPlans[0]).id);
  const plan = cateringPlans.find(({ id }) => id === selected) ?? cateringPlans[0];
  const faq = [
    { q: t("How is pricing calculated?", "كيف يتم تحديد السعر؟"), a: t("Your quote depends on guest count, menu, event duration, venue and service requirements. Smaisma will confirm the cost before any booking.", "يعتمد عرض السعر على عدد الضيوف والقائمة ومدة الفعالية والموقع ومتطلبات الخدمة. تؤكد سميسمة التكلفة قبل الحجز.") },
    { q: t("Can I customise my menu?", "هل يمكنني تخصيص القائمة؟"), a: t("Tell us which drinks, desserts or non-coffee options you would like. The team will confirm what is available for your event.", "أخبرنا بالمشروبات والحلويات أو الخيارات بدون قهوة التي ترغب بها. سيؤكد الفريق ما يتوفر لمناسبتك.") },
    { q: t("What should I prepare for the venue?", "ماذا يجب أن أجهّز في الموقع؟"), a: t("Share your location, indoor or outdoor setup and preferred service times. The team can then discuss space, power, access and any setup requirements.", "شاركنا الموقع وما إذا كان داخلياً أو خارجياً وأوقات الخدمة المفضلة. يمكن للفريق بعدها مناقشة المساحة والكهرباء والوصول ومتطلبات التجهيز.") },
    { q: t("Is an enquiry a confirmed booking?", "هل الاستفسار حجز مؤكد؟"), a: t("No. The team needs to confirm availability, service details and pricing first.", "لا. يجب على الفريق تأكيد التوفر وتفاصيل الخدمة والسعر أولاً.") },
  ];
  return <section className="container inner-page catering" aria-labelledby="catering-title">
    <div className="catering-hero">
      <Photo name="events" eager alt={t("Illustrative coffee station in a courtyard", "تصوّر لمحطة ضيافة القهوة في فناء")} />
      <div className="catering-intro">
        <span className="eyebrow">{t("Events in Qatar", "مناسبات في قطر")}</span>
        <h1 id="catering-title">{t("Coffee catering", "ضيافة القهوة")}</h1>
        <p>{t("Choose a package for your wedding, team event or private gathering.", "ضيافة القهوة المختصة لحفلات الزفاف وفعاليات الشركات والمناسبات الخاصة في قطر.")}</p>
        <div className="catering-hero-actions">
          <Link href="/events/inquiry" className="button">{t("Plan your event", "خطّط لمناسبتك")} <Arrow /></Link>
          <a href="#catering-plans" className="text-link">{t("Explore packages", "استكشف الباقات")} <ChevronDown size={17} aria-hidden="true" /></a>
        </div>
      </div>
    </div>
    <section className="catering-packages" aria-labelledby="catering-plans">
      <div className="catering-section-head">
        <h2 id="catering-plans">{t("Find your coffee experience", "اختر تجربة القهوة المناسبة")}</h2>
        <p>{t("Choose a service style to explore the menu and request a tailored quote.", "اختر نمط الخدمة لاستكشاف القائمة وطلب عرض سعر مخصص.")}</p>
      </div>
      <fieldset className="catering-option-grid">
        <legend className="sr-only">{t("Service style", "نمط الخدمة")}</legend>
        {cateringPlans.map(option => <label key={option.id} className="catering-option">
          <input type="radio" name="catering-preview" value={option.id} checked={selected === option.id} onChange={() => setSelected(option.id)} />
          <Photo name={option.image} />
          <span>{localize(option.name)}</span>
          <small>{option.guests ? localize(option.guests) : localize(option.suitableFor)}</small>
          <strong>{option.available === false ? t("Unavailable", "غير متاحة") : option.priceFrom !== undefined
            ? t(`From QAR ${option.priceFrom}`, `من ${option.priceFrom} ر.ق`) : t("Custom quote", "عرض سعر مخصص")}</strong>
        </label>)}
      </fieldset>
      <article className="catering-plan-detail" aria-live="polite">
        <div className="catering-plan-title">
          <h3>{localize(plan.name)}</h3>
          <span>{plan.available === false ? t("Currently unavailable", "غير متاحة حالياً") : plan.priceFrom !== undefined ? t(`From QAR ${plan.priceFrom}`, `من ${plan.priceFrom} ر.ق`) : t("Custom quote", "عرض سعر مخصص")}</span>
        </div>
        <p>{localize(plan.description)}</p>
        <div className="catering-best-for"><Users size={18} aria-hidden="true" /><div><b>{t("Suitable for", "مناسبة لـ")}</b><p>{localize(plan.suitableFor)}</p></div></div>
        {(plan.guests || plan.duration || plan.inclusions) && <dl className="catering-service-facts">
          {plan.guests && <div><dt>{t("Guests", "الضيوف")}</dt><dd>{localize(plan.guests)}</dd></div>}
          {plan.duration && <div><dt>{t("Duration", "المدة")}</dt><dd>{localize(plan.duration)}</dd></div>}
          {plan.inclusions && <div><dt>{t("Inclusions", "محتويات الباقة")}</dt><dd>{localize(plan.inclusions)}</dd></div>}
        </dl>}
        <CateringMenu ids={plan.menu} />
        <Link className="button" href={`/events/inquiry?plan=${plan.available === false ? "custom" : plan.id}`}>{plan.available === false ? t("Discuss alternatives", "ناقش البدائل") : t("Choose this package", "اختر هذه الباقة")} <Arrow /></Link>
        <p className="catering-note">{t("Menu examples only. Inclusions, staffing, availability and pricing are confirmed in your quote.", "أمثلة من القائمة فقط. تُؤكّد محتويات الباقة وفريق العمل والتوفر والأسعار في عرض السعر.")}</p>
      </article>
      <Link className="catering-custom-link" href="/events/inquiry?plan=custom"><div><strong>{t("Need something different?", "تحتاج إلى تجربة مختلفة؟")}</strong><p>{t("Build a custom request with the team.", "صمّم طلباً مخصصاً مع الفريق.")}</p></div><ArrowUpRight className="directional" aria-hidden="true" /></Link>
    </section>
    <section className="catering-process" aria-labelledby="catering-process-title">
      <h2 id="catering-process-title">{t("From first enquiry to your event", "من الاستفسار إلى مناسبتك")}</h2>
      <ol>
        <li><CalendarDays aria-hidden="true" /><div><h3>{t("Share the occasion", "شاركنا تفاصيل المناسبة")}</h3><p>{t("Choose the date, venue, guest count and service times.", "حدّد التاريخ والموقع وعدد الضيوف وأوقات الخدمة.")}</p></div></li>
        <li><Coffee aria-hidden="true" /><div><h3>{t("Curate your menu", "خصّص قائمتك")}</h3><p>{t("Pick a coffee style and tell us what else you have in mind.", "اختر نمط القهوة وأخبرنا بما ترغب بإضافته.")}</p></div></li>
        <li><MapPin aria-hidden="true" /><div><h3>{t("Confirm the details", "أكّد التفاصيل")}</h3><p>{t("Review availability, setup and the final quote with the café.", "راجع التوفر والتجهيز وعرض السعر النهائي مع المقهى.")}</p></div></li>
      </ol>
    </section>
    <section className="catering-faq" aria-labelledby="catering-faq-title">
      <h2 id="catering-faq-title">{t("Before you book", "قبل الحجز")}</h2>
      {faq.map(({ q, a }) => <details key={q}><summary>{q}<ChevronDown size={18} aria-hidden="true" /></summary><p>{a}</p></details>)}
    </section>
    <section className="catering-custom" data-theme="dark">
      <h2>{t("Let's make it your occasion.", "لنجعلها مناسبتك الخاصة.")}</h2>
      <Link href="/events/inquiry" className="button">{t("Build your event brief", "أعدّ تفاصيل مناسبتك")} <Arrow /></Link>
    </section>
  </section>;
}
