"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { products, type Product } from "../lib/catalogue";
import { useLocale } from "./ui";

const key = "smaisma.saved-menu";

export function useSavedMenu() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    function read() {
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
        if (Array.isArray(saved)) setIds(products.filter(p => saved.includes(p.id)).map(p => p.id));
      } catch { /* Keep the in-memory list if storage is disabled. */ }
    }
    read();
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);
  function toggle(id: string) {
    const next = ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id];
    setIds(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Session only. */ }
  }
  return { ids, toggle };
}

export function SaveItem({ product, saved, detailed = false }: {
  product: Product; saved: ReturnType<typeof useSavedMenu>; detailed?: boolean;
}) {
  const { localize, t } = useLocale();
  const active = saved.ids.includes(product.id);
  return <button type="button" className={detailed ? "save-detail" : "save-item"} aria-pressed={active}
    aria-label={t(`Save ${localize(product.name)}`, `حفظ ${localize(product.name)}`)}
    onClick={() => saved.toggle(product.id)}>
    <Heart size={18} fill={active ? "currentColor" : "none"} aria-hidden="true" />
    {detailed && (active ? t("Saved", "محفوظ") : t("Save", "حفظ"))}
  </button>;
}
