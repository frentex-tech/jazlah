"use client";
import { useState } from "react";
import Image from "next/image";
import { CheckIcon } from "@jazlah/icons";
import { landing } from "@/content/landing";
import { store } from "@/content/store";
import { Card } from "@jazlah/ui";
import { customer } from "@/content/customer";
import type { Locale } from "@/site";
import { destination } from "./navigation";
import { Guard } from "./session";
import { Profile } from "./Profile";
import { Otp } from "./Otp";
import { Addresses } from "./Addresses";

export function Customer({
  lang,
  page,
}: {
  lang: Locale;
  page: "login" | "account" | "addresses";
}) {
  const [complete, setComplete] = useState(false),
    t = customer[lang];
  function resume() {
    location.replace(
      destination(lang, new URLSearchParams(location.search).get("next")),
    );
  }
  const form = (
    <>
      <h1 className="display mb-s24 text-web-3xl text-ink">
        {complete ? t.complete : t[page]}
      </h1>
      <Card>
        {page === "login" ? (
          complete ? (
            <Profile lang={lang} done={resume} />
          ) : (
            <Otp
              t={t}
              done={(ready) => (ready ? resume() : setComplete(true))}
            />
          )
        ) : (
          <Guard lang={lang}>
            {(me) =>
              page === "addresses" ? (
                <Addresses lang={lang} />
              ) : (
                <Profile me={me} lang={lang} />
              )
            }
          </Guard>
        )}
      </Card>
    </>
  );
  if (page !== "login")
    return (
      <main
        id="main"
        className="on-light mx-auto min-h-page w-full max-w-lg px-s16 py-s32 sm:py-s64 md:px-s24"
      >
        {form}
      </main>
    );
  return (
    <main id="main" className="on-light wrap min-h-page py-s32 sm:py-s64">
      <div className="mx-auto grid max-w-store items-stretch gap-s32 lg:grid-cols-2 lg:gap-s64">
        <div className="inverse relative hidden overflow-hidden rounded-card bg-primary-deep text-white lg:block">
          <Image src="/images/lamb-raw.jpg" alt="" fill sizes="50vw" className="object-cover opacity-50" />
          <div className="relative flex h-full flex-col justify-end bg-gradient-to-t from-primary-deep to-transparent p-s40">
            <p className="eyebrow text-white/80">{landing[lang].heroEyebrow}</p>
            <p className="display text-web-4xl">{store[lang].headline}</p>
            <ul className="mt-s24 grid gap-s12">
              {landing[lang].appPoints.map((point) => (
                <li key={point} className="flex items-center gap-s12 font-medium">
                  <span className="grid size-s24 shrink-0 place-items-center rounded-full bg-white/15 text-gold">
                    <CheckIcon size={14} weight="bold" aria-hidden />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mx-auto w-full max-w-lg self-center lg:py-s48">{form}</div>
      </div>
    </main>
  );
}
