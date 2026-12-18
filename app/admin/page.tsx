import type { Metadata } from "next";
import { AdminMenu, type AdminItem } from "../../components/admin";
import { arabicDescription, defaultFeatured, isPrintedProduct, menuDataset, productImage } from "../../lib/catalogue";

export const metadata: Metadata = { title: "SMAISMA admin", robots: { index: false, follow: false } };

export default function AdminPage() {
  const items: AdminItem[] = menuDataset.products.filter(item => isPrintedProduct(item.id)).map((item) => ({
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
    photo: productImage(item) ?? null,
  }));
  return <AdminMenu items={items} categories={menuDataset.categories} />;
}
