"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Copy } from "lucide-react";
import { Suspense, useRef, useState, type FormEvent } from "react";
import { findCoffeeOrigin, coffeeOrigins } from "../lib/coffee-beans";
import { inquiryLive, sendInquiry } from "../lib/inquiry";
import { whatsappLink } from "../lib/contact";
import { Arrow, TermsNote, useLocale, WhatsAppIcon } from "./ui";

export function WholesaleInquiry() {
  const { t } = useLocale();
  return <Suspense fallback={<section className="container inner-page wholesale-enquiry"><h1>{t("Request a supply quote", "اطلب عرض سعر للتوريد")}</h1></section>}><WholesaleSelection /></Suspense>;
}

function WholesaleSelection() {
  const search = useSearchParams();
  const origin = findCoffeeOrigin(search.get("origin") ?? "")?.id ?? "any";
  const trial = search.get("trial") === "1";
  const kg = Number(search.get("kg"));
  const volume = !trial && kg >= 0.1 && kg <= 1000000 ? String(kg) : "";
  return <WholesaleForm key={`${origin}/${volume}/${trial}`} initial={{ origin, volume, frequency: trial ? "sample" : "recurring" }} />;
}

type Choice = { id: string; label: string };
type Field = { id: string; label: string; required?: boolean; type?: string; options?: Choice[]; placeholder?: string; autocomplete?: string; max?: number };

