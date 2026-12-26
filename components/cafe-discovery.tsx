import Link from "next/link";
import { Arrow, Photo, useLocale } from "./ui";

export function CafeDiscovery({ waiting = false }: { waiting?: boolean }) {
  const { t } = useLocale();
  const features = [
    ["/finder", "home/latte", t("Coffee finder", "اختر مشروبك")],
    ["/compare", "home/espresso", t("Compare drinks", "قارن المشروبات")],
    ["/beans", "home/origins", t("Coffee beans", "حبوب البن")],
  ];
  return <nav className="cafe-discovery" aria-label={t("Explore Smaisma", "اكتشف سميسمة")}>
    {waiting && <h2>{t("While you wait", "أثناء انتظارك")}</h2>}
    <div className="cafe-features">
      {features.map(([href, image, name]) => <Link key={href} href={href}>
        <Photo name={image} eager={!waiting} />
        <span>{name} <Arrow /></span>
      </Link>)}
    </div>
    <div className="cafe-extras">
      <Link href="/coffee-lab">{t("Coffee Lab", "مختبر القهوة")}</Link>
      <Link href="/rewards">{t("Rewards", "المكافآت")}</Link>
      <Link href="/more">{t("More at Smaisma", "المزيد في سميسمة")} <Arrow /></Link>
    </div>
  </nav>;
}
