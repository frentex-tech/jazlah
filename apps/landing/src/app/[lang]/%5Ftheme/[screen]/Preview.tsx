"use client";

import { useLayoutEffect } from "react";

export default function Preview() {
  useLayoutEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const root = document.documentElement.dataset;
    const { font, surface } = root;
    const family = params.get("font");
    const background = params.get("surface");
    if (family && ["Current", "A", "B", "C"].includes(family))
      root.font = family;
    if (background && ["Current", "1", "2", "3"].includes(background))
      root.surface = background;
    return () => {
      Object.assign(root, { font, surface });
    };
  }, []);
  return null;
}
