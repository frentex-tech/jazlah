"use client";
import { useState } from "react";
import { Button, Link } from "@jazlah/ui";
import { landing } from "@/content/landing";
import { url, type Locale } from "@/site";
import { Forward } from "../SectionHeader";

/** The order as a sentence the visitor rewrites: what Jazla is for, shown instead of claimed. */
export function OrderSentence({ lang }: { lang: Locale }) {
  const t = landing[lang].say;
  const [picks, setPicks] = useState<number[]>(() => t.words.map(() => 0));
  const [touched, setTouched] = useState(-1);
  const turn = (i: number) => {
    setTouched(i);
    setPicks((p) => p.map((v, k) => (k === i ? (v + 1) % t.words[i].length : v)));
  };
  return (
    <section className="inverse bg-primary-deep text-white" aria-labelledby="say-title">
      <div className="wrap py-s64 text-center lg:py-s112">
        <h2 id="say-title" className="text-web-xl text-white/90">
          {t.title}
        </h2>
        <p data-reveal className="say mx-auto mt-s16 max-w-6xl">
          {t.words.map((words, i) => (
            <span key={i}>
              {t.parts[i] && t.parts[i] + " "}
              <Button className="say-word" aria-label={words[picks[i]] + " (" + t.change + ")"} onClick={() => turn(i)}>
                <span key={picks[i]} className={touched === i ? "word-in inline-block" : "inline-block"}>
                  {words[picks[i]]}
                </span>
              </Button>{" "}
            </span>
          ))}
        </p>
        <p className="mt-s16 text-white/80">{t.hint}</p>
        <Link className="action-inverse mt-s24 px-s32" href={url(lang, "products/") + "?category=all"}>
          {t.cta}
          <Forward />
        </Link>
        <p className="mt-s16 text-web-sm text-white/75">{t.note}</p>
      </div>
    </section>
  );
}
