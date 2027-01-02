"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Dialog, Link, Skeleton } from "@jazlah/ui";
import {
  BellIcon,
  ChatCircleTextIcon,
  ClockIcon,
  CoinsIcon,
  HandHeartIcon,
  MapPinIcon,
  ReceiptIcon,
  SignOutIcon,
  TagIcon,
  UserIcon,
  WalletIcon,
} from "@jazlah/icons";
import { useBff } from "@/client";
import { toastNext } from "@/components/toast";
import { feed } from "@/content/feed";
import { useUnread } from "@/features/chat/Badge";
import { chat } from "@/content/chat";
import { accountCopy } from "@/content/account";
import { customer } from "@/content/customer";
import { animalsCopy } from "@/content/animals";
import { occasionsCopy } from "@/content/occasions";
import { visitsCopy } from "@/content/visits";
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
  const occasionsOn = useFeature("occasions") === true;
  const visitsOn = useFeature("visits") === true;

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const chatOn = useFeature("chat") === true;
  const unread = useUnread(chatOn && me.data ? me.data.userId : "");
  const count = unread.data?.messages;
  const flagState: Record<string, boolean> = {
    feed: useFeature("feed") === true,
    chat: chatOn,
    wallet: walletOn,
    loyalty: loyaltyOn,
    complaints: complaintsOn,
    charity: charityOn,
    occasions: occasionsOn,
    visits: visitsOn,
  };

  const allEntries: NavEntry[] = [
    { path: "feed/my/listings/", label: feed[lang].myListings, icon: <ReceiptIcon size={20} />, flag: "feed" },
    { path: "feed/my/requests/", label: feed[lang].myRequests, icon: <ReceiptIcon size={20} />, flag: "feed" },
    { path: "chat/", label: chat[lang].title + (count ? " (" + count + ")" : ""), icon: <ChatCircleTextIcon size={20} />, flag: "chat" },
    { path: "chat/blocked/", label: chat[lang].blocks, icon: <ChatCircleTextIcon size={20} />, flag: "chat" },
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
      path: "occasions/requests/",
      label: occasionsCopy[lang].nav.requests,
      icon: <ReceiptIcon size={20} />,
      flag: "occasions",
      matchPrefix: "occasions/",
    },
    {
      path: "visits/my/",
      label: visitsCopy[lang].nav.myVisits,
      icon: <ClockIcon size={20} />,
      flag: "visits",
      matchPrefix: "visits/",
    },
    {
      path: "animals/",
      label: animalsCopy[lang].nav.myAnimals,
      icon: <TagIcon size={20} />,
      flag: "visits",
      matchPrefix: "animals/",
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

  const nav = useRef<HTMLElement>(null);
  // On a phone the sections sit in one row, so bring the open one into sight.
  useEffect(() => {
    const row = nav.current;
    const open = row?.querySelector("[aria-current]");
    if (!row || !open || row.scrollWidth <= row.clientWidth) return;
    const a = open.getBoundingClientRect();
    const b = row.getBoundingClientRect();
    row.scrollLeft += a.left + a.width / 2 - (b.left + b.width / 2);
  }, [signedIn, entries.length]);

  return (
    <main id="main" className="on-light wrap min-h-page py-s32 md:py-s40">
      <h1 className="display mb-s20 text-web-4xl text-ink md:mb-s28">{title}</h1>
      <div className="grid gap-s20 lg:grid-cols-12 lg:items-start lg:gap-s32">
        {(signedIn || authLoading) && (
          <aside className="min-w-0 lg:sticky lg:top-anchor-lg lg:col-span-3">
            {me.data ? (
              <div className="account-side">
                <p className="account-name">
                  <UserIcon aria-hidden size={24} className="shrink-0 text-gold-bright" />
                  <bdi className="min-w-0 truncate">{me.data.fullName || a.navLabel}</bdi>
                </p>
                <nav ref={nav} aria-label={a.navLabel} className="account-nav" data-home={path === "account/"}>
                  {entries.map((item) => (
                    <Link
                      key={item.path}
                      href={url(lang, item.path)}
                      className="account-link"
                      aria-current={
                        path === item.path ||
                        (!!item.matchPrefix && path.startsWith(item.matchPrefix))
                          ? "page"
                          : undefined
                      }
                    >
                      <span aria-hidden>{item.icon}</span>
                      {item.label}
                    </Link>
                  ))}
                  <Button
                    className="account-link"
                    onClick={() => {
                      setLogoutError("");
                      setLogoutOpen(true);
                    }}
                  >
                    <span className="flex items-center gap-s8 lg:gap-s12">
                      <SignOutIcon aria-hidden size={20} />
                      {c.logout}
                    </span>
                  </Button>
                </nav>
              </div>
            ) : (
              <div className="grid gap-s8" aria-busy="true">
                <Skeleton />
              </div>
            )}
          </aside>
        )}
        <div className={signedIn || authLoading ? "min-w-0 lg:col-span-9" : "min-w-0 lg:col-span-12"}>
          {children}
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
