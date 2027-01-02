import assert from "node:assert/strict";
import test from "node:test";
import { BffError } from "../src/client";
import { notificationTargetHref } from "../src/features/notifications/target";
import {
  canFitVisitors,
  classifyVisitDay,
  existingBookingIdFromError,
  formatCountdown,
  isFreeCancelActive,
  isSlotLessThan24hAway,
  riyadhSlotRange,
  shouldShowRemainingSeats,
  visitErrorMessage,
} from "../src/features/visits/helpers";

test("classifyVisitDay distinguishes closed, no_slots, full, and open", () => {
  assert.equal(
    classifyVisitDay({ date: "2027-01-07", closed: true, slots: [] }),
    "closed",
  );
  assert.equal(
    classifyVisitDay({ date: "2027-01-07", closed: false, slots: [] }),
    "no_slots",
  );
  assert.equal(
    classifyVisitDay({
      date: "2027-01-07",
      closed: false,
      slots: [
        { start: "09:00", end: "12:00", capacity: 10, remaining: 0, available: false },
      ],
    }),
    "full",
  );
  assert.equal(
    classifyVisitDay({
      date: "2027-01-07",
      closed: false,
      slots: [
        { start: "09:00", end: "12:00", capacity: 10, remaining: 3, available: true },
      ],
    }),
    "open",
  );
});

test("canFitVisitors and shouldShowRemainingSeats reflect visitor count", () => {
  const plenty = { start: "09:00", end: "12:00", capacity: 20, remaining: 15, available: true };
  const tight = { start: "16:00", end: "19:00", capacity: 20, remaining: 2, available: true };
  const full = { start: "16:00", end: "19:00", capacity: 20, remaining: 0, available: false };

  assert.equal(canFitVisitors(plenty, 3), true);
  assert.equal(shouldShowRemainingSeats(plenty, 3), false);

  assert.equal(canFitVisitors(tight, 3), false);
  assert.equal(shouldShowRemainingSeats(tight, 3), true);

  assert.equal(canFitVisitors(tight, 2), true);
  assert.equal(shouldShowRemainingSeats(tight, 2), true);

  assert.equal(canFitVisitors(full, 1), false);
  assert.equal(shouldShowRemainingSeats(full, 1), false);
});

test("isFreeCancelActive checks exact 24h boundary", () => {
  const deadline = "2027-01-06T13:00:00.000Z";
  assert.equal(isFreeCancelActive(deadline, Date.parse("2027-01-06T12:59:59.000Z")), true);
  assert.equal(isFreeCancelActive(deadline, Date.parse("2027-01-06T13:00:00.000Z")), true);
  assert.equal(isFreeCancelActive(deadline, Date.parse("2027-01-06T13:00:01.000Z")), false);
});

test("isSlotLessThan24hAway evaluates Riyadh (+03:00) start time", () => {
  // 2027-01-07 16:00 Riyadh = 2027-01-07T13:00:00.000Z
  assert.equal(
    isSlotLessThan24hAway("2027-01-07", "16:00", Date.parse("2027-01-06T12:59:59.000Z")),
    false,
  );
  assert.equal(
    isSlotLessThan24hAway("2027-01-07", "16:00", Date.parse("2027-01-06T13:00:01.000Z")),
    true,
  );
});

test("riyadhSlotRange returns inclusive 31-day Riyadh range", () => {
  // 2027-01-01T22:00:00Z is 2027-01-02 01:00 in Riyadh
  const range = riyadhSlotRange(31, Date.parse("2027-01-01T22:00:00.000Z"));
  assert.deepEqual(range, { from: "2027-01-02", to: "2027-02-01" });
});

test("formatCountdown returns mm:ss or null when expired", () => {
  const now = Date.parse("2027-01-02T10:00:00.000Z");
  assert.equal(formatCountdown("2027-01-02T10:14:05.000Z", now), "14:05");
  assert.equal(formatCountdown("2027-01-02T09:59:59.000Z", now), null);
  assert.equal(formatCountdown(null, now), null);
});

test("visitErrorMessage maps visit error codes and extracts bookingId", () => {
  const slotFull = new BffError("SLOT_FULL", 409, null, [], {
    remaining: 2,
  });
  assert.match(visitErrorMessage("en", slotFull), /2 seats/);
  assert.match(visitErrorMessage("ar", slotFull), /مقعدان/);

  const already = new BffError("VISIT_ALREADY_BOOKED", 409, null, [], {
    bookingId: "0b8f3d6c-2a4e-4f1b-8c9d-7e6f5a4b3c21",
  });
  assert.equal(
    existingBookingIdFromError(already),
    "0b8f3d6c-2a4e-4f1b-8c9d-7e6f5a4b3c21",
  );

  const rateLimited = new BffError("RATE_LIMITED", 429, "30");
  assert.match(visitErrorMessage("en", rateLimited), /30 seconds/);
});

test("notificationTargetHref resolves visit route only when visits flag is on", () => {
  const id = "0b8f3d6c-2a4e-4f1b-8c9d-7e6f5a4b3c21";
  assert.equal(
    notificationTargetHref("ar", { route: "visit", id }, { charity: false, visits: true }),
    `/ar/visits/my/${id}/`,
  );
  assert.equal(
    notificationTargetHref("en", { route: "visit", id }, { charity: false, visits: false }),
    null,
  );
});