function WholesaleForm({ initial }: { initial: Record<string, string> }) {
  const { t, localize, language } = useLocale();
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [review, setReview] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [copied, setCopied] = useState<"idle" | "yes" | "failed">("idle");
  const sending = useRef(false);
  const website = useRef<HTMLInputElement>(null);
  const setValue = (id: string, value: string) => setValues(prev => ({ ...prev, [id]: value }));
  const choices = (items: [string, string, string][]): Choice[] => items.map(([id, en, ar]) => ({ id, label: t(en, ar) }));
  const groups: { title: string; fields: Field[] }[] = [
    { title: t("Your business", "نشاطك التجاري"), fields: [
      { id: "business", label: t("Business type", "نوع النشاط"), required: true, options: choices([["cafe", "Café / coffee shop", "مقهى"], ["hotel", "Hotel / restaurant", "فندق / مطعم"], ["retail", "Retailer / distributor", "متجر / موزع"], ["office", "Office / hospitality", "مكتب / ضيافة"], ["roaster", "Roaster", "محمصة"], ["other", "Other", "أخرى"]]) },
      { id: "company", label: t("Business name", "اسم النشاط"), required: true, autocomplete: "organization" },
      { id: "location", label: t("Delivery location / area", "موقع / منطقة التوصيل"), required: true, placeholder: t("e.g. Doha", "مثلاً الدوحة") },
    ] },
    { title: t("Coffee requirements", "متطلبات البن"), fields: [
      { id: "format", label: t("Coffee format", "نوع البن"), required: true, options: choices([["roasted", "Roasted beans", "حبوب محمّصة"], ["green", "Green coffee enquiry", "استفسار عن البن الأخضر"], ["retail", "Packaged retail beans", "عبوات بن للتجزئة"], ["discuss", "Help me choose", "ساعدني بالاختيار"]]) },
      { id: "origin", label: t("Preferred origins", "المناشئ المفضلة"), required: true, options: [{ id: "any", label: t("Open to recommendations", "أرحب بالتوصيات") }, ...coffeeOrigins.map(origin => ({ id: origin.id, label: localize(origin.name) }))] },
      { id: "frequency", label: t("Supply schedule", "جدول التوريد"), required: true, options: choices([["recurring", "Recurring supply", "توريد دوري"], ["once", "One-time order", "طلب لمرة واحدة"], ["sample", "Sample / trial enquiry", "استفسار عن عينة / تجربة"]]) },
      { id: "volume", label: values.frequency === "recurring" ? t("Estimated kg per month", "الكيلوغرامات المقدّرة شهرياً") : t("Estimated order quantity (kg)", "كمية الطلب المقدّرة (كغ)"), type: "number", placeholder: t("If known", "إن كانت معروفة") },
      { id: "roast", label: t("Preferred roast", "التحميص المفضل"), options: choices([["light", "Light", "خفيف"], ["medium", "Medium", "متوسط"], ["dark", "Dark", "داكن"], ["discuss", "Discuss with SMAISMA", "مناقشة مع سميسمة"]]) },
      { id: "brew", label: t("Intended brewing style", "طريقة التحضير المقصودة"), options: choices([["espresso", "Espresso / milk drinks", "إسبريسو / مشروبات بالحليب"], ["filter", "Filter coffee", "قهوة مقطّرة"], ["both", "Espresso & filter", "إسبريسو وتقطير"], ["resale", "Resale / roasting", "إعادة بيع / تحميص"]]) },
    ] },
    { title: t("Contact details", "بيانات التواصل"), fields: [
      { id: "name", label: t("Contact name", "اسم جهة الاتصال"), required: true, autocomplete: "name" },
      { id: "phone", label: t("Phone / WhatsApp", "الهاتف / واتساب"), type: "tel", required: true, autocomplete: "tel", max: 30, placeholder: "+974" },
      { id: "email", label: t("Business email", "البريد الإلكتروني للعمل"), type: "email", autocomplete: "email" },
      { id: "details", label: t("Additional requirements", "متطلبات إضافية"), type: "textarea", max: 1500, placeholder: t("Equipment, roast profile, packaging, sample or delivery needs…", "المعدات، مستوى التحميص، العبوات، احتياجات العينات أو التوصيل…") },
    ] },
  ];
  const selectedOrigins = values.origin.split(",");
  function toggleOrigin(id: string) {
    if (id === "any") return setValue("origin", "any");
    const selected = selectedOrigins.filter(value => value !== "any");
    const next = selected.includes(id) ? selected.filter(value => value !== id) : [...selected, id];
    setValue("origin", next.length ? next.join(",") : "any");
  }
  const display = (field: Field) => field.id === "origin" ? field.options?.filter(option => selectedOrigins.includes(option.id)).map(option => option.label).join(t(", ", "، ")) ?? "" : field.options?.find(option => option.id === values[field.id])?.label ?? values[field.id]?.trim() ?? "";
  const entries = groups.flatMap(group => group.fields).flatMap(field => display(field) ? [{ id: field.id, label: field.label, value: display(field) }] : []);
  const draft = [t("SMAISMA wholesale coffee enquiry", "استفسار عن توريد البن من سميسمة"), ...entries.map(entry => `${entry.label}: ${entry.value}`)].join("\n");
  const busy = status === "sending";
  function edit() { setReview(false); setStatus("idle"); setCopied("idle"); window.scrollTo({ top: 0, behavior: "instant" }); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!review) { setReview(true); window.scrollTo({ top: 0, behavior: "instant" }); return; }
    if (!inquiryLive || sending.current) return;
    if (website.current?.value) { setStatus("sent"); return; }
    sending.current = true;
    setStatus("sending");
    try { await sendInquiry("wholesale", language, Object.fromEntries(entries.map(entry => [entry.id, entry.value]))); setStatus("sent"); window.scrollTo({ top: 0, behavior: "instant" }); }
    catch { setStatus("failed"); } finally { sending.current = false; }
  }
  if (status === "sent") return <section className="container inner-page wholesale-enquiry"><div className="bean-section-head"><h1>{t("Enquiry sent.", "تم إرسال الاستفسار.")}</h1><p>{t("SMAISMA will review your supply requirements. This is not a confirmed order.", "ستراجع سميسمة متطلبات التوريد. هذا ليس طلباً مؤكداً.")}</p></div><Link href="/wholesale" className="button">{t("Back to wholesale", "العودة إلى الجملة")} <Arrow /></Link></section>;
  return <section className="container inner-page wholesale-enquiry" aria-labelledby="wholesale-enquiry-title"><div className="bean-section-head"><h1 id="wholesale-enquiry-title">{review ? t("Review your supply enquiry.", "راجع استفسار التوريد.") : t("Request a supply quote.", "اطلب عرض سعر للتوريد.")}</h1><p>{review ? t("Check your requirements before sharing them with SMAISMA.", "تحقق من متطلباتك قبل مشاركتها مع سميسمة.") : t("Share your business requirements. The team can confirm suitable lots, availability and commercial terms.", "شارك متطلبات نشاطك. يمكن للفريق تأكيد المحاصيل المناسبة والتوفر والشروط التجارية.")}</p></div>
    <form className="wholesale-enquiry-form" onSubmit={submit}>
      {groups.map(group => <section className="wholesale-fields" key={group.title}><div className="wholesale-field-head"><h2>{group.title}</h2>{review && <button type="button" className="text-link" onClick={edit} disabled={busy}>{t("Edit", "تعديل")}</button>}</div>{review ? <dl>{group.fields.filter(field => display(field)).map(field => <div key={field.id}><dt>{field.label}</dt><dd dir="auto">{display(field)}</dd></div>)}</dl> : <div className="wholesale-field-grid">{group.fields.map(field => field.id === "origin" ? <fieldset key={field.id} className="wholesale-origin-picker wide"><legend>{field.label}</legend><div className="wholesale-origin-options">{field.options?.map(option => <label key={option.id}><input type="checkbox" checked={selectedOrigins.includes(option.id)} onChange={() => toggleOrigin(option.id)} /><span>{option.label}</span></label>)}</div><p className="bean-note">{t("Select one or more origins, or request a recommendation.", "اختر منشأ واحداً أو أكثر، أو اطلب توصية.")}</p></fieldset> : <label key={field.id} className={field.type === "textarea" ? "wide" : undefined}><span>{field.label}{!field.required && <small> {t("(optional)", "(اختياري)")}</small>}</span>{field.options ? <select required={field.required} value={values[field.id] ?? ""} onChange={e => setValue(field.id, e.target.value)}><option value="" disabled>{t("Choose an option", "اختر خياراً")}</option>{field.options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select> : field.type === "textarea" ? <textarea rows={4} maxLength={field.max} placeholder={field.placeholder} value={values[field.id] ?? ""} onChange={e => setValue(field.id, e.target.value)} /> : <input type={field.type ?? "text"} autoComplete={field.autocomplete} required={field.required} min={field.type === "number" ? 0.1 : undefined} max={field.type === "number" ? 1000000 : undefined} step={field.type === "number" ? "any" : undefined} maxLength={field.type === "number" ? undefined : field.max ?? 160} placeholder={field.placeholder} value={values[field.id] ?? ""} dir={field.type === "tel" || field.type === "email" ? "ltr" : undefined} onChange={e => setValue(field.id, e.target.value)} />}</label>)}</div>}</section>)}
      <input ref={website} name="website" className="sr-only" tabIndex={-1} aria-hidden="true" autoComplete="off" />
      {review && <p className="bean-note">{t("No order or price is confirmed by submitting this enquiry. The café will confirm availability, samples, delivery and terms.", "لا يتم تأكيد طلب أو سعر بإرسال هذا الاستفسار. سيؤكد المقهى التوفر والعينات والتوصيل والشروط.")}</p>}
      {review && <TermsNote />}
      {status === "failed" && <p className="catering-error" role="alert">{t("Unable to send. Try again or share the draft via WhatsApp.", "تعذر الإرسال. حاول مرة أخرى أو شارك المسودة عبر واتساب.")}</p>}
      {review && <div className="wholesale-share"><p>{t("Continue to WhatsApp with your complete enquiry, then tap Send. You can also copy the draft.", "تابع إلى واتساب مع استفسارك الكامل ثم اضغط إرسال. يمكنك أيضاً نسخ المسودة.")}</p><a className="button" href={whatsappLink(draft)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon />{t("Continue to WhatsApp", "تابع إلى واتساب")}</a><button type="button" className="button secondary" onClick={async () => { try { await navigator.clipboard.writeText(draft); setCopied("yes"); } catch { setCopied("failed"); } }}><Copy size={17} aria-hidden="true" />{t("Copy enquiry", "انسخ الاستفسار")}</button>{copied === "yes" && <p role="status">{t("Copied.", "تم النسخ.")}</p>}{copied === "failed" && <textarea readOnly rows={6} value={draft} aria-label={t("Copyable enquiry", "استفسار قابل للنسخ")} />}</div>}
      <div className="wholesale-enquiry-actions">{review ? <button type="button" className="button secondary" onClick={edit} disabled={busy}>{t("Edit details", "عدّل التفاصيل")}</button> : <Link href="/wholesale" className="button secondary">{t("Back", "رجوع")}</Link>}{(!review || inquiryLive) && <button type="submit" className={review ? "button secondary" : "button"} disabled={busy}>{review ? busy ? t("Sending…", "جارٍ الإرسال…") : t("Send to enquiry inbox", "أرسل إلى صندوق الاستفسارات") : t("Review enquiry", "راجع الاستفسار")} <Arrow /></button>}</div>
    </form>
  </section>;
}
