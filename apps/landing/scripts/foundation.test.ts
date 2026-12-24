import { test } from "node:test";
import assert from "node:assert/strict";
import { dedupeById } from "../src/features/shared/useBffPages";
import { safeMarkdownHref } from "../src/components/markdownHref";
import {
  buildUploadFormData,
  UploadError,
  uploadMedia,
  type UploadTransport,
} from "../src/features/uploads/useUpload";
import { BffError } from "../src/client";
import { destination } from "../src/features/customer/navigation";
import { config } from "../src/server/config";

test("dedupeById removes duplicate ids across pages while preserving order", () => {
  const result = dedupeById([
    { items: [{ id: "1", n: "a" }, { id: "2", n: "b" }] },
    { items: [{ id: "2", n: "b-dup" }, { id: "3", n: "c" }] },
    { items: [{ id: "1", n: "a-dup" }, { id: "4", n: "d" }] },
  ]);
  assert.deepEqual(
    result.map((x) => `${x.id}:${x.n}`),
    ["1:a", "2:b", "3:c", "4:d"],
  );
});

test("safeMarkdownHref allows only https, mailto, tel, and in-site links", () => {
  for (const ok of [
    "https://jazla-sa.com/ar/",
    "mailto:info@jazla-sa.com",
    "tel:+966500000005",
    "/ar/products/",
    "#section",
  ]) {
    assert.equal(safeMarkdownHref(ok), ok);
  }
  for (const bad of [
    "",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "http://jazla-sa.com/",
    "//evil.example/path",
    "/ar/\\evil",
    "https://jazla-sa.com/\nfoo",
  ]) {
    assert.equal(safeMarkdownHref(bad), null, `expected rejected: ${bad}`);
  }
});

test("buildUploadFormData puts every field before file as the last entry", () => {
  const file = new Blob(["hello"], { type: "image/jpeg" });
  const form = buildUploadFormData(
    { key: "uploads/1.jpg", "Content-Type": "image/jpeg", policy: "abc" },
    file,
  );
  const keys = Array.from(form.keys());
  assert.deepEqual(keys, ["key", "Content-Type", "policy", "file"]);
  assert.equal(form.get("key"), "uploads/1.jpg");
  assert.equal(form.get("policy"), "abc");
});

test("destination accepts all foundation PagePath routes", () => {
  const paths = [
    "/ar/account/wallet/",
    "/ar/account/points/",
    "/ar/complaints/",
    "/ar/complaints/11111111-1111-4111-8111-111111111111/",
    "/ar/orders/11111111-1111-4111-8111-111111111111/complaint/",
    "/ar/orders/JZ-261221-0042/complaint/",
    "/ar/charity/",
    "/ar/charity/11111111-1111-4111-8111-111111111111/",
    "/ar/charity/contributions/",
    "/ar/charity/result/?contributionId=11111111-1111-4111-8111-111111111111",
    "/ar/stories/",
    "/ar/stories/new/",
    "/ar/stores/",
    "/ar/stores/11111111-1111-4111-8111-111111111111/",
  ];
  for (const p of paths) {
    assert.equal(destination("ar", p), p);
  }
});

test("config validates API_TIMEOUT_MS with 6000 default", () => {
  const prev = { ...process.env };
  try {
    process.env.SESSION_ENCRYPTION_KEY = "a".repeat(64);
    process.env.REDIS_URL = "redis://127.0.0.1:6379";
    process.env.SITE_ORIGIN = "http://127.0.0.1:3002";
    process.env.API_ORIGIN = "http://127.0.0.1:3999";

    delete process.env.API_TIMEOUT_MS;
    assert.equal(config().apiTimeoutMs, 6000);

    process.env.API_TIMEOUT_MS = "15000";
    assert.equal(config().apiTimeoutMs, 15000);

    for (const bad of ["abc", "0", "50", "999999", "-10", "6000.5"]) {
      process.env.API_TIMEOUT_MS = bad;
      assert.throws(() => config(), /API_TIMEOUT_MS/);
    }
  } finally {
    process.env = prev;
  }
});

function makeFakeFile(name: string, type = "image/jpeg") {
  return new File(["pixels"], name, { type });
}

function makeTicket(mediaId: string) {
  return {
    mediaId,
    url: "https://storage.example/bucket",
    fields: { key: `uploads/${mediaId}`, policy: "sig" },
    expiresAt: "2099-01-01T00:00:00.000Z",
    confirmBy: "2099-01-01T01:00:00.000Z",
  };
}

