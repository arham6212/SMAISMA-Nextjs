import Image from "next/image";

/** Keep the approved wordmark separate from the illustrative packaging. */
export function SupplyPhoto({ eager = false }: { eager?: boolean }) {
  return <div className="supply-photo" aria-hidden="true">
    <Image src="/images/home/supply.webp" alt="" width={800} height={800}
      loading={eager ? "eager" : "lazy"} sizes="(min-width: 900px) 46vw, 90vw" />
    <Image src="/brand/smaisma-logo.svg" alt="" width={182} height={74} unoptimized />
  </div>;
}
