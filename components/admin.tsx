"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { MenuOverride } from "../lib/catalogue";

export interface AdminItem {
  id: string;
  category: string;
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  price: number | null;
  available: boolean;
  listed: boolean;
  featured: number | null;
  canFeature: boolean;
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const tokenKey = "smaisma-admin-token";
const textFields = ["name_en", "name_ar", "description_en", "description_ar"] as const;

async function api(path: string, token: string, init: RequestInit = {}) {
  const response = await fetch(`${url}${path}`, {
    ...init,
    headers: { apikey: key, authorization: `Bearer ${token}`, "content-type": "application/json", ...init.headers },
  });
  if (response.status === 401) throw new Error("expired");
  if (!response.ok) throw new Error((await response.json().catch(() => null))?.message ?? `Request failed (${response.status})`);
  return response.status === 204 || response.headers.get("content-length") === "0" ? null : response.json();
}

export function AdminMenu({ items }: { items: AdminItem[] }) {
  const [token, setToken] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, MenuOverride> | null>(null);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"menu" | "inbox">("menu");

  useEffect(() => setToken(sessionStorage.getItem(tokenKey)), []);

  const signOut = (reason = "") => {
    sessionStorage.removeItem(tokenKey);
    setToken(null);
    setOverrides(null);
    setMessage(reason);
  };

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    try { await task(); } catch (error) {
      if (error instanceof Error && error.message === "expired") signOut("Your session expired. Please sign in again.");
      else setMessage(error instanceof Error ? error.message : String(error));
    } finally { setBusy(false); }
  };

  useEffect(() => {
    if (!token) return;
    void run(async () => {
      if (!(await api("/rest/v1/admins?select=user_id", token)).length) return signOut("This account is not an admin.");
      const rows: MenuOverride[] = await api("/rest/v1/menu_overrides?select=*", token);
      setOverrides(Object.fromEntries(rows.map((row) => [row.product_id, row])));
    });
    // run and signOut only change state, so reloading when the token changes is enough.
  }, [token]);

  if (!url || !key) return <AdminShell><p>Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to use the admin.</p></AdminShell>;

  if (!token) return <AdminShell>
    <form className="admin-login" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void run(async () => {
        const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
          method: "POST",
          headers: { apikey: key, "content-type": "application/json" },
          body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.msg ?? body.error_description ?? "Sign in failed");
        sessionStorage.setItem(tokenKey, body.access_token);
        setMessage("");
        setToken(body.access_token);
      });
    }}>
      <label>Email<input name="email" type="email" autoComplete="username" required /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      <button className="button" disabled={busy}>Sign in</button>
      {message && <p role="alert">{message}</p>}
    </form>
  </AdminShell>;

  const save = (item: AdminItem, event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const price = form.get("price") === "" ? null : Number(form.get("price"));
    const available = form.get("available") === "on";
    const listed = form.get("listed") === "on";
    const position = form.get("featured");
    // Blank means "not featured", stored as 0 only when the drink is featured by default.
    const featured = position === null ? null : position === "" ? 0 : Number(position);
    // Store only what differs from the printed menu, so later printed changes still show through.
    const row = {
      product_id: item.id,
      price: price === item.price ? null : price,
      available: available === item.available ? null : available,
      listed: listed === item.listed ? null : listed,
      featured: featured === null || featured === (item.featured ?? 0) ? null : featured,
      ...Object.fromEntries(textFields.map((field) => {
        const value = String(form.get(field) ?? "").trim();
        return [field, value === item[field] || !value ? null : value];
      })),
      updated_at: new Date().toISOString(),
    };
    void run(async () => {
      const [saved] = await api("/rest/v1/menu_overrides?on_conflict=product_id", token, {
        method: "POST", body: JSON.stringify(row), headers: { prefer: "resolution=merge-duplicates,return=representation" },
      });
      setOverrides((current) => ({ ...current, [item.id]: saved }));
      setMessage(`Saved ${item.name_en}. Publish to update the customer site.`);
    });
  };

  const reset = (item: AdminItem) => void run(async () => {
    await api(`/rest/v1/menu_overrides?product_id=eq.${encodeURIComponent(item.id)}`, token, { method: "DELETE" });
    setOverrides((current) => {
      const next = { ...current };
      delete next[item.id];
      return next;
    });
    setMessage(`${item.name_en} is back to the printed menu. Publish to update the customer site.`);
  });

  const publish = () => void run(async () => {
    const response = await fetch("/api/publish", { method: "POST", headers: { authorization: `Bearer ${token}` } });
    const body = await response.json().catch(() => ({}));
    if (response.status === 403) return signOut("This account is not an admin.");
    if (!response.ok) throw new Error(body.error ?? "Publish failed");
    setMessage("Publishing started. The customer site updates in about two minutes.");
  });

  const search = query.trim().toLowerCase();
  const shown = items.filter((item) => !search || `${item.name_en} ${item.name_ar} ${item.category}`.toLowerCase().includes(search));
  const groups = [...new Set(shown.map(({ category }) => category))];
  const featuredOrder = items
    .map((item) => ({ item, rank: overrides?.[item.id]?.featured ?? item.featured ?? 0 }))
    .filter(({ item, rank }) => rank > 0 && item.canFeature && (overrides?.[item.id]?.listed ?? item.listed))
    .sort((a, b) => a.rank - b.rank)
    .map(({ item }) => overrides?.[item.id]?.name_en ?? item.name_en);

  return <AdminShell actions={<>
    {tab === "menu" && <button className="button" type="button" onClick={publish} disabled={busy || !overrides}>Publish changes</button>}
    <button className="button secondary" type="button" onClick={() => signOut()}>Sign out</button>
  </>}>
    <nav className="admin-tabs" aria-label="Admin sections">
      {(["menu", "inbox"] as const).map((name) => <button key={name} type="button" aria-pressed={tab === name}
        onClick={() => { setTab(name); setMessage(""); }}>{name === "menu" ? "Menu" : "Inbox"}</button>)}
    </nav>
    <p className="admin-status" role="status">{message}</p>
    {tab === "inbox" ? <Inbox token={token} run={run} /> : <>
    {overrides && <p className="admin-featured"><strong>Homepage carousel:</strong> {featuredOrder.join(" → ") || "empty"}</p>}
    <input className="admin-search" type="search" placeholder="Search products" aria-label="Search products"
      value={query} onChange={(event) => setQuery(event.target.value)} />
    {!overrides ? <p>Loading…</p> : groups.map((group) => <section key={group} className="admin-group">
      <h2 className="eyebrow">{group}</h2>
      {shown.filter(({ category }) => category === group).map((item) => {
        const edit = overrides[item.id];
        return <form key={`${item.id}-${edit?.updated_at ?? "printed"}`} className="admin-item" onSubmit={(event) => save(item, event)}>
          <div className="admin-row">
            <label>Name<input name="name_en" defaultValue={edit?.name_en ?? item.name_en} required /></label>
            <label>Arabic name<input name="name_ar" dir="rtl" defaultValue={edit?.name_ar ?? item.name_ar} required /></label>
            <label className="admin-price">Price (QAR)<input name="price" type="number" min="0" step="0.5" inputMode="decimal"
              defaultValue={edit?.price ?? item.price ?? ""} placeholder={item.price === null ? "Not printed" : undefined} /></label>
            {item.canFeature && <label className="admin-price">Homepage position<input name="featured" type="number" min="1" step="1"
              inputMode="numeric" placeholder="Not featured" defaultValue={(edit?.featured ?? item.featured) || ""} /></label>}
          </div>
          <details>
            <summary>Descriptions</summary>
            <label>Description<textarea name="description_en" rows={2} defaultValue={edit?.description_en ?? item.description_en} /></label>
            <label>Arabic description<textarea name="description_ar" rows={2} dir="rtl" defaultValue={edit?.description_ar ?? item.description_ar} /></label>
          </details>
          <div className="admin-row">
            <label className="admin-check"><input name="available" type="checkbox" defaultChecked={edit?.available ?? item.available} />In stock</label>
            <label className="admin-check"><input name="listed" type="checkbox" defaultChecked={edit?.listed ?? item.listed} />Show on menu</label>
            {edit && <span className="admin-edited">Edited</span>}
            <span className="admin-buttons">
              {edit && <button className="button secondary" type="button" disabled={busy} onClick={() => reset(item)}>Use printed</button>}
              <button className="button" disabled={busy}>Save</button>
            </span>
          </div>
        </form>;
      })}
    </section>)}
    </>}
  </AdminShell>;
}

