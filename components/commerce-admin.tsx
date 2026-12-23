"use client";

import { useEffect, useState, type FormEvent } from "react";
import { coffeeOriginGuides, type CoffeeLot } from "../lib/coffee-beans";
import { baseCateringPlans, type CateringPlan } from "../lib/catering";
import type { CommerceKind, CommerceRow, WholesaleSettings } from "../lib/commerce";
import type { Translation } from "../lib/catalogue";
import { Photo } from "./ui";

type Props = {
  kind: CommerceKind;
  request: (path: string, init?: RequestInit) => Promise<unknown>;
  upload: (id: string, file: File) => Promise<string>;
  run: (task: () => Promise<void>) => Promise<void>;
  done: (message: string) => void;
  busy: boolean;
  items: { id: string; name_en: string }[];
};
type PlanEdit = Omit<CateringPlan, "id">;
const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const pair = (form: FormData, name: string): Translation | undefined => {
  const en = field(form, name + "_en"), ar = field(form, name + "_ar");
  return en || ar ? [en || ar, ar || en] : undefined;
};
const dirtyForms = () => document.querySelectorAll<HTMLElement>(".admin-item form[data-dirty], form.admin-item[data-dirty]");
export const hasUnsaved = () => dirtyForms().length > 0;
/** Forms are marked data-dirty while staff type, and replaced once saved. Agreeing to leave clears the marks, so staff are asked once. */
export function mayDiscard(question = "You have unsaved changes. Leave without saving?") {
  if (!hasUnsaved()) return true;
  if (!confirm(question)) return false;
  dirtyForms().forEach((form) => { delete form.dataset.dirty; });
  return true;
}
function Bilingual({ name, label, value, required = false, multiline = false }: { name: string; label: string; value?: Translation; required?: boolean; multiline?: boolean }) {
  return <div className="admin-field-pair">
    {[["en", "English"], ["ar", "Arabic"]].map(([lang, language], i) => <label key={lang}>{label} · {language}
      {multiline ? <textarea name={name + "_" + lang} defaultValue={value?.[i]} required={required} dir={lang === "ar" ? "rtl" : "ltr"} rows={3} />
        : <input name={name + "_" + lang} defaultValue={value?.[i]} required={required} dir={lang === "ar" ? "rtl" : "ltr"} />}
    </label>)}
  </div>;
}

