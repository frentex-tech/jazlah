"use client";
import { useCallback, useRef, useState } from "react";
import type { components } from "@jazlah/api-client";
import { BffError, useBff } from "@/client";

export type UploadPurpose = "complaint.photo" | "stories.media";

type Ticket = components["schemas"]["UploadTicketResponseDto"];

export const UPLOAD_LIMITS: Record<
  UploadPurpose,
  { types: readonly string[]; maxBytes: number }
> = {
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

function isExpired(iso: string): boolean {
  const ts = Date.parse(iso);
  return Number.isFinite(ts) && Date.now() >= ts - 5_000;
}

function postToStorage(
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
      onProgress?.(Math.max(0, Math.min(100, Math.round((e.loaded / e.total) * 100))));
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

export type UploadOptions = {
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
};

export function useUpload(purpose: UploadPurpose) {
  const request = useBff();
  const controllerRef = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const cancel = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  const reset = useCallback(() => {
    setProgress(0);
    setError(null);
  }, []);

  const upload = useCallback(
    async (file: File, options?: UploadOptions): Promise<string> => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      const forwardAbort = () => controller.abort();
      if (options?.signal) {
        if (options.signal.aborted) controller.abort();
        else options.signal.addEventListener("abort", forwardAbort, { once: true });
      }

      setUploading(true);
      setProgress(0);
      setError(null);

      const report = (pct: number) => {
        setProgress(pct);
        options?.onProgress?.(pct);
      };

      const runOnce = async (): Promise<string> => {
        let ticket: Ticket = await request("/v1/customer/media/uploads", "post", {
          signal: controller.signal,
          body: {
            purpose,
            contentType: file.type,
            ...(file.name ? { fileName: file.name.slice(0, 255) } : {}),
          },
        });
        if (isExpired(ticket.expiresAt)) {
          ticket = await request("/v1/customer/media/uploads", "post", {
            signal: controller.signal,
            body: {
              purpose,
              contentType: file.type,
              ...(file.name ? { fileName: file.name.slice(0, 255) } : {}),
            },
          });
        }
        const form = buildUploadFormData(ticket.fields, file);
        try {
          await postToStorage(ticket.url, form, controller.signal, report);
        } catch (storageErr) {
          if (
            storageErr instanceof UploadError &&
            isExpired(ticket.expiresAt)
          ) {
            throw new BffError("MEDIA_UPLOAD_EXPIRED", 410, null);
          }
          throw storageErr;
        }
        const confirmed = await request("/v1/customer/media/{id}/confirm", "post", {
          id: ticket.mediaId,
          signal: controller.signal,
        });
        return confirmed.id;
      };

      try {
        try {
          return await runOnce();
        } catch (firstErr) {
          if (
            firstErr instanceof BffError &&
            (firstErr.code === "MEDIA_UPLOAD_EXPIRED" ||
              firstErr.code === "MEDIA_NOT_FOUND")
          ) {
            report(0);
            return await runOnce();
          }
          throw firstErr;
        }
      } catch (err) {
        setError(err);
        throw err;
      } finally {
        options?.signal?.removeEventListener("abort", forwardAbort);
        if (controllerRef.current === controller) controllerRef.current = null;
        setUploading(false);
      }
    },
    [purpose, request],
  );

  return { upload, cancel, progress, uploading, error, reset };
}
