"use client";
import { useEffect } from "react";

// Smooth wheel scrolling for mouse users. Touch keeps its native feel, and reduced motion turns it off.
export function SmoothScroll() {
  useEffect(() => {
    if (!matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let stop = () => {};
    let gone = false;
    void import("lenis").then(({ default: Lenis }) => {
      if (gone) return;
      const lenis = new Lenis({
        autoRaf: true,
        lerp: 0.11,
        anchors: true,
        // Open dialogs and the menu scroll themselves.
        prevent: (node) => !!node.closest("dialog"),
        virtualScroll: () => !document.querySelector("dialog[open]"),
      });
      stop = () => lenis.destroy();
    });
    return () => {
      gone = true;
      stop();
    };
  }, []);
  return null;
}
