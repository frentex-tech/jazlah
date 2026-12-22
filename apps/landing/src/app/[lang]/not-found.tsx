"use client";
import { usePathname } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { NotFoundPanel } from "@/components/NotFoundPanel";
import { systemCopy } from "@/content/system";
import type { Locale } from "@/site";

export default function LangNotFound() {
  const pathname = usePathname();
  const lang: Locale = pathname?.startsWith("/en") ? "en" : "ar";
  const title = `${systemCopy[lang].notFound.title} | ${lang === "ar" ? "جزلة" : "Jazla"}`;

  return (
    <>
      <title>{title}</title>
      <meta name="robots" content="noindex, nofollow" />
      <Header lang={lang} />
      <main id="main" className="on-light min-h-page">
        <NotFoundPanel lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
