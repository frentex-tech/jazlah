import { test } from "node:test";
import assert from "node:assert/strict";
import { dedupeById } from "../src/features/shared/useBffPages";
import { safeMarkdownHref } from "../src/components/markdownHref";
import { buildUploadFormData } from "../src/features/uploads/useUpload";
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
