import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { FlavoredSmaisma, Smaisma } from "../../components/smaisma";
import { categories, findProduct, products, resolveCategory } from "../../lib/catalogue";
import { pages, pageTitle } from "../../lib/titles";
import { findCoffeeOrigin } from "../../lib/coffee-beans";

const retiredRewardPaths = ["rewards/claim", "rewards/redeem", "rewards/voucher"];

export function generateStaticParams() {
  const paths = ["", ...Object.keys(pages), ...retiredRewardPaths, ...categories.map(({ id }) => "menu/" + id),
    ...products.flatMap(({ id, preparation, icedPreparation }) => [
      `product/${id}`,
      ...(preparation ? [`prepare/${id}`] : []),
      ...(preparation && icedPreparation ? [`prepare/${id}/hot`, `prepare/${id}/iced`] : []),
    ])];
  return paths.map((path) => ({ slug: path ? path.split("/") : [] }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }): Promise<Metadata> {
  const slug = (await params).slug ?? [];
  if (!slug.length) return {
    description: "Visit SMAISMA at Al Wakra Souq, Qatar. Browse the café menu, discover coffee beans and enquire about wholesale supply or catering.",
    openGraph: { siteName: "SMAISMA", type: "website", images: ["/images/home/espresso.webp"] },
  };
  const title = pageTitle(slug)?.[0];
  const [section, id] = slug;
  const product = (section === "product" || section === "prepare") ? findProduct(id) : undefined;
  const category = section === "menu" ? categories.find((item) => item.id === resolveCategory(id)) : undefined;
  const origin = section === "beans" ? findCoffeeOrigin(id) : undefined;
  const description = origin ? `${origin.name[0]} coffee origin guide: ${origin.headline[0]}. Enquire about current coffee lots at SMAISMA.` : section === "beans" ? "Explore specialty coffee origins and enquire about coffee beans at SMAISMA, Qatar." : section === "wholesale" ? "Specialty coffee bean supply enquiries for cafés, retailers and hospitality businesses in Qatar." : section === "privacy" ? "Privacy Policy for SMAISMA Staff, the internal Android application operated by SMAISMA at Al Wakra Souq, Qatar." : section === "terms" ? "Terms for ordering, stamp cards and enquiries at SMAISMA, and how the café uses your information." : product ? `${product.name[0]}: ${product.profile[0]}` :
    category ? `${category.name[0]} at SMAISMA, Al Wakra Souq. See the full menu with prices.` : undefined;
  const image = origin?.lot?.image ?? (origin ? "beans/packet" : undefined) ?? product?.image ?? category?.image ?? (["beans", "wholesale"].includes(section) ? "wholesale" : undefined);
  const ogImage = image && (image.startsWith("https://") ? image : `/images/${image}.webp`);
  return { ...(section === "table" && { robots: { index: false } }), ...(title && { title }), ...(description && { description }),
    ...(ogImage && { openGraph: { siteName: "SMAISMA", type: "website", images: [ogImage] } }) };
}

export default async function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
  const slug = (await params).slug ?? [];
  if (retiredRewardPaths.includes(slug.join("/"))) redirect("/rewards");
  const [section, id, variant] = slug;
  const product = findProduct(id);
  const category = resolveCategory(id);
  if (slug.length === 2 && section === "menu" && category && category !== id) redirect(`/menu/${category}`);
  if (slug.length === 2 && section === "product" && id === "mojitos" && !product) redirect("/menu/mojitos");
  if (slug.length === 2 && section === "product" && id === "mini-muhalla" && !product) redirect("/menu/desserts");
  const validPath = slug.length === 0 || Object.hasOwn(pages, slug.join("/")) || (slug.length === 2 && (
    (section === "menu" && categories.some((item) => item.id === category)) ||
    (section === "product" && product) || (section === "prepare" && product?.preparation)
  )) || (slug.length === 3 && section === "prepare" && product?.preparation && product.icedPreparation &&
    (variant === "hot" || variant === "iced"));
  if (!validPath) notFound();
  if (product?.flavors && (section === "product" || section === "prepare")) {
    return <Suspense fallback={<Smaisma slug={slug} />}>
      <FlavoredSmaisma key={slug.join("/")} slug={slug} />
    </Suspense>;
  }
  return <Smaisma key={slug.join("/")} slug={slug} />;
}
