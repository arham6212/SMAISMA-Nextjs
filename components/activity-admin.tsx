"use client";

import { useEffect, useState } from "react";
import { cancelReasons, type CancelReason } from "../lib/orders";

type Run = (task: () => Promise<void>) => Promise<void>;
type Request = (path: string, init?: RequestInit) => Promise<any>;
interface Props { request: Request; run: Run }

/** Qatar calendar days as YYYY-MM-DD, both included. */
export interface Range { from: string; to: string }

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Qatar" });
const addDays = (day: string, days: number) => {
  const date = new Date(`${day}T00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
const lastDays = (days: number): Range => ({ from: addDays(today(), 1 - days), to: today() });
const presets: [string, () => Range][] = [
  ["Today", () => lastDays(1)],
  ["Last 7 days", () => lastDays(7)],
  ["Last 30 days", () => lastDays(30)],
  ["This month", () => ({ from: `${today().slice(0, 8)}01`, to: today() })],
  ["Last month", () => {
    const to = addDays(`${today().slice(0, 8)}01`, -1);
    return { from: `${to.slice(0, 8)}01`, to };
  }],
];

/** The range as a filter on created_at. Qatar is UTC+3 all year; %2B is an encoded plus. */
export const rangeFilter = (range: Range | null) => range
  ? `&created_at=gte.${range.from}T00:00:00%2B03:00&created_at=lt.${addDays(range.to, 1)}T00:00:00%2B03:00` : "";

export function DateRange({ value, onChange, anyTime }: { value: Range | null; onChange: (range: Range | null) => void; anyTime?: string }) {
  const matches = (range: Range) => value?.from === range.from && value.to === range.to;
  // Clearing a date box gives "": keep the last valid range. A crossed range moves the other end along.
  const pick = (end: keyof Range, day: string) => {
    if (!day) return;
    const next = { ...(value ?? { from: day, to: day }), [end]: day };
    onChange(next.from <= next.to ? next : { from: day, to: day });
  };
  return <div className="admin-range">
    <div className="menu-refine" role="group" aria-label="Date range">
      {anyTime && <button type="button" aria-pressed={!value} onClick={() => onChange(null)}>{anyTime}</button>}
      {presets.map(([label, range]) => <button key={label} type="button" aria-pressed={matches(range())} onClick={() => onChange(range())}>{label}</button>)}
    </div>
    <label>From<input type="date" value={value?.from ?? ""} max={today()} onChange={(event) => pick("from", event.target.value)} /></label>
    <label>To<input type="date" value={value?.to ?? ""} max={today()} onChange={(event) => pick("to", event.target.value)} /></label>
  </div>;
}

type InquiryKind = "events" | "wholesale" | "feedback";
interface Report {
  orders: { placed: number; served: number; cancelled: number; open: number; total: number; average: number };
  inquiries: Record<InquiryKind, { received: number; handled: number }>;
  stamps: number;
  redeemed: number;
  days: { day: string; orders: number; total: number; inquiries: number }[];
  items: { name: string; quantity: number; total: number }[];
  hours: { hour: number; orders: number }[];
}
interface MonthRow { month: string; events: number; wholesale: number; feedback: number; stamps: number; redeemed: number; orders: number; order_total: number }

const money = (amount: number) => Number(amount).toLocaleString("en", { maximumFractionDigits: 2 });
const inquiryLabels: Record<InquiryKind, string> = { events: "Catering inquiries", wholesale: "Wholesale inquiries", feedback: "Feedback" };
const monthColumns = { events: "Catering inquiries", wholesale: "Wholesale inquiries", feedback: "Feedback", stamps: "Stamps given", redeemed: "Free coffees redeemed", orders: "Table orders", order_total: "Table order total (QAR)" } as const;

function Table({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return <div className="admin-table"><table>
    <caption>{caption}</caption>
    <thead><tr>{head.map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
    <tbody>{rows.map(([first, ...rest], index) => <tr key={index}><th scope="row">{first}</th>{rest.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}</tbody>
  </table></div>;
}

export function Reports({ request, run }: Props) {
  const [range, setRange] = useState<Range>(() => lastDays(7));
  const [report, setReport] = useState<Report | null>(null);
  const [months, setMonths] = useState<MonthRow[]>([]);

  useEffect(() => {
    let active = true;
    setReport(null);
    void run(async () => {
      const result = await request("/rest/v1/rpc/activity_report", { method: "POST", body: JSON.stringify({ p_from: range.from, p_to: range.to }) });
      if (active) setReport(result);
    });
    return () => { active = false; };
  }, [request, range]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void run(async () => setMonths(await request("/rest/v1/rpc/monthly_report", { method: "POST", body: "{}" })));
  }, [request]); // eslint-disable-line react-hooks/exhaustive-deps

  const day = (value: string, options: Intl.DateTimeFormatOptions) => new Date(`${value}T00:00`).toLocaleDateString("en-GB", options);
  const hour = (value: number) => `${String(value).padStart(2, "0")}:00`;
  return <section className="admin-group">
    <DateRange value={range} onChange={(next) => next && setRange(next)} />
    {!report ? <p>Loading…</p> : <>
      <dl className="admin-stats">
        <div><dt>Orders served</dt><dd>{report.orders.served}</dd><p>of {report.orders.placed} placed · {report.orders.cancelled} cancelled · {report.orders.open} open</p></div>
        <div><dt>Order total</dt><dd>QAR {money(report.orders.total)}</dd><p>Average QAR {money(report.orders.average)} · without cancelled orders</p></div>
        {(Object.keys(inquiryLabels) as InquiryKind[]).map((kind) => <div key={kind}><dt>{inquiryLabels[kind]}</dt>
          <dd>{report.inquiries[kind].received}</dd><p>{report.inquiries[kind].handled} handled · {report.inquiries[kind].received - report.inquiries[kind].handled} waiting</p></div>)}
        <div><dt>Stamps given</dt><dd>{report.stamps}</dd><p>Free coffees redeemed: {report.redeemed}</p></div>
      </dl>
      {report.days.length > 0 && <Table caption="Day by day" head={["Day", "Table orders", "Total (QAR)", "Inquiries & feedback"]}
        rows={report.days.map((row) => [day(row.day, { weekday: "short", day: "numeric", month: "short", year: "numeric" }), row.orders, money(row.total), row.inquiries])} />}
      {report.items.length > 0 && <div className="admin-report-pair">
        <Table caption="Most ordered" head={["Item", "Sold", "Total (QAR)"]} rows={report.items.map((item) => [item.name, item.quantity, money(item.total)])} />
        <Table caption="Orders by hour" head={["Hour", "Orders"]} rows={report.hours.map((row) => [`${hour(row.hour)}–${hour((row.hour + 1) % 24)}`, row.orders])} />
      </div>}
      <p>Counts table orders, messages sent through the website and stamps, by Qatar date. Counter sales and WhatsApp inquiries are not included.</p>
    </>}
    {months.length > 0 && <Table caption="All months" head={["Month", ...Object.values(monthColumns)]}
      rows={months.map((row) => [day(row.month, { month: "long", year: "numeric" }), ...(Object.keys(monthColumns) as (keyof typeof monthColumns)[]).map((name) => name === "order_total" ? money(row[name]) : row[name])])} />}
  </section>;
}

interface LogRow { id: number; created_at: string; staff_email: string | null; area: string; action: "insert" | "update" | "delete" | "publish"; subject: string; changes: Record<string, { from?: string; to?: string }> }

const areas: Record<string, string> = {
  orders: "Orders", cafe_tables: "Tables", menu_overrides: "Menu edits", menu_products: "Products", commerce_catalogue: "Coffee, catering & wholesale",
  site_settings: "Hours & banner", reward_events: "Stamps", reward_cards: "Stamp card links", messages: "Inbox", website: "Publishing",
};
const fieldLabels: Record<string, string> = {
  name_en: "name", name_ar: "Arabic name", description_en: "description", description_ar: "Arabic description", available: "in stock", listed: "show on menu",
  featured: "homepage position", photo_url: "photo", data: "details", hours_en: "hours", hours_ar: "Arabic hours", banner_en: "banner", banner_ar: "Arabic banner",
};
const plain = (value?: string) => value === undefined ? "default" : value === "true" ? "yes" : value === "false" ? "no" : value;

function describe({ area, action, changes }: LogRow) {
  if (action === "publish") return "Published the website";
  if (area === "reward_events") {
    const change = Number(changes.change?.to);
    return change > 0 ? "Stamp added" : change === -1 ? "Stamp removed" : "Free coffee redeemed";
  }
  if (area === "messages") return changes.handled?.to === "true" ? "Marked handled" : "Marked as new";
  if (area === "menu_overrides" && action === "delete") return "Edits removed";
  if (area !== "menu_overrides" && action !== "update") return action === "insert" ? "Added" : "Deleted";
  if (changes.token) return area === "reward_cards" ? "New card link made" : "New QR code made";
  return Object.entries(changes).map(([name, { from, to }]) => {
    if (name === "cancel_reason") return `reason: ${to ? cancelReasons[to as CancelReason] : "cleared"}`;
    const label = fieldLabels[name] ?? name;
    return name === "photo_url" || (from === undefined && to === undefined) ? `${label} changed` : `${label}: ${plain(from)} → ${plain(to)}`;
  }).join(", ") || "Saved without changes";
}

export function ActivityLog({ request, run }: Props) {
  const [range, setRange] = useState<Range>(() => lastDays(7));
  const [area, setArea] = useState("");
  const [limit, setLimit] = useState(100);
  const [rows, setRows] = useState<LogRow[] | null>(null);

  useEffect(() => {
    let active = true;
    void run(async () => {
      const result = await request(`/rest/v1/activity_log?select=*&order=id.desc&limit=${limit}${area && `&area=eq.${area}`}${rangeFilter(range)}`);
      if (active) setRows(result);
    });
    return () => { active = false; };
  }, [request, range, area, limit]); // eslint-disable-line react-hooks/exhaustive-deps

  return <section className="admin-group">
    <DateRange value={range} onChange={(next) => { if (next) { setRange(next); setLimit(100); } }} />
    <div className="admin-row"><label>Show<select value={area} onChange={(event) => { setArea(event.target.value); setLimit(100); }}>
      <option value="">Everything</option>{Object.entries(areas).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
    </select></label></div>
    {!rows ? <p>Loading…</p> : !rows.length ? <p>No staff changes in this range.</p> : <Table caption="Staff changes" head={["When", "Who", "Area", "What", "Change"]}
      rows={rows.map((row) => [new Date(row.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Qatar" }),
        row.staff_email ?? "Outside the admin", areas[row.area] ?? row.area, row.subject[0].toUpperCase() + row.subject.slice(1), describe(row)])} />}
    {rows?.length === limit && <button className="button secondary" type="button" onClick={() => setLimit(limit + 100)}>Show more</button>}
    <p>Records changes made here and in the staff app from the day this was switched on. Entries can’t be edited or deleted here.</p>
  </section>;
}
