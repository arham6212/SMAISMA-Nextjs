// Writes catalogue and site settings snapshots from Supabase so the static build ships staff edits.
import { writeFileSync } from "node:fs";

const overridesFile = new URL("../lib/menu-overrides.json", import.meta.url);
const productsFile = new URL("../lib/menu-products.json", import.meta.url);
const settingsFile = new URL("../lib/site-settings.json", import.meta.url);
const commerceFile = new URL("../lib/commerce-catalogue.json", import.meta.url);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

async function read(table, order) {
  const response = await fetch(`${url}/rest/v1/${table}?select=*&order=${order}`, { headers: { apikey: key } });
  // Fail the build rather than silently publish the printed menu over the admin's edits.
  if (!response.ok) throw new Error(`${table}: Supabase returned ${response.status} ${await response.text()}`);
  return response.json();
}

if (!url || !key) {
  writeFileSync(overridesFile, "{}\n");
  writeFileSync(productsFile, "[]\n");
  writeFileSync(settingsFile, "{}\n");
  writeFileSync(commerceFile, "[]\n");
  console.log("menu: Supabase not configured, using smaisma-menu.json as printed");
} else {
  const [overrides, products, [settings = {}], commerce] = await Promise.all([
    read("menu_overrides", "product_id"), read("menu_products", "sort_order.asc.nullslast,created_at.asc,id.asc"), read("site_settings", "id"), read("commerce_catalogue", "kind,id"),
  ]);
  writeFileSync(overridesFile, JSON.stringify(Object.fromEntries(overrides.map((row) => [row.product_id, row])), null, 2) + "\n");
  writeFileSync(productsFile, JSON.stringify(products, null, 2) + "\n");
  writeFileSync(settingsFile, JSON.stringify(settings, null, 2) + "\n");
  writeFileSync(commerceFile, JSON.stringify(commerce, null, 2) + "\n");
  console.log(`menu: ${overrides.length} product edits and ${products.length} catalogue products applied`);
}
