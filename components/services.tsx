"use client";

import Link from "next/link";
import { ChevronRight, MessageSquare } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { inquiryLive, sendInquiry } from "../lib/inquiry";
import { CateringPage } from "./catering";
import { brand, type Translation } from "../lib/catalogue";
import { Arrow, Photo, StampRow, useLocale } from "./ui";
import { VisitCard } from "./visit";

const brandPages: Record<string, { title: Translation; body: Translation; image: string }> = {
  story: { title: ["A Qatari Coffee Journey", "رحلة قهوة قطرية"], body: ["Rooted in Qatari hospitality, from the traditional dallah to specialty coffee.", "جذورنا في الضيافة القطرية، من الدلّة التقليدية إلى القهوة المختصة."], image: "home/dallah" },
  branches: { title: ["Visit Smaisma", "زر سميسمة"], body: ["Find us at Al Wakra Souq.", "تجدنا في سوق الوكرة."], image: "branches" },
  events: { title: ["Coffee for every occasion.", "قهوة لكل مناسبة."], body: ["Specialty coffee for private and corporate events in Qatar.", "قهوة مختصة للفعاليات الخاصة وفعاليات الشركات في قطر."], image: "events" },
  beans: { title: ["Coffee beans", "حبوب البن"], body: ["Explore specialty coffee origins", "استكشف مناشئ القهوة المختصة"], image: "home/origins" },
  wholesale: { title: ["Specialty Coffee for Your Business.", "قهوة مختصة لأعمالك."], body: ["Discuss a coffee supply for your café, hospitality business or events.", "ناقش احتياجات توريد القهوة لمقهاك أو منشأتك أو فعالياتك."], image: "home/supply" },
};

export function BrandPage({ section }: { section: string }) {
  const { t, localize } = useLocale();
  if (section === "more") return <section className="container inner-page directory-page">
    <div className="page-title"><span className="eyebrow">{t("Al Wakra Souq", "سوق الوكرة")}</span>
      <h1>{t("Discover Smaisma", "اكتشف سميسمة")}</h1>
    </div>
    <div className="more-list">
      <Link href="/finder"><Photo name="home/latte" /><h2>{t("Find my drink", "اختر مشروبي")}</h2><ChevronRight className="directional" /></Link>
      <Link href="/coffee-lab"><Photo name="home/filter" /><h2>{t("Coffee Lab", "مختبر القهوة")}</h2><ChevronRight className="directional" /></Link>
      {Object.entries(brandPages).map(([href, page]) => <Link key={href} href={`/${href}`}><Photo name={page.image} />
        <h2>{href === "story" ? t("Our Story", "قصتنا") : href === "branches" ? t("Our Branches", "فروعنا") :
          href === "events" ? t("Events & Catering", "الفعاليات والضيافة") : href === "beans" ? t("Coffee Beans", "حبوب البن") : t("Wholesale Coffee", "قهوة بالجملة")}</h2><ChevronRight className="directional" /></Link>)}
      <Link href="/feedback"><MessageSquare /><h2>{t("Share Your Feedback", "شاركنا رأيك")}</h2><ChevronRight className="directional" /></Link>
    </div>
  </section>;

  if (section === "events") return <CateringPage />;
  const page = brandPages[section];
  return <section className="container inner-page">
    <div className="brand-spread"><Photo name={page.image} eager /><div><h1>{localize(page.title)}</h1><p>{localize(page.body)}</p></div></div>
    {section === "branches" && <VisitCard />}
    {section === "story" && <div className="story-invitation">
      <Photo name="home/filter" />
      <div><h2>{t("At the coffee bar", "في ركن القهوة")}</h2>
        <p>{t("Explore pour-overs and espresso on our menu, or join us for coffee at Al Wakra Souq.", "استكشف القهوة المقطّرة والإسبريسو في قائمتنا، أو تفضّل بزيارتنا في سوق الوكرة.")}</p>
        <div className="button-row">
          <Link className="button" href="/menu">{t("Explore menu", "استكشف القائمة")} <Arrow /></Link>
          <Link className="text-link" href="/branches">{t("Plan a visit", "خطّط لزيارتك")} <Arrow /></Link>
        </div>
      </div>
    </div>}
  </section>;
}

