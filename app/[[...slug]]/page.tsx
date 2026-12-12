import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { FlavoredSmaisma, Smaisma } from "../../components/smaisma";
import { categories, findProduct, products, resolveCategory } from "../../lib/catalogue";

const pages: Record<string, string> = {
  menu: "Menu", rewards: "Rewards",
  more: "More", compare: "Compare Drinks", finder: "Drink Finder", "finder/result": "Your Drink Match", "coffee-lab": "Coffee Lab",
  events: "Events & Catering", "events/inquiry": "Event Inquiry", wholesale: "Wholesale Coffee",
  "wholesale/inquiry": "Wholesale Inquiry", story: "Our Story", branches: "Our Branches", feedback: "Feedback",
};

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
  const [section, id, variant] = (await params).slug ?? [];
  const product = findProduct(id);
  const variantTitle = section === "prepare" && product?.icedPreparation
    ? (variant === "iced" ? product.icedPreparation : variant === "hot" ? product.preparation : undefined)?.title?.[0]
    : undefined;
  const title = pages[[section, id].filter(Boolean).join("/")] ??
    variantTitle ?? product?.name[0] ?? pages[section];
  // Only home has no page title; any other untitled path is about to 404.
  return title ? { title } : section ? { title: "Page not found" } : {};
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
