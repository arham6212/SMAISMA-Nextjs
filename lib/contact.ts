// Public contact details for the Al Wakra Souq café (smaismaqatar.com and Google Maps, checked Dec 2026).
export const contact = {
  phone: "+97466269696",
  phoneLabel: "+974 6626 9696",
  whatsapp: "97470810302",
  instagram: "https://www.instagram.com/smaismaqtr/",
  map: "https://www.google.com/maps/search/?api=1&query=Smaisma+for+specialty+coffee+Souq+Al+Wakrah&query_place_id=ChIJn_-ON9_bRT4R4vFwjb1bc2M",
};

export const whatsappLink = (text?: string) =>
  `https://wa.me/${contact.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
