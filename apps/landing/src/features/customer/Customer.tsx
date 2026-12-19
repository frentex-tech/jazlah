"use client";
import { useState } from "react";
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
  return (
    <main
      id="main"
      className="on-light mx-auto min-h-page w-full max-w-lg px-s16 md:px-s24 py-s32 sm:py-s64"
    >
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
    </main>
  );
}
