"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import type { components } from "@jazlah/api-client";
import { IconButton, Link } from "@jazlah/ui";
import { LightMark, XIcon } from "@jazlah/icons";
import { useBff } from "@/client";
import { usePublicList } from "@/components/catalog/usePublicList";
import { Forward } from "@/components/SectionHeader";
import { popupsCopy } from "@/content/popups";
import { useMe } from "@/features/customer/session";
import { useFeature } from "@/features/settings/useFeatures";
import { contentLink } from "@/features/shared/contentLink";
import type { Locale } from "@/site";
import {
  isHomePagePath,
  pickGuestPopup,
  readSeenMap,
  recordGuestPopupSeen,
  writeSeenMap,
  type PublicPopup,
} from "./frequency";

type PublicPopupList = components["schemas"]["PublicPopupListResponseDto"];

// Module-level guard so at most one pop-up is shown per visit, even across re-renders.
let shownInVisit = false;

function hasOpenDialog(): boolean {
  return document.querySelector("dialog[open]") !== null;
}

/**
 * Renders at most one promotional pop-up per visit on the home page
 * when the `content` feature flag is enabled. Renders nothing otherwise.
 */
export function PopupHost({ lang }: { lang: Locale }) {
  const occasionsOn = useFeature("occasions") === true;
  const pathname = usePathname();
  const contentEnabled = useFeature("content");
  const me = useMe();
  const request = useBff();
  const t = popupsCopy[lang];

  const onHome = isHomePagePath(pathname);
  const canQuery = contentEnabled === true && onHome && !shownInVisit;
  const isSignedIn = me.data !== undefined && me.data !== null;
  const isSignedOut = me.data === null;

  const customerPopups = useQuery({
    queryKey: ["cms", "popups"],
    enabled: canQuery && isSignedIn,
    queryFn: ({ signal }) =>
      request("/v1/customer/cms/popups", "get", { signal }),
    staleTime: 60_000,
    retry: false,
  });

  const guestPopups = usePublicList<PublicPopupList>(
    canQuery && isSignedOut ? "/popups/" : null,
  );

  const [active, setActive] = useState<PublicPopup | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    if (!canQuery || active || shownInVisit) return;
    // Never stack over an open story. The pop-up was not marked as seen, so it comes on the next visit.
    if (hasOpenDialog()) return;

    if (isSignedIn && customerPopups.data) {
      const first = customerPopups.data.items[0] ?? null;
      if (!first) return;
      shownInVisit = true;
      setImageFailed(false);
      setActive(first);
      void request("/v1/customer/cms/popups/{id}/seen", "post", {
        id: first.id,
      }).catch(() => {
        // Best effort: at worst the customer sees this pop-up again.
      });
      return;
    }

    if (isSignedOut && guestPopups.data) {
      const seen = readSeenMap();
      const picked = pickGuestPopup(guestPopups.data.items, seen);
      if (!picked) return;
      shownInVisit = true;
      setImageFailed(false);
      setActive(picked);
      writeSeenMap(recordGuestPopupSeen(picked, seen));
    }
  }, [
    active,
    canQuery,
    customerPopups.data,
    guestPopups.data,
    isSignedIn,
    isSignedOut,
    request,
  ]);

  if (!active || !onHome) return null;

  const title = (lang === "en" ? active.titleEn : active.titleAr) || active.titleAr;
  const body = (lang === "en" ? active.bodyEn : active.bodyAr) || active.bodyAr;
  const resolved = contentLink(lang, active.link, { occasions: occasionsOn });

  const image = active.imageUrl && !imageFailed ? active.imageUrl : null;

  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      aria-labelledby="popup-title"
      className="modal popup inverse"
      data-image={!!image}
      onClose={() => setActive(null)}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      {image && (
        <img src={image} alt="" className="popup-image" onError={() => setImageFailed(true)} />
      )}
      <div className="popup-body">
        <LightMark aria-hidden width={746} height={345} className="mb-s20 h-s40 w-auto" />
        <h2 id="popup-title" className="display text-web-3xl text-dune">{title}</h2>
        {body && <p className="mt-s12 whitespace-pre-line leading-reading text-white/90">{body}</p>}
        {resolved && (
          <Link
            href={resolved.href}
            className="action-gold mt-s24 w-full"
            target={resolved.external ? "_blank" : undefined}
            rel={resolved.external ? "noopener noreferrer" : undefined}
            onClick={() => setActive(null)}
          >
            {t.openLink}
            <Forward />
          </Link>
        )}
      </div>
      <span className="absolute end-s12 top-s12">
        <IconButton
          label={t.close}
          className="grid size-touch place-items-center rounded-control bg-primary-night/70 text-white hover:bg-primary"
          onClick={(e) => e.currentTarget.closest("dialog")?.close()}
        >
          <XIcon aria-hidden size={20} />
        </IconButton>
      </span>
    </dialog>
  );
}
