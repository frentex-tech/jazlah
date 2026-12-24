import type { ReactNode } from "react";
import { Link } from "@jazlah/ui";
import { CheckIcon } from "@jazlah/icons";
import { checkoutCopy } from "@/content/checkout";
import { url, type Locale } from "@/site";

/** Where the customer is between the basket and the placed order. */
export function BuySteps({ lang, current }: { lang: Locale; current: 1 | 2 | 3 }) {
  const t = checkoutCopy[lang].steps;
  return (
    <ol aria-label={t.label} className="buy-steps">
      {[t.basket, t.details, t.done].map((name, i) => {
        const step = i + 1;
        const past = step < current || current === 3;
        return (
          <li key={name} aria-current={step === current ? "step" : undefined} data-state={past ? "past" : step === current ? "now" : "next"}>
            <span aria-hidden className="step-dot">
              {past ? <CheckIcon size={16} weight="bold" /> : step}
            </span>
            {step === 1 && current === 2 ? (
              <Link href={url(lang, "cart/")} className="inline-flex items-center hover:underline">
                {name}
              </Link>
            ) : (
              <span>{name}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** One numbered part of the checkout; the number turns into a tick once it is settled. */
export function CheckoutPart({ number, title, done = false, children }: { number: number; title: string; done?: boolean; children: ReactNode }) {
  return (
    <section className="rounded-card border border-border bg-surface p-s16 md:p-s24">
      <div className="mb-s16 flex items-center gap-s12">
        <span aria-hidden className="step-dot" data-done={done}>
          {done ? <CheckIcon size={16} weight="bold" /> : number}
        </span>
        <h2 className="display text-web-2xl text-ink">{title}</h2>
      </div>
      {children}
    </section>
  );
}
