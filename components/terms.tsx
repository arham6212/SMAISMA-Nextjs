"use client";

import type { Translation } from "../lib/catalogue";
import { contact, whatsappLink } from "../lib/contact";
import { useLocale } from "./ui";

// Describes what the site really does. Update it, and the date below, when ordering, rewards or stored data change.
const sections: { title: Translation; points: { label?: Translation; text: Translation }[] }[] = [
  { title: ["Ordering", "الطلب"], points: [
    { text: ["You can order without an account, by scanning your table’s code or for counter pickup.", "يمكنك الطلب دون حساب، بمسح رمز طاولتك أو للاستلام من الكاونتر."] },
    { text: ["Sending an order asks the café to prepare it. If we can’t, for example because an item has sold out, we may cancel it.", "إرسال الطلب يعني أنك تطلب من المقهى تحضيره. وإذا تعذّر ذلك، كنفاد أحد الأصناف مثلاً، فقد نلغيه."] },
    { text: ["To change or cancel an order, speak to our staff as soon as you can.", "لتعديل طلبك أو إلغائه، تحدّث إلى موظفينا في أقرب وقت."] },
    { text: ["Please order only when you are at the café or on your way. We limit repeated orders to prevent misuse.", "يرجى الطلب فقط عندما تكون في المقهى أو في طريقك إليه. نحدّ من الطلبات المتكررة لمنع إساءة الاستخدام."] },
  ] },
  { title: ["Prices and payment", "الأسعار والدفع"], points: [
    { text: ["Prices are in Qatari riyals. Your order uses the café’s current price when you send it.", "الأسعار بالريال القطري، ويُحتسب طلبك بسعر المقهى الحالي عند إرساله."] },
    { text: ["You pay at the counter. This website does not take payments or ask for card details.", "الدفع عند الكاونتر. لا يستقبل هذا الموقع أي مدفوعات ولا يطلب بيانات البطاقات."] },
    { text: ["If something is wrong with your order or bill, please tell our staff before you leave.", "إذا كان هناك خطأ في طلبك أو فاتورتك، يرجى إبلاغ موظفينا قبل المغادرة."] },
  ] },
  { title: ["Allergies and drink information", "الحساسية ومعلومات المشروبات"], points: [
    { text: ["If you have an allergy, speak to our staff before you order, even if you also write it in the order note.", "إذا كانت لديك حساسية، فتحدّث إلى موظفينا قبل الطلب، حتى إن كتبتها في ملاحظة الطلب."] },
    { text: ["Taste scores, drink matches and preparation guides are there to help you choose. Your drink may look or taste different from the pictures and guides.", "درجات المذاق واقتراحات المشروبات وأدلة التحضير تساعدك على الاختيار. وقد يختلف مشروبك في الشكل أو المذاق عن الصور والأدلة."] },
  ] },
  { title: ["Stamp card", "بطاقة الأختام"], points: [
    { text: ["Staff add one stamp for each qualifying coffee. Five stamps earn one free coffee. Ask at the counter which coffees qualify.", "يضيف الموظفون ختماً واحداً عن كل قهوة مؤهلة، وخمسة أختام تمنحك قهوة مجانية. اسأل عند الكاونتر عن أنواع القهوة المؤهلة."] },
    { text: ["Your card is linked to your phone number. Anyone with your card link can open it, so keep it private. We can replace a lost link.", "بطاقتك مرتبطة برقم هاتفك. يمكن لأي شخص لديه رابط بطاقتك أن يفتحها، فاحتفظ به لنفسك. ويمكننا استبدال الرابط المفقود."] },
    { text: ["Staff can correct stamps added by mistake.", "يمكن للموظفين تصحيح الأختام المضافة بالخطأ."] },
  ] },
  { title: ["Coffee beans, wholesale and catering", "حبوب البن والجملة والضيافة"], points: [
    { text: ["Sending a request is an enquiry, not an order or booking. The café confirms availability, price and details with you first.", "طلبك عن البن أو الجملة أو الضيافة هو استفسار وليس طلب شراء أو حجزاً. يؤكد لك المقهى التوفر والسعر والتفاصيل أولاً."] },
  ] },
  { title: ["Your information", "معلوماتك"], points: [
    { label: ["Orders:", "الطلبات:"], text: ["We store your items, table, and any name or note you add.", "نحفظ الأصناف والطاولة وأي اسم أو ملاحظة تضيفها."] },
    { label: ["Stamp card:", "بطاقة الأختام:"], text: ["We store your phone number and stamp history.", "نحفظ رقم هاتفك وسجل أختامك."] },
    { label: ["Enquiries and feedback:", "الاستفسارات والملاحظات:"], text: ["We store what you write in the form so we can review it and reply.", "نحفظ ما تكتبه في النموذج لنراجعه ونرد عليك."] },
    { text: ["To prevent fake orders, we store the internet address of orders sent without a table code. It is deleted when a new order arrives at least two hours later.", "لمنع الطلبات الوهمية، نحفظ عنوان الإنترنت للطلبات المرسلة دون رمز طاولة، ويُحذف عند وصول طلب جديد بعد ساعتين على الأقل."] },
    { text: ["Your device remembers your language, basket, recent orders and stamp card link. Clearing this site’s data in your browser removes them from your device.", "يتذكر جهازك لغتك وسلتك وطلباتك الأخيرة ورابط بطاقة أختامك. ويؤدي مسح بيانات هذا الموقع من المتصفح إلى إزالتها من جهازك."] },
    { text: ["Café staff use this information to run the café. Supabase stores it and Vercel hosts this website, so it may be kept outside Qatar. We do not sell it.", "يستخدم موظفو المقهى هذه المعلومات لتشغيل المقهى. تحفظها Supabase وتستضيف Vercel هذا الموقع، لذا قد تُحفظ خارج قطر. ولا نبيعها."] },
    { text: ["If you use WhatsApp to contact us, WhatsApp’s own terms also apply.", "إذا تواصلت معنا عبر واتساب، فتسري شروط واتساب أيضاً."] },
    { text: ["To see, correct or delete your information, contact us using the details below.", "للاطلاع على معلوماتك أو تصحيحها أو حذفها، تواصل معنا عبر البيانات أدناه."] },
  ] },
  { title: ["Changes and your rights", "التغييرات وحقوقك"], points: [
    { text: ["We may update these terms. The date at the top shows the latest version.", "قد نحدّث هذه الشروط. ويوضح التاريخ في الأعلى آخر إصدار."] },
    { text: ["The laws of Qatar apply. Nothing here removes the rights the law gives you.", "تسري قوانين دولة قطر. ولا ينتقص أي مما ورد هنا من الحقوق التي يمنحك إياها القانون."] },
  ] },
];