function makeConfirmed(id: string) {
  return {
    id,
    purpose: "complaint.photo" as const,
    visibility: "private" as const,
    status: "ready" as const,
    sizeBytes: 6,
    contentType: "image/jpeg",
    originalFileName: "a.jpg",
    confirmedAt: "2026-12-22T00:00:00.000Z",
  };
}

test("uploadMedia: happy path sends fields before file, reports progress, and confirms", async () => {
  const seenKeys: string[] = [];
  const progress: number[] = [];
  const transport: UploadTransport = {
    requestTicket: async () => makeTicket("media-1"),
    postToStorage: async (_url, form, _signal, onProgress) => {
      seenKeys.push(...Array.from(form.keys()));
      onProgress?.(50);
      onProgress?.(100);
    },
    confirmUpload: async (id) => makeConfirmed(id),
  };
  const id = await uploadMedia({
    purpose: "complaint.photo",
    file: makeFakeFile("photo.jpg"),
    transport,
    signal: new AbortController().signal,
    onProgress: (p) => progress.push(p),
  });
  assert.equal(id, "media-1");
  assert.deepEqual(seenKeys, ["key", "policy", "file"]);
  assert.deepEqual(progress, [50, 100]);
});

test("uploadMedia: retries once with a fresh ticket when storage refuses expired ticket (403)", async () => {
  let tickets = 0;
  let uploads = 0;
  const transport: UploadTransport = {
    requestTicket: async () => makeTicket(`media-${++tickets}`),
    postToStorage: async () => {
      uploads++;
      if (uploads === 1) throw new UploadError("STORAGE_UPLOAD_FAILED", 403);
    },
    confirmUpload: async (id) => makeConfirmed(id),
  };
  const id = await uploadMedia({
    purpose: "complaint.photo",
    file: makeFakeFile("photo.jpg"),
    transport,
    signal: new AbortController().signal,
  });
  assert.equal(tickets, 2);
  assert.equal(uploads, 2);
  assert.equal(id, "media-2");
});

test("uploadMedia: does not retry MEDIA_UPLOAD_REJECTED", async () => {
  let tickets = 0;
  const transport: UploadTransport = {
    requestTicket: async () => makeTicket(`media-${++tickets}`),
    postToStorage: async () => {},
    confirmUpload: async () => {
      throw new BffError("MEDIA_UPLOAD_REJECTED", 422, null);
    },
  };
  await assert.rejects(
    () =>
      uploadMedia({
        purpose: "complaint.photo",
        file: makeFakeFile("bad.jpg"),
        transport,
        signal: new AbortController().signal,
      }),
    (err: unknown) => err instanceof BffError && err.code === "MEDIA_UPLOAD_REJECTED",
  );
  assert.equal(tickets, 1);
});

test("uploadMedia: cancel aborts in-flight storage upload without calling confirm", async () => {
  let confirmed = 0;
  const controller = new AbortController();
  const transport: UploadTransport = {
    requestTicket: async () => makeTicket("media-cancel"),
    postToStorage: async (_url, _form, signal) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener("abort", () =>
          reject(new DOMException("Aborted", "AbortError")),
        );
        controller.abort();
      }),
    confirmUpload: async (id) => {
      confirmed++;
      return makeConfirmed(id);
    },
  };
  await assert.rejects(
    () =>
      uploadMedia({
        purpose: "complaint.photo",
        file: makeFakeFile("cancel.jpg"),
        transport,
        signal: controller.signal,
      }),
    (err: unknown) => err instanceof DOMException && err.name === "AbortError",
  );
  assert.equal(confirmed, 0);
});

test("uploadMedia: two concurrent uploads settle independently", async () => {
  let seq = 0;
  const c1 = new AbortController();
  const c2 = new AbortController();
  const transport: UploadTransport = {
    requestTicket: async () => makeTicket(`media-concurrent-${++seq}`),
    postToStorage: async (_url, form, signal) => {
      const key = String(form.get("key"));
      if (key.endsWith("-1")) {
        await new Promise<void>((_resolve, reject) => {
          signal.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError")),
          );
          setTimeout(() => c1.abort(), 10);
        });
      } else {
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
    },
    confirmUpload: async (id) => makeConfirmed(id),
  };
  const [r1, r2] = await Promise.allSettled([
    uploadMedia({
      purpose: "complaint.photo",
      file: makeFakeFile("one.jpg"),
      transport,
      signal: c1.signal,
    }),
    uploadMedia({
      purpose: "complaint.photo",
      file: makeFakeFile("two.jpg"),
      transport,
      signal: c2.signal,
    }),
  ]);
  assert.equal(r1.status, "rejected");
  assert.equal(r2.status, "fulfilled");
  if (r2.status === "fulfilled") assert.equal(r2.value, "media-concurrent-2");
});
