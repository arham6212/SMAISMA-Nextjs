import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminMenu, type AdminItem } from "../../components/admin";
import { arabicDescription, defaultFeatured, findProduct, menuDataset } from "../../lib/catalogue";

export const metadata: Metadata = { title: "Menu admin", robots: { index: false, follow: false } };

export default function AdminPage() {
  // The customer deployment never serves admin; only the deployment built with APP_FLAVOR=admin does.
  if (process.env.APP_FLAVOR !== "admin") notFound();
  const items: AdminItem[] = menuDataset.products.map((item) => ({
    id: item.id,
    category: menuDataset.categories.find(({ id }) => id === item.category)?.name ?? item.category,
    name_en: item.name,
    name_ar: item.arabicName,
    description_en: item.description,
    description_ar: arabicDescription(item.id) ?? item.description,
    price: item.price,
    available: item.available !== false,
    listed: item.listedOnMenu,
    featured: defaultFeatured[item.id] ?? null,
    photo: findProduct(item.id)?.image ?? item.visual.photograph,
  }));
  return <AdminMenu items={items} categories={menuDataset.categories} />;
}