export function TermsPage() {
  const { t, localize } = useLocale();
  return <div className="container inner-page">
    <article className="privacy-policy">
      <header className="privacy-header">
        <h1>{t("Terms & Conditions", "الشروط والأحكام")}</h1>
        <p className="privacy-updated">
          {t("Last updated: ", "آخر تحديث: ")}
          <time dateTime="2026-12-27">{t("December 27, 2026", "27 ديسمبر 2026")}</time>
        </p>
        <p className="privacy-lead">{t(
          "These terms cover the SMAISMA website: ordering, stamp cards, enquiries and the information you share with us. By using these services, you agree to them.",
          "تشمل هذه الشروط موقع سميسمة: الطلب وبطاقات الأختام والاستفسارات والمعلومات التي تشاركها معنا. وباستخدامك هذه الخدمات فإنك توافق عليها.",
        )}</p>
      </header>
      {sections.map(({ title, points }) => <section key={title[0]} className="privacy-section">
        <h2>{localize(title)}</h2>
        <ul>{points.map(({ label, text }) => <li key={text[0]}>{label && <><strong>{localize(label)}</strong>{" "}</>}{localize(text)}</li>)}</ul>
      </section>)}
      <section className="privacy-section">
        <h2>{t("Contact us", "تواصل معنا")}</h2>
        <p>{t("SMAISMA Specialty Coffee, Souq Al Wakrah, Qatar.", "سميسمة للقهوة المختصة، سوق الوكرة، قطر.")}</p>
        <div className="button-row">
          <a className="text-link" href={`mailto:${contact.email}`}><bdi dir="ltr">{contact.email}</bdi></a>
          <a className="text-link" href={`tel:${contact.phone}`}><bdi dir="ltr">{contact.phoneLabel}</bdi></a>
          <a className="text-link" href={whatsappLink()} target="_blank" rel="noreferrer">{t("WhatsApp", "واتساب")}</a>
        </div>
      </section>
    </article>
  </div>;
}
