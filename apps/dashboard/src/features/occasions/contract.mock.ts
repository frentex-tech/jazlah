// docs/contracts/v11-part3/occasions.md's JSON (§5.2, §5.3, §5.4), verbatim, typed by the generated client: the mock's
// seeds (backend.mock.ts) and the contract suite's stub replies (e2e-contract/occasions.spec.ts). Type-only imports.
import type { Schemas } from '../../api/client.ts';

/** §5.2: the queue's row (the mock's NEEDS_QUOTE seed answers the same). */
export const LIST_PAGE: Schemas['AdminOccasionPageResponseDto'] = { "items": [ { "id": "4e2a9c71-8b3d-4f60-a1e5-7c9d0b2f3a48", "number": "OC-1043", "status": "needs_quote", "reviewReason": "carcasses",
  "type": { "id": "6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d", "code": "wedding", "name": { "ar": "زواج", "en": "Wedding" } },
  "customer": { "id": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091", "name": "خالد", "phone": "+966500000001" },
  "summary": { "ar": "8 × حري كبير", "en": "8 × Harri large" }, "carcasses": 8,
  "eventDate": "2027-01-20", "fulfilment": "delivery", "city": { "ar": "الرياض", "en": "الرياض" },
  "totalHalalas": 1104000, "quoteExpiresAt": null, "balanceOverdue": false,
  "orderNumber": null, "createdAt": "2027-01-04T10:00:00.000Z" } ],
  "nextCursor": "eyJrIjoiMDAxIn0" };


export const COUNTS: Schemas['AdminOccasionCountsResponseDto'] = { "needs_quote": 3, "quoted": 5, "accepted": 1, "deposit_paid": 4, "scheduled": 6,
  "fulfilled": 40, "cancelled": 7, "expired": 2, "balanceOverdue": 1 };

/** Ex B after the admin quote (§5.2). */
export const EX_B: Schemas['AdminOccasionResponseDto'] = { "id": "4e2a9c71-8b3d-4f60-a1e5-7c9d0b2f3a48", "number": "OC-1043", "status": "quoted",
  "type": { "id": "6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d", "code": "wedding", "name": { "ar": "زواج", "en": "Wedding" } },
  "customer": { "id": "2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091", "name": "خالد", "phone": "+966500000001" },
  "summary": { "ar": "8 × حري كبير", "en": "8 × Harri large" },
  "hostName": "خالد العتيبي", "guestCount": 300, "carcasses": 8, "city": { "ar": "الرياض", "en": "الرياض" },
  "eventDate": "2027-01-20", "window": { "start": "17:00", "end": "19:00" },
  "fulfilment": "delivery",
  "address": { "savedAddressId": "7c8d9e0f-1a2b-4c3d-8e4f-5a6b7c8d9e01", "label": "القاعة", "city": "الرياض", "district": "الملقا",
               "text": "الرياض، الملقا، قاعة الفرح", "latitude": 24.8, "longitude": 46.6 },
  "pickupPoint": null, "locationNote": null, "notes": null,
  "lines": [ { "id": "8d9e0f1a-2b3c-4d4e-9f50-6a7b8c9d0e1f", "productId": "9e0f1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b",
    "name": { "ar": "حري", "en": "Harri" }, "imageUrl": null,
    "size": { "id": "0f1a2b3c-4d5e-4f60-8172-8394a5b6c7d8", "approxWeightGrams": 25000, "tag": { "ar": "كبير", "en": "Large" } },
    "cutting": { "id": "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d", "name": { "ar": "تقطيع مناسبات", "en": "Occasion cut" } },
    "packaging": null, "exclusions": [], "cookDish": null,
    "quantity": 8, "estimateUnitPriceHalalas": 138000, "unitPriceHalalas": 118000,
    "cookExtraHalalas": 0, "totalHalalas": 944000 } ],
  "breakdown": [
    { "kind": "line", "label": { "ar": "8 × حري", "en": "8 × Harri" }, "amountHalalas": 944000 },
    { "kind": "services", "label": { "ar": "الذبح والتقطيع والتغليف", "en": "Slaughter, cutting and packing" }, "amountHalalas": 49567 },
    { "kind": "delivery", "label": { "ar": "التوصيل", "en": "Delivery" }, "amountHalalas": 5000 },
    { "kind": "vat", "label": { "ar": "شامل ضريبة القيمة المضافة 15%", "en": "Includes 15% VAT" }, "amountHalalas": 130248 } ],
  "estimateHalalas": 1104000, "quotedHalalas": 998567, "totalHalalas": 998567, "vatHalalas": 130248,
  "reviewReason": "carcasses", "changeRequestNote": null,
  "quote": { "carcassUnitHalalas": 118000, "servicesHalalas": 49567, "deliveryHalalas": 5000, "note": "شامل الذبح والتقطيع",
             "quotedAt": "2027-01-04T11:00:00.000Z", "expiresAt": "2027-01-06T11:00:00.000Z",
             "quotedBy": { "id": "3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b", "name": "سارة" } },
  "quoteExpiresAt": "2027-01-06T11:00:00.000Z",
  "depositPct": 30, "depositHalalas": 299570, "balanceHalalas": 698997, "paidHalalas": 0, "balanceStatus": "locked",
  "balanceOpensAt": null, "balanceDueAt": null, "balanceMethod": null,
  "payments": [
    { "part": "deposit", "status": "locked", "amountHalalas": 299570, "refundedHalalas": 0, "method": null, "paidAt": null, "opensAt": null },
    { "part": "balance", "status": "locked", "amountHalalas": 698997, "refundedHalalas": 0, "method": null, "paidAt": null, "opensAt": null } ],
  "refunds": [],
  "allowedActions": ["reject"],
  "orderId": null, "orderNumber": null,
  "cancelledBy": null, "cancelReason": null,
  "timeline": [
    { "kind": "created", "at": "2027-01-04T10:00:00.000Z", "actor": { "type": "customer", "name": "خالد" }, "note": null },
    { "kind": "quoted", "at": "2027-01-04T11:00:00.000Z", "actor": { "type": "admin", "name": "سارة" }, "note": "شامل الذبح والتقطيع" } ],
  "createdAt": "2027-01-04T10:00:00.000Z", "updatedAt": "2027-01-04T11:00:00.000Z" };

/** Ex A after the deposit, the customer view (§5.3). */
export const EX_A: Schemas['OccasionResponseDto'] = { "id": "0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b", "number": "OC-1042", "status": "deposit_paid",
  "type": { "id": "5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10", "code": "aqiqah", "name": { "ar": "عقيقة", "en": "Aqiqah" } },
  "summary": { "ar": "2 × خروف نعيمي", "en": "2 × Naemi lamb" },
  "hostName": "أبو خالد", "guestCount": 60, "carcasses": 2, "city": { "ar": "الرياض", "en": "الرياض" },
  "eventDate": "2027-01-14", "window": { "start": "12:00", "end": "14:00" },
  "fulfilment": "delivery",
  "address": { "savedAddressId": "c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f", "label": "البيت", "city": "الرياض", "district": "الياسمين",
               "text": "الرياض، الياسمين، شارع 12", "latitude": 24.82, "longitude": 46.64 },
  "pickupPoint": null, "locationNote": "استراحة الياسمين، البوابة الشرقية", "notes": null,
  "lines": [ { "id": "e1f20304-a5b6-4c7d-8e9f-0a1b2c3d4e5f", "productId": "a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607", "name": { "ar": "خروف نعيمي", "en": "Naemi lamb" }, "imageUrl": "https://cdn.jazla-sa.com/p/naemi.jpg",
    "size": { "id": "5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7", "approxWeightGrams": 18000, "tag": { "ar": "وسط", "en": "Medium" } },
    "cutting": { "id": "c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f", "name": { "ar": "تقطيع ثلاجة", "en": "Fridge cut" } },
    "packaging": "vacuum", "exclusions": [], "cookDish": null,
    "quantity": 2, "estimateUnitPriceHalalas": 150000, "unitPriceHalalas": 150000,
    "cookExtraHalalas": 0, "totalHalalas": 300000 } ],
  "breakdown": [ { "kind": "line", "label": { "ar": "2 × خروف نعيمي", "en": "2 × Naemi lamb" }, "amountHalalas": 300000 },
                 { "kind": "delivery", "label": { "ar": "التوصيل", "en": "Delivery" }, "amountHalalas": 2500 },
                 { "kind": "vat", "label": { "ar": "شامل ضريبة القيمة المضافة 15%", "en": "Includes 15% VAT" }, "amountHalalas": 39457 } ],
  "estimateHalalas": 302500, "quotedHalalas": 302500, "totalHalalas": 302500, "vatHalalas": 39457,
  "reviewReason": null, "changeRequestNote": null,
  "quote": { "carcassUnitHalalas": null, "servicesHalalas": 0, "deliveryHalalas": 2500, "note": null,
             "quotedAt": "2027-01-04T09:00:00.000Z", "expiresAt": "2027-01-06T09:00:00.000Z" },
  "quoteExpiresAt": "2027-01-06T09:00:00.000Z",
  "depositPct": 30, "depositHalalas": 90750, "balanceHalalas": 211750, "paidHalalas": 90750, "balanceStatus": "due",
  "balanceOpensAt": "2027-01-04T09:06:10.000Z", "balanceDueAt": "2027-01-12T21:00:00.000Z", "balanceMethod": null,
  "payments": [
    { "part": "deposit", "status": "paid", "amountHalalas": 90750, "refundedHalalas": 0, "method": "mada", "paidAt": "2027-01-04T09:06:10.000Z", "opensAt": null },
    { "part": "balance", "status": "due", "amountHalalas": 211750, "refundedHalalas": 0, "method": null, "paidAt": null, "opensAt": "2027-01-04T09:06:10.000Z" } ],
  "paymentMethods": ["mada", "card", "cod"],
  "refunds": [],
  "refundOnCancelHalalas": 90750,
  "allowedActions": ["pay_balance", "choose_cod_balance", "cancel"],
  "orderId": "7f1e2d3c-4b5a-4968-8776-655443322110", "orderNumber": "JZ-270104-0007",
  "cancelledBy": null, "cancelReason": null,
  "timeline": [
    { "kind": "created", "at": "2027-01-04T09:00:00.000Z", "actor": { "type": "customer", "name": "أبو خالد" }, "note": null },
    { "kind": "quoted", "at": "2027-01-04T09:00:00.000Z", "actor": { "type": "system", "name": null }, "note": null },
    { "kind": "accepted", "at": "2027-01-04T09:04:00.000Z", "actor": { "type": "customer", "name": "أبو خالد" }, "note": null },
    { "kind": "deposit_paid", "at": "2027-01-04T09:06:10.000Z", "actor": { "type": "system", "name": null }, "note": null } ],
  "createdAt": "2027-01-04T09:00:00.000Z", "updatedAt": "2027-01-04T09:06:10.000Z" };

/** §5.4: a pickup request's `pickupPoint`. */
export const PICKUP_POINT: Schemas['OccasionPickupPointResponseDto'] = { "name": { "ar": "جزلة - فرع الملقا", "en": "Jazlah - Al Malqa" },
                 "address": { "ar": "الرياض، الملقا، طريق أنس بن مالك", "en": "Riyadh, Al Malqa, Anas Ibn Malik Rd" },
                 "latitude": 24.8105, "longitude": 46.6122 };

/** §5.4: Ex C's line, with a cook dish and an exclusion. */
export const EX_C_LINE: Schemas['OccasionLineResponseDto'] = { "id": "f0e1d2c3-b4a5-4697-8879-6a5b4c3d2e1f", "productId": "b2c3d4e5-f607-4182-93a4-b5c6d7e8f901",
  "name": { "ar": "ماعز", "en": "Goat" }, "imageUrl": "https://cdn.jazla-sa.com/p/goat.jpg",
  "size": { "id": "c3d4e5f6-0718-4293-a4b5-c6d7e8f90a12", "approxWeightGrams": 12000, "tag": { "ar": "وسط", "en": "Medium" } },
  "cutting": null, "packaging": null,
  "exclusions": [ { "id": "d4e5f607-1829-43a4-b5c6-d7e8f90a1b23", "name": { "ar": "بدون رأس", "en": "Without the head" } } ],
  "cookDish": { "id": "e5f60718-293a-44b5-c6d7-e8f90a1b2c34", "name": { "ar": "مندي", "en": "Mandi" }, "extraHalalas": 6000 },
  "quantity": 3, "estimateUnitPriceHalalas": 90000, "unitPriceHalalas": 90000,
  "cookExtraHalalas": 18000, "totalHalalas": 288000 };

/** §5.4: Ex A cancelled after both payments with `refundTo: card`. */
export const EX_A_REFUNDED = {
"status": "cancelled", "paidHalalas": 0, "balanceStatus": "refunded",
"payments": [
  { "part": "deposit", "status": "refunded", "amountHalalas": 90750, "refundedHalalas": 90750, "method": "mada", "paidAt": "2027-01-04T09:06:10.000Z", "opensAt": null },
  { "part": "balance", "status": "refunded", "amountHalalas": 211750, "refundedHalalas": 211750, "method": "card", "paidAt": "2027-01-05T18:20:00.000Z", "opensAt": "2027-01-04T09:06:10.000Z" } ],
"refunds": [
  { "id": "a7b8c9d0-e1f2-4a3b-8c4d-5e6f7a8b9c0d", "amountHalalas": 211750, "destination": "original", "status": "pending", "createdAt": "2027-01-06T10:00:00.000Z" },
  { "id": "b8c9d0e1-f2a3-4b4c-9d5e-6f7a8b9c0d1e", "amountHalalas": 90750, "destination": "original", "status": "pending", "createdAt": "2027-01-06T10:00:00.000Z" } ],
"refundOnCancelHalalas": null, "allowedActions": [],
"cancelledBy": "customer", "cancelReason": "تغيّر موعد المناسبة"
} satisfies Partial<Schemas['OccasionResponseDto']>;

export const SETTINGS_JSON: Schemas['OccasionSettingsResponseDto'] = { "depositPct": 30, "reviewThresholdCarcasses": 5, "reviewThresholdHalalas": 1000000,
  "balanceDueDaysBefore": 1, "quoteValidityHours": 48, "carcassesPerDay": 20,
  "arrivalWindows": [ { "start": "08:00", "end": "10:00" }, { "start": "12:00", "end": "14:00" }, { "start": "17:00", "end": "19:00" } ],
  "productIds": ["a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607"] };
