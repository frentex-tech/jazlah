"use client";
import { useEffect, useState } from "react";
import { FileUpload, Button, type FileUploadItem } from "@jazlah/ui";
import { useUpload, UPLOAD_LIMITS } from "@/features/uploads/useUpload";
import { feed } from "@/content/feed";
import { Failure, type Lang } from "./shared";
export function Photos({
  lang,
  purpose,
  items,
  change,
  busy,
}: Lang & {
  purpose: "feed.listing-image" | "feed.seller-document" | "chat.image";
  items: FileUploadItem[];
  change: (items: FileUploadItem[]) => void;
  busy: (value: boolean) => void;
}) {
  const t = feed[lang],
    upload = useUpload(purpose),
    limits = UPLOAD_LIMITS[purpose],
    max = purpose === "feed.listing-image" ? 5 : 1;
  const [invalid, setInvalid] = useState(false);
  const [urls] = useState(() => new Set<string>());
  useEffect(
    () => () => urls.forEach((url) => URL.revokeObjectURL(url)),
    [urls],
  );
  async function pick(files: File[]) {
    busy(true);
    setInvalid(false);
    const next = [...items];
    try {
      for (const file of files) {
        const id = await upload.upload(file);
        const previewUrl = URL.createObjectURL(file);
        urls.add(previewUrl);
        next.push({ id, name: file.name, previewUrl, status: "done" });
        change([...next]);
      }
    } catch {
      setInvalid(true);
    } finally {
      busy(false);
    }
  }
  return (
    <div>
      <FileUpload
        label={purpose === "feed.seller-document" ? t.document : t.photos}
        hint={limits.maxBytes / 1048576 + " " + t.mb}
        accept={limits.types.join(",")}
        maxFiles={max}
        maxBytes={limits.maxBytes}
        items={items}
        onPick={pick}
        onReject={() => setInvalid(true)}
        onRemove={(id) => change(items.filter((x) => x.id !== id))}
        pickLabel={t.pick}
        removeLabel={(name) => t.remove + " " + name}
        uploadingLabel={t.uploading}
        disabled={upload.uploading}
      />
      {upload.uploading && (
        <p role="status">
          {t.uploading} {upload.progress}%
        </p>
      )}
      {invalid &&
        (upload.error ? (
          <Failure lang={lang} error={upload.error} />
        ) : (
          <p role="alert">{t.badFile}</p>
        ))}
      {items.slice(1).map((x, i) => (
        <Button
          type="button"
          className="action-outline"
          key={x.id}
          disabled={upload.uploading}
          onClick={() => change([x, ...items.filter((y) => y !== x)])}
        >
          {t.first} ({i + 2})
        </Button>
      ))}
    </div>
  );
}
