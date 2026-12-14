import type { MetadataRoute } from "next";
import { contact } from "../lib/contact";

export default function robots(): MetadataRoute.Robots {
  // The admin deployment serves a copy of the customer site; keep it out of search.
  if (process.env.APP_FLAVOR === "admin") return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }, sitemap: `${contact.site}/sitemap.xml` };
}
