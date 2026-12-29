"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, Select, Textarea } from "@jazlah/ui";
import { useBff } from "@/client";
import { chat } from "@/content/chat";
import { feed } from "@/content/feed";
import { Failure, type Lang, type Schema } from "@/features/feed/shared";
export function Report({
  lang,
  targetId,
  targetType,
  defaultOpen = false,
  onClose,
}: Lang &
  Pick<Schema["CreateFeedReportDto"], "targetId" | "targetType"> & {
    defaultOpen?: boolean;
    onClose?: () => void;
  }) {
  const [open, setOpen] = useState(defaultOpen),
    t = chat[lang],
    request = useBff();
  const report = useMutation({
    mutationFn: (body: Schema["CreateFeedReportDto"]) =>
      request("/v1/customer/reports", "post", { body }),
  });
  const reasons: Schema["FeedReportReason"][] = [
    "offensive_content",
    "fraud",
    "harassment",
    "other",
  ];
  if (report.isSuccess) return <p role="status">{t.thanks}</p>;
  return open ? (
    <form
      className="grid w-full min-w-0 gap-s12"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const reason = reasons.find((k) => k === data.get("reason"));
        if (reason && !report.isPending)
          report.mutate({
            targetType,
            targetId,
            reason,
            note: String(data.get("note") ?? "").trim() || null,
          });
      }}
    >
      <Select label={t.reason} name="reason" defaultValue={reasons[0]}>
        {reasons.map((k) => (
          <option key={k} value={k}>
            {t[k]}
          </option>
        ))}
      </Select>
      <Textarea name="note" maxLength={500} label={feed[lang].notes} />
      {report.error && <Failure lang={lang} error={report.error} />}
      <div className="flex flex-wrap gap-s8">
        <Button
          type="submit"
          className="action-primary"
          disabled={report.isPending}
        >
          {t.report}
        </Button>
        <Button
          type="button"
          className="action-outline"
          disabled={report.isPending}
          onClick={() => {
            setOpen(false);
            onClose?.();
          }}
        >
          {feed[lang].cancel}
        </Button>
      </div>
    </form>
  ) : (
    <Button className="action-outline" onClick={() => setOpen(true)}>
      {t.report}
    </Button>
  );
}
export function Block({
  lang,
  id,
  unblock,
}: Lang & { id: string; unblock: boolean }) {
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
    },
  });
  return (
    <>
      <Button
        className="action-outline"
        disabled={change.isPending}
        onClick={() => {
          if (window.confirm(unblock ? t.confirmUnblock : t.confirmBlock))
            change.mutate();
        }}
      >
        {unblock ? t.unblock : t.block}
      </Button>
      {change.error && <Failure lang={lang} error={change.error} />}
    </>
  );
}
