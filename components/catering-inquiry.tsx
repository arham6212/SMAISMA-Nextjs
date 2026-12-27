"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, ChevronLeft, Copy } from "lucide-react";
import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { Arrow, Photo, TermsNote, useLocale, WhatsAppIcon } from "./ui";
import { CateringMenu } from "./catering";
import { cateringChoices, cateringExtras, cateringPlans, eventTypes } from "../lib/catering";
import { inquiryLive, sendInquiry } from "../lib/inquiry";
import { whatsappLink } from "../lib/contact";
import type { Translation } from "../lib/catalogue";

export function EventInquiry() {
  const { t } = useLocale();
  return <Suspense fallback={<section className="container inner-page catering-wizard"><h1>{t("Plan your event", "خطّط لمناسبتك")}</h1></section>}><EventInquirySelection /></Suspense>;
}

function EventInquirySelection() {
  const plan = useSearchParams().get("plan") ?? "";
  return <CateringWizard key={plan} initialPlan={cateringChoices.some(({ id }) => id === plan) ? plan : ""} />;
}

const settings: { id: string; name: Translation }[] = [
  { id: "indoor", name: ["Indoor", "داخلي"] }, { id: "outdoor", name: ["Outdoor", "خارجي"] }, { id: "undecided", name: ["Not sure yet", "لم أحدد بعد"] },
];

