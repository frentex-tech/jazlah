"use client";
import { Button, Card, Link } from "@jazlah/ui";
import { StoreLogo, WarningCircleIcon } from "@jazlah/icons";
import { systemCopy } from "@/content/system";
import { body, display } from "./fonts";
import "./globals.css";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const ar = systemCopy.ar.error;
  const en = systemCopy.en.error;

  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${body.variable} ${display.variable}`}
    >
      <body>
        <meta name="robots" content="noindex, nofollow" />
        <main
          id="main"
          className="on-light wrap flex min-h-screen flex-col items-center justify-center py-s48"
        >
          <StoreLogo width={88} height={87} aria-hidden className="mb-s24 h-s64 w-auto" />
          <div className="grid w-full max-w-2xl gap-s20">
            <Card>
              <div className="flex flex-col items-center text-center">
                <WarningCircleIcon aria-hidden size={40} className="text-danger" />
                <h1 className="display mt-s12 text-web-3xl text-ink">{ar.title}</h1>
                <p className="mt-s12 text-ink-2">{ar.body}</p>
                <div className="mt-s20 flex flex-wrap justify-center gap-s12">
                  <Button onClick={() => reset()}>{ar.retry}</Button>
                  <Link className="action-outline" href="/ar/">
                    {ar.home}
                  </Link>
                </div>
              </div>
            </Card>
            <Card>
              <div lang="en" dir="ltr" className="text-center">
                <h2 className="display text-web-2xl text-ink">{en.title}</h2>
                <p className="mt-s12 text-ink-2">{en.body}</p>
                <div className="mt-s20 flex flex-wrap justify-center gap-s12">
                  <Button onClick={() => reset()}>{en.retry}</Button>
                  <Link className="action-outline" href="/en/">
                    {en.home}
                  </Link>
                </div>
              </div>
            </Card>
          </div>
        </main>
      </body>
    </html>
  );
}
