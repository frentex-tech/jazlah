# Errors: the body, every code, and what the app does

## The error body

Every error, from every endpoint, has this shape (`ErrorResponseDto` in `openapi.json`):

```json
{
  "code": "VALIDATION_FAILED",
  "message": "فيه بيانات ناقصة أو غير صحيحة، راجعها وجرّب مرة ثانية",
  "details": [{ "field": "location", "constraints": ["isDefined"] }],
  "requestId": "3f2b8c1e-7d4a-4b6f-9a2e-5c8d1f0e6b7a"
}
```

| Field | Meaning |
|---|---|
| `code` | Stable, UPPER_SNAKE_CASE. **Branch on it.** A code is never renamed or reused. |
| `message` | Text for the user, already translated: Arabic, or English when `Accept-Language` ranks English above Arabic. You may show it as is. **Never branch on it**: the wording changes. |
| `details` | Optional. For `VALIDATION_FAILED`, a list of `{ field, constraints }`. For some codes, an object described in the table below. Otherwise absent. |
| `requestId` | The same as the `x-request-id` response header. Log it, and show it in "report a problem". |

### `VALIDATION_FAILED` details

`details` lists each invalid field:
- `field` is the path in the request: `phone`, `location.latitude`, `sizes.0.priceHalalas`, or `id` for a path parameter.
- `constraints` names the rules it broke, such as `isDefined`, `isString`, `charLength`, `isUUID`, `whitelistValidation` (a field the schema does not have) or `isIn`.

Show the message next to the field when the screen has one, and the general `message` otherwise. A `VALIDATION_FAILED` the user could not have caused, such as a bad id, is a bug in the app: log it with the `requestId`.

## What the app does, by kind

| Kind | Do |
|---|---|
| **Show** | Show `message`, keep the user's input, and let them correct and resend. |
| **Retry** | Show `message` with a "try again" action. Retry automatically at most once, after a short pause, and only for idempotent reads (GET) or when the code says nothing was saved. |
| **Wait** | Read `Retry-After` (seconds), disable the action until then, and never loop. |
| **Refresh token** | Call `POST /v1/public/auth/refresh` once, then repeat the request with the new access token. See [auth.md](auth.md). |
| **Sign in again** | Clear the stored tokens and go to the sign-in screen. |
| **Reload** | The data on screen is out of date. Fetch it again and show the new state. |
| **Bug** | The app sent something it should not have. Show the generic message, and log `code`, `requestId` and the endpoint. |

## Every code

Status is the HTTP status the code always comes with. The English message is the text the API sends for `Accept-Language: en`; Arabic is the default.

### Any endpoint

| Code | Status | English message | The app should |
|---|---|---|---|
| `NOT_IMPLEMENTED` | 501 | This is not available yet. | **Show** "coming soon"; `details.task` names the task that builds the route. Do not retry. |
| `VALIDATION_FAILED` | 400 | The request data is invalid. | **Show**, at the fields in `details`. |
| `BAD_REQUEST` | 400 | The request could not be processed. | **Bug**. It means malformed JSON, or a value the database refused. |
| `NOT_FOUND` | 404 | The requested resource was not found. | **Reload**: the item was deleted, or never belonged to this user. Go back to the list. |
| `METHOD_NOT_ALLOWED` | 405 | This request method is not allowed for this route. | **Bug**. |
| `CONFLICT` | 409 | The request conflicts with the current state of the resource. | **Reload**, then **Show**: something it depends on changed (for example, a list item was just deleted). |
| `PAYLOAD_TOO_LARGE` | 413 | The request is too large. | **Bug**: bodies are small JSON, and files go to storage. |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | The request content type is not supported. | **Bug**: send `Content-Type: application/json`. |
| `RATE_LIMITED` | 429 | Too many requests. Please try again later. | **Wait** for `Retry-After`. |
| `TRANSACTION_CONFLICT` | 409 | The request clashed with another one made at the same time and nothing was saved. Please try again. | **Retry**: nothing was saved, so sending the same request again is safe. |
| `SERVICE_UNAVAILABLE` | 503 | The service is temporarily unavailable. Please try again shortly. | **Retry** after a pause, with a "try again" button. Nothing was done if the request failed before its effect. |
| `INTERNAL_ERROR` | 500 | An unexpected error occurred. Please try again later. | Show the message with a "try again" action. Log the `requestId`. |

