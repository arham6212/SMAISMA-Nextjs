import saved from "./site-settings.json";

export interface SiteSettings {
  hours_en: string | null;
  hours_ar: string | null;
  banner_en: string | null;
  banner_ar: string | null;
  updated_at: string;
}

export const siteSettings: Partial<SiteSettings> = saved;
export const defaultHours = { en: "Open daily, 12 PM to 12 AM", ar: "مفتوح يومياً من ١٢ ظهراً حتى ١٢ منتصف الليل" };
