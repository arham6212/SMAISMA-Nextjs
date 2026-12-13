"use client";

import Link from "next/link";
import { ChevronRight, MessageSquare } from "lucide-react";
import { type FormEvent, useState } from "react";
import { brand, type Translation } from "../lib/catalogue";
import { Arrow, Photo, StampRow, useLocale } from "./ui";
import { VisitCard } from "./visit";

const brandPages: Record<string, { title: Translation; body: Translation; image: string }> = {
  story: { title: ["A Qatari Coffee Journey", "رحلة قهوة قطرية"], body: ["Rooted in Qatari hospitality, from the traditional dallah to specialty coffee.", "جذورنا في الضيافة القطرية، من الدلّة التقليدية إلى القهوة المختصة."], image: "story" },
  branches: { title: ["Visit Smaisma", "زر سميسمة"], body: ["Find us at Al Wakra Souq.", "تجدنا في سوق الوكرة."], image: "branches" },
  events: { title: ["Coffee for every occasion.", "قهوة لكل مناسبة."], body: ["Specialty coffee for private and corporate events in Qatar.", "قهوة مختصة للفعاليات الخاصة وفعاليات الشركات في قطر."], image: "events" },
  wholesale: { title: ["Specialty Coffee for Your Business.", "قهوة مختصة لأعمالك."], body: ["Discuss a coffee supply for your café, hospitality business or events.", "ناقش احتياجات توريد القهوة لمقهاك أو منشأتك أو فعالياتك."], image: "wholesale" },
};

