import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BffError } from "../src/client";
import {
  animalErrorMessage,
  animalStatusLabel,
  animalStatusTone,
  defaultCuttingStyleId,
  defaultPackaging,
  eligibleOccasionsForAnimal,
  formatTimeRemaining,
  type AnimalOptions,
} from "../src/features/animals/helpers";
import { notificationTargetHref } from "../src/features/notifications/target";

describe("animalStatusLabel and animalStatusTone", () => {
  it("returns exact contract labels in ar and en", () => {
    assert.equal(animalStatusLabel("ar", "reserved"), "عربون مستحق");
    assert.equal(animalStatusLabel("en", "reserved"), "Deposit due");
    assert.equal(animalStatusLabel("ar", "deposit_paid"), "عربون مدفوع");
    assert.equal(animalStatusLabel("en", "deposit_paid"), "Deposit paid");
    assert.equal(animalStatusLabel("ar", "linked_occasion"), "مرتبط بطلب مناسبة");
    assert.equal(animalStatusLabel("en", "linked_occasion"), "Linked to an occasion");
    assert.equal(animalStatusLabel("ar", "slaughtered"), "تم الذبح");
    assert.equal(animalStatusLabel("en", "slaughtered"), "Slaughtered");
    assert.equal(animalStatusLabel("ar", "cancelled"), "ملغى");
    assert.equal(animalStatusLabel("en", "cancelled"), "Cancelled");
    assert.ok(animalStatusLabel("en", "scheduled", "2027-01-04").startsWith("Scheduled: "));
  });

  it("maps statuses to tones", () => {
    assert.equal(animalStatusTone("reserved"), "warning");
    assert.equal(animalStatusTone("deposit_paid"), "info");
    assert.equal(animalStatusTone("scheduled"), "success");
    assert.equal(animalStatusTone("cancelled"), "danger");
  });
});

describe("formatTimeRemaining", () => {
  it("formats hours and minutes, mm:ss, and null when expired", () => {
    const now = Date.parse("2027-01-02T10:00:00.000Z");
    assert.equal(
      formatTimeRemaining("en", "2027-01-02T12:30:00.000Z", now),
      "2h 30m",
    );
    assert.equal(
      formatTimeRemaining("ar", "2027-01-02T12:30:00.000Z", now),
      "2 ساعة و30 دقيقة",
    );
    assert.equal(
      formatTimeRemaining("en", "2027-01-02T10:05:09.000Z", now),
      "05:09",
    );
    assert.equal(formatTimeRemaining("en", "2027-01-02T09:59:59.000Z", now), null);
    assert.equal(formatTimeRemaining("en", null, now), null);
  });
});

describe("default options helpers", () => {
  const options: AnimalOptions = {
    cuttingStyles: [
      { id: "c1", nameAr: "ثلاجة", nameEn: "Fridge", isDefault: false },
      { id: "c2", nameAr: "مفطح", nameEn: "Mafatah", isDefault: true },
    ],
    packagings: [
      { packaging: "bags", nameAr: "أكياس", nameEn: "Bags", priceHalalas: 0, isDefault: false },
      { packaging: "vacuum", nameAr: "تفريغ", nameEn: "Vacuum", priceHalalas: 1500, isDefault: true },
    ],
    exclusionItems: [],
    fulfilmentMethods: ["delivery", "pickup"],
    pickupPoint: null,
  };

  it("picks isDefault cutting style and packaging", () => {
    assert.equal(defaultCuttingStyleId(options), "c2");
    assert.equal(defaultPackaging(options), "vacuum");
  });
});

describe("eligibleOccasionsForAnimal", () => {
  it("keeps only needs_quote requests without cooking", () => {
    const res = eligibleOccasionsForAnimal([
      { id: "1", status: "needs_quote", hasCooking: false },
      { id: "2", status: "needs_quote", hasCooking: true },
      { id: "3", status: "quoted", hasCooking: false },
      { id: "4", status: "needs_quote" },
    ]);
    assert.deepEqual(
      res.map((r) => r.id),
      ["1", "4"],
    );
  });
});

describe("animalErrorMessage", () => {
  it("maps every contract error code and details", () => {
    assert.ok(
      animalErrorMessage("en", new BffError("ANIMAL_STATUS_CONFLICT", 409, null)).includes("status changed"),
    );
    assert.ok(
      animalErrorMessage("en", new BffError("ANIMAL_DEPOSIT_EXPIRED", 409, null)).includes("run out"),
    );
    assert.ok(
      animalErrorMessage("en", new BffError("ANIMAL_OCCASION_COOKED", 409, null)).includes("cooked"),
    );
    assert.ok(
      animalErrorMessage(
        "en",
        new BffError("ANIMAL_NOT_LINKABLE", 422, null, [], { reason: "occasion_has_animal" }),
      ).includes("already has a linked animal"),
    );
    assert.ok(
      animalErrorMessage(
        "en",
        new BffError("ANIMAL_NOT_LINKABLE", 422, null, [], { reason: "vendor_not_platform" }),
      ).includes("partner farm"),
    );
    assert.ok(
      animalErrorMessage("en", new BffError("PRODUCT_UNAVAILABLE", 409, null)).includes("full refund"),
    );
    assert.ok(
      animalErrorMessage("en", new BffError("RATE_LIMITED", 429, "45")).includes("45"),
    );
  });
});

describe("notificationTargetHref for animal route", () => {
  const id = "3f6d1c2a-9b1e-4c3e-a7c0-1e2f3a4b5c6d";

  it("routes to /animals/{id}/ only when visits is on", () => {
    assert.equal(
      notificationTargetHref("ar", { route: "animal", id }, { charity: true, visits: true }),
      `/ar/animals/${id}/`,
    );
    assert.equal(
      notificationTargetHref("en", { route: "animal", id }, { charity: true, visits: false }),
      null,
    );
  });
});
