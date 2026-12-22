"use client";
import { Link } from "@jazlah/ui";
import { PhoneIcon, WhatsappLogoIcon } from "@jazlah/icons";
import { systemCopy } from "@/content/system";
import type { Locale } from "@/site";
import { useClientSettings } from "./useFeatures";

export function SupportContacts({
  lang,
  variant = "inline",
}: {
  lang: Locale;
  variant?: "footer" | "inline" | "list";
}) {
  const settings = useClientSettings();
  const whatsapp = settings.data?.support?.whatsapp?.trim() || null;
  const phone = settings.data?.support?.phone?.trim() || null;
  if (!whatsapp && !phone) return null;

  const t = systemCopy[lang].support;
  const waHref = whatsapp ? `https://wa.me/${whatsapp.replace(/\D/g, "")}` : null;
  const telHref = phone ? `tel:${phone.replace(/\s+/g, "")}` : null;

  if (variant === "footer") {
    return (
      <>
        {waHref && whatsapp && (
          <li>
            <Link
              className="footer-link gap-s10"
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsappLogoIcon aria-hidden size={22} className="text-gold-bright" />
              <span>{t.whatsapp}:</span>{" "}
              <bdi dir="ltr">{whatsapp}</bdi>
            </Link>
          </li>
        )}
        {telHref && phone && (
          <li>
            <Link className="footer-link gap-s10" href={telHref}>
              <PhoneIcon aria-hidden size={22} className="text-gold-bright" />
              <bdi dir="ltr">{phone}</bdi>
            </Link>
          </li>
        )}
      </>
    );
  }

  if (variant === "list") {
    return (
      <ul>
        {waHref && whatsapp && (
          <li>
            {t.whatsapp}:{" "}
            <Link href={waHref} target="_blank" rel="noopener noreferrer" dir="ltr">
              {whatsapp}
            </Link>
          </li>
        )}
        {telHref && phone && (
          <li>
            {t.phone}:{" "}
            <Link href={telHref} dir="ltr">
              {phone}
            </Link>
          </li>
        )}
      </ul>
    );
  }

  return (
    <>
      {waHref && whatsapp && (
        <>
          {" · "}
          <Link
            className="text-ink underline"
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.whatsapp} (<bdi dir="ltr">{whatsapp}</bdi>)
          </Link>
        </>
      )}
      {telHref && phone && (
        <>
          {" · "}
          <Link className="text-ink underline" href={telHref}>
            <bdi dir="ltr">{phone}</bdi>
          </Link>
        </>
      )}
    </>
  );
}
