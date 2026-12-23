"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { components } from "@jazlah/api-client";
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
import { usePublicList } from "@/components/catalog/usePublicList";
import { storiesCopy } from "@/content/stories";
import { Guard } from "@/features/customer/session";
import { loadErrorText } from "@/features/shared/display";
import { useUpload } from "@/features/uploads/useUpload";
import { url, type Locale } from "@/site";

type StorySettings = components["schemas"]["StorySettingsResponseDto"];
type CreatedStory = components["schemas"]["StoryResponseDto"];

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
    if (err.code === "MEDIA_UPLOAD_REJECTED") return t.errors.mediaRejected;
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
      case "MEDIA_UPLOAD_REJECTED":
        return t.errors.mediaRejected;
      case "MEDIA_NOT_READY":
      case "MEDIA_NOT_FOUND":
        return t.errors.mediaNotReady;
    }
  }
  return t.errors.generic;
}

export function NewStoryView({ lang }: { lang: Locale }) {
  return (
    <Guard lang={lang}>{() => <NewStoryForm lang={lang} />}</Guard>
  );
}

function NewStoryForm({ lang }: { lang: Locale }) {
  const t = storiesCopy[lang];
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order")?.trim() ?? "";
  const validOrderId = UUID.test(orderId);

  const request = useBff();
  const queryClient = useQueryClient();
  const uploader = useUpload("stories.media");
  const settings = usePublicList<StorySettings>("/stories/settings/");

  const orderQuery = useQuery({
    queryKey: ["order", orderId],
    enabled: validOrderId,
    queryFn: ({ signal }) =>
      request("/v1/customer/orders/{id}", "get", { id: orderId, signal }),
    retry: false,
  });

  const myStoriesQuery = useQuery({
    queryKey: ["customer", "stories", "check", orderId],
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
  const [created, setCreated] = useState<CreatedStory | null>(null);

  useEffect(() => {
    if (!pickedFile) {
      setPreviewUrl(null);
      return;
    }
    const nextUrl = URL.createObjectURL(pickedFile);
    setPreviewUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
  }, [pickedFile]);

  const startUpload = useCallback(
    async (file: File) => {
      setFileError(null);
      setCanRetryUpload(false);
      setMediaId(null);
      try {
        const id = await uploader.upload(file);
        setMediaId(id);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        const rejected =
          err instanceof BffError &&
          (err.code === "MEDIA_UPLOAD_REJECTED" ||
            err.code === "MEDIA_CONTENT_TYPE_NOT_ALLOWED");
        setFileError(uploadErrorMessage(err, t));
        setCanRetryUpload(!rejected);
      }
    },
    [t, uploader],
  );

  const handlePick = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      setFileError(null);
      setCanRetryUpload(false);

      if (file.type === "video/mp4") {
        try {
          const duration = await readVideoDuration(file);
          if (duration > MAX_VIDEO_SECONDS) {
            setPickedFile(null);
            setMediaId(null);
            setFileError(t.errors.videoDuration);
            return;
          }
        } catch {
          setPickedFile(null);
          setMediaId(null);
          setFileError(t.errors.videoUnreadable);
          return;
        }
      }

      setPickedFile(file);
      void startUpload(file);
    },
    [startUpload, t.errors.videoDuration, t.errors.videoUnreadable],
  );

  const handleReject = useCallback(
    (rejections: FileUploadRejection[]) => {
      const first = rejections[0];
      if (!first) return;
      setCanRetryUpload(false);
      if (first.reason === "size") setFileError(t.errors.fileSize);
      else setFileError(t.errors.fileType);
    },
    [t.errors.fileSize, t.errors.fileType],
  );

  const handleRemove = useCallback(() => {
    uploader.cancel();
    uploader.reset();
    setPickedFile(null);
    setMediaId(null);
    setFileError(null);
    setCanRetryUpload(false);
  }, [uploader]);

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
  });

  if (!validOrderId) {
    return (
      <div className="wrap py-s24 md:py-s32">
        <EmptyState
          icon={<ReceiptIcon aria-hidden size={32} />}
          title={t.missingOrderTitle}
          description={t.missingOrderBody}
          action={
            <Link href={url(lang, "orders/")} className="action">
              {t.backToOrders}
            </Link>
          }
        />
      </div>
    );
  }

  if (orderQuery.isPending) {
    return (
      <div className="wrap grid gap-s16 py-s24 md:py-s32">
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (orderQuery.isError) {
    const isNotFound =
      orderQuery.error instanceof BffError &&
      (orderQuery.error.status === 404 ||
        orderQuery.error.code === "NOT_FOUND");
    if (isNotFound) {
      return (
        <div className="wrap py-s24 md:py-s32">
          <EmptyState
            icon={<ReceiptIcon aria-hidden size={32} />}
            title={t.orderNotFoundTitle}
            description={t.orderNotFoundBody}
            action={
              <Link href={url(lang, "orders/")} className="action">
                {t.backToOrders}
              </Link>
            }
          />
        </div>
      );
    }
    return (
      <div className="wrap py-s24 md:py-s32">
        <ErrorState
          icon={<WarningCircleIcon aria-hidden size={32} />}
          title={t.orderNotFoundTitle}
          description={loadErrorText(
            { description: t.errors.generic, rateLimited: t.rateLimited },
            orderQuery.error,
          )}
          action={
            <Button variant="secondary" onClick={() => orderQuery.refetch()}>
              {t.retry}
            </Button>
          }
        />
      </div>
    );
  }

  const order = orderQuery.data;
  const isReceived =
    order.status === "delivered" || order.status === "collected";
  if (!isReceived) {
    return (
      <div className="wrap py-s24 md:py-s32">
        <EmptyState
          icon={<ReceiptIcon aria-hidden size={32} />}
          title={t.orderNotDeliveredTitle}
          description={t.orderNotDeliveredBody}
          action={
            <Link href={url(lang, `orders/${order.id}/`)} className="action-secondary">
              {t.backToOrder}
            </Link>
          }
        />
      </div>
    );
  }

  const alreadyHasStory = myStoriesQuery.data?.items.some(
    (s) => s.orderId === order.id,
  );
  if (alreadyHasStory && !created) {
    return (
      <div className="wrap py-s24 md:py-s32">
        <EmptyState
          icon={<ReceiptIcon aria-hidden size={32} />}
          title={t.alreadyExistsTitle}
          description={t.alreadyExistsBody}
          action={
            <Link href={url(lang, "stories/")} className="action">
              {t.viewStories}
            </Link>
          }
        />
      </div>
    );
  }

  if (created) {
    const isPost =
      settings.data?.moderation === "post" || created.status === "approved";
    return (
      <div className="wrap py-s24 md:py-s32">
        <Card>
          <div className="grid gap-s12">
            <h1 className="display text-web-2xl text-ink">
              {isPost ? t.postedPostTitle : t.postedPreTitle}
            </h1>
            <p className="text-web-base text-ink-muted">
              {isPost ? t.postedPostBody : t.postedPreBody}
            </p>
            <div className="flex flex-wrap gap-s12 pt-s8">
              <Link href={url(lang, "stories/")} className="action">
                {t.viewStories}
              </Link>
              <Link href={url(lang, `orders/${order.id}/`)} className="action-secondary">
                {t.backToOrder}
              </Link>
            </div>
          </div>
        </Card>
      </div>
    );
  }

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
    <div className="wrap grid max-w-2xl gap-s24 py-s24 md:py-s32">
      <header className="grid gap-s8">
        <Link
          href={url(lang, "stories/")}
          className="action-quiet justify-self-start"
        >
          {t.backToStories}
        </Link>
        <h1 className="display text-web-3xl text-ink">{t.newTitle}</h1>
        <p className="text-web-base text-ink-muted">
          {t.newSubtitle} ({t.orderLabel(order.number)})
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
            error={fileError ?? undefined}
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
              <div className="story-card w-story-lg">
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
            <p className="text-end text-web-xs text-ink-muted">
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
            <Link href={url(lang, `orders/${order.id}/`)} className="action-secondary">
              {t.backToOrder}
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}
