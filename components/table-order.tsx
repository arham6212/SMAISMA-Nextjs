"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { parseMenuOrder, parseOrderDraft } from "../lib/menu-order";
import { isUuid } from "../lib/orders";
import { resetTableSelection, menuOrderStorageKey, orderDraftStorageKey } from "./menu-order";
import { useLocale } from "./ui";

const legacyCartKey = (token: string) => `smaisma-table-cart-${token}`;
const legacyNoteKey = (token: string) => `smaisma-table-note-${token}`;

function migrateLegacyTableCart(token: string) {
  try {
    const existingCart = parseMenuOrder(localStorage.getItem(menuOrderStorageKey) ?? "[]");
    if (!existingCart.length) {
      const legacyCart = parseMenuOrder(localStorage.getItem(legacyCartKey(token)) ?? "[]");
      if (legacyCart.length) {
        localStorage.setItem(menuOrderStorageKey, JSON.stringify(legacyCart));
        localStorage.removeItem(legacyCartKey(token));
      }
    }
    const legacyNote = localStorage.getItem(legacyNoteKey(token))?.trim();
    if (legacyNote) {
      const draft = parseOrderDraft(localStorage.getItem(orderDraftStorageKey) ?? "{}");
      if (!draft.note.trim()) {
        localStorage.setItem(orderDraftStorageKey, JSON.stringify({ ...draft, note: legacyNote.slice(0, 300) }));
        localStorage.removeItem(legacyNoteKey(token));
      }
    }
  } catch {
    /* Storage is optional. */
  }
}

/** Legacy /table?t=<token> entry point: forwards scanned table QR codes into the unified /menu ordering flow. */
export function TableOrder() {
  const { t } = useLocale();
  const [state, setState] = useState<"checking" | "missing">("checking");

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("t");
    if (!isUuid(token)) {
      resetTableSelection();
      setState("missing");
      return;
    }
    migrateLegacyTableCart(token);
    window.location.replace(`/menu?t=${encodeURIComponent(token)}`);
  }, []);

  if (state === "checking") {
    return (
      <section className="container inner-page table-page" aria-labelledby="table-order-title">
        <div className="page-title">
          <h1 id="table-order-title">{t("Opening the menu…", "جارٍ فتح القائمة…")}</h1>
        </div>
        <p role="status">{t("Taking you straight to the menu for your table.", "ننقلك مباشرة إلى القائمة الخاصة بطاولتك.")}</p>
      </section>
    );
  }

  return (
    <section className="container inner-page table-page" aria-labelledby="table-order-title">
      <div className="page-title">
        <h1 id="table-order-title">{t("Scan your table's code", "امسح رمز طاولتك")}</h1>
      </div>
      <p>{t("To order directly to your table, scan the QR code on your table. You can also browse the menu and enter your table number when ordering.", "للطلب مباشرة إلى طاولتك، امسح رمز QR على طاولتك. كما يمكنك تصفّح القائمة وإدخال رقم طاولتك عند الطلب.")}</p>
      <div className="button-row">
        <Link className="button" href="/menu">{t("Open menu", "افتح القائمة")}</Link>
        <Link className="button secondary" href="/order">{t("Your order", "طلبك")}</Link>
      </div>
    </section>
  );
}