### Signing in and the session (auth)

| Code | Status | English message | The app should |
|---|---|---|---|
| `UNAUTHORIZED` | 401 | Authentication is required. | **Sign in again**: there was no token, or it is not valid. Do not refresh. |
| `ACCESS_TOKEN_EXPIRED` | 401 | The access token has expired. Please refresh it. | **Refresh token**, then repeat the request. This is the only 401 that refreshes. |
| `FORBIDDEN` | 403 | You do not have permission to perform this action. | The token is for another audience, or the user's access was removed. **Sign in again** for this app. |
| `PERMISSION_DENIED` | 403 | Your account does not have the permission for this action. | **Show** "not allowed" and keep the user signed in: the session is fine, this staff user lacks one permission (`details.permission`). Never sign out on it. Admin permissions come with ADM-API-1 (#111); no route returns it yet. |
| `REFRESH_TOKEN_INVALID` | 401 | Your session has ended. Please sign in again. | **Sign in again**: the session ended (signed out, expired, deleted account, or the refresh token was used twice). |
| `OTP_INVALID` | 422 | The verification code is incorrect. | **Show**, clear the code field and let the user type again. The attempt was counted. |
| `OTP_EXPIRED` | 410 | The verification code is no longer valid. Please request a new one. | **Show**, and offer "send a new code". The code expired, was used, or ran out of attempts. |
| `ACCOUNT_DISABLED` | 403 | This account has been disabled. | **Sign in again** will not help. Show the message with a way to contact support, and clear the tokens. |
| `RECENT_SIGN_IN_REQUIRED` | 403 | For your security, sign in again, then delete your account. | Account deletion only: **Sign in again** (code by SMS), then repeat the deletion. Not a refresh. |
| `ACCOUNT_HAS_STAFF_ACCESS` | 409 | Your account has vendor, kitchen or admin access. Contact us to remove it before deleting your account. | Account deletion only: **Show**, with a way to contact support. |

### Customers

| Code | Status | English message | The app should |
|---|---|---|---|
| `ADDRESS_LIMIT_REACHED` | 409 | You have reached the maximum number of addresses. Delete one to add another. | **Show**. `details.limit` is the maximum (10). Point the user to the address list. |

### Coverage zones

| Code | Status | English message | The app should |
|---|---|---|---|
| `INVALID_POLYGON` | 422 | The zone boundary is not a valid shape. Make sure it is closed and its edges do not cross. | Admin dashboard: **show** it and let the admin redraw the zone. Nothing was saved. |

### Vendors

| Code | Status | English message | The app should |
|---|---|---|---|
| `VENDOR_APPLICATION_ALREADY_PENDING` | 409 | You already have a vendor application under review. | **Show**, and open the application status (`GET /v1/customer/vendor-applications/latest`). |
| `VENDOR_ACCESS_ALREADY_HELD` | 409 | This account already works for a vendor. | **Show**. The customer app hides "become a vendor" after this. For an admin approving an application, the applicant got vendor access elsewhere in the meantime. |
| `VENDOR_CR_EXISTS` | 409 | A store with this commercial registration number is already registered. | **Show** on the registration number field. For an admin approving, another application with the number was approved first: reject this one. |
| `VENDOR_APPLICATION_NOT_PENDING` | 409 | This vendor application has already been reviewed. | Admin: **Reload** the application, because another admin reviewed it. |
| `VENDOR_SUSPENDED` | 403 | This vendor account is suspended. | Vendor dashboard: show a "suspended" screen with a way to contact the platform. Every vendor route, sign-in and refresh is refused until an admin reinstates the vendor. Clear the tokens. |

### Catalog

| Code | Status | English message | The app should |
|---|---|---|---|
| `PRODUCT_NOT_EDITABLE` | 409 | This product cannot be changed in its current state. | **Reload** the product. `details.status` is its current status: for example, it is under review, or an admin already reviewed it. |
| `PRODUCT_NOT_SUBMITTABLE` | 422 | Add at least one image and one size. | **Show** what is missing. `details.reasons` lists `NO_SIZE` and `NO_IMAGE`. The cutting and packaging rules never block a product. |
| `PRODUCT_CHANGE_REQUEST_SUPERSEDED` | 409 | The vendor has edited this product again since this request. Reload and review the newer request. | Admin: **Reload** the change requests and review the newer one. |

### Uploads (media)

| Code | Status | English message | The app should |
|---|---|---|---|
| `MEDIA_CONTENT_TYPE_NOT_ALLOWED` | 415 | This file type is not allowed here. | **Show**. Check the allowed types before asking (see [uploads.md](uploads.md)). |
| `MEDIA_NOT_FOUND` | 404 | The file was not found. | Start the upload again from the request step. The id is unknown or was cleaned up. |
| `MEDIA_UPLOAD_EXPIRED` | 410 | The upload was not confirmed in time. Please upload the file again. | Start the upload again from the request step. |
| `MEDIA_UPLOAD_REJECTED` | 422 | The uploaded file was rejected because it does not meet the requirements. Please upload another file. | **Show**, and let the user pick another file. `details.reason` is one of `OBJECT_MISSING` (nothing was uploaded), `EMPTY_FILE`, `TOO_LARGE`, `TYPE_NOT_ALLOWED` or `CONTENT_TYPE_MISMATCH` (the file is not the declared type). |
| `MEDIA_NOT_READY` | 409 | The file is not ready yet. | A file was used (on a product, in an application) before its upload was confirmed. Confirm it first, then repeat. |

### Cart, checkout, payments and orders (Sprint 3)

Business refusals have their own code, never VALIDATION_FAILED. Until a route's task lands it answers NOT_IMPLEMENTED.

| Code | Status | English message | The app should |
|---|---|---|---|
| `CART_EMPTY` | 409 | Your cart is empty. | Customer app: **go** to the cart. |
| `CART_VENDOR_MISMATCH` | 409 | Your cart has products from another store. | Customer app: **ask** "replace your cart?" naming `details.vendorName`; on yes, send again with `replaceCart: true`. |
| `PRODUCT_UNAVAILABLE` | 409 | This product is not available right now. | **Show**, and refresh the product page. |
| `SIZE_UNAVAILABLE` | 409 | This size is out of stock. | **Show**; disable the size and pick another. |
| `OPTION_NOT_IN_PRODUCT` | 422 | One of the chosen options is not offered for this product. | **Reload** the product, then let the customer choose again. |
| `INCOMPATIBLE_CUTTING_PACKAGING` | 422 | This cut cannot be packed this way. | **Show** on the options; the pair is in `incompatiblePairs`. |
| `OPTION_REQUIRED` | 422 | Choose a cut. | **Show** on the cut picker. |
| `PRICE_CHANGED` | 409 | Some prices in your cart have changed. | Customer app: **go** to the cart, show old and new prices; PATCH the line to accept. |
| `ITEM_UNAVAILABLE` | 409 | An item in your cart is no longer available. | Customer app: **go** to the cart and offer to remove the lines in `details.lineIds`. |
| `MIN_ORDER_NOT_MET` | 409 | Your order is below the minimum. | **Go** to the cart and show `details.remainingHalalas`. |
| `COUPON_NOT_FOUND` | 422 | This coupon code is not valid. | **Show** on the coupon field. |
| `COUPON_EXPIRED` | 422 | This coupon has expired. | **Show** on the coupon field. |
| `COUPON_NOT_APPLICABLE` | 422 | This coupon does not apply to your cart. | **Show** on the coupon field. |
| `COUPON_MIN_ORDER` | 422 | Your cart is below this coupon’s minimum. | **Show** on the coupon field with `details.minOrderHalalas`. |
| `COUPON_LIMIT_REACHED` | 422 | This coupon has reached its limit. | **Show** on the coupon field. |
| `COUPON_CODE_TAKEN` | 409 | A coupon with this code already exists. | Admin dashboard: **show** on the code field. |
| `FULFILMENT_REQUIRED` | 409 | Choose delivery or pickup and a day first. | Customer app: **go** to the fulfilment step. |
| `FULFILMENT_NOT_SUPPORTED` | 422 | Some items do not support this option. | **Show**; offer the other method. |
| `ADDRESS_NOT_COVERED` | 422 | We do not deliver to this address yet. | **Go** to the fulfilment step; offer another address or pickup. |
| `DAY_FULL` | 409 | This day is fully booked. | **Go** to the day picker and refetch the days. |
| `DAY_NOT_AVAILABLE` | 409 | This day is not available. | **Go** to the day picker and refetch the days; `details.reason` says why. |
| `ORDERING_PAUSED` | 409 | Ordering is paused for now. | **Show** `details.messageAr` / `messageEn` (the admin’s message); keep the cart. |
| `PROFILE_INCOMPLETE` | 409 | Add your name to your profile first. | Customer app: **open** the name step, then place again. |
| `WALLET_INSUFFICIENT` | 409 | Your wallet balance is not enough. | **Stay** on the payment step and refetch the methods. |
| `POINTS_INSUFFICIENT` | 409 | Your points balance is not enough. | **Stay** on the payment step; refetch `GET /v1/customer/points` and lower the points. |
| `POINTS_REDEMPTION_OUT_OF_RANGE` | 422 | You cannot redeem this many points on this order. | **Stay** on the payment step; keep the points between `details.minimumPoints` and `details.maximumPoints` (0 when none can be redeemed on this order). |
| `PAYMENT_METHOD_NOT_AVAILABLE` | 422 | This payment method is not available for your order. | **Stay** on the payment step and refetch the methods. |
| `ORDER_NOT_PAYABLE` | 409 | This order cannot be paid now. | **Reload** the order: it is paid, cancelled or expired. |
| `PAYMENT_IN_PROGRESS` | 409 | A payment for this order is still in progress. | **Reopen** the open payment, or wait and reload the order. |
| `IDEMPOTENCY_KEY_REUSED` | 422 | This request was already sent with different details. Please try again. | Customer app: **make a new `Idempotency-Key`** for a new attempt; send the same key only with the same body. |
| `ORDER_TRANSITION_NOT_ALLOWED` | 409 | This order cannot be moved to that status. | Dashboard: **reload** the order; its `allowedTransitions` changed. |
| `STORY_ORDER_NOT_DELIVERED` | 409 | You can post a story once your order has arrived. | Customer app: **show**; offer «انشر قصتك» only on a delivered or collected order. `details.status` is the order's status now. |
| `STORY_ALREADY_EXISTS` | 409 | You have already posted a story for this order. | Customer app: **show**; hide the post button for that order. |
| `STORY_ALREADY_REVIEWED` | 409 | This story has already been reviewed. | Admin dashboard: **reload** the review queue. |
| `STORY_MEDIA_IN_USE` | 409 | This file is already used by another story. Upload a new one. | Vendor dashboard: **show**; ask for a new upload. `details.mediaId` is the file. |
| `FEATURE_DISABLED` | 404 | This feature is not available right now. | **Hide** the feature: its flag (`details.feature`) is off. Refetch `GET /v1/public/settings/client` and hide every entry point whose `features.<name>` is false. Do not retry. |
| `CANCEL_NOT_ALLOWED` | 409 | This order can no longer be cancelled from the app. Please contact customer service. | **Show**, with the customer-service contact; hide the cancel button. |
| `COMPLAINT_WINDOW_CLOSED` | 409 | The time to send a complaint about this order has passed. | Customer app: **show**; hide «عندي مشكلة» for that order. |
| `COMPLAINT_NOT_OPEN` | 409 | This complaint has already been closed. | Admin dashboard: **reload** the complaint. |
| `COMPLAINT_ALREADY_OPEN` | 409 | You already have an open complaint about this order. | Customer app: **show**, and open the complaint in `details.complaintId`. A new one is possible once it is resolved or rejected, while the window is open. |
| `COMPLAINT_ASSIGNEE_NOT_ALLOWED` | 422 | This staff member cannot handle complaints. | Admin dashboard: **toast** and reload the assignee picker (`GET /v1/admin/complaints/assignees`): the person's role no longer holds `complaints`. |
| `REFUND_EXCEEDS_PAID` | 422 | The refund is more than what can still be refunded. | Admin dashboard: **show** at the amount; `details.refundableHalalas` is the most allowed. |
| `PAYMENT_NOT_REFUNDABLE` | 422 | The payment provider cannot refund this card payment. | Not answered by a route: the reason a card refund became `failed` (audit `refunds.card_refund.failed`). Offer «حوّل للمحفظة». |
| `REFUND_NOT_REDIRECTABLE` | 409 | Only a failed or overdue card refund can go to the wallet instead. | Admin dashboard: **toast** and reload the order; `details.status` is the refund's status now. |
| `ORDER_NOT_RETURNED` | 409 | Only a returned order, or a cancelled one with money still to refund, is refunded here. | Admin dashboard: **toast** and reload the order; `details.status` is the order's status now (a `cancelled` one has nothing left: `refundableHalalas` 0). Offer «استرداد» on a returned order, or a cancelled one while `refundableHalalas` > 0. |
| `ORDER_NOT_RESCHEDULABLE` | 409 | Only a delivery order that is ready, or whose delivery failed, can be rescheduled. | Admin dashboard, «تغيير موعد التوصيل»: **toast** and reload the order; `details.status` and `details.fulfilment` are the order's now (a pickup order, or one already on its way, delivered or cancelled). Offer the action only on a ready or failed delivery. |
| `RESCHEDULE_SAME_DAY` | 409 | The order is already on that day. | Admin dashboard, «تغيير موعد التوصيل»: **inline** on the day picker: choose another day. |
| `ADHA_SLOT_HAS_BOOKINGS` | 409 | This slot has bookings and cannot be removed. | Admin dashboard, «موسم الأضاحي» save: **show** on the slot or day named by `details.date` and `details.start` (`details.booked` carcasses); keep it in the form. |
| `ADHA_CAPACITY_BELOW_BOOKED` | 409 | The capacity is below what is already booked in this slot. | Admin dashboard, «موسم الأضاحي» save: **inline** at that slot's capacity: at least `details.maxVendorBooked`. |
| `ADHA_SEASON_EMPTIED` | 409 | An active season needs at least one day. Deactivate it first. | Admin dashboard, «موسم الأضاحي» save: **toast**; deactivate before removing every day. |
| `ADHA_SEASON_NO_DAYS` | 409 | Add the season days and their slots before activating it. | Admin dashboard, «تفعيل الموسم»: **toast**; add a day with at least one slot. |
| `ADHA_SEASON_ENDED` | 409 | The season days have passed. Update the dates before activating it. | Admin dashboard, «تفعيل الموسم»: **toast**; save next season's dates first. |
| `ADHA_CANCEL_WINDOW_CLOSED` | 409 | The time to cancel this Adha order has passed. Please contact customer service. | Customer app, Adha order cancel: **show**, with the customer-service contact; hide the cancel button (`canCancel` is already false). `details.cancelUntil` is the deadline (ISO UTC). |
| `ADHA_CART_ISOLATED` | 409 | An Adha order needs its own cart. Empty your cart to continue. | Customer app, "add to cart": **dialog** with the `message`, «تفريغ السلة والمتابعة» / "Empty cart and continue" (resend the same add with `replaceCart: true`) and «إلغاء» / "Cancel". `details.cartOrderType`, `details.productOrderType`. |
| `ADHA_SLOT_REQUIRED` | 422 | This time doesn't fit this order. Choose one of the available Adha times. | Customer app, Adha fulfilment step: **inline** on the slot picker; `details.reason` `missing` (send `slotId`), `notOnDate` (refetch the days: the slot is not of that day) or `notAdhaCart` (an ordinary cart: send no `slotId`). Admin reschedule of an Adha order: pick a slot. |
| `ADHA_CUT_NOT_ALLOWED` | 422 | This cut is not available on this day. Choose another cut or day. | Customer app, Adha fulfilment step: **show**; offer another day, or edit the lines in `details.lineIds` (the day allows `details.allowedCutIds`). |
| `ADHA_COOKING_NOT_ALLOWED` | 422 | Cooking is not available on this day. Choose another day or remove the cooking. | Customer app, Adha fulfilment step: **show**; offer another day, or remove the cook option of the lines in `details.lineIds`. |
| `STAFF_ALREADY_EXISTS` | 409 | This mobile number is already a staff member. | Admin dashboard: **show** at the mobile field. |
| `STAFF_PHONE_IS_CUSTOMER` | 409 | This mobile number belongs to a customer. Use another number for the staff member. | Admin dashboard: **show** on the add-staff form, and when reactivating a staff member whose phone signed in to the customer app. |
| `ACCOUNT_IS_STAFF` | 409 | This mobile number belongs to a staff member. Use another number to order. | Customer app, sign-in: **show** on the code screen (it comes at verify, after a correct code; asking for a code behaves as for any number) and ask for another number. Applies to deactivated staff too. An existing customer session of that phone ends at its next refresh. |
| `STAFF_SELF_CHANGE` | 409 | You cannot deactivate your own account. | Admin dashboard: **show**; another owner must do it. |
| `STAFF_SELF_ROLE_CHANGE` | 409 | You cannot change your own role. | Admin dashboard: **show** on the staff form; another owner must do it. |
| `ROLE_LOCKED` | 409 | The owner role cannot be changed this way. | Admin dashboard: **show**. |
| `ROLE_SELF_CHANGE` | 409 | You cannot change the role you hold. Ask an owner. | Admin dashboard: **show**; another owner must do it. |
| `PERMISSION_NOT_HELD` | 403 | You can only give access you have yourself. | Admin dashboard: **show** on the role or staff form. |
| `TARGET_ABOVE_YOU` | 403 | You cannot change a person or role with more access than you. | Admin dashboard: **show** on the staff or role form: the person or role holds an area you lack (or is an owner), so you cannot deactivate, reassign, rename or cut it down. |
| `CAMPAIGN_NOT_CANCELLABLE` | 409 | This campaign is a draft: there is no sending to cancel. | Admin dashboard: **reload** the campaign. |
| `CAMPAIGN_NOT_EDITABLE` | 409 | This campaign is scheduled and can no longer be changed. | Admin dashboard: **show**; cancel it first. |
| `CAMPAIGN_ALREADY_SENT` | 409 | This campaign has been sent and can no longer be changed. | Admin dashboard: **reload** the campaign. |
| `CAMPAIGN_CANCELLED` | 409 | This campaign was cancelled. | Admin dashboard: **reload** the campaign. |
| `OCCASION_ACTION_NOT_ALLOWED` | 409 | This action is not available for the occasion request now. Reload it. | **Reload** the request; `details.status` is its status now and `details.action` the refused action. Show buttons only from `allowedActions`. |
| `OCCASION_QUOTE_EXPIRED` | 409 | The quote has expired. You can ask for a new one. | Customer app: **reload** the request (now `expired`) and offer «طلب تعديل». |
| `QUOTE_NOT_ALLOWED` | 409 | This request cannot be quoted in its status now. Reload it. | Admin dashboard: **toast** and reload the request: only `needs_quote` and `expired` can be quoted. |
| `OCCASION_PRODUCT_NOT_OFFERED` | 422 | This product is not offered for occasions. Choose another one. | Customer app: **reload** the occasion products and drop the line with `details.productId`. |
| `OCCASION_BALANCE_UNPAID` | 409 | The occasion balance is not paid yet. Preparing can start once it is paid. | Admin and vendor dashboards: **toast** on «بدء التجهيز» and reload the order: the balance is neither paid online nor set to cash. |
| `OCCASION_COOKING_MIXED` | 409 | Cook every animal in the request or none of them. Change your request. | Customer app: **inline** on the occasion form, at the line `details.lineIndex`: every line has a cook dish or none has. Admin dashboard: **toast** on «تسعير الطلب» (a request made before the rule): reject it. |
| `COOK_OPTION_INVALID` | 422 | This cooking option is not available for this product. Choose another one. | Customer app: **show** on the line; let the customer pick another dish or none. |
| `FEED_SELLER_REQUIRED` | 403 | Only approved feed sellers can do this. Apply as a seller first. | Customer app, feed: **dialog** with «سجّل كبائع» to the seller application. |
| `FEED_ALREADY_SELLER` | 409 | You are already an approved seller. | Customer app, seller application: **reload** `GET /v1/customer/feed/me` and open the seller screens. |
| `FEED_TYPE_HIDDEN` | 422 | This feed type is not available now. Choose another one. | Customer app, listing, buy request or application form: **inline** at the type (`details.typeId`); reload the types. |
| `FEED_TYPE_CODE_TAKEN` | 409 | A feed type with this code already exists. | Admin dashboard, feed types: **inline** at the code. |
| `FEED_LISTING_NOT_FOUND` | 404 | This listing is not available. | Customer app, listing detail: **show** a gone state; `details.reason` is `expired`, `paused`, `removed`, `deleted` or null. |
| `FEED_LISTING_ACTION_NOT_ALLOWED` | 409 | This action is not available for the listing now. Reload it. | Customer app, my listings: **toast** and reload the listing (its `allowedActions`). |
| `FEED_LISTING_NOT_AVAILABLE` | 409 | This listing is not live now, so you can’t start a new chat on it. | Customer app, «تواصل مع البائع»: **toast** and reload the listing. |
| `FEED_LISTING_LIMIT` | 409 | You have reached the most listings allowed. Delete one to add another. | Customer app, add, resume or renew a listing: **dialog**; `details.max` is the limit. |
| `FEED_BUY_REQUEST_NOT_FOUND` | 404 | This buy request is not available. | Customer app, request detail: **show** a gone state; `details.reason` is `closed`, `expired`, `removed` or null. |
| `FEED_BUY_REQUEST_ACTION_NOT_ALLOWED` | 409 | This action is not available for the request now. Reload it. | Customer app, my requests (and «رد» on your own request until chat lands): **toast** and reload the request. |
| `FEED_BUY_REQUEST_CLOSED` | 409 | This buy request is closed and takes no replies. | Customer app, «رد» on a request: **toast** and reload; `details.status` is `closed` or `expired`. |
| `FEED_BUY_REQUEST_LIMIT` | 409 | You have the most open buy requests allowed. Close one first. | Customer app, new buy request: **dialog**; `details.max` is the limit. |

### Feed moderation (v1.1 Part 4)

| Code | Status | English message | The app should |
|---|---|---|---|
| `FEED_BANNED` | 403 | You've been suspended from the feed marketplace | Customer app: **show** the `message` and hide the post, respond and send buttons; the feed profile now reads `feedBanned: true`. Reading the feed, your posts and your chats still works. |
| `REPORT_OWN_CONTENT` | 409 | You can't report your own post | Customer app, report sheet: **toast**; hide «إبلاغ» on your own listing or request. |
| `REPORT_ACTION_NOT_ALLOWED` | 409 | This action isn't available for this report | Admin dashboard, report detail: **toast** and **reload** the report; `details.status` is its status now and `details.action` the refused action. Show buttons only from `allowedActions`. |
| `SELLER_APPLICATION_NOT_PENDING` | 409 | This application was already decided | Admin dashboard, seller application: **toast** and **reload** it; `details.status` is its status now. |
| `LISTING_ACTION_NOT_ALLOWED` | 409 | This action isn't available for this post | Admin dashboard, listing, buy request or report detail: **toast** and **reload**; `details.status` is the post's status now and `details.action` the refused action. |
| `FEED_BAN_UNCHANGED` | 409 | The suspension is already in that state | Admin dashboard, ban or unban: **toast** and **reload** the user's ban state; `details.feedBanned` is the state now. |

## Which codes an endpoint returns

Each operation in `openapi.json` lists exactly the codes it can return, grouped by HTTP status (`"Error. code: A, B."`). Your generated client exposes them per operation. Handle at least those of the endpoints a screen calls, plus the "any endpoint" ones above.

The list is checked by tests: the end-to-end suites fail when a route returns a code its operation does not list. If you ever receive a code that is not listed for that endpoint, report it to the backend team with the `requestId`.
