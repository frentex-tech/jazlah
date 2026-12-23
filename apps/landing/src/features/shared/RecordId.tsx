"use client";
import { useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, ErrorState, Skeleton } from "@jazlah/ui";
import { WarningCircleIcon } from "@jazlah/icons";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { isId } from "@/links";
import { loadErrorText } from "./display";

type Item = { id: string; number: string | number };
type Page = { items: readonly Item[]; nextCursor: string | null };
/** Reads one page of a list that holds the record. */
export type ReadPage = (cursor: string | undefined, signal: AbortSignal) => Promise<Page>;

/**
 * An order, a complaint or a sacrifice is addressed by the number people know it by; the API reads it by
 * its id. This finds the id, newest first. An unknown number gives an empty id: the page's own "not found".
 */
export function RecordId({
  kind,
  value,
  lists,
  copy,
  children,
}: {
  kind: string;
  value: string;
  lists: readonly ReadPage[];
  copy: { title: string; description: string; retry: string; rateLimited: (seconds: string) => string };
  children: (id: string) => ReactNode;
}) {
  const direct = isId(value);
  const query = useQuery({
    queryKey: ["record-id", kind, value],
    enabled: !direct,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: Infinity,
    queryFn: async ({ signal }) => {
      for (const read of lists) {
        let cursor: string | undefined;
        do {
          const page = await read(cursor, signal);
          const found = page.items.find((item) => String(item.number) === value);
          if (found) return found.id;
          cursor = page.nextCursor ?? undefined;
        } while (cursor);
      }
      return "";
    },
  });

  if (direct) return children(value);
  if (query.isError)
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={copy.title}
          description={loadErrorText(copy, query.error)}
          action={
            <Button className={BUTTON_QUIET} onClick={() => void query.refetch()}>
              {copy.retry}
            </Button>
          }
        />
      </Card>
    );
  if (query.data === undefined)
    return (
      <div className="grid gap-s16" aria-busy="true">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  return children(query.data);
}

/** Shows the number in the address bar when the page was opened by the long id, as notifications do. */
export function useNumberInAddress(id: string, number: string | number | undefined) {
  useEffect(() => {
    if (number === undefined || !isId(id)) return;
    const { pathname, search, hash } = window.location;
    const next = pathname.replace(`/${id}/`, `/${number}/`);
    if (next !== pathname) window.history.replaceState(null, "", next + search + hash);
  }, [id, number]);
}
