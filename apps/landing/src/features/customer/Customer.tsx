"use client";
import { useState } from "react";
import Image from "next/image";
import { Link, Card } from "@jazlah/ui";
import { CheckIcon } from "@jazlah/icons";
import { landing } from "@/content/landing";
import { common } from "@/content/common";
import { customer } from "@/content/customer";
import { toastNext } from "@/components/toast";
import { url, type Locale } from "@/site";
import { AccountShell } from "@/components/AccountShell";
import { destination } from "./navigation";
import { Guard } from "./session";
import { Profile } from "./Profile";
import { Otp } from "./Otp";
import { Addresses } from "./Addresses";

type Props = { lang: Locale; page: "login" | "signup" | "account" | "addresses" };
export function Customer({ lang, page }: Props) {
  const t = customer[lang];
  if (page === "login" || page === "signup") return <Enter lang={lang} page={page} />;
  const path = page === "addresses" ? "account/addresses/" : "account/";
  return (
    <AccountShell lang={lang} path={path} title={t[page]}>
      <Guard lang={lang}>
        {(me) =>
          page === "addresses" ? (
            <Addresses lang={lang} />
          ) : (
            <Card>
              <Profile me={me} lang={lang} />
            </Card>
          )
        }
      </Guard>
    </AccountShell>
  );
}

/** Sign-in and sign-up share one flow (a code by text message); a new number then completes its name. */
function Enter({ lang, page }: { lang: Locale; page: "login" | "signup" }) {
  const [complete, setComplete] = useState(false);
  const t = customer[lang],
    l = landing[lang],
    f = common[lang].footer;
  const signup = page === "signup";
  function resume() {
    toastNext(t.signedIn);
    location.replace(destination(lang, new URLSearchParams(location.search).get("next")));
  }
  const other = url(lang, signup ? "login/" : "signup/");
  return (
    <main id="main" className="wrap py-s24 md:py-s48">
      <div className="grid overflow-hidden rounded-banner border border-border bg-surface lg:grid-cols-2">
        <div className="inverse relative isolate flex min-h-s160 flex-col justify-end overflow-hidden bg-primary-deep p-s24 text-white lg:order-last lg:p-s48">
          <Image
            src="/images/board-dark.webp"
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="-z-10 object-cover"
          />
          <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-primary-night via-primary-night/60 to-transparent" />
          <p className="display text-web-2xl lg:text-web-5xl">{l.appTitle}</p>
          <ul className="mt-s24 hidden gap-s14 lg:grid">
            {l.appPoints.map((point) => (
              <li key={point} className="flex items-center gap-s12 text-web-lg">
                <CheckIcon size={20} weight="bold" aria-hidden className="shrink-0 text-gold-bright" />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <div className="px-s20 py-s32 sm:px-s40 lg:px-s64 lg:py-s80">
          <div className="mx-auto max-w-md">
            <h1 className="display text-web-3xl text-ink md:text-web-4xl">{complete ? t.complete : t[page]}</h1>
            {!complete && <p className="mb-s28 mt-s12 text-ink-2">{signup ? t.signupLead : t.loginLead}</p>}
            {complete ? (
              <div className="mt-s24">
                <Profile lang={lang} done={resume} />
              </div>
            ) : (
              <>
                <Otp t={t} done={(ready) => (ready ? resume() : setComplete(true))} />
                <p className="mt-s16 text-web-sm text-ink-2">
                  {t.agree}{" "}
                  <Link className="inline-flex items-center justify-center text-ink underline underline-offset-4" href={url(lang, "terms/")}>
                    {f.terms}
                  </Link>{" "}
                  <span className="whitespace-nowrap">
                    {t.and}{" "}
                    <Link className="inline-flex items-center justify-center text-ink underline underline-offset-4" href={url(lang, "privacy/")}>
                      {f.privacy}
                    </Link>
                  </span>
                </p>
                <div className="mt-s24 flex flex-wrap items-center justify-between gap-s12 border-t border-border pt-s24">
                  <p className="font-medium">{signup ? t.toLogin : t.toSignup}</p>
                  <Link
                    className="action-outline"
                    href={other}
                    onClick={(e) => {
                      // Keep the page the visitor was heading to.
                      if (!location.search) return;
                      e.preventDefault();
                      location.assign(other + location.search);
                    }}
                  >
                    {signup ? t.login : t.signup}
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
