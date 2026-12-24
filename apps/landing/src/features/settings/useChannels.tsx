"use client";
import type { ReactNode } from "react";
import { EnvelopeSimpleIcon, PhoneIcon, WhatsappLogoIcon } from "@jazlah/icons";
import { contact } from "@/content/contact";
import { CONTACT_EMAIL, type Locale } from "@/site";
import { useClientSettings } from "./useFeatures";

export type Channel = { key: "whatsapp" | "phone" | "email"; label: string; value: string; href: string; external: boolean; icon: ReactNode };

/** The ways to reach support: the numbers the dashboard has saved, then the email, which is always there. */
export function useChannels(lang: Locale): Channel[] {
  const support = useClientSettings().data?.support;
  const t = contact[lang].channels;
  const whatsapp = support?.whatsapp?.trim();
  const phone = support?.phone?.trim();
  return [
    ...(whatsapp ? [{ key: "whatsapp" as const, label: t.whatsapp, value: whatsapp, href: `https://wa.me/${whatsapp.replace(/\D/g, "")}`, external: true, icon: <WhatsappLogoIcon aria-hidden size={26} /> }] : []),
    ...(phone ? [{ key: "phone" as const, label: t.phone, value: phone, href: `tel:${phone.replace(/\s+/g, "")}`, external: false, icon: <PhoneIcon aria-hidden size={26} /> }] : []),
    { key: "email", label: t.email, value: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}`, external: false, icon: <EnvelopeSimpleIcon aria-hidden size={26} /> },
  ];
}

export const newTab = (channel: Channel) => (channel.external ? { target: "_blank", rel: "noopener noreferrer" } : {});
