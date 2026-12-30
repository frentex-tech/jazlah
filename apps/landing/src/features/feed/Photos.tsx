"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import {
  Badge,
  Button,
  FileInput,
  IconButton,
  RequiredMark,
  Spinner,
  type FileUploadItem,
} from "@jazlah/ui";
import { ImageIcon, XIcon } from "@jazlah/icons";
import { StoreCover } from "@/features/stores/StorePhoto";
import { useUpload, UPLOAD_LIMITS } from "@/features/uploads/useUpload";
import { feed } from "@/content/feed";
import { errorText, type Lang } from "./shared";
export function Photos({
  lang,
  purpose,
  items,
  change,
  busy,
  error,
  focus,
}: Lang & {
  purpose: "feed.listing-image" | "feed.seller-document";
  items: FileUploadItem[];
  change: (items: FileUploadItem[]) => void;
  busy: (value: boolean) => void;
  error?: string;
  /** Where to go when a photo is missing. */
  focus?: RefObject<HTMLButtonElement | null>;
}) {
  const t = feed[lang],
    upload = useUpload(purpose),
    limits = UPLOAD_LIMITS[purpose],
    listing = purpose === "feed.listing-image",
    max = listing ? 5 : 1,
    label = listing ? t.photos : t.document;
  const chooser = useRef<HTMLInputElement>(null);
  const [failure, setFailure] = useState<string>();
  const [urls] = useState(() => new Set<string>());
  useEffect(
    () => () => urls.forEach((url) => URL.revokeObjectURL(url)),
    [urls],
  );
  async function pick(files: File[]) {
    if (!files.length) return;
    const good = files.filter(
      (f) => limits.types.includes(f.type) && f.size <= limits.maxBytes,
    );
    setFailure(good.length < files.length ? t.badFile : undefined);
    busy(true);
    const next = [...items];
    try {
      for (const file of good.slice(0, max - items.length)) {
        const id = await upload.upload(file);
        const previewUrl = URL.createObjectURL(file);
        urls.add(previewUrl);
        next.push({ id, name: file.name, previewUrl, status: "done" });
        change([...next]);
      }
    } catch (e) {
      setFailure(errorText(lang, e));
    } finally {
      busy(false);
    }
  }
  const shown = failure ?? error;
  return (
    <div className="grid min-w-0 gap-s12">
      <div>
        <p className="field-label">
          {label}
          {listing && <RequiredMark text={t.required} />}
        </p>
        <p className="text-web-sm text-ink-2">
          {listing ? t.photosHint : t.documentHint}
        </p>
      </div>
      <FileInput
        ref={chooser}
        accept={limits.types.join(",")}
        multiple={max > 1}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          void pick(files);
        }}
      />
      <div className="grid grid-cols-2 gap-s12 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((x, i) => (
          <div key={x.id} className="grid min-w-0 content-start gap-s4">
            <div className="relative aspect-square overflow-hidden rounded-card border border-border bg-surface-muted">
              <StoreCover src={x.previewUrl ?? undefined} />
              {listing && i === 0 && (
                <span className="absolute bottom-s8 start-s8">
                  <Badge>{t.cover}</Badge>
                </span>
              )}
              <IconButton
                label={t.remove + " " + label + " " + (i + 1)}
                className="absolute end-s4 top-s4 grid size-touch place-items-center rounded-control bg-surface text-ink shadow-pop hover:text-danger"
                disabled={upload.uploading}
                onClick={() => change(items.filter((y) => y !== x))}
              >
                <XIcon aria-hidden size={18} weight="bold" />
              </IconButton>
            </div>
            {i > 0 && (
              <Button
                className="action-link justify-center text-web-sm"
                disabled={upload.uploading}
                onClick={() => change([x, ...items.filter((y) => y !== x)])}
              >
                {t.first}
              </Button>
            )}
          </div>
        ))}
        {items.length < max && (
          <Button
            ref={focus}
            className="add-tile aspect-square text-web-sm"
            style={{ minHeight: 0 }}
            disabled={upload.uploading}
            onClick={() => chooser.current?.click()}
          >
            {upload.uploading ? (
              <span role="status" className="grid justify-items-center gap-s8">
                <Spinner />
                {t.uploading} {upload.progress}%
              </span>
            ) : (
              <span className="grid justify-items-center gap-s8">
                <ImageIcon aria-hidden size={32} />
                {t.pick}
              </span>
            )}
          </Button>
        )}
      </div>
      {shown && (
        <p role="alert" className="text-web-sm font-medium text-danger">
          {shown}
        </p>
      )}
    </div>
  );
}