export function Inquiry({ kind }: { kind: string }) {
  const { t, language } = useLocale();
  const [values, setValues] = useState<Record<string, string>>({});
  const [review, setReview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const feedback = kind === "feedback";
  const title = feedback ? t("Share your feedback.", "شاركنا رأيك.") : t("Request a Wholesale Quote.", "اطلب عرض سعر للجملة.");
  const fields = [
    { id: "name", label: t("Your name", "اسمك"), type: "text", required: !feedback },
    ...(feedback ? [] : [{ id: "phone", label: t("Phone", "الهاتف"), type: "tel", required: true }]),
    ...(!feedback ? [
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
    if (!inquiryLive) return setReview(true);
    // Hidden field only bots fill in: pretend it was sent.
    if (new FormData(event.currentTarget).get("website")) return setStatus("sent");
    setStatus("sending");
    const sent = Object.fromEntries(fields.flatMap(({ id }) => values[id]?.trim() ? [[id, values[id].trim()]] : []));
    try {
      await sendInquiry(kind, language, sent);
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
      <span className="eyebrow">{feedback ? t("Feedback", "الملاحظات") : t("Wholesale inquiry", "استفسار عن الجملة")}</span>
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
          <input type={type} required={required} min={type === "number" ? 0 : undefined} value={values[id] ?? ""} onChange={(e) => setValues({ ...values, [id]: e.target.value })} />}
      </label>)}
      <input className="sr-only" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="button" type="submit" disabled={status === "sending"}>
        {inquiryLive ? t("Send", "أرسل") : t("Review draft", "راجع المسودة")} <Arrow />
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

export const rewardsLive = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
const rewardCardKey = "smaisma-reward-card";

// The card link staff send on WhatsApp carries a secret token; keep it on this device and take it out of the address bar.
function useRewardCard() {
  const [card, setCard] = useState<number | "loading" | "none" | "gone" | "error">("loading");
  useEffect(() => {
    if (!rewardsLive) return;
    const fromLink = new URLSearchParams(window.location.search).get("card");
    if (fromLink) {
      localStorage.setItem(rewardCardKey, fromLink);
      window.history.replaceState(null, "", "/rewards");
    }
    const token = fromLink ?? localStorage.getItem(rewardCardKey);
    if (!token) return setCard("none");
    fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/reward_card`, {
      method: "POST",
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, "content-type": "application/json" },
      body: JSON.stringify({ p_token: token }),
    }).then(async (response) => {
      // 400 is a malformed token; null is a token staff replaced.
      const stamps: number | null = response.status === 400 ? null : response.ok ? await response.json() : Promise.reject(response.status);
      if (stamps === null) localStorage.removeItem(rewardCardKey);
      setCard(stamps ?? "gone");
    }).catch(() => setCard("error"));
  }, []);
  return card;
}

export function Rewards() {
  const { t, language } = useLocale();
  const number = new Intl.NumberFormat(language === "ar" ? "ar-QA" : "en").format;
  const stampTarget = number(brand.rewardTarget);
  const card = useRewardCard();
  const stamps = typeof card === "number" ? card : undefined;
  const ready = stamps !== undefined && stamps >= brand.rewardTarget;
  return <section className="container inner-page rewards" aria-labelledby="rewards-title">
    <div className="page-title centered">
      <span className="eyebrow">{rewardsLive ? t("Your stamp card", "بطاقة الأختام") : t("Coming soon", "قريباً")}</span>
      <h1 id="rewards-title">{t("Loyalty Rewards", "مكافآت الولاء")}</h1>
    </div>
    <div className="loyalty-card">
      <img src="/brand/smaisma-logo.svg" width={106} height={43} alt="" />
      <h2>{ready ? t("Your next coffee is free.", "قهوتك القادمة مجانية.") : t("Your sixth coffee is on us.", "قهوتك السادسة علينا.")}</h2>
      <StampRow filled={stamps} />
      {!rewardsLive ? <p>{t(`Once rewards launch, earn one stamp per qualifying coffee. Buy ${stampTarget}, and your sixth coffee is free.`,
        `عند إطلاق البرنامج، ستحصل على ختم مع كل قهوة مؤهلة. اشترِ ${stampTarget} واحصل على القهوة السادسة مجاناً.`)}</p>
      : stamps !== undefined ? <p role="status">{ready
        ? t("Show this card at the counter to claim it.", "اعرض هذه البطاقة عند الكاونتر لتحصل عليها.")
        : t(`${stamps} of ${brand.rewardTarget} stamps. Buy ${stampTarget}, and your sixth coffee is free.`,
          `${number(stamps)} من ${stampTarget} أختام. اشترِ ${stampTarget} واحصل على القهوة السادسة مجاناً.`)}</p>
      : card === "loading" ? <p>{t("Loading your card…", "جارٍ تحميل بطاقتك…")}</p>
      : card === "error" ? <p role="alert">{t("We couldn't load your card. Please try again.", "تعذّر تحميل بطاقتك. حاول مرة أخرى.")}</p>
      : <p>{card === "gone" ? t("This card link no longer works. Ask at the counter and we'll send you a new one.", "رابط هذه البطاقة لم يعد يعمل. اسألنا عند الكاونتر وسنرسل لك رابطاً جديداً.")
        : t(`Earn one stamp per coffee. Ask at the counter and we'll send your card to your WhatsApp. Buy ${stampTarget}, and your sixth coffee is free.`,
          `احصل على ختم مع كل قهوة. اسألنا عند الكاونتر وسنرسل بطاقتك إلى واتساب. اشترِ ${stampTarget} واحصل على القهوة السادسة مجاناً.`)}</p>}
    </div>
    <Link href="/menu" className="text-link">{t("Browse the menu", "تصفّح القائمة")} <Arrow /></Link>
  </section>;
}
