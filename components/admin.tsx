"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import type { AddedProduct, MenuOverride } from "../lib/catalogue";
import { defaultHours, type SiteSettings } from "../lib/site-settings";
import { brand, defaultFeatured, hasSeededCatalogue, isPrintedProduct, productImage, toMenuProduct } from "../lib/catalogue";
import { normalizePhone, rewardCardLink } from "../lib/contact";
import { Photo, WhatsAppIcon } from "./ui";
import { CommerceAdmin, hasUnsaved, mayDiscard } from "./commerce-admin";
import { ActivityLog, DateRange, rangeFilter, Reports, type Range } from "./activity-admin";
import { OrdersDesk, TablesDesk, useOpenOrders } from "./orders-admin";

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
  /** Image name under /images, or a full photo URL. */
  photo: string | null;
  added?: boolean;
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const tokenKey = "smaisma-admin-token";
const refreshKey = "smaisma-admin-refresh";
const textFields = ["name_en", "name_ar", "description_en", "description_ar"] as const;

async function api(path: string, token: string, init: RequestInit = {}) {
  const response = await fetch(`${url}${path}`, {
    ...init,
    headers: { apikey: key, authorization: `Bearer ${token}`, "content-type": "application/json", ...init.headers },
  }).catch(() => { throw new Error("Can't reach the server. Check your internet, then check whether the last change was saved before trying again."); });
  if (response.status === 401) throw new Error("expired");
  if (!response.ok) throw new Error((await response.json().catch(() => null))?.message ?? `Request failed (${response.status})`);
  return response.status === 204 || response.headers.get("content-length") === "0" ? null : response.json();
}

// Phone photos are large: resize to at most 1600px and re-encode as JPEG before upload.
async function shrink(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not read that photo")), "image/jpeg", 0.85));
}

async function uploadPhoto(token: string, id: string, file: File) {
  const path = `${id}-${Date.now()}.jpg`;
  const response = await fetch(`${url}/storage/v1/object/menu-photos/${path}`, {
    method: "POST",
    headers: { apikey: key, authorization: `Bearer ${token}`, "content-type": "image/jpeg" },
    body: await shrink(file),
  });
  if (response.status === 401) throw new Error("expired");
  if (!response.ok) throw new Error(`Photo upload failed (${response.status})`);
  return `${url}/storage/v1/object/public/menu-photos/${path}`;
}

const chosenFile = (form: FormData, name: string) => {
  const file = form.get(name);
  return file instanceof File && file.size ? file : null;
};

