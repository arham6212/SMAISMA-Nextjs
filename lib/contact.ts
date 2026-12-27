// Public contact details for the Al Wakra Souq café (smaismaqatar.com and Google Maps, checked Dec 2026).
export const contact = {
  phone: "+97466269696",
  phoneLabel: "+974 6626 9696",
  whatsapp: "97470810302",
  email: "info@smaismaqatar.com",
  instagram: "https://www.instagram.com/smaismaqtr/",
  // The admin runs on its own domain, so reward links name the customer site.
  site: "https://smaisma.vercel.app",
  map: "https://www.google.com/maps/search/?api=1&query=Smaisma+for+specialty+coffee+Souq+Al+Wakrah&query_place_id=ChIJn_-ON9_bRT4R4vFwjb1bc2M",
};

export const whatsappLink = (text?: string) =>
  `https://wa.me/${contact.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/** Staff scan this same link as a QR code, so the staff app reads its card token. */
export const rewardCardLink = (token: string) => `${contact.site}/rewards?card=${token}`;

// Customer phone as stored on reward cards: digits only, with Qatar's 974 added to local 8-digit numbers.
export function normalizePhone(input: string) {
  const digits = input.replace(/\D/g, "").replace(/^00/, "");
  return digits.length === 8 ? `974${digits}` : digits;
}
