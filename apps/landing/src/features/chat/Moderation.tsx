"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, Dialog, Select, Textarea } from "@jazlah/ui";
import { FlagIcon } from "@jazlah/icons";
import { useBff } from "@/client";
import { toast } from "@/components/toast";
import { chat } from "@/content/chat";
import { feed } from "@/content/feed";
import { Failure, type Lang, type Schema } from "@/features/feed/shared";
const reasons = ["offensive_content", "fraud", "harassment", "other"] as const;
type Target = Lang &
  Pick<Schema["CreateFeedReportDto"], "targetId" | "targetType">;
type Person = Lang & { id: string; unblock: boolean };
type Shown = { onDismiss: () => void };
export function ReportDialog({
  lang,
  targetId,
  targetType,
  onDismiss,
}: Target & Shown) {
  const t = chat[lang],
    request = useBff();
  const [reason, setReason] = useState<(typeof reasons)[number]>(reasons[0]),
    [note, setNote] = useState("");
  const report = useMutation({
    mutationFn: () =>
      request("/v1/customer/reports", "post", {
        body: { targetId, targetType, reason, note: note.trim() || null },
      }),
    onSuccess: () => {
      toast({ text: t.thanks });
      onDismiss();
    },
  });
  return (
    <Dialog
      label={t.reportTitle}
      close={feed[lang].cancel}
      onDismiss={onDismiss}
      action={
        <Button loading={report.isPending} onClick={() => report.mutate()}>
          {t.sendReport}
        </Button>
      }
    >
      <div className="grid gap-s16">
        <p className="text-web-sm text-ink-2">{t.reportHint}</p>
        <Select
          label={t.reason}
          value={reason}
          onChange={(e) =>
            setReason(
              reasons.find((k) => k === e.target.value) ?? reasons[0],
            )
          }
        >
          {reasons.map((k) => (
            <option key={k} value={k}>
              {t[k]}
            </option>
          ))}
        </Select>
        <Textarea
          label={t.reportNote}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        {report.error && <Failure lang={lang} error={report.error} />}
      </div>
    </Dialog>
  );
}
export function Report(props: Target) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        className="action-link text-ink-2"
        onClick={() => setOpen(true)}
      >
        <span className="flex items-center gap-s8">
          <FlagIcon aria-hidden size={18} />
          {chat[props.lang].report}
        </span>
      </Button>
      {open && <ReportDialog {...props} onDismiss={() => setOpen(false)} />}
    </>
  );
}
export function BlockDialog({ lang, id, unblock, onDismiss }: Person & Shown) {
  const request = useBff(),
    t = chat[lang],
    cache = useQueryClient();
  const change = useMutation({
    mutationFn: () =>
      request(
        unblock
          ? "/v1/customer/users/{id}/unblock"
          : "/v1/customer/users/{id}/block",
        "post",
        { id },
      ),
    onSuccess: async () => {
      await Promise.all(
        ["feed", "chat"].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      );
      toast({ text: unblock ? t.unblocked : t.blocked });
      onDismiss();
    },
  });
  return (
    <Dialog
      label={unblock ? t.unblockTitle : t.blockTitle}
      close={feed[lang].cancel}
      onDismiss={onDismiss}
      action={
        <Button
          variant={unblock ? "primary" : "danger"}
          loading={change.isPending}
          onClick={() => change.mutate()}
        >
          {unblock ? t.unblock : t.block}
        </Button>
      }
    >
      <div className="grid gap-s12">
        <p className="text-ink-2">
          {unblock ? t.confirmUnblock : t.confirmBlock}
        </p>
        {change.error && <Failure lang={lang} error={change.error} />}
      </div>
    </Dialog>
  );
}
export function Block(props: Person) {
  const [open, setOpen] = useState(false),
    t = chat[props.lang];
  return (
    <>
      <Button className="action-outline" onClick={() => setOpen(true)}>
        {props.unblock ? t.unblock : t.block}
      </Button>
      {open && <BlockDialog {...props} onDismiss={() => setOpen(false)} />}
    </>
  );
}
