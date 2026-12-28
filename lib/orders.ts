import type { Product, Translation } from "./catalogue";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const ordersLive = Boolean(url && key);

export type OrderStatus = "new" | "preparing" | "served" | "cancelled";
/** Reason ids match the check on orders.cancel_reason and the staff app. */
export const cancelReasons = {
  sold_out: "Item sold out",
  customer: "Customer asked",
  duplicate: "Sent twice",
  closed: "Closed or too busy",
  not_collected: "Not collected",
  fake: "Fake or test order",
  other: "Other",
};
export type CancelReason = keyof typeof cancelReasons;
export type OrderOptions = Record<string, string>;
export interface OrderLine { id: string; name: string; name_ar: string; quantity: number; price: number; options: OrderOptions }
export interface CustomerOrder {
  id: string;
  number: number;
  table: string;
  items: OrderLine[];
  total: number;
  status: OrderStatus;
  customer_name?: string | null;
  fulfilment?: "dine-in" | "pickup";
  scanned_table_name?: string | null;
  /** Only the reasons that help the customer; the database hides the others. */
  cancel_reason?: CancelReason | null;
}
const cancelledCopy: Partial<Record<CancelReason, Translation>> = {
  sold_out: ["Cancelled because an item sold out. Please ask our staff.", "أُلغي لنفاد أحد الأصناف. يرجى سؤال موظفينا."],
  customer: ["Cancelled at your request.", "أُلغي بناءً على طلبك."],
  duplicate: ["Cancelled because it was sent twice.", "أُلغي لأنه أُرسل مرتين."],
  closed: ["Cancelled because we can’t take more orders right now. Please ask our staff.", "أُلغي لأننا لا نستطيع استقبال المزيد من الطلبات الآن. يرجى سؤال موظفينا."],
};
export const cancelledText = (reason?: CancelReason | null): Translation =>
  (reason && cancelledCopy[reason]) || ["Cancelled. Please ask our staff.", "أُلغي. يرجى سؤال موظفينا."];
export interface TableMenu { table: string; prices: Record<string, number> }

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string | null | undefined): value is string => typeof value === "string" && uuidPattern.test(value);

/** Calls a public Supabase function. Rejections carry the function's error code, e.g. "too_many_orders". */
export async function callOrders<T>(name: string, body: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    signal, method: "POST", headers: { apikey: key!, "content-type": "application/json" }, body: JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok) throw new Error((() => { try { return JSON.parse(text).message; } catch { return ""; } })() || `Request failed (${response.status})`);
  return (text ? JSON.parse(text) : null) as T;
}

interface Choice { id: string; label: Translation; price?: number; color?: string }
export interface ChoiceGroup { id: string; label: Translation; choices: Choice[]; /** Shown first; the customer may keep it (optional) or must replace it (required). */ prompt?: Translation; required?: boolean }

const optionLabels: Record<string, Translation> = {
  hot: ["Hot", "ساخن"], iced: ["Iced", "مثلج"], small: ["Small", "صغير"], medium: ["Medium", "وسط"], large: ["Large", "كبير"],
  Lotus: ["Lotus", "لوتس"], Nutella: ["Nutella", "نوتيلا"], Pistachio: ["Pistachio", "فستق"],
};
export const optionLabel = (id: string): Translation => {
  if (typeof id !== "string" || !id.trim()) return ["Unknown", "غير معروف"];
  return Object.hasOwn(optionLabels, id) ? optionLabels[id] : [id[0].toUpperCase() + id.slice(1), id];
};

/** The choices a barista needs before making this item. Priced extras are left to staff until the café confirms them. */
export function choiceGroups({ source, flavors }: Product): ChoiceGroup[] {
  const groups: ChoiceGroup[] = [];
  const temperatures = [...new Set(source.customerConfirmed?.temperatures ?? source.variants.map(({ temperature }) => temperature))]
    .filter((temperature) => temperature === "hot" || temperature === "iced");
  if (temperatures.length > 1) groups.push({ id: "temperature", label: ["Hot or iced", "ساخن أو مثلج"], choices: temperatures.map((id) => ({ id, label: optionLabel(id) })) });
  if (flavors) groups.push({ id: "flavor", label: ["Flavor", "النكهة"], prompt: ["No added flavor", "بدون نكهة إضافية"], choices: flavors.map(({ id, name, color }) => ({ id, label: name, color })) });
  for (const option of source.options) {
    const choices: unknown[] = option.choices;
    if (option.name === "Size") groups.push({ id: "size", label: ["Size", "الحجم"], choices: (choices as { id: string; price: number }[]).map(({ id, price }) => ({ id, price, label: optionLabel(id) })) });
    // No default topping: some contain nuts, so the customer picks one on purpose.
    if (option.name === "Topping" && choices.length) groups.push({ id: "topping", label: ["Topping", "الإضافة"], required: true, prompt: ["Choose a topping", "اختر الإضافة"], choices: (choices as string[]).map((id) => ({ id, label: optionLabel(id) })) });
  }
  return groups;
}