const slug = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function AdminMenu({ items: printedItems, categories }: { items: AdminItem[]; categories: { id: string; name: string }[] }) {
  const [token, setToken] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, MenuOverride> | null>(null);
  const [added, setAdded] = useState<AddedProduct[]>([]);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<keyof typeof tabLabels>("menu");
  const [show, setShow] = useState<"all" | "soldOut" | "hidden" | "edited">("all");
  const [counts, setCounts] = useState({ inbox: 0, unpublished: 0 });

  useEffect(() => {
    setToken(sessionStorage.getItem(tokenKey));
    // The tab is kept in the address, so a refresh or a bookmark opens the same one.
    const name = location.hash.slice(1);
    if (name in tabLabels) setTab(name as keyof typeof tabLabels);
    const warn = (event: BeforeUnloadEvent) => {
      if (hasUnsaved()) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const signOut = (reason = "") => {
    // End the session on the server too, so a copied token stops renewing. Failing is fine: this device forgets it anyway.
    if (token) void fetch(`${url}/auth/v1/logout?scope=local`, { method: "POST", headers: { apikey: key, authorization: `Bearer ${token}` } }).catch(() => {});
    sessionStorage.removeItem(tokenKey);
    sessionStorage.removeItem(refreshKey);
    setToken(null);
    setOverrides(null);
    setMessage(reason);
  };

  // Tokens last an hour, but the Orders tab stays open all shift. Renewals share one request: a refresh token works once.
  const renewal = useRef<Promise<boolean> | null>(null);
  const renew = () => renewal.current ??= (async () => {
    const refresh_token = sessionStorage.getItem(refreshKey);
    if (!refresh_token) return false;
    const response = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST", headers: { apikey: key, "content-type": "application/json" }, body: JSON.stringify({ refresh_token }),
    });
    if (!response.ok) return false;
    const body = await response.json();
    // Signed out while the request was on its way.
    if (!sessionStorage.getItem(refreshKey)) return false;
    sessionStorage.setItem(tokenKey, body.access_token);
    sessionStorage.setItem(refreshKey, body.refresh_token);
    setToken(body.access_token);
    return true;
  })().catch(() => false).finally(() => { renewal.current = null; });

  useEffect(() => {
    if (!token) return;
    const timer = setInterval(() => void renew(), 45 * 60 * 1000);
    return () => clearInterval(timer);
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const request = useCallback((path: string, init?: RequestInit) => api(path, token ?? "", init), [token]);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    try { await task(); } catch (error) {
      if (error instanceof Error && error.message === "expired") {
        if (await renew()) setMessage("Your session was renewed. If you were saving something, please try again.");
        else signOut("Your session expired. Please sign in again.");
      }
      else setMessage(error instanceof Error ? error.message : String(error));
    } finally { setBusy(false); }
  };

  useEffect(() => {
    if (!token) return;
    void run(async () => {
      if (!(await api("/rest/v1/admins?select=user_id", token)).length) return signOut("This account is not an admin.");
      const [rows, products]: [MenuOverride[], AddedProduct[]] = await Promise.all([
        api("/rest/v1/menu_overrides?select=*", token),
        api("/rest/v1/menu_products?select=*&order=sort_order.asc.nullslast,created_at.asc,id.asc", token),
      ]);
      setAdded(products);
      setOverrides(Object.fromEntries(rows.map((row) => [row.product_id, row])));
    });
    // run and signOut only change state, so reloading when the token changes is enough.
  }, [token]);

  // Watched from every tab, so a new order still rings while staff edit the menu.
  const openOrders = useOpenOrders(request, run, Boolean(token && overrides));

  // Refreshed after every action. These are hints, so a failed request just keeps the last numbers.
  const ready = Boolean(token && overrides);
  useEffect(() => {
    if (!ready || busy) return;
    let active = true;
    void (async () => {
      const [waiting, [published]] = await Promise.all([
        request("/rest/v1/messages?select=id&handled=is.false&limit=100"),
        request("/rest/v1/activity_log?select=id&area=eq.website&order=id.desc&limit=1"),
      ]);
      const changes = await request(`/rest/v1/activity_log?select=id&area=in.(menu_overrides,menu_products,commerce_catalogue,site_settings)&id=gt.${published?.id ?? 0}&limit=100`);
      if (active) setCounts({ inbox: waiting.length, unpublished: changes.length });
    })().catch(() => {});
    return () => { active = false; };
  }, [request, ready, busy, tab]);

  useEffect(() => {
    document.querySelector(".admin-tabs [aria-pressed=true]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [tab, ready]);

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
        sessionStorage.setItem(refreshKey, body.refresh_token);
        setMessage("");
        setToken(body.access_token);
      });
    }}>
      <label>Email<input name="email" type="email" autoComplete="username" spellCheck={false} required /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      <button className="button" disabled={busy}>Sign in</button>
      {message && <p role="alert">{message}</p>}
    </form>
    <Link className="text-link" href="/privacy">Privacy Policy</Link>
  </AdminShell>;

  if (!overrides) return <AdminShell actions={<button className="button secondary" type="button" disabled={busy} onClick={() => signOut()}>Sign out</button>}><p role="status">{message || "Checking staff access…"}</p></AdminShell>;

  // Live database rows include both imported menu products and staff additions.
  const addedIds = new Set(added.map(({ id }) => id));
  const categoryName = (id: string) => categories.find((category) => category.id === id)?.name ?? id;
  const seeded = hasSeededCatalogue || added.some(row => row.details != null);
  const liveItems: AdminItem[] = added.map(row => {
    const product = toMenuProduct(row);
    const original = printedItems.find(item => item.id === row.id);
    return {
      id: row.id, category: categoryName(row.category), name_en: row.name_en, name_ar: row.name_ar,
      description_en: row.description_en, description_ar: row.description_ar, price: row.price,
      available: row.details ? product.available !== false : original?.available ?? true,
      listed: row.details ? product.listedOnMenu : original?.listed ?? true,
      featured: defaultFeatured[row.id] ?? null, photo: productImage(product) ?? original?.photo ?? null,
      added: !row.details && !isPrintedProduct(row.id),
    };
  });
  const items: AdminItem[] = seeded ? liveItems : [...printedItems.filter(({ id }) => !addedIds.has(id)), ...liveItems];
  const photoOf = (item: AdminItem) => overrides?.[item.id]?.photo_url ?? item.photo;

  const addProduct = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const id = slug(text("name_en"));
    if (!id) return setMessage("Give the product an English name.");
    if (items.some((item) => item.id === id)) return setMessage(`A product called ${text("name_en")} already exists.`);
    const file = chosenFile(form, "photo");
    void run(async () => {
      const [row]: AddedProduct[] = await api("/rest/v1/menu_products", token, {
        method: "POST",
        headers: { prefer: "return=representation" },
        body: JSON.stringify({
          id, category: text("category"), kind: text("kind"), name_en: text("name_en"), name_ar: text("name_ar"),
          description_en: text("description_en"), description_ar: text("description_ar"),
          price: text("price") === "" ? null : Number(text("price")),
          photo_url: file ? await uploadPhoto(token, id, file) : null,
        }),
      });
      setAdded((current) => [...current, row]);
      element.reset();
      setMessage(`Added ${row.name_en}. Publish to show it on the customer site.`);
    });
  };

  const remove = (item: AdminItem) => {
    if (!confirm(`Delete ${item.name_en}? This can't be undone.`)) return;
    void run(async () => {
      await api(`/rest/v1/menu_overrides?product_id=eq.${encodeURIComponent(item.id)}`, token, { method: "DELETE" });
      await api(`/rest/v1/menu_products?id=eq.${encodeURIComponent(item.id)}`, token, { method: "DELETE" });
      setAdded((current) => current.filter(({ id }) => id !== item.id));
      setMessage(`Deleted ${item.name_en}. Publish to remove it from the customer site.`);
    });
  };

  const save = (item: AdminItem, event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = chosenFile(form, "photo");
    const price = form.get("price") === "" ? null : Number(form.get("price"));
    const position = form.get("featured");
    // Blank means "not featured", stored as 0 only when the drink is featured by default.
    const featured = position === null ? null : position === "" ? 0 : Number(position);
    // Store only what differs from the printed menu, so later printed changes still show through.
    const row = {
      product_id: item.id,
      price: price === item.price ? null : price,
      featured: featured === null || featured === (item.featured ?? 0) ? null : featured,
      ...Object.fromEntries(textFields.map((field) => {
        const value = String(form.get(field) ?? "").trim();
        return [field, value === item[field] || !value ? null : value];
      })),
      updated_at: new Date().toISOString(),
    };
    void run(async () => {
      const photo_url = file ? await uploadPhoto(token, item.id, file) : overrides?.[item.id]?.photo_url ?? null;
      const [saved] = await api("/rest/v1/menu_overrides?on_conflict=product_id", token, {
        method: "POST", body: JSON.stringify({ ...row, photo_url }), headers: { prefer: "resolution=merge-duplicates,return=representation" },
      });
      setOverrides((current) => ({ ...current, [item.id]: saved }));
      setMessage(`Saved ${item.name_en}. Publish to update the customer site.`);
    });
  };

  const inStock = (item: AdminItem) => overrides?.[item.id]?.available ?? item.available;
  const isListed = (item: AdminItem) => overrides?.[item.id]?.listed ?? item.listed;

  const isEdited = (item: AdminItem) => Object.entries(overrides?.[item.id] ?? {}).some(([field, value]) => field !== "product_id" && field !== "updated_at" && value !== null);

  // Saved on its own, at once: during a rush there is no time for the full form.
  const toggle = (item: AdminItem, field: "available" | "listed", form: HTMLFormElement | null) => {
    const name = overrides?.[item.id]?.name_en ?? item.name_en;
    if (form?.dataset.dirty) return setMessage(`Save your other changes to ${name} first.`);
    const value = !(field === "available" ? inStock(item) : isListed(item));
    const state = field === "available" ? (value ? "back in stock" : "sold out") : value ? "back on the menu" : "off the menu";
    void run(async () => {
      const [saved] = await api("/rest/v1/menu_overrides?on_conflict=product_id", token, {
        method: "POST", headers: { prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify({ product_id: item.id, [field]: value === item[field] ? null : value, updated_at: new Date().toISOString() }),
      });
      setOverrides((current) => ({ ...current, [item.id]: saved }));
      setMessage(`${name} is ${state}. Table ordering is updated now. Publish to update the menu page.`);
    });
  };

  const reset = (item: AdminItem) => confirm(`Undo every edit to ${item.name_en}, including its photo, price and sold-out setting?`) && void run(async () => {
    await api(`/rest/v1/menu_overrides?product_id=eq.${encodeURIComponent(item.id)}`, token, { method: "DELETE" });
    setOverrides((current) => {
      const next = { ...current };
      delete next[item.id];
      return next;
    });
    setMessage(`${item.name_en} is back to the printed menu. Publish to update the customer site.`);
  });

  const publish = () => (!hasUnsaved() || confirm("Unsaved changes on this page won't be published. Publish anyway?")) && void run(async () => {
    const response = await fetch("/api/publish", { method: "POST", headers: { authorization: `Bearer ${token}` } });
    const body = await response.json().catch(() => ({}));
    if (response.status === 401) throw new Error("expired");
    if (response.status === 403) return signOut("This account is not an admin.");
    if (!response.ok) throw new Error(body.error ?? "Publish failed");
    setMessage("Publishing started. The customer site updates in about two minutes.");
  });

  const search = query.trim().toLowerCase();
  const matches = { all: () => true, soldOut: (item: AdminItem) => !inStock(item), hidden: (item: AdminItem) => !isListed(item), edited: isEdited };
  const shown = items.filter((item) => matches[show](item)).filter((item) => !search || `${item.name_en} ${item.name_ar} ${item.category}`.toLowerCase().includes(search));
  const groups = [...new Set(shown.map(({ category }) => category))];
  const featuredOrder = items
    .map((item) => ({ item, rank: overrides?.[item.id]?.featured ?? item.featured ?? 0 }))
    .filter(({ item, rank }) => rank > 0 && photoOf(item) && (overrides?.[item.id]?.listed ?? item.listed))
    .sort((a, b) => a.rank - b.rank)
    .map(({ item }) => overrides?.[item.id]?.name_en ?? item.name_en);

  return <AdminShell actions={<>
    {!["orders", "tables", "rewards", "inbox", "reports", "activity"].includes(tab) && <button className="button" type="button" onClick={publish} disabled={busy || !overrides}>Publish changes{!!counts.unpublished && ` (${counts.unpublished}${counts.unpublished === 100 ? "+" : ""})`}</button>}
    <button className="button secondary" type="button" disabled={busy} onClick={() => mayDiscard() && signOut()}>Sign out</button>
  </>}>
    <nav className="admin-tabs" aria-label="Admin sections">
      {(Object.keys(tabLabels) as (keyof typeof tabLabels)[]).map((name) => <button key={name} type="button" aria-pressed={tab === name} disabled={busy}
        onClick={() => {
          if (name === tab || !mayDiscard()) return;
          setTab(name);
          setMessage("");
          history.replaceState(null, "", `#${name}`);
        }}>{tabLabels[name]}{name === "orders" && !!openOrders.waiting && ` (${openOrders.waiting} new)`}{name === "inbox" && !!counts.inbox && ` (${counts.inbox}${counts.inbox === 100 ? "+" : ""})`}</button>)}
    </nav>
    <div className="admin-workspace"
      onInput={(event) => { const form = (event.target as HTMLElement).closest("form"); if (form?.closest(".admin-item")) form.dataset.dirty = "true"; }}
      onReset={(event) => { delete (event.target as HTMLFormElement).dataset.dirty; }}>
    <h2 className="workspace-title">{tabLabels[tab]}</h2>
    <p className="admin-status" role="status">{message}</p>
    {tab === "coffee" || tab === "catering" || tab === "wholesale" ? <CommerceAdmin key={tab} kind={tab}
      request={(path, init) => api(path, token, init)} upload={(id, file) => uploadPhoto(token, id, file)}
      run={run} done={setMessage} busy={busy} items={items.map(item => ({ id: item.id, name_en: overrides[item.id]?.name_en ?? item.name_en }))} />
      : tab === "inbox" ? <Inbox request={request} run={run} busy={busy} /> : tab === "orders" ? <OrdersDesk open={openOrders} request={request} run={run} done={setMessage} busy={busy} />
      : tab === "tables" ? <TablesDesk open={openOrders} request={request} run={run} done={setMessage} busy={busy} /> : tab === "reports" ? <Reports request={request} run={run} /> : tab === "activity" ? <ActivityLog request={request} run={run} /> : tab === "site" ? <SiteForm token={token} run={run} done={setMessage} busy={busy} />
      : tab === "rewards" ? <RewardsDesk token={token} run={run} done={setMessage} busy={busy} /> : <>
    {overrides && <p className="admin-featured"><strong>Featured on the homepage ·</strong> {featuredOrder.join(" → ") || "empty"}</p>}
    {overrides && <details className="admin-item admin-new">
      <summary>Add a product</summary>
      <form onSubmit={addProduct}>
        <div className="admin-row">
          <label>Name<input name="name_en" required /></label>
          <label>Arabic name<input name="name_ar" dir="rtl" required /></label>
          <label className="admin-price">Price (QAR)<input name="price" type="number" min="0" step="0.5" inputMode="decimal" /></label>
        </div>
        <div className="admin-row">
          <label>Category<select name="category" required>
            {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select></label>
          <label>Type<select name="kind"><option value="drink">Drink</option><option value="dessert">Dessert</option></select></label>
          <label>Photo<input name="photo" type="file" accept="image/*" /></label>
        </div>
        <label>Description<textarea name="description_en" rows={2} /></label>
        <label>Arabic description<textarea name="description_ar" rows={2} dir="rtl" /></label>
        <button className="button" disabled={busy}>Add product</button>
      </form>
    </details>}
    <input className="admin-search" type="search" placeholder="Search products…" aria-label="Search products"
      value={query} onChange={(event) => { if (mayDiscard()) setQuery(event.target.value); }} />
    <div className="menu-refine" role="group" aria-label="Filter products">
      {(["all", "soldOut", "hidden", "edited"] as const).map((key, index) => <button key={key} type="button" aria-pressed={show === key}
        onClick={() => { if (mayDiscard()) setShow(key); }}>{["All", "Sold out", "Off menu", "Edited"][index]} ({items.filter(matches[key]).length})</button>)}
    </div>
    {!shown.length && <p>No products match.</p>}
    {!overrides ? <p>Loading…</p> : groups.map((group) => <section key={group} className="admin-group">
      <h2 className="eyebrow">{group}</h2>
      {shown.filter(({ category }) => category === group).map((item) => {
        const edit = overrides[item.id];
        const photo = photoOf(item);
        const name = edit?.name_en ?? item.name_en;
        const price = edit?.price ?? item.price;
        return <form key={`${item.id}-${edit?.updated_at ?? "printed"}`} className="admin-item" onSubmit={(event) => save(item, event)}>
          <div className="admin-row admin-product">
            {photo ? <Photo name={photo} className="admin-thumb" /> : <span className="admin-thumb">No photo</span>}
            <p><strong>{name}</strong><span>{price === null ? "No price" : `QAR ${price}`}
              {!isListed(item) && <b className="admin-edited">Off menu</b>}
              {!inStock(item) && <b className="admin-edited">Sold out</b>}
              {isEdited(item) && <b className="admin-edited">Edited</b>}</span></p>
            <span className="admin-buttons">
              <button className="button secondary" type="button" disabled={busy} onClick={(event) => toggle(item, "available", event.currentTarget.form)}
                aria-label={`${inStock(item) ? "Mark sold out" : "Back in stock"}: ${name}`}>{inStock(item) ? "Mark sold out" : "Back in stock"}</button>
              <button className={isListed(item) ? "button secondary" : "button"} type="button" disabled={busy} onClick={(event) => toggle(item, "listed", event.currentTarget.form)}
                aria-label={`${isListed(item) ? "Take off menu" : "Put back on menu"}: ${name}`}>{isListed(item) ? "Take off menu" : "Put back on menu"}</button>
            </span>
          </div>
          <details>
            <summary aria-label={`Edit ${name}`}>Edit</summary>
            <div className="admin-row">
              <label>Name<input name="name_en" defaultValue={name} required /></label>
              <label>Arabic name<input name="name_ar" dir="rtl" defaultValue={edit?.name_ar ?? item.name_ar} required /></label>
              <label className="admin-price">Price (QAR)<input name="price" type="number" min="0" step="0.5" inputMode="decimal"
                defaultValue={price ?? ""} placeholder={item.price === null ? "Not printed" : undefined} /></label>
              {photo && <label className="admin-price">Homepage position<input name="featured" type="number" min="1" step="1"
                inputMode="numeric" placeholder="Not featured" defaultValue={(edit?.featured ?? item.featured) || ""} /></label>}
            </div>
            <label>Description<textarea name="description_en" rows={2} defaultValue={edit?.description_en ?? item.description_en} /></label>
            <label>Arabic description<textarea name="description_ar" rows={2} dir="rtl" defaultValue={edit?.description_ar ?? item.description_ar} /></label>
            <div className="admin-row">
              <label className="admin-file">{photo ? "Replace photo" : "Add photo"}<input name="photo" type="file" accept="image/*" /></label>
              <span className="admin-buttons">
                {item.added && <button className="button secondary" type="button" disabled={busy} onClick={() => remove(item)}>Delete</button>}
                {isEdited(item) && <button className="button secondary" type="button" disabled={busy} onClick={() => reset(item)}>{item.added ? "Undo edits" : "Use printed"}</button>}
                <button className="button" disabled={busy}>Save</button>
              </span>
            </div>
          </details>
        </form>;
      })}
    </section>)}
    </>}
    </div>
  </AdminShell>;
}

const tabLabels = { orders: "Orders", tables: "Tables & QR", menu: "Menu", coffee: "Coffee beans", catering: "Catering", wholesale: "Wholesale", site: "Hours & banner", rewards: "Rewards", inbox: "Inbox", reports: "Reports", activity: "Activity log" };
const siteFields = ["hours_en", "hours_ar", "banner_en", "banner_ar"] as const;

function SiteForm({ token, run, done, busy }: { token: string; run: (task: () => Promise<void>) => Promise<void>; done: (message: string) => void; busy: boolean }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    void run(async () => setSettings((await api("/rest/v1/site_settings?select=*", token))[0]));
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    // Blank fields are stored as null: hours fall back to the default, the banner hides.
    const body = Object.fromEntries(siteFields.map((field) => [field, String(form.get(field) ?? "").trim() || null]));
    void run(async () => {
      const [saved] = await api("/rest/v1/site_settings?id=eq.1", token, {
        method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify({ ...body, updated_at: new Date().toISOString() }),
      });
      if (!saved) throw new Error("Settings row is missing. Run the site_settings migration.");
      setSettings(saved);
      done("Saved. Publish to update the customer site.");
    });
  };

  if (!settings) return <p>Loading…</p>;
  return <form key={settings.updated_at} className="admin-item" onSubmit={save}>
    <div className="admin-row">
      <label>Opening hours<input name="hours_en" defaultValue={settings.hours_en ?? ""} placeholder={defaultHours.en} /></label>
      <label>Arabic opening hours<input name="hours_ar" dir="rtl" defaultValue={settings.hours_ar ?? ""} placeholder={defaultHours.ar} /></label>
    </div>
    <label>Specials banner<textarea name="banner_en" rows={2} defaultValue={settings.banner_en ?? ""} placeholder="Leave empty to hide the banner" /></label>
    <label>Arabic specials banner<textarea name="banner_ar" rows={2} dir="rtl" defaultValue={settings.banner_ar ?? ""} /></label>
    <p>The banner shows on the home page and menu. Clear both fields and publish to remove it.</p>
    <span className="admin-buttons"><button className="button" disabled={busy}>Save</button></span>
  </form>;
}

interface RewardCard { phone: string; token: string; stamps: number }

function RewardsDesk({ token, run, done, busy }: { token: string; run: (task: () => Promise<void>) => Promise<void>; done: (message: string) => void; busy: boolean }) {
  const [phone, setPhone] = useState("");
  // undefined: not looked up yet; null: no card for this number.
  const [card, setCard] = useState<RewardCard | null>();
  const target = brand.rewardTarget;

  const find = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const number = normalizePhone(phone);
    if (!/^\d{8,15}$/.test(number)) return done("Enter the customer's phone number.");
    void run(async () => {
      const [row]: RewardCard[] = await api(`/rest/v1/reward_cards?select=phone,token,stamps&phone=eq.${number}`, token);
      setPhone(number);
      setCard(row ?? null);
      done(row ? "" : "No card yet. Add a stamp to start one.");
    });
  };

  const call = (fn: string, body: object, message: (row: RewardCard) => string) => void run(async () => {
    const row: RewardCard = await api(`/rest/v1/rpc/${fn}`, token, { method: "POST", body: JSON.stringify(body) });
    setCard(row);
    done(message(row));
  });
  const change = (amount: number, message: (row: RewardCard) => string) => call("reward_add", { p_phone: phone, p_change: amount }, message);

  const link = card && rewardCardLink(card.token);
  const whatsapp = link && `https://wa.me/${card.phone}?text=${encodeURIComponent(
    `Your Smaisma stamp card: ${link}\nOpen it and show the QR code at the counter to collect stamps.\n\nبطاقة أختام سميسمة: ${link}\nافتحها واعرض رمز QR عند الكاونتر لجمع الأختام.`)}`;

  return <section className="admin-group">
    <form className="admin-row" onSubmit={find}>
      <label>Customer phone<input type="tel" inputMode="tel" autoComplete="off" value={phone} placeholder="5555 1234"
        onChange={(event) => { setPhone(event.target.value); setCard(undefined); }} /></label>
      <span className="admin-buttons"><button className="button" disabled={busy}>Find</button></span>
    </form>
    {card !== undefined && <div className="admin-item">
      <p><strong>+{phone}</strong>: {card ? `${card.stamps} of ${target} stamps` : "new customer"}
        {card && card.stamps >= target && <> <span className="admin-edited">Free coffee ready</span></>}</p>
      <span className="admin-buttons">
        <button className="button" type="button" disabled={busy} onClick={() => change(1, (row) => `Stamp added: ${row.stamps} of ${target}.`)}>Add stamp</button>
        {card && card.stamps > 0 && <button className="button secondary" type="button" disabled={busy}
          onClick={() => change(-1, (row) => `Stamp removed: ${row.stamps} of ${target}.`)}>Remove stamp</button>}
        {card && card.stamps >= target && <button className="button" type="button" disabled={busy}
          onClick={() => confirm(`Give a free coffee to +${card.phone}? This uses ${target} stamps.`) && change(-target, (row) => `Free coffee redeemed. ${row.stamps} of ${target} stamps left.`)}>Redeem free coffee</button>}
      </span>
      {card && link && whatsapp && <>
        <p>Ask the customer to scan this code with their phone camera, or send the link to their WhatsApp. It opens their stamp card. Only someone with the code or link can see it.</p>
        <QRCodeSVG value={link} size={200} marginSize={4} title={`Stamp card QR code for +${card.phone}`} />
        <span className="admin-buttons">
          <a className="button secondary" href={whatsapp} target="_blank" rel="noreferrer"><WhatsAppIcon />Send card link on WhatsApp</a>
          <button className="button secondary" type="button" disabled={busy} onClick={() => {
            if (confirm("The old link and QR code will stop working. Make a new link?")) call("reward_new_token", { p_phone: phone }, () => "New link made. Send it to the customer.");
          }}>Make a new link</button>
        </span>
      </>}
    </div>}
  </section>;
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

function Inbox({ request, run, busy }: { request: (path: string, init?: RequestInit) => Promise<any>; run: (task: () => Promise<void>) => Promise<void>; busy: boolean }) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [showHandled, setShowHandled] = useState(false);
  const [kind, setKind] = useState<Message["kind"] | "all">("all");
  const [range, setRange] = useState<Range | null>(null);

  useEffect(() => {
    let active = true;
    void run(async () => {
      const rows = await request(`/rest/v1/messages?select=*&order=created_at.desc&handled=is.${showHandled}${rangeFilter(range)}`);
      if (active) setMessages(rows);
    });
    return () => { active = false; };
    // run only changes state, so reloading when the filter changes is enough.
  }, [request, showHandled, range]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (message: Message) => void run(async () => {
    await request(`/rest/v1/messages?id=eq.${message.id}`, { method: "PATCH", body: JSON.stringify({ handled: !message.handled }) });
    setMessages((current) => current?.filter(({ id }) => id !== message.id) ?? null);
  });

  const filtered = messages?.filter(message => kind === "all" || message.kind === kind);
  return <section className="admin-group">
    <DateRange value={range} onChange={setRange} anyTime="Any time" />
    <div className="admin-row"><label>Inquiry type<select value={kind} onChange={event => setKind(event.target.value as Message["kind"] | "all")}><option value="all">All inquiries</option><option value="events">Catering</option><option value="wholesale">Wholesale</option><option value="feedback">Feedback</option></select></label>
    <label className="admin-check"><input type="checkbox" checked={showHandled} onChange={(event) => setShowHandled(event.target.checked)} />Show handled messages</label></div>
    <p className="admin-featured">Website enquiries sent to the inbox appear here. WhatsApp conversations remain in WhatsApp.</p>
    {!filtered ? <p>Loading…</p> : !filtered.length ? <p>{showHandled ? "No handled messages" : "No new messages"}{range ? " in this range." : "."}</p> :
      filtered.map((message) => <article key={message.id} className="admin-item admin-message">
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
          {/^\d{8,15}$/.test(normalizePhone(message.fields.phone ?? "")) && <a className="button secondary" target="_blank" rel="noreferrer"
            href={`https://wa.me/${normalizePhone(message.fields.phone)}`}><WhatsAppIcon />Reply on WhatsApp</a>}
          <button className={message.handled ? "button secondary" : "button"} type="button" disabled={busy} onClick={() => toggle(message)}>
            {message.handled ? "Mark as new" : "Mark handled"}
          </button>
        </span>
      </article>)}
  </section>;
}

function AdminShell({ children, actions }: { children: React.ReactNode; actions?: React.ReactNode }) {
  return <main className="container admin">
    <header className="admin-header">
      <h1><img src="/brand/smaisma-logo.svg" width={90} height={37} alt="SMAISMA" /> <span>Staff workspace</span></h1>
      {actions && <div className="button-row">{actions}</div>}
    </header>
    {children}
  </main>;
}
