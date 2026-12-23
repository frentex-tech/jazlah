"use client";
import { startTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button, Card, ErrorState, Link } from "@jazlah/ui";
import { WarningCircleIcon } from "@jazlah/icons";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { systemCopy } from "@/content/system";
import { url, type Locale } from "@/site";

export default function LangError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const lang: Locale = pathname?.startsWith("/en") ? "en" : "ar";
  const t = systemCopy[lang].error;

  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <>
      <meta name="robots" content="noindex, nofollow" />
      <Header lang={lang} />
      <main id="main" className="on-light wrap min-h-page py-s48">
        <div className="mx-auto max-w-2xl">
          <Card>
            <ErrorState
              heading="h1"
              icon={<WarningCircleIcon size={40} />}
              title={t.title}
              description={t.body}
              action={
                <div className="mt-s12 flex flex-wrap justify-center gap-s12">
                  <Button onClick={retry}>{t.retry}</Button>
                  <Link className="action-outline" href={url(lang)}>
                    {t.home}
                  </Link>
                </div>
              }
            />
          </Card>
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
