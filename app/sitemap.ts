import type { MetadataRoute } from "next";
import { contact } from "../lib/contact";
import { generateStaticParams } from "./[[...slug]]/page";

// Every customer page the build renders, minus old reward links that only redirect and the table order page (it needs a table's code).
export default function sitemap(): MetadataRoute.Sitemap {
  return generateStaticParams()
    .map(({ slug }) => slug.join("/"))
    .filter((path) => !path.startsWith("rewards/") && path !== "table")
    .map((path) => ({ url: `${contact.site}/${path}`.replace(/\/$/, "") }));
}
