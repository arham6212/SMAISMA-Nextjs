import snapshot from "./commerce-catalogue.json";
import type { Translation } from "./catalogue";

export type CommerceKind = "coffee" | "catering" | "wholesale";
export type CatalogueKind = CommerceKind | "coffee-origin" | "menu";
export type CommerceRow = { kind: CatalogueKind; id: string; data: unknown; updated_at: string };

export function commerceValue<T>(kind: CatalogueKind, id: string): T | undefined {
  return (snapshot as CommerceRow[]).find(row => row.kind === kind && row.id === id)?.data as T | undefined;
}

export interface WholesaleSettings {
  minimumKg?: number;
  leadTime?: Translation;
  supplyTerms?: Translation;
}

export const wholesaleSettings = commerceValue<WholesaleSettings>("wholesale", "supply") ?? {};
