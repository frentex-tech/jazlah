"use client";
import { useEffect, useState } from "react";
import { catalog } from "@/catalog";

// Public navigation must survive guest session cache resets.
export function usePublicList<T>(path: string) {
  const [data, setData] = useState<T>();
  useEffect(() => {
    const controller = new AbortController();
    catalog<T>(path, controller.signal).then(
      (result) => {
        if (!controller.signal.aborted) setData(result);
      },
      () => {
        if (!controller.signal.aborted) setData(undefined);
      },
    );
    return () => controller.abort();
  }, [path]);
  return data;
}
