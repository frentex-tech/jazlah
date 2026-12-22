export type ToastMessage = {
  text: string;
  /** A link ("View cart") or a button ("Undo"). */
  link?: { label: string; href: string };
  action?: { label: string; run: () => void };
};
const EVENT = "jazla:toast";
const NEXT = "jazla.toast.next";

export function toast(message: ToastMessage) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }));
}
/** Shows the message on the next page: sign-in and checkout finish with a full page load. */
export function toastNext(text: string) {
  try {
    sessionStorage.setItem(NEXT, text);
  } catch {
    /* Private browsing */
  }
}
export function takeNext() {
  try {
    const text = sessionStorage.getItem(NEXT);
    sessionStorage.removeItem(NEXT);
    return text;
  } catch {
    return null;
  }
}
export function onToast(fn: (message: ToastMessage) => void) {
  const listen = (e: Event) => fn((e as CustomEvent<ToastMessage>).detail);
  window.addEventListener(EVENT, listen);
  return () => window.removeEventListener(EVENT, listen);
}
