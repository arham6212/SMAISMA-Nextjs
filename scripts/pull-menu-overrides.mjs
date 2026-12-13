// Writes lib/menu-overrides.json from Supabase so the static build ships the admin's latest prices.
import { writeFileSync } from "node:fs";

const file = new URL("../lib/menu-overrides.json", import.meta.url);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  writeFileSync(file, "{}\n");
  console.log("menu overrides: Supabase not configured, using smaisma-menu.json as printed");
} else {
  const response = await fetch(`${url}/rest/v1/menu_overrides?select=*`, { headers: { apikey: key } });
  // Fail the build rather than silently publish printed prices over the admin's edits.
  if (!response.ok) throw new Error(`menu overrides: Supabase returned ${response.status} ${await response.text()}`);
  const rows = await response.json();
  writeFileSync(file, JSON.stringify(Object.fromEntries(rows.map((row) => [row.product_id, row])), null, 2) + "\n");
  console.log(`menu overrides: ${rows.length} product edits applied`);
}