export function BrandPage({ section }: { section: string }) {
  const { t, localize } = useLocale();
  if (section === "more") return <section className="container inner-page">
    <div className="business-hero" data-theme="dark"><Photo name="story" eager /><div><h1>{t("Discover Smaisma", "اكتشف سميسمة")}</h1>
      <p>{t("Our story, locations and more ways to connect.", "قصتنا وفروعنا وطرق التواصل معنا.")}</p></div></div>
    <div className="more-list">
      {Object.entries(brandPages).map(([href, page]) => <Link key={href} href={`/${href}`}><Photo name={page.image} />
        <h2>{href === "story" ? t("Our Story", "قصتنا") : href === "branches" ? t("Our Branches", "فروعنا") :
          href === "events" ? t("Events & Catering", "الفعاليات والضيافة") : t("Wholesale Coffee", "قهوة بالجملة")}</h2><ChevronRight className="directional" /></Link>)}
      <Link href="/feedback"><MessageSquare /><h2>{t("Share Your Feedback", "شاركنا رأيك")}</h2><ChevronRight className="directional" /></Link>
    </div>
  </section>;

  const page = brandPages[section];
  return <section className="container inner-page">
    <div className="business-hero" data-theme="dark"><Photo name={page.image} eager /><div><h1>{localize(page.title)}</h1><p>{localize(page.body)}</p></div></div>
    {section === "branches" && <VisitCard />}
    {section === "events" && <Link className="button" href="/events/inquiry">{t("Plan your event", "خطّط لفعاليتك")} <Arrow /></Link>}
    {section === "wholesale" && <Link className="button" href="/wholesale/inquiry">{t("Request a wholesale quote", "اطلب عرض سعر للجملة")} <Arrow /></Link>}
    {section === "story" && <Link className="button secondary" href="/menu">{t("Explore menu", "استكشف القائمة")} <Arrow /></Link>}
  </section>;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function Inquiry({ kind }: { kind: string }) {
  const { t, language } = useLocale();
  const [values, setValues] = useState<Record<string, string>>({});
  const [review, setReview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const event = kind === "events";
  const feedback = kind === "feedback";
  const title = event ? t("Tell us about your event.", "أخبرنا عن فعاليتك.") :
    feedback ? t("Share your feedback.", "شاركنا رأيك.") : t("Request a Wholesale Quote.", "اطلب عرض سعر للجملة.");
  const fields = [
    { id: "name", label: t("Your name", "اسمك"), type: "text", required: !feedback },
    ...(feedback ? [] : [{ id: "phone", label: t("Phone", "الهاتف"), type: "tel", required: true }]),
    ...(event ? [
      { id: "date", label: t("Event date", "تاريخ الفعالية"), type: "date", required: true },
      { id: "guests", label: t("Number of guests", "عدد الضيوف"), type: "number", required: true },
      { id: "location", label: t("Location", "الموقع"), type: "text", required: true },
    ] : []),
    ...(!event && !feedback ? [
      { id: "business", label: t("Business type", "نوع النشاط"), type: "text", required: true },
      { id: "volume", label: t("Estimated monthly volume (kg)", "الكمية الشهرية المقدّرة (كغ)"), type: "number", required: false },
    ] : []),
    { id: "details", label: feedback ? t("Your feedback", "ملاحظاتك") : t("Additional details", "تفاصيل إضافية"), type: "textarea", required: feedback },
  ];
  const draft = fields.filter(({ id }) => values[id]?.trim()).map(({ id, label }) => `${label}: ${values[id].trim()}`).join("\n");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCopied(false);
    // Without Supabase the form keeps its copy-a-draft behaviour.
    if (!supabaseUrl || !supabaseKey) return setReview(true);
    // Hidden field only bots fill in: pretend it was sent.
    if (new FormData(event.currentTarget).get("website")) return setStatus("sent");
    setStatus("sending");
    const sent = Object.fromEntries(fields.flatMap(({ id }) => values[id]?.trim() ? [[id, values[id].trim()]] : []));
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/messages`, {
        method: "POST",
        headers: { apikey: supabaseKey, "content-type": "application/json", prefer: "return=minimal" },
        body: JSON.stringify({ kind, language, fields: sent }),
      });
      if (!response.ok) throw new Error(String(response.status));
      setStatus("sent");
    } catch {
      setStatus("failed");
      setReview(true);
    }
  }
  if (status === "sent") return <section className="container inner-page inquiry">
    <div className="page-title">
      <span className="eyebrow">{t("Sent", "تم الإرسال")}</span>
      <h1>{feedback ? t("Thank you for your feedback.", "شكراً على ملاحظاتك.") : t("Thank you. We’ll be in touch soon.", "شكراً لك. سنتواصل معك قريباً.")}</h1>
    </div>
    <Link className="button secondary" href="/">{t("Back to home", "العودة إلى الرئيسية")}</Link>
  </section>;
  return <section className="container inner-page inquiry">
    <div className="page-title">
      <span className="eyebrow">{event ? t("Event inquiry", "استفسار عن فعالية") : feedback ? t("Feedback", "الملاحظات") : t("Wholesale inquiry", "استفسار عن الجملة")}</span>
      <h1>{review ? t("Review your draft.", "راجع مسودتك.") : title}</h1>
    </div>
    {review ? <div className="draft">
      {status === "failed" && <p role="alert">{t("We couldn’t send your message.", "تعذّر إرسال رسالتك.")}</p>}
      <p>{t("You can copy this draft to share it yourself. It hasn’t been sent.", "يمكنك نسخ المسودة ومشاركتها بنفسك. لم تُرسل.")}</p>
      <textarea readOnly value={draft} aria-label={t("Draft text", "نص المسودة")} rows={7} />
      <div className="button-row">
        <button type="button" className="button secondary" onClick={() => { setReview(false); setStatus("idle"); }}>{t("Edit", "تعديل")}</button>
        <button type="button" className="button" onClick={async () => {
          try { await navigator.clipboard.writeText(draft); setCopied(true); }
          catch { document.querySelector<HTMLTextAreaElement>(".draft textarea")?.select(); }
        }}>{t("Copy draft", "انسخ المسودة")}</button>
      </div>
      {copied && <p role="status">{t("Draft copied.", "تم نسخ المسودة.")}</p>}
    </div> : <form onSubmit={submit}>
      {fields.map(({ id, label, type, required }) => <label key={id}>{label}
        {type === "textarea" ? <textarea required={required} rows={4} value={values[id] ?? ""} onChange={(e) => setValues({ ...values, [id]: e.target.value })} /> :
          <input type={type} required={required} min={type === "number" ? (id === "guests" ? 1 : 0) : undefined} value={values[id] ?? ""} onChange={(e) => setValues({ ...values, [id]: e.target.value })} />}
      </label>)}
      <input className="sr-only" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="button" type="submit" disabled={status === "sending"}>
        {supabaseUrl && supabaseKey ? t("Send", "أرسل") : t("Review draft", "راجع المسودة")} <Arrow />
      </button>
    </form>}
  </section>;
}

export function NotFound() {
  const { t } = useLocale();
  return <section className="container inner-page">
    <div className="page-title">
      <span className="eyebrow">404</span>
      <h1>{t("We couldn’t find that page.", "لم نجد هذه الصفحة.")}</h1>
      <p>{t("The link may be old or mistyped.", "ربما يكون الرابط قديماً أو غير صحيح.")}</p>
    </div>
    <div className="button-row">
      <Link className="button" href="/menu">{t("Explore menu", "استكشف القائمة")} <Arrow /></Link>
      <Link className="button secondary" href="/">{t("Back to home", "العودة إلى الرئيسية")}</Link>
    </div>
  </section>;
}

export function Rewards() {
  const { t, language } = useLocale();
  const stampTarget = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format(brand.rewardTarget);
  return <section className="container inner-page rewards" aria-labelledby="rewards-title">
    <div className="page-title centered">
      <span className="eyebrow">{t("Coming soon", "قريباً")}</span>
      <h1 id="rewards-title">{t("Loyalty Rewards", "مكافآت الولاء")}</h1>
    </div>
    <div className="loyalty-card">
      <h2>{t("Your sixth coffee is on us.", "قهوتك السادسة علينا.")}</h2>
      <StampRow />
      <p>{t(`Once rewards launch, earn one stamp per qualifying coffee. Buy ${stampTarget}, and your sixth coffee is free.`,
        `عند إطلاق البرنامج، ستحصل على ختم مع كل قهوة مؤهلة. اشترِ ${stampTarget} واحصل على القهوة السادسة مجاناً.`)}</p>
    </div>
  </section>;
}
