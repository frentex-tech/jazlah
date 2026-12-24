"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useBff } from "@/client";
import { useMe } from "./session";

const keyOf = (owner: string) => "jazla.delivery.v1." + owner;
const read = (key: string) => {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return ""; // Private browsing
  }
};

/** A member's saved addresses: one list for the header, checkout and the account. */
export function useAddresses(enabled = true) {
  const request = useBff();
  return useQuery({
    queryKey: ["addresses"],
    enabled,
    retry: false,
    queryFn: ({ signal }) => request("/v1/customer/addresses", "get", { signal }),
  });
}

/**
 * Where to deliver, shared by the header and checkout: a saved address id for a
 * member, a city for a visitor. `city` is what the visitor picked before signing in.
 */
export function useDeliveryChoice() {
  const me = useMe();
  const key = keyOf(me.data?.userId ?? "guest");
  const [choice, setChoice] = useState({ key: "", value: "", city: "" });
  useEffect(() => {
    const sync = () => setChoice({ key, value: read(key), city: read(keyOf("guest")) });
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);
  function choose(value: string) {
    setChoice((old) => ({ ...old, key, value }));
    try {
      localStorage.setItem(key, value);
      window.dispatchEvent(new StorageEvent("storage", { key, newValue: value }));
    } catch {
      /* Kept in memory */
    }
  }
  return { me, value: choice.key === key ? choice.value : "", city: choice.city, choose };
}
