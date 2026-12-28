"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CoffeeQR } from "./coffee-qr";
import { contact } from "../lib/contact";
import { DateRange, rangeFilter, type Range } from "./activity-admin";
import { cancelReasons, optionLabel, type CancelReason, type OrderLine, type OrderStatus } from "../lib/orders";

type Run = (task: () => Promise<void>) => Promise<void>;
type Request = (path: string, init?: RequestInit) => Promise<any>;
interface Props { request: Request; run: Run; done: (message: string) => void; busy: boolean }
interface Order { id: string; number: number; table_id: number | null; table_name: string; scanned_table_name: string | null; customer_name: string | null; fulfilment?: "dine-in" | "pickup"; items: OrderLine[]; total: number; note: string | null; language: string; status: OrderStatus; cancel_reason: CancelReason | null; created_at: string }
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
  const [cancelling, setCancelling] = useState<string | null>(null);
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

  const move = (order: Order, status: OrderStatus, cancel_reason?: CancelReason) => {
    setCancelling(null);
    void run(async () => {
      // Only when the status is still what this screen shows, so two devices can't overwrite each other.
      const saved = await request(`/rest/v1/orders?id=eq.${order.id}&status=eq.${order.status}`, { method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify({ status, cancel_reason }) });
      done(saved.length ? `Order ${order.number}: ${status}.` : `Order ${order.number} was already changed on another device.`);
      await Promise.all([open.load(), past && loadFinished()]);
    });
  };

  const search = query.trim().toLowerCase();
  const visible = orders?.filter(order =>
    (past || view === "all" || order.status === view) &&
    (!search || [order.table_name, order.customer_name ?? "", order.scanned_table_name ?? "", String(order.number)]
      .some(value => value.toLowerCase().includes(search)))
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
          {order.customer_name && <span dir="auto">{order.customer_name}</span>}
          <span>Order {order.number}</span>
          <time dateTime={order.created_at}>{new Date(order.created_at).toLocaleString("en-GB", past ? { dateStyle: "medium", timeStyle: "short" } : { timeStyle: "short" })}</time>
          <span className="admin-edited">{order.status[0].toUpperCase() + order.status.slice(1)}{order.cancel_reason && ` · ${cancelReasons[order.cancel_reason]}`}</span>
          {order.scanned_table_name && <span className="admin-edited">Edited from {order.scanned_table_name}</span>}
          {!order.scanned_table_name && order.table_id !== null && <span className="admin-source">QR</span>}
          {order.table_id === null && order.fulfilment === "pickup" && <span className="admin-source">Counter</span>}
          {order.table_id === null && order.fulfilment === "dine-in" && <span className="admin-source">Manual table</span>}
          {order.language === "ar" && <span className="admin-edited">Arabic</span>}
        </header>
        <ul>{order.items.map((item, index) => <li key={index}><strong>{item.quantity} × {item.name}</strong>
          {Object.keys(item.options).length > 0 && ` (${Object.values(item.options).map((value) => optionLabel(value)[0]).join(", ")})`}</li>)}</ul>
        {order.note && <p dir="auto"><strong>Note:</strong> {order.note}</p>}
        <div className="admin-row"><strong>{money(order.total)}</strong>
          <span className="admin-buttons">
            {(order.status === "new" || order.status === "preparing") && <button className="button secondary" type="button" disabled={busy} aria-expanded={cancelling === order.id} onClick={() => setCancelling(cancelling === order.id ? null : order.id)}>{cancelling === order.id ? "Keep order" : "Cancel"}</button>}
            {order.status === "new" && <button className="button" type="button" disabled={busy} onClick={() => move(order, "preparing")}>Start preparing</button>}
            {order.status === "preparing" && <button className="button" type="button" disabled={busy} onClick={() => move(order, "served")}>Mark served</button>}
            {(order.status === "served" || order.status === "cancelled") && <button className="button secondary" type="button" disabled={busy} onClick={() => move(order, "preparing")}>Reopen</button>}
          </span></div>
        {cancelling === order.id && <div className="menu-refine" role="group" aria-label={`Why cancel order ${order.number}?`}>
          <strong>Why cancel order {order.number}?</strong>
          {(Object.keys(cancelReasons) as CancelReason[]).map((reason) =>
            <button key={reason} type="button" disabled={busy} onClick={() => move(order, "cancelled", reason)}>{cancelReasons[reason]}</button>)}
        </div>}
      </article>)}
  </section>;
}

