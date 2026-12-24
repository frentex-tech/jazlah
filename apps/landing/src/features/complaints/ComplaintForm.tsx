"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import {
  Button,
  Card,
  ErrorState,
  FileUpload,
  Link,
  Select,
  Textarea,
  type FileUploadItem,
  type FileUploadRejection,
} from "@jazlah/ui";
import { WarningCircleIcon } from "@jazlah/icons";
import { BffError, useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { toast } from "@/components/toast";
import { attempt, isUuid } from "@/features/checkout/helpers";
import { Guard } from "@/features/customer/session";
import { UPLOAD_LIMITS, useUpload } from "@/features/uploads/useUpload";
import { complaintsCopy, type ComplaintTypeKey } from "@/content/complaints";
import { OrderId } from "@/features/orders/OrderId";
import { url, type Locale } from "@/site";

const MAX_PHOTOS = 5;
const MIN_DESCRIPTION = 10;
const MAX_DESCRIPTION = 1000;

type PhotoEntry = {
  id: string;
  file: File;
  name: string;
  sizeBytes: number;
  previewUrl: string | null;
  progress: number;
  status: "uploading" | "done" | "error";
  mediaId: string | null;
  error: string | null;
  controller: AbortController;
};

function isHeicFile(file: File): boolean {
  const type = (file.type || "").toLowerCase();
  if (type === "image/heic" || type === "image/heif") return true;
  return /\.(heic|heif)$/i.test(file.name || "");
}

export function ComplaintForm({
  lang,
  orderId,
}: {
  lang: Locale;
  orderId: string;
}) {
  return (
    <Guard lang={lang}>
      {() => (
        <OrderId lang={lang} value={orderId}>
          {(id) => <ComplaintFormContent lang={lang} orderId={id} />}
        </OrderId>
      )}
    </Guard>
  );
}

function ComplaintFormContent({
  lang,
  orderId,
}: {
  lang: Locale;
  orderId: string;
}) {
  const router = useRouter();
  const request = useBff();
  const queryClient = useQueryClient();
  const { upload } = useUpload("complaint.photo");
  const t = complaintsCopy[lang];
  const limits = UPLOAD_LIMITS["complaint.photo"];

  const [type, setType] = useState<ComplaintTypeKey>("product_quality");
  const [description, setDescription] = useState("");
  const [descriptionError, setDescriptionError] = useState<string | undefined>(
    undefined,
  );
  const [photos, setPhotos] = useState<PhotoEntry[]>([]);
  const [rejections, setRejections] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const photosRef = useRef<PhotoEntry[]>([]);
  photosRef.current = photos;

  useEffect(() => {
    return () => {
      for (const p of photosRef.current) {
        p.controller.abort();
        if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
      }
    };
  }, []);

  const uploadErrorText = useCallback(
    (err: unknown): string => {
      if (err instanceof BffError) {
        if (err.code === "MEDIA_CONTENT_TYPE_NOT_ALLOWED") {
          return t.form.uploadError.typeNotAllowed;
        }
        if (err.code === "MEDIA_UPLOAD_REJECTED") {
          return t.form.uploadError.rejected;
        }
        if (err.status === 429 || err.code === "RATE_LIMITED") {
          return t.form.uploadError.rateLimited(err.retryAfter || "60");
        }
      }
      return t.form.uploadError.generic;
    },
    [t],
  );

  const runUpload = useCallback(
    (id: string, file: File, controller: AbortController) => {
      upload(file, {
        signal: controller.signal,
        onProgress: (pct) => {
          setPhotos((prev) =>
            prev.map((p) => (p.id === id ? { ...p, progress: pct } : p)),
          );
        },
      })
        .then((mediaId) => {
          setPhotos((prev) =>
            prev.map((p) =>
              p.id === id
                ? {
                    ...p,
                    status: "done",
                    progress: 100,
                    mediaId,
                    error: null,
                  }
                : p,
            ),
          );
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === "AbortError") return;
          const msg = uploadErrorText(err);
          setPhotos((prev) =>
            prev.map((p) =>
              p.id === id
                ? {
                    ...p,
                    status: "error",
                    progress: 0,
                    mediaId: null,
                    error: msg,
                  }
                : p,
            ),
          );
        });
    },
    [upload, uploadErrorText],
  );

  function handlePick(files: File[]) {
    setRejections([]);
    const next: PhotoEntry[] = files.map((file) => {
      const id = crypto.randomUUID();
      const controller = new AbortController();
      const previewUrl = isHeicFile(file) ? null : URL.createObjectURL(file);
      return {
        id,
        file,
        name: file.name,
        sizeBytes: file.size,
        previewUrl,
        progress: 0,
        status: "uploading",
        mediaId: null,
        error: null,
        controller,
      };
    });
    setPhotos((prev) => [...prev, ...next]);
    for (const entry of next) {
      runUpload(entry.id, entry.file, entry.controller);
    }
  }

  function handleReject(rejected: FileUploadRejection[]) {
    setRejections(
      rejected.map((r) => {
        if (r.reason === "type") return t.form.reject.type(r.file.name);
        if (r.reason === "size") return t.form.reject.size(r.file.name);
        return t.form.reject.count(r.file.name);
      }),
    );
  }

  function handleRemove(id: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) {
        target.controller.abort();
        if (target.previewUrl) URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((p) => p.id !== id);
    });
  }

  function handleRetryPhoto(id: string) {
    const target = photosRef.current.find((p) => p.id === id);
    if (!target) return;
    target.controller.abort();
    const controller = new AbortController();
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              status: "uploading",
              progress: 0,
              mediaId: null,
              error: null,
              controller,
            }
          : p,
      ),
    );
    runUpload(id, target.file, controller);
  }

  const submitMutation = useMutation({
    mutationFn: async (trimmedDescription: string) => {
      const mediaIds = photosRef.current
        .map((p) => p.mediaId)
        .filter((m): m is string => !!m);
      const body = {
        type,
        description: trimmedDescription,
        ...(mediaIds.length > 0 ? { mediaIds } : {}),
      };
      const op = await attempt("order-complaint", { orderId, ...body });
      try {
        const created = await request(
          "/v1/customer/orders/{id}/complaints",
          "post",
          {
            id: orderId,
            idempotencyKey: op.key,
            body,
          },
        );
        op.complete();
        return created;
      } catch (err) {
        if (
          err instanceof BffError &&
          (err.code === "COMPLAINT_ALREADY_OPEN" ||
            err.code === "COMPLAINT_WINDOW_CLOSED" ||
            err.code === "IDEMPOTENCY_KEY_REUSED" ||
            err.code === "FEATURE_DISABLED")
        ) {
          op.complete();
        }
        throw err;
      }
    },
    onSuccess: async (created) => {
      setSubmitError(null);
      try {
        const freshOrder = await request("/v1/customer/orders/{id}", "get", {
          id: orderId,
        });
        queryClient.setQueryData(["order", orderId], freshOrder);
      } catch {
        void queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      }
      void queryClient.invalidateQueries({ queryKey: ["complaints"] });
      toast({ text: t.form.success });
      router.push(url(lang, `complaints/${created.number}/`));
    },
    onError: (err) => {
      if (err instanceof BffError) {
        if (err.code === "COMPLAINT_ALREADY_OPEN") {
          setSubmitError(t.form.errors.alreadyOpen);
          const existingId = err.details?.complaintId;
          if (existingId && isUuid(existingId)) {
            router.push(url(lang, `complaints/${existingId}/`));
          }
          return;
        }
        if (err.code === "COMPLAINT_WINDOW_CLOSED") {
          setSubmitError(t.form.errors.windowClosed);
          void queryClient.invalidateQueries({ queryKey: ["order", orderId] });
          return;
        }
        if (err.code === "MEDIA_NOT_READY" || err.code === "MEDIA_NOT_FOUND") {
          setSubmitError(t.form.errors.mediaNotReady);
          return;
        }
        if (err.code === "IDEMPOTENCY_KEY_REUSED") {
          setSubmitError(t.form.errors.idempotencyChanged);
          return;
        }
        if (err.code === "FEATURE_DISABLED") {
          setSubmitError(t.form.errors.featureDisabled);
          return;
        }
        if (err.status === 429 || err.code === "RATE_LIMITED") {
          setSubmitError(t.error.rateLimited(err.retryAfter || "60"));
          return;
        }
      }
      setSubmitError(t.form.errors.submitFailed);
    },
  });

  if (!isUuid(orderId)) {
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.notFound.title}
          description={t.notFound.description}
          action={
            <Link className={BUTTON_QUIET} href={url(lang, "orders/")}>
              {t.empty.cta}
            </Link>
          }
        />
      </Card>
    );
  }

  const anyUploading = photos.some((p) => p.status === "uploading");
  const failedPhotos = photos.filter((p) => p.status === "error");
  const anyUnconfirmed = photos.some(
    (p) => p.status !== "done" || !p.mediaId,
  );
  const trimmedLength = description.trim().length;

  const descriptionSchema = z
    .string()
    .trim()
    .min(MIN_DESCRIPTION, t.form.validation.descriptionMin)
    .max(MAX_DESCRIPTION, t.form.validation.descriptionMax);

  function handleSubmit() {
    setSubmitError(null);
    const parsed = descriptionSchema.safeParse(description);
    if (!parsed.success) {
      setDescriptionError(parsed.error.issues[0]?.message);
      return;
    }
    setDescriptionError(undefined);
    if (anyUnconfirmed) return;
    submitMutation.mutate(parsed.data);
  }

  const uploadItems: FileUploadItem[] = photos.map((p) => ({
    id: p.id,
    name: p.name,
    sizeBytes: p.sizeBytes,
    previewUrl: p.previewUrl,
    progress: p.progress,
    status: p.status,
    error: p.error,
  }));

  return (
    <Card>
      <div className="grid gap-s16">
        <Select
          label={t.form.typeLabel}
          requiredText={t.form.required}
          value={type}
          disabled={submitMutation.isPending}
          onChange={(e) => setType(e.target.value as ComplaintTypeKey)}
        >
          {(Object.keys(t.types) as ComplaintTypeKey[]).map((k) => (
            <option key={k} value={k}>
              {t.types[k]}
            </option>
          ))}
        </Select>

        <Textarea
          label={t.form.descriptionLabel}
          requiredText={t.form.required}
          placeholder={t.form.descriptionPlaceholder}
          maxLength={MAX_DESCRIPTION}
          value={description}
          disabled={submitMutation.isPending}
          hint={t.form.descriptionCounter(trimmedLength, MAX_DESCRIPTION)}
          error={descriptionError}
          onChange={(e) => {
            setDescription(e.target.value);
            if (descriptionError) setDescriptionError(undefined);
          }}
        />

        <div className="grid gap-s8">
          <FileUpload
            label={t.form.photosLabel}
            hint={t.form.photosHint}
            accept={limits.types.join(",")}
            maxFiles={MAX_PHOTOS}
            maxBytes={limits.maxBytes}
            items={uploadItems}
            onPick={handlePick}
            onReject={handleReject}
            onRemove={handleRemove}
            pickLabel={t.form.pickPhotos}
            removeLabel={t.form.removePhoto}
            uploadingLabel={t.form.uploadingPhoto}
            disabled={submitMutation.isPending}
          />

          {rejections.length > 0 && (
            <ul
              role="alert"
              className="grid gap-s4 rounded-control border border-danger/30 bg-primary-soft p-s10 text-web-xs text-danger"
            >
              {rejections.map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          )}

          {failedPhotos.length > 0 && (
            <div className="flex flex-wrap gap-s8">
              {failedPhotos.map((p) => (
                <Button
                  key={p.id}
                  variant="secondary"
                  disabled={submitMutation.isPending}
                  onClick={() => handleRetryPhoto(p.id)}
                >
                  {t.form.retryPhoto(p.name)}
                </Button>
              ))}
            </div>
          )}

          {anyUploading && (
            <p className="text-web-xs text-ink-2">{t.form.waitingUploads}</p>
          )}
          {!anyUploading && failedPhotos.length > 0 && (
            <p className="text-web-xs text-danger">
              {t.form.fixFailedUploads}
            </p>
          )}
        </div>

        {submitError && (
          <p role="alert" className="text-web-sm text-danger">
            {submitError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-s12">
          <Button
            className={BUTTON}
            loading={submitMutation.isPending}
            disabled={anyUnconfirmed}
            onClick={handleSubmit}
          >
            {t.form.submit}
          </Button>
          <Link
            className={BUTTON_QUIET}
            href={url(lang, `orders/${orderId}/`)}
          >
            {t.backToOrder}
          </Link>
        </div>
      </div>
    </Card>
  );
}
