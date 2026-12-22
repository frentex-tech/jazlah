"use client";
import { useEffect, useState } from "react";
import { WifiSlashIcon } from "@jazlah/icons";
import { systemCopy } from "@/content/system";
import type { Locale } from "@/site";

export function OfflineNotice({ lang }: { lang: Locale }) {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      className="inverse border-b border-white/15 bg-primary-deep px-s16 py-s8 text-center text-web-sm font-medium text-white"
    >
      <span className="inline-flex items-center justify-center gap-s8">
        <WifiSlashIcon aria-hidden size={18} className="shrink-0 text-gold-bright" />
        <span>{systemCopy[lang].offline}</span>
      </span>
    </div>
  );
}