const menuUrl = `${contact.site}/menu?walkin=1`;

function downloadTableQR(button: HTMLButtonElement, table: CafeTable) {
  const code = button.closest("article")?.querySelector("svg.coffee-qr");
  if (!code) return;
  const xml = new XMLSerializer().serializeToString(code);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
  link.download = `SMAISMA-Table-${table.id}.svg`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function TablesDesk({ request, run, done, busy, open }: Props & { open: ReturnType<typeof useOpenOrders> }) {
  const [query, setQuery] = useState("");
  const [batch, setBatch] = useState(false);
  const [tables, setTables] = useState<CafeTable[] | null>(null);

  useEffect(() => {
    void run(async () => setTables(await request("/rest/v1/cafe_tables?select=id,name,token&order=id.asc")));
  }, [request]); // eslint-disable-line react-hooks/exhaustive-deps

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const first = Number(fields.get("first"));
    const last = Number(fields.get("last"));
    if (batch && (last < first || last - first >= 100)) return done("Enter a range of 1 to 100 tables.");
    const names = batch
      ? Array.from({ length: last - first + 1 }, (_, i) => `Table ${first + i}`)
      : [String(fields.get("name")).trim()];
    if (!names[0]) return done("Enter a table name.");
    const existing = new Set(tables?.map(table => table.name.toLowerCase()));
    const rows = names.filter(name => !existing.has(name.toLowerCase())).map(name => ({ name }));
    if (!rows.length) return done("These tables already exist. Their codes are unchanged.");
    void run(async () => {
      const saved: CafeTable[] = await request("/rest/v1/cafe_tables", {
        method: "POST", headers: { prefer: "return=representation" }, body: JSON.stringify(rows),
      });
      setTables(current => [...(current ?? []), ...saved]);
      setQuery("");
      form.reset();
      done(saved.length === 1 ? `Added ${saved[0].name}.` : `Added ${saved.length} tables. Existing codes are unchanged.`);
    });
  };
  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      done("Menu link copied.");
    } catch {
      window.prompt("Copy this menu link", url);
    }
  };
  const printOne = (button: HTMLButtonElement) => {
    const card = button.closest("article");
    if (!card) return;
    card.setAttribute("data-print", "");
    window.addEventListener("afterprint", () => card.removeAttribute("data-print"), { once: true });
    window.print();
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

  const visible = tables?.filter(table => table.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));

  return <section className="admin-group qr-desk">
    <section className="qr-window" aria-labelledby="cafe-code">
      <a href="/print/SMAISMA-Menu.svg" target="_blank" rel="noopener" aria-label="Enlarge café QR code">
        <img src="/print/SMAISMA-Menu.svg" width={300} height={300} alt="Smaisma menu QR code" />
      </a>
      <div>
        <span className="eyebrow">Entrance &amp; counter</span>
        <h3 id="cafe-code">Café QR code</h3>
        <p>One scan opens the full menu, Coffee Finder, drink comparison, beans and rewards. Orders default to counter pickup.</p>
        <div className="button-row">
          <a className="button" href="/print/SMAISMA-Menu.png" download>Save PNG</a>
          <a className="text-link" href="/print/SMAISMA-Menu.svg" download>Save SVG</a>
          <button type="button" className="text-link" onClick={() => void copy(menuUrl)}>Copy link</button>
        </div>
      </div>
    </section>
    <details className="qr-posters">
      <summary>Print an A2 poster</summary>
      <p>Both designs use the café QR code.</p>
      <div>
        <a href="/print/SMAISMA-Storefront-A2.pdf" download>
          <img src="/print/storefront.webp" loading="lazy" width={115} height={163} alt="" />
          Find your coffee · PDF
        </a>
        <a href="/print/SMAISMA-Compare-A2.pdf" download>
          <img src="/print/compare.webp" loading="lazy" width={115} height={163} alt="" />
          Latte or V60? · PDF
        </a>
      </div>
    </details>
    <div className="qr-heading">
      <h3>Table codes {tables && <small>({tables.length})</small>}</h3>
      <button className="text-link" type="button" onClick={() => setBatch(!batch)}>
        {batch ? "Add a single table" : "Add several tables"}
      </button>
    </div>
    <p>Each table opens the same menu with its table name filled in. Place the matching code on each table.</p>
    <form className="admin-row" onSubmit={add} key={String(batch)}>
      {batch ? <>
        <label>First table number<input type="number" name="first" min="1" max="9999" defaultValue="1" required /></label>
        <label>Last table number<input type="number" name="last" min="1" max="9999" placeholder="10" required /></label>
      </> : <label>Table name<input name="name" maxLength={40} placeholder="Table 1 or Terrace" autoComplete="off" required /></label>}
      <button className="button" disabled={busy || !tables}>{batch ? "Add numbered tables" : "Add table"}</button>
    </form>
    {batch && <p>Add up to 100 at once. Existing table names are skipped.</p>}
    {!tables ? <p>Loading tables…</p> : !tables.length ? <p>Add your first table to create a printable QR card.</p> : <>
      <div className="admin-row">
        <label>Find a table<input type="search" placeholder="Search by name or number" value={query} onChange={e => setQuery(e.target.value)} /></label>
        <button className="button secondary" type="button" disabled={!visible?.length} onClick={() => window.print()}>
          {query.trim() ? `Print matches (${visible?.length})` : "Print all tables"}
        </button>
      </div>
      <p>Print on A4 at 100% with browser headers and footers off. Cut along the borders.</p>
      {!visible?.length && <p role="status">No matching tables.</p>}
      <div className="table-codes">
        {visible?.map(table => {
          const url = `${contact.site}/menu?t=${table.token}`;
          const count = open.orders?.filter(order => order.table_id === table.id).length;
          return <article key={table.id} className="table-code">
            <div className="qr-photo">
              <img src="/images/home/espresso.webp" alt="" />
              <img src="/brand/smaisma-logo.svg" alt="Smaisma" />
            </div>
            <strong dir="auto">{table.name}</strong>
            <CoffeeQR value={url} title={`Menu for ${table.name}`} />
            <p>Scan to order at your table<br /><span lang="ar" dir="rtl">امسح الرمز واطلب من طاولتك</span></p>
            <div className="qr-reasons">Find your drink in 3 questions.<br />
              <span lang="ar" dir="rtl">اكتشف مشروبك بثلاثة أسئلة.</span>
            </div>
            <div className="qr-actions">
              <small>{open.offline ? "Order updates offline" : count === undefined ? "Checking orders…" :
                count ? `${count} open order${count === 1 ? "" : "s"} from this QR` : "No open QR orders"}</small>
              <div className="button-row">
                <button type="button" className="button secondary" onClick={e => printOne(e.currentTarget)} aria-label={`Print ${table.name}`}>Print</button>
                <button type="button" className="text-link" onClick={e => downloadTableQR(e.currentTarget, table)} aria-label={`Download QR for ${table.name}`}>Save QR</button>
                <button type="button" className="text-link" onClick={() => void copy(url)} aria-label={`Copy link for ${table.name}`}>Copy link</button>
              </div>
              <details>
                <summary>Manage code</summary>
                <button type="button" className="text-link" disabled={busy} onClick={() => replace(table)}>Replace QR</button>
                <button type="button" className="text-link" disabled={busy} onClick={() => remove(table)}>Delete table</button>
              </details>
            </div>
          </article>;
        })}
      </div>
    </>}
  </section>;
}
