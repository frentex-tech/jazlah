"use client";
import { useState, type ReactNode } from "react";
import { Button, Card, Dialog, Link, ListRow, Skeleton } from "@jazlah/ui";
import {
  BellIcon,
  ChatCircleTextIcon,
  CoinsIcon,
  HandHeartIcon,
  MapPinIcon,
  ReceiptIcon,
  SignOutIcon,
  UserIcon,
  WalletIcon,
} from "@jazlah/icons";
import { useBff } from "@/client";
import { toastNext } from "@/components/toast";
import { accountCopy } from "@/content/account";
import { customer } from "@/content/customer";
import { message, useMe } from "@/features/customer/session";
import { useFeature, type Feature } from "@/features/settings/useFeatures";
import { url, type Locale, type PagePath } from "@/site";

type NavEntry = {
  path: PagePath;
  label: string;
  icon: ReactNode;
  flag?: Feature;
  matchPrefix?: string;
};

export function AccountShell({
  lang,
  path,
  title,
  children,
}: {
  lang: Locale;
  path: PagePath;
  title: string;
  children: ReactNode;
}) {
  const a = accountCopy[lang];
  const c = customer[lang];
  const request = useBff();
  const me = useMe();
  const signedIn = !!me.data;
  const authLoading = me.isPending;

  const walletOn = useFeature("wallet") === true;
  const loyaltyOn = useFeature("loyalty") === true;
  const complaintsOn = useFeature("complaints") === true;
  const charityOn = useFeature("charity") === true;

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const flagState: Record<string, boolean> = {
    wallet: walletOn,
    loyalty: loyaltyOn,
    complaints: complaintsOn,
    charity: charityOn,
  };

  const allEntries: NavEntry[] = [
    { path: "account/", label: a.profile, icon: <UserIcon size={20} /> },
    {
      path: "orders/",
      label: a.orders,
      icon: <ReceiptIcon size={20} />,
      matchPrefix: "orders/",
    },
    {
      path: "account/wallet/",
      label: a.wallet,
      icon: <WalletIcon size={20} />,
      flag: "wallet",
    },
    {
      path: "account/points/",
      label: a.points,
      icon: <CoinsIcon size={20} />,
      flag: "loyalty",
    },
    {
      path: "complaints/",
      label: a.complaints,
      icon: <ChatCircleTextIcon size={20} />,
      flag: "complaints",
      matchPrefix: "complaints/",
    },
    {
      path: "charity/contributions/",
      label: a.charityContributions,
      icon: <HandHeartIcon size={20} />,
      flag: "charity",
    },
    {
      path: "account/addresses/",
      label: a.addresses,
      icon: <MapPinIcon size={20} />,
    },
    {
      path: "notifications/",
      label: a.notifications,
      icon: <BellIcon size={20} />,
    },
  ];
  const entries = allEntries.filter(
    (item) => !item.flag || flagState[item.flag] === true,
  );

  async function doSignOut() {
    setPending(true);
    setLogoutError("");
    try {
      await request("/v1/public/auth/logout", "post");
      toastNext(c.signedOut);
      location.replace(url(lang, "login/"));
    } catch (e) {
      setPending(false);
      setLogoutError(message(e, c));
    }
  }

  function renderNavList() {
    return (
      <nav aria-label={a.navLabel} className="grid gap-s4">
        {entries.map((item) => {
          const isCurrent =
            path === item.path ||
            (!!item.matchPrefix && path.startsWith(item.matchPrefix));
          return (
            <ListRow
              key={item.path}
              icon={item.icon}
              title={item.label}
              href={url(lang, item.path)}
              current={isCurrent}
            />
          );
        })}
        <div className="mt-s8 border-t border-border pt-s8">
          <ListRow
            icon={<SignOutIcon size={20} />}
            title={c.logout}
            onClick={() => {
              setLogoutError("");
              setLogoutOpen(true);
            }}
          />
        </div>
      </nav>
    );
  }

  function renderNavSkeleton() {
    return (
      <div className="grid gap-s8" aria-busy="true">
        <Skeleton />
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  return (
    <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
      {signedIn && path !== "account/" && (
        <div className="mb-s12 lg:hidden">
          <Link
            className="action-link text-web-sm"
            href={url(lang, "account/")}
          >
            {a.backToAccount}
          </Link>
        </div>
      )}
      <h1 className="display mb-s24 text-web-3xl text-ink">{title}</h1>
      <div className="grid gap-s24 lg:grid-cols-12 lg:items-start">
        {(signedIn || authLoading) && (
          <aside className="hidden lg:col-span-3 lg:block">
            <Card>{signedIn ? renderNavList() : renderNavSkeleton()}</Card>
          </aside>
        )}
        <div className={signedIn || authLoading ? "min-w-0 lg:col-span-9" : "min-w-0 lg:col-span-12"}>
          {children}
          {(signedIn || authLoading) && path === "account/" && (
            <div className="mt-s24 lg:hidden">
              <Card>{signedIn ? renderNavList() : renderNavSkeleton()}</Card>
            </div>
          )}
        </div>
      </div>
      {logoutOpen && (
        <Dialog
          label={c.logout}
          close={c.cancel}
          action={
            <Button loading={pending} onClick={() => void doSignOut()}>
              {c.logout}
            </Button>
          }
          onDismiss={() => {
            setLogoutOpen(false);
            setLogoutError("");
          }}
        >
          <div className="grid gap-s12">
            <p>{c.logoutText}</p>
            {logoutError && <p role="alert">{logoutError}</p>}
          </div>
        </Dialog>
      )}
    </main>
  );
}
