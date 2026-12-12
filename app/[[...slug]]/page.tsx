import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { FlavoredSmaisma, Smaisma } from "../../components/smaisma";
import { categories, findProduct, products, resolveCategory } from "../../lib/catalogue";
import { pages, pageTitle } from "../../lib/titles";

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
  const title = pageTitle((await params).slug ?? [])?.[0];
  return title ? { title } : {};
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
