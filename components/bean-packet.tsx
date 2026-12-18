"use client";

import type { CoffeeOrigin } from "../lib/coffee-beans";
import { Photo, useLocale } from "./ui";

/** Show the real lot photograph when supplied; otherwise an explicitly illustrative packet mockup. */
export function BeanPacket({ origin, eager = false }: { origin: CoffeeOrigin; eager?: boolean }) {
  const { localize, t } = useLocale();
  if (origin.lot?.image) return <div className="bean-packet bean-packet-real"><Photo name={origin.lot.image} eager={eager} alt={localize(origin.lot.name)} /></div>;
  return <div className="bean-packet" data-origin={origin.id} role="img" aria-label={t(`Illustrative coffee packet for ${origin.name[0]}`, `تصوّر لعبوة بن ${origin.name[1]}`)}>
    <Photo name="beans/packet" eager={eager} />
    <div className="bean-packet-label" aria-hidden="true"><img src="/brand/smaisma-logo.svg" alt="" /><b>{origin.name[0]}</b><span>{t("ORIGIN GUIDE", "دليل المنشأ")}</span></div>
  </div>;
}
