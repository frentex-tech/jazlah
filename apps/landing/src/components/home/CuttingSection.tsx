"use client";
import Image from "next/image";
import { useState } from "react";
import { Button, Link } from "@jazlah/ui";
import { Dunes } from "@jazlah/ui/dunes";
import { landing } from "@/content/landing";
import { url, type Locale } from "@/site";
import { Forward } from "../SectionHeader";

/** The ways an order can be cut. Choosing one turns the board to its next piece. */
export function CuttingSection({ lang }: { lang: Locale }) {
  const t = landing[lang].cutting;
  const [on, setOn] = useState(0);
  return (
    <section className="cutting meets-page inverse" aria-labelledby="cutting-title">
      <div aria-hidden className="cutting-board">
        <Image
          src="/images/cutouts/board.webp"
          alt=""
          width={982}
          height={1008}
          sizes="(min-width: 1024px) 56vw, 92vw"
          style={{ transform: `rotate(${on * 120}deg)` }}
        />
      </div>
      <div className="wrap cutting-body">
        <div className="lg:w-1/2 lg:pe-s64">
          <h2 id="cutting-title" className="display whitespace-pre-line text-headline text-dune">{t.title}</h2>
          <p className="mt-s16 max-w-s52ch text-white/85 md:text-web-lg">{t.lead}</p>
          <div role="group" aria-labelledby="cutting-title" className="mt-s20 max-w-profile">
            {t.ways.map((way, i) => (
              <Button key={way.name} className="way" aria-pressed={i === on} onClick={() => setOn(i)}>
                <span className="font-display text-web-2xl font-bold leading-heading">{way.name}</span>
                <span className="way-text">
                  <span>{way.text}</span>
                </span>
              </Button>
            ))}
          </div>
          <Link className="action-gold mt-s24 w-full sm:w-auto" href={url(lang, "products/") + "?category=all"}>
            {t.cta}
            <Forward />
          </Link>
          <p className="mt-s16 max-w-s52ch text-web-sm text-white/80">{t.note}</p>
        </div>
      </div>
      <Dunes ridge="page" />
    </section>
  );
}
