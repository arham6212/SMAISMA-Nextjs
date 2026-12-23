"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import { contact } from "../lib/contact";
import { DateRange, rangeFilter, type Range } from "./activity-admin";
import { optionLabel, type OrderLine, type OrderStatus } from "../lib/orders";

type Run = (task: () => Promise<void>) => Promise<void>;
type Request = (path: string, init?: RequestInit) => Promise<any>;
interface Props { request: Request; run: Run; done: (message: string) => void; busy: boolean }
interface Order { id: string; number: number; table_name: string; items: OrderLine[]; total: number; note: string | null; language: string; status: OrderStatus; created_at: string }
interface CafeTable { id: number; name: string; token: string }

const money = (amount: number) => `QAR ${Number(amount).toLocaleString("en")}`;

// Two short notes. Browsers allow sound here because staff have already clicked in the admin.
function chime() {
  try {
    const audio = new AudioContext();
    [660, 880].forEach((frequency, index) => {
      const note = audio.createOscillator(), volume = audio.createGain(), start = audio.currentTime + index * .2;
      note.frequency.value = frequency;
      volume.gain.value = .2;
      note.connect(volume).connect(audio.destination);
      note.start(start);
      note.stop(start + .18);
    });
    setTimeout(() => void audio.close(), 1000);
  } catch { /* Sound is a bonus; the order still shows. */ }
}

/** Open orders, refreshed every 10 seconds, with a sound for each new one. */
export function useOpenOrders(request: Request, run: Run, enabled: boolean) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [offline, setOffline] = useState(false);
  const seen = useRef<Set<string> | null>(null);

  const load = async (isCurrent = () => true) => {
    // Oldest first, so the longest wait is on top.
    const rows: Order[] = await request("/rest/v1/orders?select=*&status=in.(new,preparing)&order=number.asc");
    if (!isCurrent()) return;
    if (seen.current && rows.some(({ id, status }) => status === "new" && !seen.current!.has(id))) chime();
    seen.current = new Set(rows.map(({ id }) => id));
    setOrders(rows);
    setOffline(false);
  };

  useEffect(() => {
    if (!enabled) { seen.current = null; setOrders(null); return; }
    let active = true;
    const poll = () => load(() => active).catch((error) => {
      if (!active) return;
      if (error instanceof Error && error.message === "expired") void run(async () => { throw error; });
      else setOffline(true);
    });
    void poll();
    const timer = setInterval(poll, 10000);
    return () => { active = false; clearInterval(timer); };
  }, [request, enabled]); // eslint-disable-line react-hooks/exhaustive-deps

  return { orders, offline, load, waiting: orders?.filter(({ status }) => status === "new").length ?? 0 };
}

export function OrdersDesk({ open, request, run, done, busy }: Props & { open: ReturnType<typeof useOpenOrders> }) {
  const [finished, setFinished] = useState<Order[] | null>(null);
  const [view, setView] = useState<"all" | "new" | "preparing" | "past">("all");
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<Range | null>(null);
  const past = view === "past";
  const orders = past ? finished : open.orders;
  const limit = range ? 500 : 50;

  const loadFinished = async (isCurrent = () => true) => {
    const rows: Order[] = await request(`/rest/v1/orders?select=*&status=in.(served,cancelled)&order=number.desc&limit=${limit}${rangeFilter(range)}`);
    if (isCurrent()) setFinished(rows);
  };
  useEffect(() => {
    if (!past) return;
    let active = true;
    void run(() => loadFinished(() => active));
    return () => { active = false; };
  }, [request, past, range]); // eslint-disable-line react-hooks/exhaustive-deps

  const move = (order: Order, status: OrderStatus) => {
    if (status === "cancelled" && !confirm(`Cancel order ${order.number} for ${order.table_name}?`)) return;
    void run(async () => {
      // Only when the status is still what this screen shows, so two devices can't overwrite each other.
      const saved = await request(`/rest/v1/orders?id=eq.${order.id}&status=eq.${order.status}`, { method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify({ status }) });
      done(saved.length ? `Order ${order.number}: ${status}.` : `Order ${order.number} was already changed on another device.`);
      await Promise.all([open.load(), past && loadFinished()]);
    });
  };

  const search = query.trim().toLowerCase();
  const visible = orders?.filter(order =>
    (past || view === "all" || order.status === view) &&
    (!search || order.table_name.toLowerCase().includes(search) || String(order.number).includes(search))
  );
  return <section className="admin-group">
    <div className="order-tools">
      <div className="menu-refine" role="group" aria-label="Order queue">
        {(["all", "new", "preparing", "past"] as const).map((key, index) =>
          <button key={key} type="button" disabled={busy} aria-pressed={view === key}
            onClick={() => { setView(key); setQuery(""); }}>
            {["Open", "New", "Preparing", "History"][index]}
            {open.orders && key !== "past" && ` (${key === "all" ? open.orders.length : open.orders.filter(order => order.status === key).length})`}
          </button>)}
      </div>
      <input type="search" placeholder="Table or order number" aria-label="Find table or order number"
        value={query} onChange={event => setQuery(event.target.value)} />
    </div>
    {past && <DateRange value={range} onChange={setRange} anyTime="Most recent" />}
    {past && orders?.length === limit && <p>Showing the {limit} most recent served or cancelled orders{range ? " in this range" : ". Pick dates to see older ones"}.</p>}
    {open.offline && <p role="alert" className="admin-edited">Can’t reach the server, so new orders may be missing. Trying again every 10 seconds.</p>}
    {!orders ? (past || !open.offline) && <p>Loading…</p> : !orders.length ? <p>{past ? range ? "No finished orders in this range." : "No finished orders yet." : "No open orders. New ones appear here with a sound while the admin is open."}</p> :
      !visible?.length ? <p role="status">No matching orders in this view.</p> :
      visible.map((order) => <article key={order.id} className="admin-item admin-order" data-status={order.status}>
        <header className="admin-row">
          <strong>{order.table_name}</strong>
          <span>Order {order.number}</span>
          <time dateTime={order.created_at}>{new Date(order.created_at).toLocaleString("en-GB", past ? { dateStyle: "medium", timeStyle: "short" } : { timeStyle: "short" })}</time>
          <span className="admin-edited">{order.status[0].toUpperCase() + order.status.slice(1)}</span>
          {order.language === "ar" && <span className="admin-edited">Arabic</span>}
        </header>
        <ul>{order.items.map((item, index) => <li key={index}><strong>{item.quantity} × {item.name}</strong>
          {Object.keys(item.options).length > 0 && ` (${Object.values(item.options).map((value) => optionLabel(value)[0]).join(", ")})`}</li>)}</ul>
        {order.note && <p dir="auto"><strong>Note:</strong> {order.note}</p>}
        <div className="admin-row"><strong>{money(order.total)}</strong>
          <span className="admin-buttons">
            {(order.status === "new" || order.status === "preparing") && <button className="button secondary" type="button" disabled={busy} onClick={() => move(order, "cancelled")}>Cancel</button>}
            {order.status === "new" && <button className="button" type="button" disabled={busy} onClick={() => move(order, "preparing")}>Start preparing</button>}
            {order.status === "preparing" && <button className="button" type="button" disabled={busy} onClick={() => move(order, "served")}>Mark served</button>}
            {(order.status === "served" || order.status === "cancelled") && <button className="button secondary" type="button" disabled={busy} onClick={() => move(order, "preparing")}>Reopen</button>}
          </span></div>
      </article>)}
  </section>;
}

