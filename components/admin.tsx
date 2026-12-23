"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { AddedProduct, MenuOverride } from "../lib/catalogue";
import { defaultHours, type SiteSettings } from "../lib/site-settings";
import { brand, defaultFeatured, hasSeededCatalogue, isPrintedProduct, productImage, toMenuProduct } from "../lib/catalogue";
import { contact, normalizePhone } from "../lib/contact";
import { Photo, WhatsAppIcon } from "./ui";
import { CommerceAdmin } from "./commerce-admin";
import { OrdersDesk, TablesDesk } from "./orders-admin";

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
  });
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

  useEffect(() => setToken(sessionStorage.getItem(tokenKey)), []);

  const signOut = (reason = "") => {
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
      <label>Email<input name="email" type="email" autoComplete="username" required /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      <button className="button" disabled={busy}>Sign in</button>
      {message && <p role="alert">{message}</p>}
    </form>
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
      const photo_url = file ? await uploadPhoto(token, item.id, file) : overrides?.[item.id]?.photo_url ?? null;
      const [saved] = await api("/rest/v1/menu_overrides?on_conflict=product_id", token, {
        method: "POST", body: JSON.stringify({ ...row, photo_url }), headers: { prefer: "resolution=merge-duplicates,return=representation" },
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
    .filter(({ item, rank }) => rank > 0 && photoOf(item) && (overrides?.[item.id]?.listed ?? item.listed))
    .sort((a, b) => a.rank - b.rank)
    .map(({ item }) => overrides?.[item.id]?.name_en ?? item.name_en);

  return <AdminShell actions={<>
    {!["orders", "tables", "rewards", "inbox", "reports"].includes(tab) && <button className="button" type="button" onClick={publish} disabled={busy || !overrides}>Publish changes</button>}
    <button className="button secondary" type="button" disabled={busy} onClick={() => signOut()}>Sign out</button>
  </>}>
    <nav className="admin-tabs" aria-label="Admin sections">
      {(Object.keys(tabLabels) as (keyof typeof tabLabels)[]).map((name) => <button key={name} type="button" aria-pressed={tab === name} disabled={busy}
        onClick={() => { setTab(name); setMessage(""); }}>{tabLabels[name]}</button>)}
    </nav>
    <div className="admin-workspace">
    <h2 className="workspace-title">{tabLabels[tab]}</h2>
    <p className="admin-status" role="status">{message}</p>
    {tab === "coffee" || tab === "catering" || tab === "wholesale" ? <CommerceAdmin key={tab} kind={tab}
      request={(path, init) => api(path, token, init)} upload={(id, file) => uploadPhoto(token, id, file)}
      run={run} done={setMessage} busy={busy} items={items.map(item => ({ id: item.id, name_en: overrides[item.id]?.name_en ?? item.name_en }))} />
      : tab === "inbox" ? <Inbox token={token} run={run} /> : tab === "orders" ? <OrdersDesk request={request} run={run} done={setMessage} busy={busy} />
      : tab === "tables" ? <TablesDesk request={request} run={run} done={setMessage} busy={busy} /> : tab === "reports" ? <Reports token={token} run={run} /> : tab === "site" ? <SiteForm token={token} run={run} done={setMessage} />
      : tab === "rewards" ? <RewardsDesk token={token} run={run} done={setMessage} /> : <>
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
    <input className="admin-search" type="search" placeholder="Search products" aria-label="Search products"
      value={query} onChange={(event) => setQuery(event.target.value)} />
    {!overrides ? <p>Loading…</p> : groups.map((group) => <section key={group} className="admin-group">
      <h2 className="eyebrow">{group}</h2>
      {shown.filter(({ category }) => category === group).map((item) => {
        const edit = overrides[item.id];
        const photo = photoOf(item);
        return <form key={`${item.id}-${edit?.updated_at ?? "printed"}`} className="admin-item" onSubmit={(event) => save(item, event)}>
          <div className="admin-row">
            {photo ? <Photo name={photo} className="admin-thumb" /> : <span className="admin-thumb">No photo</span>}
            <label>Name<input name="name_en" defaultValue={edit?.name_en ?? item.name_en} required /></label>
            <label>Arabic name<input name="name_ar" dir="rtl" defaultValue={edit?.name_ar ?? item.name_ar} required /></label>
            <label className="admin-price">Price (QAR)<input name="price" type="number" min="0" step="0.5" inputMode="decimal"
              defaultValue={edit?.price ?? item.price ?? ""} placeholder={item.price === null ? "Not printed" : undefined} /></label>
            {photo && <label className="admin-price">Homepage position<input name="featured" type="number" min="1" step="1"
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
            <label className="admin-file">{photo ? "Replace photo" : "Add photo"}<input name="photo" type="file" accept="image/*" /></label>
            {edit && <span className="admin-edited">Edited</span>}
            <span className="admin-buttons">
              {item.added && <button className="button secondary" type="button" disabled={busy} onClick={() => remove(item)}>Delete</button>}
              {edit && <button className="button secondary" type="button" disabled={busy} onClick={() => reset(item)}>{item.added ? "Undo edits" : "Use printed"}</button>}
              <button className="button" disabled={busy}>Save</button>
            </span>
          </div>
        </form>;
      })}
    </section>)}
    </>}
    </div>
  </AdminShell>;
}

const tabLabels = { orders: "Orders", tables: "Tables", menu: "Menu", coffee: "Coffee beans", catering: "Catering", wholesale: "Wholesale", site: "Hours & banner", rewards: "Rewards", inbox: "Inbox", reports: "Reports" };
const siteFields = ["hours_en", "hours_ar", "banner_en", "banner_ar"] as const;

function SiteForm({ token, run, done }: { token: string; run: (task: () => Promise<void>) => Promise<void>; done: (message: string) => void }) {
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
    <span className="admin-buttons"><button className="button">Save</button></span>
  </form>;
}

interface RewardCard { phone: string; token: string; stamps: number }

function RewardsDesk({ token, run, done }: { token: string; run: (task: () => Promise<void>) => Promise<void>; done: (message: string) => void }) {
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

  const link = card && `${contact.site}/rewards?card=${card.token}`;
  const whatsapp = link && `https://wa.me/${card.phone}?text=${encodeURIComponent(
    `Your Smaisma stamp card: ${link}\nبطاقة أختام سميسمة: ${link}`)}`;

  return <section className="admin-group">
    <form className="admin-row" onSubmit={find}>
      <label>Customer phone<input type="tel" inputMode="tel" autoComplete="off" value={phone} placeholder="5555 1234"
        onChange={(event) => { setPhone(event.target.value); setCard(undefined); }} /></label>
      <span className="admin-buttons"><button className="button">Find</button></span>
    </form>
    {card !== undefined && <div className="admin-item">
      <p><strong>+{phone}</strong>: {card ? `${card.stamps} of ${target} stamps` : "new customer"}
        {card && card.stamps >= target && <> <span className="admin-edited">Free coffee ready</span></>}</p>
      <span className="admin-buttons">
        <button className="button" type="button" onClick={() => change(1, (row) => `Stamp added: ${row.stamps} of ${target}.`)}>Add stamp</button>
        {card && card.stamps > 0 && <button className="button secondary" type="button"
          onClick={() => change(-1, (row) => `Stamp removed: ${row.stamps} of ${target}.`)}>Remove stamp</button>}
        {card && card.stamps >= target && <button className="button" type="button"
          onClick={() => change(-target, () => "Free coffee redeemed.")}>Redeem free coffee</button>}
      </span>
      {card && link && whatsapp && <>
        <p>Ask the customer to scan this code with their phone camera, or send the link to their WhatsApp. It opens their stamp card. Only someone with the code or link can see it.</p>
        <QRCodeSVG value={link} size={200} marginSize={4} title={`Stamp card QR code for +${card.phone}`} />
        <span className="admin-buttons">
          <a className="button secondary" href={whatsapp} target="_blank" rel="noreferrer"><WhatsAppIcon />Send card link on WhatsApp</a>
          <button className="button secondary" type="button" onClick={() => {
            if (confirm("The old link and QR code will stop working. Make a new link?")) call("reward_new_token", { p_phone: phone }, () => "New link made. Send it to the customer.");
          }}>Make a new link</button>
        </span>
      </>}
    </div>}
  </section>;
}

interface MonthRow { month: string; events: number; wholesale: number; feedback: number; stamps: number; redeemed: number; orders: number; order_total: number }

const reportColumns = { events: "Catering inquiries", wholesale: "Wholesale inquiries", feedback: "Feedback", stamps: "Stamps given", redeemed: "Free coffees redeemed", orders: "Table orders", order_total: "Table order total (QAR)" } as const;

function Reports({ token, run }: { token: string; run: (task: () => Promise<void>) => Promise<void> }) {
  const [rows, setRows] = useState<MonthRow[] | null>(null);

  useEffect(() => {
    void run(async () => setRows(await api("/rest/v1/rpc/monthly_report", token, { method: "POST", body: "{}" })));
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!rows) return <p>Loading…</p>;
  if (!rows.length) return <p>No inquiries, rewards or orders yet.</p>;
  const columns = Object.entries(reportColumns) as [keyof typeof reportColumns, string][];
  return <section className="admin-group">
    <div className="admin-table"><table>
      <caption>Monthly activity</caption>
      <thead><tr><th scope="col">Month</th>{columns.map(([name, label]) => <th key={name} scope="col">{label}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.month}>
        <th scope="row">{new Date(`${row.month}T00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</th>
        {columns.map(([name]) => <td key={name}>{row[name]}</td>)}
      </tr>)}</tbody>
    </table></div>
    <p>Counts messages sent through the website and stamps added here. WhatsApp inquiries and cancelled orders are not included.</p>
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

function Inbox({ token, run }: { token: string; run: (task: () => Promise<void>) => Promise<void> }) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [showHandled, setShowHandled] = useState(false);
  const [kind, setKind] = useState<Message["kind"] | "all">("all");

  useEffect(() => {
    void run(async () => setMessages(await api(`/rest/v1/messages?select=*&order=created_at.desc&handled=is.${showHandled}`, token)));
    // run only changes state, so reloading when the filter changes is enough.
  }, [token, showHandled]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (message: Message) => void run(async () => {
    await api(`/rest/v1/messages?id=eq.${message.id}`, token, { method: "PATCH", body: JSON.stringify({ handled: !message.handled }) });
    setMessages((current) => current?.filter(({ id }) => id !== message.id) ?? null);
  });

  const filtered = messages?.filter(message => kind === "all" || message.kind === kind);
  return <section className="admin-group">
    <div className="admin-row"><label>Inquiry type<select value={kind} onChange={event => setKind(event.target.value as Message["kind"] | "all")}><option value="all">All inquiries</option><option value="events">Catering</option><option value="wholesale">Wholesale</option><option value="feedback">Feedback</option></select></label>
    <label className="admin-check"><input type="checkbox" checked={showHandled} onChange={(event) => setShowHandled(event.target.checked)} />Show handled messages</label></div>
    <p className="admin-featured">Website enquiries sent to the inbox appear here. WhatsApp conversations remain in WhatsApp.</p>
    {!filtered ? <p>Loading…</p> : !filtered.length ? <p>{showHandled ? "No handled messages." : "No new messages."}</p> :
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
      <h1><img src="/brand/smaisma-logo.svg" width={90} height={37} alt="SMAISMA" /> <span>Staff workspace</span></h1>
      {actions && <div className="button-row">{actions}</div>}
    </header>
    {children}
  </main>;
}