export function CommerceAdmin({ kind, request, upload, run, done, busy, items }: Props) {
  const [rows, setRows] = useState<CommerceRow[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const choices = kind === "coffee" ? coffeeOriginGuides : kind === "catering" ? baseCateringPlans : [{ id: "supply", name: ["Wholesale supply", "توريد الجملة"] }];
  const [selected, setSelected] = useState(choices[0].id);
  const load = () => void run(async () => {
    setLoadFailed(false);
    try { setRows(await request("/rest/v1/commerce_catalogue?select=*&kind=eq." + kind) as CommerceRow[]); }
    catch (error) { setLoadFailed(true); throw error; }
  });
  useEffect(load, [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  const row = rows?.find(item => item.id === selected);
  const save = (build: () => Promise<unknown>) => void run(async () => {
    const data = await build();
    const [saved] = await request("/rest/v1/commerce_catalogue?on_conflict=kind,id", {
      method: "POST", headers: { prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({ kind, id: selected, data, updated_at: new Date().toISOString() }),
    }) as CommerceRow[];
    if (!saved) throw new Error("Nothing saved. Check staff permissions.");
    setRows(current => [...(current ?? []).filter(item => item.id !== selected), saved]);
    done("Saved. Publish changes to update the customer site.");
  });
  const reset = () => {
    if (!confirm("Remove the saved details and restore the website defaults?")) return;
    if (kind !== "coffee") {
      const defaults = kind === "catering" ? baseCateringPlans.find(plan => plan.id === selected) : {};
      save(async () => defaults);
      return;
    }
    void run(async () => {
      await request("/rest/v1/commerce_catalogue?kind=eq." + kind + "&id=eq." + selected, { method: "DELETE" });
      setRows(current => current?.filter(item => item.id !== selected) ?? []);
      done("Defaults restored. Publish changes to update the customer site.");
    });
  };
  return <section className="admin-commerce">
    <header><h2>{kind === "coffee" ? "Retail coffee catalogue" : kind === "catering" ? "Catering packages" : "Wholesale supply"}</h2>
      <p>{kind === "coffee" ? "Add verified lot details, actual packet photos and bag prices to each origin guide." : kind === "catering" ? "Edit service packages, sample menus, pricing and availability." : "Set the public supply terms shown to cafés, retailers and other business customers."} Saved changes go live after publishing.</p></header>
    {loadFailed ? <div className="admin-item"><p>Catalogue unavailable. Check that the commerce catalogue migration has been applied.</p><button type="button" className="button secondary" disabled={busy} onClick={load}>Retry</button></div> : !rows ? <p role="status">Loading catalogue…</p> : <>
      {kind !== "wholesale" && <div className="admin-commerce-select" aria-label="Select catalogue entry">{choices.map(choice => <button type="button" key={choice.id} disabled={busy} aria-pressed={selected === choice.id} onClick={() => { if (mayDiscard()) setSelected(choice.id); }}><strong>{choice.name[0]}</strong><span>{rows.some(item => item.id === choice.id) ? "Saved in catalogue" : kind === "coffee" ? "Origin guide" : "Website default"}</span></button>)}</div>}
      <div key={selected + (row?.updated_at ?? "default")}>
        {kind === "coffee" ? <CoffeeEditor originId={selected} lot={row?.data as CoffeeLot | undefined} save={save} upload={upload} busy={busy} />
          : kind === "catering" ? <CateringEditor plan={{ ...baseCateringPlans.find(plan => plan.id === selected)!, ...(row?.data as PlanEdit | undefined) }} items={items} save={save} upload={upload} busy={busy} />
          : <WholesaleEditor value={row?.data as WholesaleSettings | undefined} save={save} busy={busy} />}
      </div>
      {row && <button type="button" className="button secondary admin-reset" disabled={busy} onClick={reset}>Restore website defaults</button>}
    </>}
  </section>;
}
type Save = (build: () => Promise<unknown>) => void;
type Upload = Props["upload"];

function CoffeeEditor({ originId, lot, save, upload, busy }: { originId: string; lot?: CoffeeLot; save: Save; upload: Upload; busy: boolean }) {
  const [bags, setBags] = useState(() => lot?.bags.length ? lot.bags.map(bag => ({ grams: String(bag.grams), price: bag.price == null ? "" : String(bag.price) })) : [{ grams: "250", price: "" }]);
  const [error, setError] = useState("");
  const origin = coffeeOriginGuides.find(item => item.id === originId)!;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const priced = bags.map(bag => ({ grams: Number(bag.grams), price: bag.price.trim() === "" ? null : Number(bag.price) }));
    if (priced.some(bag => !Number.isInteger(bag.grams) || bag.grams <= 0 || (bag.price !== null && (!Number.isFinite(bag.price) || bag.price < 0))) || new Set(priced.map(bag => bag.grams)).size !== priced.length) return setError("Enter valid weights and prices, without duplicate weights.");
    setError("");
    save(async () => {
      const photo = form.get("photo");
      const names = ["region", "producer", "process", "roast"] as const;
      const notes = Array.from({ length: 5 }, (_, i) => pair(form, "note" + i)).filter((note): note is Translation => !!note);
      const data: CoffeeLot = {
        name: pair(form, "name")!, available: form.has("available"), bags: priced,
        ...Object.fromEntries(names.map(name => [name, pair(form, name)])),
        ...Object.fromEntries(["variety", "elevation", "harvest", "roastDate"].map(name => [name, field(form, name) || undefined])),
        notes: notes.length ? notes : undefined,
        image: photo instanceof File && photo.size ? await upload("bean-" + originId, photo) : form.has("removeImage") ? undefined : lot?.image,
      };
      return data;
    });
  };
  return <form className="admin-item admin-commerce-form" onSubmit={submit}>
    <div className="admin-commerce-title"><div><h3>{origin.name[0]}</h3><p>{lot ? lot.available ? "Available for enquiries" : "Unavailable" : "Origin guide only · no verified lot yet"}</p></div><label className="admin-check"><input name="available" type="checkbox" defaultChecked={lot?.available ?? false} />Available</label></div>
    <fieldset><legend>Product details</legend><Bilingual name="name" label="Coffee name" value={lot?.name ?? origin.name} required />
      <Bilingual name="region" label="Growing region" value={lot?.region} /><Bilingual name="producer" label="Farm / producer" value={lot?.producer} />
      <div className="admin-field-pair"><label>Variety<input name="variety" defaultValue={lot?.variety} /></label><label>Elevation<input name="elevation" defaultValue={lot?.elevation} placeholder="e.g. 1,800 m" /></label></div>
      <Bilingual name="process" label="Processing method" value={lot?.process} /><Bilingual name="roast" label="Roast profile" value={lot?.roast} />
      <div className="admin-field-pair"><label>Harvest<input name="harvest" defaultValue={lot?.harvest} /></label><label>Roast date<input name="roastDate" type="date" defaultValue={lot?.roastDate} /></label></div>
    </fieldset>
    <fieldset><legend>Tasting notes</legend><p>Enter actual lot notes. Blank fields retain the educational origin guide.</p>{Array.from({ length: 5 }, (_, i) => <Bilingual key={i} name={"note" + i} label={"Note " + (i + 1)} value={lot?.notes?.[i]} />)}</fieldset>
    <fieldset><legend>Retail bag sizes & prices</legend><p>Leave the price blank for quote-only enquiries. Prices are in QAR.</p>
      {bags.map((bag, i) => <div className="admin-bag-row" key={i}><label>Weight (g)<input type="number" min="1" step="1" required value={bag.grams} onChange={e => setBags(prev => prev.map((item, index) => index === i ? { ...item, grams: e.target.value } : item))} /></label><label>Price (QAR)<input type="number" min="0" step=".01" value={bag.price} onChange={e => setBags(prev => prev.map((item, index) => index === i ? { ...item, price: e.target.value } : item))} /></label><button type="button" className="button secondary" disabled={bags.length === 1 || busy} onClick={() => setBags(prev => prev.filter((_, index) => index !== i))} aria-label={"Remove bag size " + (i + 1)}>Remove</button></div>)}
      <button type="button" className="button secondary" disabled={busy} onClick={() => setBags(prev => [...prev, { grams: "", price: "" }])}>Add bag size</button>
      {error && <p role="alert" className="admin-status">{error}</p>}
    </fieldset>
    <fieldset><legend>Coffee packet photo</legend><div className="admin-row"><Photo name={lot?.image ?? "beans/packet"} className="admin-thumb" /><label>Upload actual packet<input type="file" accept="image/*" name="photo" /></label></div>{lot?.image && <label className="admin-check"><input type="checkbox" name="removeImage" />Use illustrative packet instead</label>}</fieldset>
    <button className="button" disabled={busy}>{busy ? "Saving…" : "Save coffee lot"}</button>
  </form>;
}

function CateringEditor({ plan, items, save, upload, busy }: { plan: CateringPlan; items: Props["items"]; save: Save; upload: Upload; busy: boolean }) {
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState(plan.menu.map(id => id === "v60" ? "filtered-coffee" : id));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save(async () => {
      const photo = form.get("photo");
      const data: PlanEdit = {
        name: pair(form, "name")!, description: pair(form, "description")!, suitableFor: pair(form, "suitableFor")!,
        available: form.has("available"), priceFrom: field(form, "priceFrom") ? Number(field(form, "priceFrom")) : undefined,
        guests: pair(form, "guests"), duration: pair(form, "duration"), inclusions: pair(form, "inclusions"),
        menu, image: photo instanceof File && photo.size ? await upload("catering-" + plan.id, photo) : plan.image,
      };
      return data;
    });
  };
  return <form className="admin-item admin-commerce-form" onSubmit={submit}>
    <div className="admin-commerce-title"><h3>{plan.name[0]}</h3><label className="admin-check"><input name="available" type="checkbox" defaultChecked={plan.available !== false} />Accept enquiries</label></div>
    <fieldset><legend>Package information</legend><Bilingual name="name" label="Name" value={plan.name} required /><Bilingual name="description" label="Description" value={plan.description} multiline required /><Bilingual name="suitableFor" label="Suitable for" value={plan.suitableFor} required /></fieldset>
    <fieldset><legend>Service details</legend><label>Starting package price (QAR)<input name="priceFrom" type="number" min="0" step=".01" defaultValue={plan.priceFrom} placeholder="Custom quote" /></label><Bilingual name="guests" label="Guest capacity" value={plan.guests} /><Bilingual name="duration" label="Service duration" value={plan.duration} /><Bilingual name="inclusions" label="Inclusions" value={plan.inclusions} multiline /></fieldset>
    <fieldset><legend>Sample menu ({menu.length} selected)</legend><label>Search menu<input type="search" value={search} onChange={e => setSearch(e.target.value)} /></label><div className="admin-menu-options">{items.filter(item => item.name_en.toLowerCase().includes(search.toLowerCase())).map(item => <label className="admin-check" key={item.id}><input type="checkbox" checked={menu.includes(item.id)} onChange={e => setMenu(current => e.target.checked ? [...current, item.id] : current.filter(id => id !== item.id))} />{item.name_en}</label>)}</div></fieldset>
    <fieldset><legend>Package photo</legend><div className="admin-row"><Photo name={plan.image} className="admin-thumb" /><label>Replace photo<input name="photo" type="file" accept="image/*" /></label></div></fieldset>
    <button className="button" disabled={busy}>{busy ? "Saving…" : "Save catering package"}</button>
  </form>;
}

function WholesaleEditor({ value, save, busy }: { value?: WholesaleSettings; save: Save; busy: boolean }) {
  return <form className="admin-item admin-commerce-form" onSubmit={event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save(async () => ({
      minimumKg: field(form, "minimumKg") ? Number(field(form, "minimumKg")) : undefined,
      leadTime: pair(form, "leadTime"), supplyTerms: pair(form, "supplyTerms"),
    }));
  }}>
    <fieldset><legend>Supply & ordering</legend><label>Minimum order (kg)<input name="minimumKg" type="number" min=".01" step=".01" defaultValue={value?.minimumKg} placeholder="Discuss on enquiry" /></label>
      <Bilingual name="leadTime" label="Typical lead time" value={value?.leadTime} /><Bilingual name="supplyTerms" label="Supply terms" value={value?.supplyTerms} multiline /></fieldset>
    <button className="button" disabled={busy}>{busy ? "Saving…" : "Save wholesale settings"}</button>
  </form>;
}
