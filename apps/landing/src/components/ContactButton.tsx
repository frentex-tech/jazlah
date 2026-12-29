"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { IconButton, Link } from "@jazlah/ui";
import { ChatCircleTextIcon, InfoIcon, XCircleIcon } from "@jazlah/icons";
import { contact } from "@/content/contact";
import { newTab, useChannels } from "@/features/settings/useChannels";
import { url, type Locale } from "@/site";

/** In the corner of every page: opens the ways to reach support, one above the other. */
export function ContactButton({ lang }: { lang: Locale }) {
  const pathname = usePathname();
  const t = contact[lang].button;
  const channels = useChannels(lang);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      box.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  if (pathname && /^\/(ar|en)\/chat\/(?!blocked\/?$)[^/]+\/?$/.test(pathname))
    return null;

  // The nearest to the button comes first, on screen and in the animation.
  const step = (i: number) => ({ "--i": i }) as CSSProperties;
  return (
    <aside ref={box} className="contact-corner" aria-label={t.open}>
      <IconButton label={open ? t.close : t.open} aria-expanded={open} className="contact-button" onClick={() => setOpen(!open)}>
        {open ? <XCircleIcon aria-hidden size={28} /> : <ChatCircleTextIcon aria-hidden size={28} />}
      </IconButton>
      {open && (
        <ul className="contact-choices">
          {channels.map((channel, i) => (
            <li key={channel.key} className="contact-choice" style={step(i)}>
              <Link href={channel.href} {...newTab(channel)}>
                {channel.icon}
                {channel.label}
              </Link>
            </li>
          ))}
          <li className="contact-choice" style={step(channels.length)}>
            <Link href={url(lang, "contact/")}>
              <InfoIcon aria-hidden size={26} />
              {t.page}
            </Link>
          </li>
        </ul>
      )}
    </aside>
  );
}