interface Message {
  id: number;
  kind: "events" | "wholesale" | "feedback";
  language: "en" | "ar";
  fields: Record<string, string>;
  handled: boolean;
  created_at: string;
}

const kindLabels = { events: "Event inquiry", wholesale: "Wholesale inquiry", feedback: "Feedback" };

function Inbox({ token, run }: { token: string; run: (task: () => Promise<void>) => Promise<void> }) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [showHandled, setShowHandled] = useState(false);

  useEffect(() => {
    void run(async () => setMessages(await api(`/rest/v1/messages?select=*&order=created_at.desc&handled=is.${showHandled}`, token)));
    // run only changes state, so reloading when the filter changes is enough.
  }, [token, showHandled]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (message: Message) => void run(async () => {
    await api(`/rest/v1/messages?id=eq.${message.id}`, token, { method: "PATCH", body: JSON.stringify({ handled: !message.handled }) });
    setMessages((current) => current?.filter(({ id }) => id !== message.id) ?? null);
  });

  return <section className="admin-group">
    <label className="admin-check"><input type="checkbox" checked={showHandled} onChange={(event) => setShowHandled(event.target.checked)} />Show handled messages</label>
    {!messages ? <p>Loading…</p> : !messages.length ? <p>{showHandled ? "No handled messages." : "No new messages."}</p> :
      messages.map((message) => <article key={message.id} className="admin-item admin-message">
        <header className="admin-row">
          <strong>{kindLabels[message.kind]}</strong>
          <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</time>
          {message.language === "ar" && <span className="admin-edited">Arabic</span>}
        </header>
        <dl>
          {Object.entries(message.fields).map(([field, value]) => <div key={field}>
            <dt>{field[0].toUpperCase() + field.slice(1)}</dt>
            <dd dir="auto">{field === "phone" ? <a href={`tel:${value.replace(/[^+\d]/g, "")}`}>{value}</a> : value}</dd>
          </div>)}
        </dl>
        <span className="admin-buttons">
          <button className={message.handled ? "button secondary" : "button"} type="button" onClick={() => toggle(message)}>
            {message.handled ? "Mark as new" : "Mark handled"}
          </button>
        </span>
      </article>)}
  </section>;
}

function AdminShell({ children, actions }: { children: React.ReactNode; actions?: React.ReactNode }) {
  return <main className="container admin">
    <header className="admin-header">
      <h1>Menu admin</h1>
      {actions && <div className="button-row">{actions}</div>}
    </header>
    {children}
  </main>;
}
