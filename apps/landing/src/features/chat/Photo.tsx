"use client";
import { useEffect, useState, useRef } from "react";
import { Button, Dialog } from "@jazlah/ui";
import { useBff } from "@/client";
import { chat } from "@/content/chat";
import { feed } from "@/content/feed";
import type { Lang } from "@/features/feed/shared";
import type { Message } from "./helpers";
export function Photo({ lang, message }: Lang & { message: Message }) {
  const request = useBff(),
    used = useRef(false);
  const [image, set] = useState(() =>
    message.image && Date.parse(message.image.expiresAt ?? "") > Date.now()
      ? message.image
      : null,
  );
  const [failed, fail] = useState(false),
    [large, setLarge] = useState(false);
  async function refresh() {
    if (used.current) {
      fail(true);
      return;
    }
    used.current = true;
    try {
      const x = await request(
        "/v1/customer/conversations/{id}/messages/{messageId}",
        "get",
        {
          id: message.conversationId,
          query: new URLSearchParams({ messageId: message.id }),
        },
      );
      if (!x.image) fail(true);
      else {
        set(x.image);
      }
    } catch {
      fail(true);
    }
  }
  useEffect(() => {
    if (!image && !used.current) void refresh();
  });
  return failed ? (
    <Button
      className="action-outline"
      onClick={() => {
        used.current = false;
        fail(false);
        set(null);
      }}
    >
      {feed[lang].retry}
    </Button>
  ) : image ? (
    <>
      <Button
        aria-label={chat[lang].photo}
        className="block"
        onClick={() => setLarge(true)}
      >
        <img
          key={image.url + String(used.current)}
          alt=""
          className="bubble-photo"
          src={image.url}
          referrerPolicy="no-referrer"
          onError={() => void refresh()}
        />
      </Button>
      {large && (
        <Dialog
          label={chat[lang].photo}
          close={chat[lang].close}
          onDismiss={() => setLarge(false)}
        >
          <img
            alt={chat[lang].photo}
            className="h-auto w-full rounded-image"
            src={image.url}
            referrerPolicy="no-referrer"
          />
        </Dialog>
      )}
    </>
  ) : (
    <div className="bubble-photo shimmer" aria-hidden />
  );
}
