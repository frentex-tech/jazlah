"use client";
import { useEffect, useRef, useState } from "react";
import { Button, Link, Toast } from "@jazlah/ui";
import { onToast, takeNext, type ToastMessage } from "./toast";

const LIFE = 5200;
type Live = ToastMessage & { id: number; leaving?: boolean };

// One message at a time: a new one replaces the last. It waits while it is hovered or focused.
export function Toaster() {
  const [live, setLive] = useState<Live | null>(null);
  const [held, setHeld] = useState(false);
  const id = useRef(0);
  useEffect(() => {
    const show = (message: ToastMessage) => setLive({ ...message, id: ++id.current });
    const pending = takeNext();
    if (pending) show({ text: pending });
    return onToast(show);
  }, []);
  useEffect(() => {
    if (!live || held) return;
    const timer = setTimeout(
      () => setLive(live.leaving ? null : { ...live, leaving: true }),
      live.leaving ? 300 : LIFE,
    );
    return () => clearTimeout(timer);
  }, [live, held]);
  const chip =
    "inline-flex shrink-0 items-center justify-center rounded-control bg-white/15 px-s16 text-web-sm font-bold text-white hover:bg-white/25";
  return (
    <div
      className="toaster"
      aria-live="polite"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      {live && (
        <div key={live.id} className={live.leaving ? "toast-out" : "toast-in"}>
          <Toast>
            <div className="flex items-center justify-between gap-s12">
              <span>{live.text}</span>
              {live.link && (
                <Link href={live.link.href} className={chip}>
                  {live.link.label}
                </Link>
              )}
              {live.action && (
                <Button
                  className={chip}
                  onClick={() => {
                    live.action!.run();
                    setHeld(false);
                    setLive(null);
                  }}
                >
                  {live.action.label}
                </Button>
              )}
            </div>
          </Toast>
        </div>
      )}
    </div>
  );
}
