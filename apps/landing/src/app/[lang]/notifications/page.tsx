import { langOf } from "@/seo";
import { notificationsCopy } from "@/content/notifications";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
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
      <main id="main" className="on-light wrap min-h-page py-s40">
        <div className="mx-auto max-w-s70ch">
          <h1 className="display mb-s24 text-web-3xl text-ink">
            {notificationsCopy[lang].title}
          </h1>
          <NotificationsInbox lang={lang} />
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
