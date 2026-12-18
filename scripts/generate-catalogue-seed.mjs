// Generates a deterministic, non-destructive seed migration from the checked-in catalogue.
// Only reads data declarations; never starts the app or connects to a database.
import { readFileSync, writeFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const root = new URL("../", import.meta.url);
const read = file => readFileSync(new URL(file, root), "utf8");
function declarations(file, names) {
  const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
  const found = new Map();
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      const name = declaration.name.getText(source);
      if (names.includes(name) && declaration.initializer) {
        found.set(name, declaration.initializer.getText(source));
      }
    }
  }
  if (names.some(name => !found.has(name))) throw new Error("Missing seed declarations in " + file);
  const code = [...found].map(([name, value]) => "const " + name + " = " + value + ";").join("\n") +
    "\nresult = {" + names.join(",") + "};";
  const context = { result: null };
  runInNewContext(ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, context, { timeout: 1000 });
  return context.result;
}
const { products, ...metadata } = JSON.parse(read("smaisma-menu.json"));
const { productImages, categoryPresentation, printedFeatured } = declarations("lib/catalogue.ts", ["productImages", "categoryPresentation", "printedFeatured"]);
const { arabicDescriptions } = declarations("lib/menu-copy.ts", ["arabicDescriptions"]);
const { baseCoffeeOrigins } = declarations("lib/coffee-beans.ts", ["originGuide", "baseCoffeeOrigins"]);
const { baseCateringPlans } = declarations("lib/catering.ts", ["baseCateringPlans"]);
const { defaultHours } = declarations("lib/site-settings.ts", ["defaultHours"]);

if (new Set(products.map(p => p.id)).size !== products.length) throw new Error("Duplicate catalogue IDs");
const quote = value => value == null ? "null" : "'" + String(value).replaceAll("'", "''") + "'";
const json = value => quote(JSON.stringify(value)) + "::jsonb";
const row = (p, i) => "(" + [
  quote(p.id), quote(p.category), quote(p.kind), quote(p.name), quote(p.arabicName),
  quote(p.description), quote(arabicDescriptions[p.id] ?? p.description),
  p.price == null ? "null" : String(p.price), quote(p.visual.photograph ?? productImages[p.visual.assetKey]),
  json(p), String(i),
].join(", ") + ")";
const commerce = [
  ["menu", "metadata", { ...metadata, categoryPresentation, featured: printedFeatured }],
  ...baseCoffeeOrigins.map(origin => ["coffee-origin", origin.id, origin]),
  ...baseCateringPlans.map(plan => ["catering", plan.id, plan]),
  ["wholesale", "supply", {}],
];
const sql = [
  "-- Existing SMAISMA catalogue, imported without overwriting staff edits.",
  "-- Full original product profiles retain recipe/claim verification and reference estimates.",
  "-- Coffee origin profiles do not imply real stock; no coffee lots or prices are invented.",
  "alter table public.menu_products add column if not exists details jsonb check (details is null or jsonb_typeof(details) = 'object');",
  "alter table public.menu_products add column if not exists sort_order integer check (sort_order is null or sort_order >= 0);",
  "alter table public.commerce_catalogue drop constraint if exists commerce_catalogue_kind_check;",
  "alter table public.commerce_catalogue add constraint commerce_catalogue_kind_check check (kind in ('coffee', 'catering', 'wholesale', 'coffee-origin', 'menu'));",
  "grant select on public.menu_products to anon, authenticated;",
  "grant insert, update, delete on public.menu_products to authenticated;",
  "insert into public.menu_products (id, category, kind, name_en, name_ar, description_en, description_ar, price, photo_url, details, sort_order) values",
  products.map(row).join(",\n"),
  "on conflict (id) do nothing;",
  "insert into public.commerce_catalogue (kind, id, data) values",
  commerce.map(([kind, id, data]) => "(" + [quote(kind), quote(id), json(data)].join(", ") + ")").join(",\n"),
  "on conflict (kind, id) do nothing;",
  "update public.site_settings set hours_en = coalesce(hours_en, " + quote(defaultHours.en) + "), hours_ar = coalesce(hours_ar, " + quote(defaultHours.ar) + ") where id = 1;",
  "",
].join("\n");
const target = process.argv[2];
if (!target) throw new Error("Pass the migration file path.");
writeFileSync(target, sql);
console.log("Generated " + products.length + " menu products and " + commerce.length + " catalogue records.");
