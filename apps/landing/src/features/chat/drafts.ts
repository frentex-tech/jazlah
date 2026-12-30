"use client";
import { useSyncExternalStore } from "react";
import type { Send } from "./helpers";
// Unsent words stay on this device, per person and conversation, until they are sent.
const DRAFT = "jazla.chat.draft.",
  UNSENT = "jazla.chat.unsent.",
  EVENT = "jazla:chat-draft";
function read(key: string) {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}
function write(key: string, value: string) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    /* Private browsing or a full store: the words stay on screen only. */
  }
}
export const readDraft = (user: string, id: string) =>
  read(DRAFT + user + "." + id);
export function writeDraft(user: string, id: string, text: string) {
  write(DRAFT + user + "." + id, text.trim() ? text : "");
  window.dispatchEvent(new Event(EVENT));
}
export function readUnsent(user: string, id: string): Send[] {
  try {
    const rows: unknown = JSON.parse(read(UNSENT + user + "." + id) || "[]");
    return Array.isArray(rows)
      ? rows.filter((x): x is Send => typeof x?.clientMessageId === "string")
      : [];
  } catch {
    return [];
  }
}
export function writeUnsent(user: string, id: string, rows: Send[]) {
  write(UNSENT + user + "." + id, rows.length ? JSON.stringify(rows) : "");
}
/** On a shared device the next person must not find them. */
export function forgetDrafts(keep = "") {
  try {
    for (const key of Object.keys(localStorage))
      for (const start of [DRAFT, UNSENT])
        if (key.startsWith(start) && !(keep && key.startsWith(start + keep)))
          localStorage.removeItem(key);
  } catch {
    /* Nothing is stored. */
  }
}
function subscribe(run: () => void) {
  window.addEventListener(EVENT, run);
  window.addEventListener("storage", run);
  return () => {
    window.removeEventListener(EVENT, run);
    window.removeEventListener("storage", run);
  };
}
export const useDraft = (user: string, id: string) =>
  useSyncExternalStore(
    subscribe,
    () => readDraft(user, id),
    () => "",
  );
