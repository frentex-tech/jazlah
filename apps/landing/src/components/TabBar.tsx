import { Link } from "@jazlah/ui";
import { HouseIcon, PackageIcon, ReceiptIcon, StorefrontIcon } from "@jazlah/icons";
import { common } from "@/content/common";
import { landing } from "@/content/landing";
import { store } from "@/content/store";
import { url, type Locale, type PagePath } from "@/site";

/** The main pages on phones and tablets. It steps aside on pages with their own bottom bar (product, checkout). */
export function TabBar({ lang, path }: { lang: Locale; path?: PagePath }) {
  const t = common[lang];
  const tabs = [
    { href: url(lang), label: t.home, Icon: HouseIcon, on: path === "" },
    { href: url(lang, "products/"), label: landing[lang].tabs.products, Icon: PackageIcon, on: !!path && /^(products|categories)\//.test(path) },
    { href: url(lang, "stores/"), label: landing[lang].tabs.stores, Icon: StorefrontIcon, on: !!path?.startsWith("stores/") },
    { href: url(lang, "orders/"), label: store[lang].orders, Icon: ReceiptIcon, on: !!path?.startsWith("orders/") },
  ];
  return (
    <nav aria-label={landing[lang].tabs.label} className="tab-bar inverse lg:hidden">
      {tabs.map(({ href, label, Icon, on }) => (
        <Link key={href} href={href} aria-current={on ? "page" : undefined} className="tab">
          <Icon aria-hidden size={24} weight={on ? "fill" : "regular"} />
          <span className="max-w-full truncate leading-loose">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