export function TablesDesk({ request, run, done, busy }: Props) {
  const [tables, setTables] = useState<CafeTable[] | null>(null);

  useEffect(() => {
    void run(async () => setTables(await request("/rest/v1/cafe_tables?select=id,name,token&order=id.asc")));
  }, [request]); // eslint-disable-line react-hooks/exhaustive-deps

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("name")).trim();
    if (!name) return;
    if (tables?.some((table) => table.name === name)) return done(`${name} already exists.`);
    void run(async () => {
      const [table]: CafeTable[] = await request("/rest/v1/cafe_tables", { method: "POST", headers: { prefer: "return=representation" }, body: JSON.stringify({ name }) });
      setTables((current) => [...(current ?? []), table]);
      form.reset();
      done(`Added ${table.name}.`);
    });
  };
  const replace = (table: CafeTable) => {
    if (!confirm(`The printed code for ${table.name} will stop working, and you'll need to print a new one. Continue?`)) return;
    void run(async () => {
      const [saved]: CafeTable[] = await request(`/rest/v1/cafe_tables?id=eq.${table.id}`, { method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify({ token: crypto.randomUUID() }) });
      setTables((current) => current?.map((item) => item.id === table.id ? saved : item) ?? null);
      done(`New code made for ${table.name}. Print it and replace the old one.`);
    });
  };
  const remove = (table: CafeTable) => {
    if (!confirm(`Delete ${table.name}? Its printed code will stop working. Past orders are kept.`)) return;
    void run(async () => {
      await request(`/rest/v1/cafe_tables?id=eq.${table.id}`, { method: "DELETE" });
      setTables((current) => current?.filter(({ id }) => id !== table.id) ?? null);
      done(`Deleted ${table.name}.`);
    });
  };

  return <section className="admin-group">
    <form className="admin-row" onSubmit={add}>
      <label>Table name<input name="name" maxLength={40} placeholder="Table 1" autoComplete="off" required /></label>
      <span className="admin-buttons"><button className="button" disabled={busy || !tables}>Add table</button></span>
    </form>
    {!tables ? <p>Loading…</p> : !tables.length ? <p>Add your tables to get a QR code for each one.</p> : <>
      <div className="admin-row"><p>Print the codes and place one on each table. Customers scan it to order.</p>
        <span className="admin-buttons"><button className="button secondary" type="button" onClick={() => window.print()}>Print all codes</button></span></div>
      <div className="table-codes">
        {tables.map((table) => <article key={table.id} className="table-code">
          <img src="/brand/smaisma-logo.svg" alt="" width={110} height={45} />
          <strong>{table.name}</strong>
          <QRCodeSVG value={`${contact.site}/table?t=${table.token}`} size={180} marginSize={4} title={`Order code for ${table.name}`} />
          <p>Scan to order<br /><span lang="ar" dir="rtl">امسح الرمز للطلب</span></p>
          <span className="admin-buttons">
            <button className="button secondary" type="button" disabled={busy} onClick={() => replace(table)} aria-label={`New code for ${table.name}`}>New code</button>
            <button className="button secondary" type="button" disabled={busy} onClick={() => remove(table)} aria-label={`Delete ${table.name}`}>Delete</button>
          </span>
        </article>)}
      </div>
    </>}
  </section>;
}
