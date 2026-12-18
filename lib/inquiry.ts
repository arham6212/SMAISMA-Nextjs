import type { Language } from "./catalogue";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const inquiryLive = Boolean(supabaseUrl && supabaseKey);

export async function sendInquiry(kind: string, language: Language, fields: Record<string, string>) {
  if (!supabaseUrl || !supabaseKey) throw new Error("Inquiry inbox not configured");
  const response = await fetch(`${supabaseUrl}/rest/v1/messages`, {
    method: "POST",
    headers: { apikey: supabaseKey, "content-type": "application/json", prefer: "return=minimal" },
    body: JSON.stringify({ kind, language, fields }),
  });
  if (!response.ok) throw new Error(String(response.status));
}
