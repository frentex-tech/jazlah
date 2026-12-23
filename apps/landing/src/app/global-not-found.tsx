import type { Metadata } from "next";
import { Card, Link } from "@jazlah/ui";
import { StoreLogo } from "@jazlah/icons";
import { systemCopy } from "@/content/system";
import { body, display } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: `${systemCopy.ar.notFound.title} | جزلة — ${systemCopy.en.notFound.title} | Jazla`,
  robots: { index: false, follow: false },
};

export default function GlobalNotFound() {
  const ar = systemCopy.ar.notFound;
  const en = systemCopy.en.notFound;

  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${body.variable} ${display.variable}`}
    >
      <body>
        <main
          id="main"
          className="on-light wrap flex min-h-screen flex-col items-center justify-center py-s48"
        >
          <StoreLogo width={88} height={87} aria-hidden className="mb-s24 h-s64 w-auto" />
          <div className="grid w-full max-w-2xl gap-s20">
            <Card>
              <div className="text-center">
                <h1 className="display text-web-3xl text-ink">{ar.title}</h1>
                <p className="mt-s12 text-ink-2">{ar.body}</p>
                <div className="mt-s20 flex flex-wrap justify-center gap-s12">
                  <Link className="action-primary" href="/ar/">
                    {ar.home}
                  </Link>
                  <Link className="action-outline" href="/ar/products/?category=all">
                    {ar.products}
                  </Link>
                </div>
              </div>
            </Card>
            <Card>
              <div lang="en" dir="ltr" className="text-center">
                <h2 className="display text-web-2xl text-ink">{en.title}</h2>
                <p className="mt-s12 text-ink-2">{en.body}</p>
                <div className="mt-s20 flex flex-wrap justify-center gap-s12">
                  <Link className="action-primary" href="/en/">
                    {en.home}
                  </Link>
                  <Link className="action-outline" href="/en/products/?category=all">
                    {en.products}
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
