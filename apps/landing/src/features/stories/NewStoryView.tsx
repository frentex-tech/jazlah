"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  FileUpload,
  Link,
  Skeleton,
  Textarea,
  type FileUploadItem,
  type FileUploadRejection,
} from "@jazlah/ui";
import { ReceiptIcon, WarningCircleIcon } from "@jazlah/icons";
import { BffError, useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { storiesCopy } from "@/content/stories";
import { Guard } from "@/features/customer/session";
import { OrderId } from "@/features/orders/OrderId";
import { loadErrorText } from "@/features/shared/display";
import { useUpload } from "@/features/uploads/useUpload";
import { MyStoryCard, type CustomerStory } from "./MyStoryCard";
import { url, type Locale } from "@/site";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BYTES = 30 * 1024 * 1024;
const MAX_VIDEO_SECONDS = 30;
const MAX_CAPTION = 300;
const ACCEPT_TYPES = "image/jpeg,image/png,image/webp,video/mp4";

function readVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const duration = video.duration;
      URL.revokeObjectURL(objectUrl);
      if (Number.isFinite(duration) && duration > 0) resolve(duration);
      else reject(new Error("unreadable"));
    };
    video.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("unreadable"));
    };
    video.src = objectUrl;
  });
}

function uploadErrorMessage(
  err: unknown,
  t: (typeof storiesCopy)[Locale],
): string {
  if (err instanceof BffError) {
    if (err.status === 429 || err.code === "RATE_LIMITED") {
      return t.rateLimited(err.retryAfter || "60");
    }
    if (err.code === "MEDIA_UPLOAD_REJECTED") {
      // The server measures the file itself; say which rule it broke.
      const reason = err.details?.reason;
      if (reason === "DURATION_NOT_ALLOWED") return t.errors.videoDuration;
      if (reason === "TOO_LARGE") return t.errors.fileSize;
      return t.errors.mediaRejected;
    }
    if (err.code === "MEDIA_CONTENT_TYPE_NOT_ALLOWED") return t.errors.fileType;
  }
  return t.errors.uploadFailed;
}

function submitErrorMessage(
  err: unknown,
  t: (typeof storiesCopy)[Locale],
): string {
  if (err instanceof BffError) {
    if (err.status === 429 || err.code === "RATE_LIMITED") {
      return t.rateLimited(err.retryAfter || "60");
    }
    switch (err.code) {
      case "STORY_ALREADY_EXISTS":
        return t.errors.storyExists;
      case "STORY_ORDER_NOT_DELIVERED":
        return t.errors.orderNotDelivered;
      case "MEDIA_NOT_READY":
      case "MEDIA_NOT_FOUND":
        return t.errors.mediaNotReady;
    }
  }
  return t.errors.generic;
}

export function NewStoryView({ lang }: { lang: Locale }) {
  return <Guard lang={lang}>{() => <StoryOrder lang={lang} />}</Guard>;
}

/** The whole page when there is no form to show: why, and where to go next. */
function Notice({
  title,
  body,
  error = false,
  action,
}: {
  title: string;
  body: string;
  error?: boolean;
  action: ReactNode;
}) {
  const State = error ? ErrorState : EmptyState;
  const Icon = error ? WarningCircleIcon : ReceiptIcon;
  return (
    <State heading="h1" icon={<Icon aria-hidden size={40} />} title={title} description={body} action={action} />
  );
}

/** The order comes in the address by its number, or by its id from an older link. */
function StoryOrder({ lang }: { lang: Locale }) {
  const value = useSearchParams().get("order")?.trim() ?? "";
  if (!value) return <NewStoryForm lang={lang} orderId="" />;
  return (
    <OrderId lang={lang} value={value}>
      {(id) => <NewStoryForm lang={lang} orderId={id} missing={!id} />}
    </OrderId>
  );
}

