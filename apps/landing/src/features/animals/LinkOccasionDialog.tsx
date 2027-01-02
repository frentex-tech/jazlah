"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Dialog,
  Link,
  RadioCard,
  RadioGroup,
  Skeleton,
} from "@jazlah/ui";
import { text } from "@/catalog";
import { useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { toast } from "@/components/toast";
import { animalsCopy } from "@/content/animals";
import { formatDay } from "@/features/checkout/helpers";
import type { Locale } from "@/site";
import { url } from "@/site";
import {
  animalErrorMessage,
  eligibleOccasionsForAnimal,
  type ReservedAnimal,
} from "./helpers";

export function LinkOccasionDialog({
  lang,
  animalId,
  onLinked,
  onDismiss,
}: {
  lang: Locale;
  animalId: string;
  onLinked: (updated: ReservedAnimal) => void;
  onDismiss: () => void;
}) {
  const t = animalsCopy[lang];
  const request = useBff();
  const queryClient = useQueryClient();

  const [selectedId, setSelectedId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const query = useQuery({
    queryKey: ["occasions", "list", "link-animal"],
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/occasions", "get", {
        signal,
        query: new URLSearchParams({ status: "needs_quote", limit: "50" }),
      }),
  });

  const eligible = eligibleOccasionsForAnimal(query.data?.items ?? []);
  const activeId =
    selectedId && eligible.some((o) => o.id === selectedId)
      ? selectedId
      : (eligible[0]?.id ?? "");

  async function handleConfirm() {
    if (!activeId || submitting) return;
    setSubmitting(true);
    setErrorMsg("");
    try {
      const updated = await request(
        "/v1/customer/animals/{id}/link-occasion",
        "post",
        {
          id: animalId,
          body: { occasionRequestId: activeId },
        },
      );
      queryClient.setQueryData(["animals", "detail", animalId], updated);
      void queryClient.invalidateQueries({ queryKey: ["animals"] });
      void queryClient.invalidateQueries({ queryKey: ["occasions"] });
      toast({ text: t.linkOccasion.success });
      onLinked(updated);
    } catch (err) {
      setErrorMsg(animalErrorMessage(lang, err));
      void queryClient.invalidateQueries({
        queryKey: ["animals", "detail", animalId],
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      label={t.linkOccasion.dialogTitle}
      close={t.linkOccasion.cancel}
      onDismiss={() => {
        if (!submitting) onDismiss();
      }}
    >
      <div className="space-y-s16">
        <p className="text-web-sm text-ink-2">{t.linkOccasion.intro}</p>

        {query.isPending ? (
          <div className="space-y-s8" aria-busy="true">
            <p className="text-web-sm text-ink-2">{t.linkOccasion.loading}</p>
            <Skeleton />
          </div>
        ) : query.isError ? (
          <div role="alert" className="space-y-s12">
            <p className="text-web-sm text-danger">{t.linkOccasion.error}</p>
            <Button
              type="button"
              className={BUTTON_QUIET}
              onClick={() => void query.refetch()}
            >
              {t.list.retry}
            </Button>
          </div>
        ) : eligible.length === 0 ? (
          <div className="space-y-s12 rounded-card bg-surface p-s14">
            <p className="font-semibold text-ink">{t.linkOccasion.emptyTitle}</p>
            <p className="text-web-sm text-ink-2">{t.linkOccasion.emptyBody}</p>
            <Link href={url(lang, "occasions/new/")} className={BUTTON}>
              {t.linkOccasion.createOccasion}
            </Link>
          </div>
        ) : (
          <RadioGroup
            label={t.linkOccasion.selectLabel}
            labelHidden
            hiddenReason="The dialog title names the occasion request picker"
            disabled={submitting}
          >
            <div className="grid grid-cols-1 gap-s10">
              {eligible.map((req) => (
                <RadioCard
                  key={req.id}
                  name="link-occasion-request"
                  value={req.id}
                  label={`${req.number} · ${formatDay(lang, req.eventDate)}`}
                  detail={text(req.type.name, lang)}
                  checked={activeId === req.id}
                  disabled={submitting}
                  onChange={() => {
                    setSelectedId(req.id);
                    setErrorMsg("");
                  }}
                />
              ))}
            </div>
          </RadioGroup>
        )}

        {errorMsg && (
          <p role="alert" className="text-web-sm text-danger">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-s10">
          <Button
            type="button"
            className={BUTTON_QUIET}
            disabled={submitting}
            onClick={onDismiss}
          >
            {t.linkOccasion.cancel}
          </Button>
          {eligible.length > 0 && (
            <Button
              type="button"
              className={BUTTON}
              disabled={!activeId || submitting}
              onClick={() => void handleConfirm()}
            >
              {submitting ? t.linkOccasion.submitting : t.linkOccasion.confirm}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
