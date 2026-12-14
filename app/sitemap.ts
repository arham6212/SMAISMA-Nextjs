import type { MetadataRoute } from "next";
import { contact } from "../lib/contact";
import { generateStaticParams } from "./[[...slug]]/page";

// Every customer page the build renders, minus old reward links that only redirect.
export default function sitemap(): MetadataRoute.Sitemap {
  return generateStaticParams()
    .map(({ slug }) => slug.join("/"))
    .filter((path) => !path.startsWith("rewards/"))
    .map((path) => ({ url: `${contact.site}/${path}`.replace(/\/$/, "") }));
}