function NewStoryForm({ lang, orderId, missing }: { lang: Locale; orderId: string; missing?: boolean }) {
  const t = storiesCopy[lang];
  const validOrderId = UUID.test(orderId);

  const request = useBff();
  const queryClient = useQueryClient();
  const uploader = useUpload("stories.media");

  const orderQuery = useQuery({
    queryKey: ["order", orderId],
    enabled: validOrderId,
    queryFn: ({ signal }) =>
      request("/v1/customer/orders/{id}", "get", { id: orderId, signal }),
    retry: false,
  });

  // Says early that this order has a story. When this read fails or the story is on a later page, posting still refuses.
  const myStoriesQuery = useQuery({
    queryKey: ["customer", "stories", "check"],
    enabled: validOrderId,
    queryFn: ({ signal }) =>
      request("/v1/customer/stories", "get", {
        query: new URLSearchParams({ limit: "50" }),
        signal,
      }),
    retry: false,
  });

  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mediaId, setMediaId] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [canRetryUpload, setCanRetryUpload] = useState(false);
  const [caption, setCaption] = useState("");
  const [created, setCreated] = useState<CustomerStory | null>(null);
  // Only the newest pick counts: reading a video takes a moment, and the customer may choose again meanwhile.
  const pick = useRef<File | null>(null);

  useEffect(() => {
    if (!pickedFile) {
      setPreviewUrl(null);
      return;
    }
    const nextUrl = URL.createObjectURL(pickedFile);
    setPreviewUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
  }, [pickedFile]);

  const { cancel } = uploader;
  useEffect(() => cancel, [cancel]);

  const startUpload = async (file: File) => {
    setFileError(null);
    setCanRetryUpload(false);
    setMediaId(null);
    try {
      setMediaId(await uploader.upload(file));
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      const refused =
        err instanceof BffError &&
        (err.code === "MEDIA_UPLOAD_REJECTED" ||
          err.code === "MEDIA_CONTENT_TYPE_NOT_ALLOWED");
      setFileError(uploadErrorMessage(err, t));
      setCanRetryUpload(!refused);
    }
  };

  const handlePick = async ([file]: File[]) => {
    pick.current = file;
    setFileError(null);
    setCanRetryUpload(false);
    if (file.type === "video/mp4") {
      const seconds = await readVideoDuration(file).catch(() => null);
      if (pick.current !== file) return;
      if (seconds === null || seconds > MAX_VIDEO_SECONDS) {
        setFileError(seconds === null ? t.errors.videoUnreadable : t.errors.videoDuration);
        return;
      }
    }
    setPickedFile(file);
    void startUpload(file);
  };

  const handleReject = ([first]: FileUploadRejection[]) => {
    setCanRetryUpload(false);
    setFileError(first.reason === "size" ? t.errors.fileSize : t.errors.fileType);
  };

  const handleRemove = () => {
    pick.current = null;
    uploader.cancel();
    uploader.reset();
    setPickedFile(null);
    setMediaId(null);
    setFileError(null);
    setCanRetryUpload(false);
  };

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!mediaId) throw new Error("missing media");
      const trimmed = caption.trim();
      return request("/v1/customer/stories", "post", {
        body: {
          orderId,
          mediaId,
          ...(trimmed ? { caption: trimmed } : {}),
        },
      });
    },
    onSuccess: (story) => {
      setCreated(story);
      void queryClient.invalidateQueries({ queryKey: ["customer", "stories"] });
    },
    onError: (err) => {
      if (!(err instanceof BffError)) return;
      // The first answer may have been lost on the way: read the story that is already there.
      if (err.code === "STORY_ALREADY_EXISTS")
        void queryClient.invalidateQueries({ queryKey: ["customer", "stories"] });
      if (err.code === "MEDIA_NOT_FOUND" || err.code === "MEDIA_NOT_READY") {
        setMediaId(null);
        setCanRetryUpload(true);
      }
    },
  });

  const toOrders = (
    <Link href={url(lang, "orders/")} className={BUTTON}>
      {t.backToOrders}
    </Link>
  );
  const toOrder = (
    <Link href={url(lang, `orders/${orderId}/`)} className={BUTTON_QUIET}>
      {t.backToOrder}
    </Link>
  );

  if (missing)
    return <Notice title={t.orderNotFoundTitle} body={t.orderNotFoundBody} action={toOrders} />;

  if (!validOrderId)
    return <Notice title={t.missingOrderTitle} body={t.missingOrderBody} action={toOrders} />;

  if (created) {
    const live = created.status === "approved";
    return (
      <div className="mx-auto grid w-full max-w-feature grid-cols-1 gap-s20" role="status">
        <header className="grid gap-s8">
          <h1 className="display text-web-3xl text-ink">
            {live ? t.postedPostTitle : t.postedPreTitle}
          </h1>
          <p className="text-ink-2">{live ? t.postedPostBody : t.postedPreBody}</p>
        </header>
        <MyStoryCard lang={lang} story={created} />
        <div className="flex flex-wrap gap-s12">
          <Link href={url(lang, "stories/")} className={BUTTON}>
            {t.viewStories}
          </Link>
          {toOrder}
        </div>
      </div>
    );
  }

  if (orderQuery.isError && !orderQuery.data) {
    const notFound =
      orderQuery.error instanceof BffError && orderQuery.error.status === 404;
    return notFound ? (
      <Notice title={t.orderNotFoundTitle} body={t.orderNotFoundBody} action={toOrders} />
    ) : (
      <Notice
        error
        title={t.orderErrorTitle}
        body={loadErrorText(
          { description: t.errors.generic, rateLimited: t.rateLimited },
          orderQuery.error,
        )}
        action={
          <Button variant="secondary" onClick={() => void orderQuery.refetch()}>
            {t.retry}
          </Button>
        }
      />
    );
  }

  if (!orderQuery.data || myStoriesQuery.isPending) {
    return (
      <div className="mx-auto grid w-full max-w-feature gap-s16" aria-busy="true">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  const order = orderQuery.data;
  if (order.status !== "delivered" && order.status !== "collected")
    return (
      <Notice title={t.orderNotDeliveredTitle} body={t.orderNotDeliveredBody} action={toOrder} />
    );

  const existing = myStoriesQuery.data?.items.find((s) => s.orderId === order.id);
  if (existing)
    return (
      <div className="mx-auto grid w-full max-w-feature grid-cols-1 gap-s20">
        <header className="grid gap-s8">
          <h1 className="display text-web-3xl text-ink">{t.alreadyExistsTitle}</h1>
          <p className="text-ink-2">{t.alreadyExistsBody}</p>
        </header>
        <MyStoryCard lang={lang} story={existing} />
        <div className="flex flex-wrap gap-s12">{toOrder}</div>
      </div>
    );

  const uploadItems: FileUploadItem[] = pickedFile
    ? [
        {
          id: "story-media",
          name: pickedFile.name,
          sizeBytes: pickedFile.size,
          previewUrl: pickedFile.type.startsWith("image/") ? previewUrl : null,
          progress: uploader.progress,
          status: uploader.uploading
            ? "uploading"
            : mediaId
              ? "done"
              : fileError
                ? "error"
                : "idle",
          error: fileError,
        },
      ]
    : [];

  return (
    <div className="mx-auto grid w-full max-w-feature grid-cols-1 gap-s24">
      <header className="grid gap-s8">
        <Link
          href={url(lang, "stories/")}
          className="action-link justify-self-start"
        >
          {t.backToStories}
        </Link>
        <h1 className="display text-web-3xl text-ink">{t.newTitle}</h1>
        <p className="text-web-base text-ink-2">
          {t.newSubtitle} {t.orderLabel} <bdi>{order.number}</bdi>
        </p>
      </header>

      <Card>
        <form
          className="grid gap-s20"
          onSubmit={(e) => {
            e.preventDefault();
            if (!mediaId || uploader.uploading || submitMutation.isPending) {
              return;
            }
            submitMutation.mutate();
          }}
        >
          <FileUpload
            label={t.mediaLabel}
            hint={t.mediaHint}
            error={pickedFile ? undefined : (fileError ?? undefined)}
            accept={ACCEPT_TYPES}
            maxFiles={1}
            maxBytes={MAX_BYTES}
            items={uploadItems}
            onPick={(files) => void handlePick(files)}
            onReject={handleReject}
            onRemove={handleRemove}
            pickLabel={t.pickMedia}
            removeLabel={(name) => `${t.removeMedia} ${name}`}
            uploadingLabel={t.uploadingMedia}
            disabled={submitMutation.isPending}
          />

          {canRetryUpload && pickedFile && (
            <div>
              <Button
                variant="secondary"
                onClick={() => void startUpload(pickedFile)}
              >
                {t.retryUpload}
              </Button>
            </div>
          )}

          {previewUrl && pickedFile && (
            <div className="grid gap-s8">
              <p className="text-web-sm font-semibold text-ink">
                {t.previewHeading}
              </p>
              <div className="relative aspect-story w-s256 max-w-full overflow-hidden rounded-card bg-primary-night">
                {pickedFile.type === "video/mp4" ? (
                  <video
                    src={previewUrl}
                    aria-label={t.previewHeading}
                    controls
                    muted
                    playsInline
                    className="absolute inset-0 size-full object-cover"
                  />
                ) : (
                  <img
                    src={previewUrl}
                    alt=""
                    className="absolute inset-0 size-full object-cover"
                  />
                )}
              </div>
            </div>
          )}

          <div className="grid gap-s4">
            <Textarea
              label={t.captionLabel}
              placeholder={t.captionPlaceholder}
              maxLength={MAX_CAPTION}
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              disabled={submitMutation.isPending}
            />
            <p className="text-end text-web-xs text-ink-2">
              {t.captionCounter(caption.length, MAX_CAPTION)}
            </p>
          </div>

          {submitMutation.isError && (
            <p role="alert" className="text-web-sm font-medium text-danger">
              {submitErrorMessage(submitMutation.error, t)}
            </p>
          )}

          <div className="flex flex-wrap gap-s12">
            <Button
              type="submit"
              variant="primary"
              loading={submitMutation.isPending}
              disabled={!mediaId || uploader.uploading}
            >
              {submitMutation.isPending ? t.submitting : t.submit}
            </Button>
            {toOrder}
          </div>
        </form>
      </Card>
    </div>
  );
}
