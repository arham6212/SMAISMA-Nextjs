"use client";

import Link from "next/link";
import { useState } from "react";
import { Arrow, useLocale } from "./ui";

export function SupplyEstimate() {
  const { language, t } = useLocale();
  const [cups, setCups] = useState("50");
  const [days, setDays] = useState("26");
  const [dose, setDose] = useState("18");
  const fields = [
    { label: t("Cups per day", "الأكواب يومياً"), value: cups, update: setCups, max: 100000 },
    { label: t("Days per month", "أيام العمل شهرياً"), value: days, update: setDays, max: 31 },
    { label: t("Grams per cup", "الغرامات لكل كوب"), value: dose, update: setDose, max: 200 },
  ];
  const valid = fields.every(({ value, max }, i) => Number(value) >= 1 && Number(value) <= max && (i === 2 || Number.isInteger(Number(value))));
  const kg = Math.ceil(Number(cups) * Number(days) * Number(dose) / 100) / 10;
  return <section className="supply-estimate" aria-labelledby="estimate-title">
    <div>
      <h2 id="estimate-title">{t("How much coffee do you need?", "كم تحتاج من البن؟")}</h2>
      <p>{t("Replace the example numbers with your typical service. The estimate excludes waste.", "عدّل الأرقام التوضيحية حسب استهلاكك المعتاد. التقدير لا يشمل الهدر.")}</p>
      <div className="estimate-fields">
        {fields.map(({ label, value, update, max }, i) => <label key={i}>{label}
          <input type="number" inputMode={i === 2 ? "decimal" : "numeric"} min={1} max={max} step={i === 2 ? "any" : 1}
            value={value} onChange={event => update(event.target.value)} />
        </label>)}
      </div>
    </div>
    <div className="estimate-result" data-theme="dark">
      <span>{t("Monthly estimate", "التقدير الشهري")}</span>
      <output aria-live="polite">{valid ? `${kg.toLocaleString(language)} ${t("kg", "كغ")}` : "—"}</output>
      {valid ? <Link className="button" href={`/wholesale/inquiry?kg=${kg}`}>
        {t("Use in quote request", "استخدم التقدير لطلب عرض سعر")} <Arrow />
      </Link> : <p role="alert">{t("Enter positive quantities and 1 to 31 working days.", "أدخل كميات موجبة وعدد أيام عمل بين ١ و٣١.")}</p>}
    </div>
  </section>;
}