function CateringWizard({ initialPlan }: { initialPlan: string }) {
  const { t, localize, language } = useLocale();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({ plan: initialPlan });
  const [extras, setExtras] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");
  const [today, setToday] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const navigating = useRef(false);
  const honeypot = useRef<HTMLInputElement>(null);
  const sending = useRef(false);
  const update = (id: string, value: string) => setValues(prev => ({ ...prev, [id]: value }));
  const active = cateringPlans.find(({ id }) => id === values.plan);
  const stepNames = [t("Event", "المناسبة"), t("Service", "الخدمة"), t("Contact", "التواصل"), t("Review", "المراجعة")];
  const headings = [t("Tell us about your event.", "أخبرنا عن مناسبتك."), t("Curate your coffee service.", "اختر ضيافة القهوة."), t("How can we reach you?", "كيف نتواصل معك؟"), t("Review your event brief.", "راجع تفاصيل مناسبتك.")];
  const descriptions = [t("Start with the occasion, date and guest count.", "ابدأ بنوع المناسبة والتاريخ وعدد الضيوف."), t("Choose an experience and request any extras.", "اختر التجربة وحدّد أي إضافات ترغب بها."), t("We’ll use these details to discuss your quote.", "سنستخدم هذه التفاصيل لمناقشة عرض السعر."), t("Check your details before sharing them with Smaisma.", "تحقّق من تفاصيلك قبل مشاركتها مع سميسمة.")];
  useEffect(() => {
    const now = new Date();
    setToday(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`);
  }, []);
  useEffect(() => {
    if (navigating.current) {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
      navigating.current = false;
    }
  }, [step, status]);
  function go(index: number) {
    navigating.current = true;
    setStep(index); setStatus("idle"); setCopy("idle");
  }
  const optionName = (list: { id: string; name: Translation }[], id: string) => {
    const match = list.find(item => item.id === id);
    return match ? localize(match.name) : "";
  };
  const date = values.date ? new Intl.DateTimeFormat(language === "ar" ? "ar-QA" : "en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${values.date}T00:00:00Z`)) : "";
  const rows = [
    { title: stepNames[0], entries: [
      ["occasion", t("Occasion", "نوع المناسبة"), optionName(eventTypes, values.occasion)],
      ["date", t("Date", "التاريخ"), date], ["guests", t("Guests", "الضيوف"), values.guests],
      ["location", t("Venue", "الموقع"), values.location], ["setting", t("Setting", "نوع الموقع"), optionName(settings, values.setting)],
      ["duration", t("Service time", "وقت الخدمة"), values.duration],
    ] },
    { title: stepNames[1], entries: [
      ["plan", t("Service style", "نمط الخدمة"), optionName(cateringChoices, values.plan)],
      ["extras", t("Requested extras", "الإضافات المطلوبة"), extras.map(id => optionName(cateringExtras, id)).join(t(", ", "، "))],
    ] },
    { title: stepNames[2], entries: [
      ["name", t("Name", "الاسم"), values.name], ["phone", t("Phone", "الهاتف"), values.phone], ["details", t("Notes", "ملاحظات"), values.details],
    ] },
  ];
  const entries = rows.flatMap(({ entries }) => entries).filter(([, , value]) => value?.trim());
  const draft = [t("Smaisma catering enquiry", "استفسار عن ضيافة سميسمة"), ...entries.map(([, label, value]) => `${label}: ${value.trim()}`)].join("\n");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < 3) return go(step + 1);
    if (!inquiryLive || sending.current) return;
    if (honeypot.current?.value) { setStatus("sent"); return; }
    sending.current = true;
    setStatus("sending");
    try {
      await sendInquiry("events", language, Object.fromEntries(entries.map(([key, , value]) => [key, key === "date" ? values.date : value.trim()])));
      navigating.current = true;
      setStatus("sent");
    } catch { setStatus("failed"); } finally { sending.current = false; }
  }
  if (status === "sent") return <section className="container inner-page catering-wizard">
    <div className="catering-success"><Check aria-hidden="true" size={32} /><h1 ref={heading} tabIndex={-1}>{t("Your enquiry has been sent.", "تم إرسال استفسارك.")}</h1><p>{t("Smaisma will review your request. Your event is not booked until the team confirms it.", "ستراجع سميسمة طلبك. لا يُعدّ الحجز مؤكداً حتى يؤكده الفريق.")}</p><Link href="/events" className="button">{t("Back to catering", "العودة إلى الضيافة")} <Arrow /></Link></div>
  </section>;
  const busy = status === "sending";
  return <section className="container inner-page catering-wizard" aria-labelledby="catering-wizard-heading">
    <ol className="catering-progress" aria-label={t("Enquiry progress", "مراحل الاستفسار")}>
      {stepNames.map((name, index) => <li key={index} data-state={index === step ? "current" : index < step ? "done" : "next"} aria-current={index === step ? "step" : undefined}>
        {index < step ? <button type="button" disabled={busy} onClick={() => go(index)}><Check size={14} aria-hidden="true" />{name}</button> : <span>{name}</span>}
      </li>)}
    </ol>
    <div className="catering-wizard-heading">
      <h1 id="catering-wizard-heading" ref={heading} tabIndex={-1}>{headings[step]}</h1>
      <p>{descriptions[step]}</p>
    </div>
    <form className="catering-wizard-form" onSubmit={submit}>
      {step === 0 && <>
        <fieldset className="catering-fieldset">
          <legend>{t("What are you celebrating?", "ما نوع مناسبتك؟")}</legend>
          <div className="catering-choice-wrap">{eventTypes.map(({ id, name }) => <label className="catering-choice" key={id}><input type="radio" name="occasion" required checked={values.occasion === id} value={id} onChange={() => update("occasion", id)} /><span>{localize(name)}</span></label>)}</div>
        </fieldset>
        <div className="catering-field-grid">
          <label>{t("Event date", "تاريخ المناسبة")}<input type="date" min={today || undefined} required value={values.date ?? ""} onChange={e => update("date", e.target.value)} /></label>
          <label>{t("Number of guests", "عدد الضيوف")}<input type="number" min="1" max="100000" inputMode="numeric" required placeholder={t("e.g. 50", "مثلاً ٥٠")} value={values.guests ?? ""} onChange={e => update("guests", e.target.value)} /></label>
        </div>
        <label>{t("Venue or area", "الموقع أو المنطقة")}<input required maxLength={160} placeholder={t("e.g. West Bay, Doha", "مثلاً الخليج الغربي، الدوحة")} value={values.location ?? ""} onChange={e => update("location", e.target.value)} /></label>
        <fieldset className="catering-fieldset"><legend>{t("Venue setting (optional)", "نوع الموقع (اختياري)")}</legend><div className="catering-choice-wrap">{settings.map(({ id, name }) => <label className="catering-choice" key={id}><input type="radio" name="setting" checked={values.setting === id} value={id} onChange={() => update("setting", id)} /><span>{localize(name)}</span></label>)}</div></fieldset>
        <label>{t("Preferred service time (optional)", "وقت الخدمة المفضل (اختياري)")}<input maxLength={100} placeholder={t("e.g. 4–8 pm", "مثلاً ٤–٨ مساءً")} value={values.duration ?? ""} onChange={e => update("duration", e.target.value)} /></label>
      </>}
      {step === 1 && <>
        <fieldset className="catering-fieldset"><legend>{t("Service style", "نمط الخدمة")}</legend><div className="catering-wizard-plans">
          {cateringChoices.map(({ id, name }) => { const plan = cateringPlans.find(item => item.id === id); return <label className="catering-wizard-plan" key={id}>
            <input type="radio" name="plan" required value={id} checked={values.plan === id} onChange={() => update("plan", id)} />
            {plan && <Photo name={plan.image} />}<span><strong>{localize(name)}</strong>{plan && <small>{localize(plan.suitableFor)}</small>}</span>
          </label>; })}
        </div></fieldset>
        {active && <CateringMenu ids={active.menu} />}
        <fieldset className="catering-fieldset"><legend>{t("Extras to discuss (optional)", "إضافات للمناقشة (اختياري)")}</legend><div className="catering-extras">{cateringExtras.map(({ id, name }) => <label className="catering-extra" key={id}><input type="checkbox" checked={extras.includes(id)} onChange={event => setExtras(prev => event.target.checked ? [...prev, id] : prev.filter(value => value !== id))} /><span>{localize(name)}</span></label>)}</div></fieldset>
        <p className="catering-note">{t("All requested menu items and extras are subject to availability and quotation.", "تخضع جميع أصناف القائمة والإضافات المطلوبة للتوفر وعرض السعر.")}</p>
      </>}
      {step === 2 && <>
        <label>{t("Your name", "اسمك")}<input required autoComplete="name" maxLength={100} value={values.name ?? ""} onChange={e => update("name", e.target.value)} /></label>
        <label>{t("Phone or WhatsApp number", "رقم الهاتف أو واتساب")}<input type="tel" dir="ltr" required autoComplete="tel" maxLength={30} placeholder="+974" value={values.phone ?? ""} onChange={e => update("phone", e.target.value)} /></label>
        <label>{t("Anything else? (optional)", "أي تفاصيل أخرى؟ (اختياري)")}<textarea rows={4} maxLength={1000} placeholder={t("Dietary needs, venue access, special requests…", "احتياجات غذائية، الوصول للموقع، طلبات خاصة…")} value={values.details ?? ""} onChange={e => update("details", e.target.value)} /></label>
      </>}
      {step === 3 && <>
        {rows.map(({ title, entries }, index) => <section className="catering-review-group" key={index}><div className="catering-review-head"><h2>{title}</h2><button type="button" className="text-link" disabled={busy} onClick={() => go(index)}>{t("Edit", "تعديل")}<span className="sr-only"> {title}</span></button></div><dl>{entries.filter(([, , value]) => value?.trim()).map(([key, label, value]) => <div key={key}><dt>{label}</dt><dd dir="auto">{value}</dd></div>)}</dl></section>)}
        <p className="catering-review-note">{t("This is a quote request, not a confirmed booking. Smaisma will confirm the menu, service details, availability and final price.", "هذا طلب عرض سعر وليس حجزاً مؤكداً. ستؤكد سميسمة القائمة وتفاصيل الخدمة والتوفر والسعر النهائي.")}</p>
        <TermsNote />
        {status === "failed" && <p role="alert" className="catering-error">{t("We couldn’t send your enquiry. Try again or share your draft via WhatsApp.", "تعذّر إرسال استفسارك. حاول مجدداً أو شارك المسودة عبر واتساب.")}</p>}
        {(!inquiryLive || status === "failed") && <div className="catering-share"><p>{t("Your enquiry hasn’t been sent. Open WhatsApp with your draft and send it yourself, or copy it to share later.", "لم يُرسل استفسارك. افتح واتساب مع المسودة وأرسلها بنفسك، أو انسخها لمشاركتها لاحقاً.")}</p><a className="button" href={whatsappLink(draft)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon />{t("Open WhatsApp", "افتح واتساب")}</a><button type="button" className="button secondary" onClick={async () => { try { await navigator.clipboard.writeText(draft); setCopy("done"); } catch { setCopy("failed"); } }}><Copy size={17} aria-hidden="true" />{t("Copy enquiry", "انسخ الاستفسار")}</button>{copy === "done" && <p role="status">{t("Copied.", "تم النسخ.")}</p>}{copy === "failed" && <textarea aria-label={t("Copyable enquiry", "استفسار قابل للنسخ")} rows={6} readOnly value={draft} />}</div>}
      </>}
      <input ref={honeypot} className="sr-only" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className="catering-wizard-actions">
        {step > 0 ? <button className="button secondary" type="button" disabled={busy} onClick={() => go(step - 1)}><ChevronLeft className="directional" size={18} aria-hidden="true" />{t("Back", "رجوع")}</button> : <Link href="/events" className="button secondary">{t("Cancel", "إلغاء")}</Link>}
        {(step < 3 || inquiryLive) && <button type="submit" className="button" disabled={busy}>{step < 3 ? t("Continue", "متابعة") : busy ? t("Sending…", "جارٍ الإرسال…") : t("Send enquiry", "أرسل الاستفسار")} <Arrow /></button>}
      </div>
    </form>
  </section>;
}
