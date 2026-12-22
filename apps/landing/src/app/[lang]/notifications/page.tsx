import { langOf } from "@/seo";
import { notificationsCopy } from "@/content/notifications";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AccountShell } from "@/components/AccountShell";
import { NotificationsInbox } from "@/features/notifications/Notifications";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const lang = await langOf(params);
  return {
    title: notificationsCopy[lang].title,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: Props) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="notifications/" />
      <AccountShell
        lang={lang}
        path="notifications/"
        title={notificationsCopy[lang].title}
      >
        <NotificationsInbox lang={lang} />
      </AccountShell>
      <Footer lang={lang} />
    </>
  );
}
