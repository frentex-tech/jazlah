"use client";
import { useCallback, useRef, useState } from "react";
import type { components } from "@jazlah/api-client";
import { BffError, useBff } from "@/client";

export type UploadPurpose = "feed.listing-image" | "feed.seller-document" | "chat.image" | "complaint.photo" | "stories.media";

type Ticket = components["schemas"]["UploadTicketResponseDto"];
type MediaFile = components["schemas"]["MediaFileResponseDto"];

export const UPLOAD_LIMITS: Record<
  UploadPurpose,
  { types: readonly string[]; maxBytes: number }
> = {
  "feed.listing-image": { types: ["image/jpeg", "image/png", "image/webp"], maxBytes: 5 * 1024 * 1024 },
  "feed.seller-document": { types: ["image/jpeg", "image/png", "image/webp"], maxBytes: 10 * 1024 * 1024 },
  "chat.image": { types: ["image/jpeg", "image/png", "image/webp"], maxBytes: 10 * 1024 * 1024 },
  "complaint.photo": {
    types: ["image/jpeg", "image/png", "image/webp", "image/heic"],
    maxBytes: 30 * 1024 * 1024,
  },
  "stories.media": {
    types: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "video/mp4",
      "video/quicktime",
    ],
    maxBytes: 30 * 1024 * 1024,
  },
};

export class UploadError extends Error {
  constructor(
    readonly code: "STORAGE_UPLOAD_FAILED",
    readonly status: number,
  ) {
    super(code);
  }
}

export function buildUploadFormData(
  fields: Record<string, string>,
  file: Blob | File,
): FormData {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    form.append(name, value);
  }
  form.append("file", file);
  return form;
}

export type StoragePoster = (
  url: string,
  form: FormData,
  signal: AbortSignal,
  onProgress?: (percent: number) => void,
) => Promise<void>;

function postToStorageXhr(
  url: string,
  form: FormData,
  signal: AbortSignal,
  onProgress?: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.withCredentials = false;
    const onAbort = () => xhr.abort();
    signal.addEventListener("abort", onAbort, { once: true });

    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable || e.total <= 0) return;
      onProgress?.(
        Math.max(0, Math.min(100, Math.round((e.loaded / e.total) * 100))),
      );
    };
    xhr.onload = () => {
      signal.removeEventListener("abort", onAbort);
      if (xhr.status === 204) {
        onProgress?.(100);
        resolve();
      } else {
        reject(new UploadError("STORAGE_UPLOAD_FAILED", xhr.status));
      }
    };
    xhr.onerror = () => {
      signal.removeEventListener("abort", onAbort);
      reject(new UploadError("STORAGE_UPLOAD_FAILED", 0));
    };
    xhr.onabort = () => {
      signal.removeEventListener("abort", onAbort);
      reject(new DOMException("Aborted", "AbortError"));
    };
    xhr.send(form);
  });
}

export type UploadTransport = {
  requestTicket: (
    body: { purpose: UploadPurpose; contentType: string; fileName?: string },
    signal: AbortSignal,
  ) => Promise<Ticket>;
  confirmUpload: (mediaId: string, signal: AbortSignal) => Promise<MediaFile>;
  postToStorage?: StoragePoster;
};

/**
 * Runs the 3-step upload flow (ticket -> storage -> confirm).
 * Never compares expiresAt against the device clock; requests a fresh ticket
 * only after storage refuses an expired ticket (403) or confirm answers
 * MEDIA_UPLOAD_EXPIRED / MEDIA_NOT_FOUND. MEDIA_UPLOAD_REJECTED is never retried
 * so the caller can ask the user for another file (docs/frontend/uploads.md).
 */
export async function uploadMedia({
  purpose,
  file,
  transport,
  signal,
  onProgress,
}: {
  purpose: UploadPurpose;
  file: File;
  transport: UploadTransport;
  signal: AbortSignal;
  onProgress?: (percent: number) => void;
}): Promise<string> {
  const post = transport.postToStorage ?? postToStorageXhr;
  const ticketBody = {
    purpose,
    contentType: file.type,
    ...(file.name ? { fileName: file.name.slice(0, 255) } : {}),
  };

  async function attempt(): Promise<string> {
    const ticket = await transport.requestTicket(ticketBody, signal);
    const form = buildUploadFormData(ticket.fields, file);
    await post(ticket.url, form, signal, onProgress);
    const confirmed = await transport.confirmUpload(ticket.mediaId, signal);
    return confirmed.id;
  }

  try {
    return await attempt();
  } catch (err) {
    const expiredAtStorage =
      err instanceof UploadError && err.status === 403;
    const expiredAtConfirm =
      err instanceof BffError &&
      (err.code === "MEDIA_UPLOAD_EXPIRED" || err.code === "MEDIA_NOT_FOUND");
    if ((expiredAtStorage || expiredAtConfirm) && !signal.aborted) {
      onProgress?.(0);
      return await attempt();
    }
    throw err;
  }
}

export type UploadOptions = {
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
};

/**
 * Per-upload concurrency: each upload() call owns its own AbortController so
 * multiple files (e.g. complaint photos) can upload at the same time.
 * `uploading` stays true until every in-flight upload settles, and `cancel()`
 * aborts all currently running uploads without corrupting newer ones.
 */
export function useUpload(purpose: UploadPurpose) {
  const request = useBff();
  const activeRef = useRef<Set<AbortController>>(new Set());
  const [activeCount, setActiveCount] = useState(0);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<unknown>(null);

  const cancel = useCallback(() => {
    for (const controller of activeRef.current) {
      controller.abort();
    }
    activeRef.current.clear();
  }, []);

  const reset = useCallback(() => {
    setProgress(0);
    setError(null);
  }, []);

  const upload = useCallback(
    async (file: File, options?: UploadOptions): Promise<string> => {
      const controller = new AbortController();
      activeRef.current.add(controller);
      setActiveCount(activeRef.current.size);
      setError(null);

      const forwardAbort = () => controller.abort();
      if (options?.signal) {
        if (options.signal.aborted) controller.abort();
        else
          options.signal.addEventListener("abort", forwardAbort, {
            once: true,
          });
      }

      const report = (pct: number) => {
        setProgress(pct);
        options?.onProgress?.(pct);
      };

      const transport: UploadTransport = {
        requestTicket: (body, signal) =>
          request("/v1/customer/media/uploads", "post", { body, signal }),
        confirmUpload: (id, signal) =>
          request("/v1/customer/media/{id}/confirm", "post", { id, signal }),
      };

      try {
        return await uploadMedia({
          purpose,
          file,
          transport,
          signal: controller.signal,
          onProgress: report,
        });
      } catch (err) {
        setError(err);
        throw err;
      } finally {
        options?.signal?.removeEventListener("abort", forwardAbort);
        activeRef.current.delete(controller);
        setActiveCount(activeRef.current.size);
      }
    },
    [purpose, request],
  );

  return {
    upload,
    cancel,
    progress,
    uploading: activeCount > 0,
    error,
    reset,
  };
}
