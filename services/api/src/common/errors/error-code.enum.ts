/**
 * Every error code the API returns. Clients branch on these values.
 *
 * A code is a contract with the mobile app: once released it is never renamed,
 * never removed and never reused for a different meaning. A new situation gets a
 * new code, with its messages in error-messages.constants.ts and its HTTP status
 * in error-statuses.constants.ts.
 */
export enum ErrorCode {
  SLAUGHTER_TIME_REQUIRED = 'SLAUGHTER_TIME_REQUIRED',
  SLAUGHTER_TIME_INVALID = 'SLAUGHTER_TIME_INVALID',
  /** The input was wrong. Produced only by the validation pipe, with per-field details. */
  VALIDATION_FAILED = 'VALIDATION_FAILED',
  /** A 400 that is not a validation failure, and any 4xx without a code of its own. */
  BAD_REQUEST = 'BAD_REQUEST',
  NOT_FOUND = 'NOT_FOUND',
  METHOD_NOT_ALLOWED = 'METHOD_NOT_ALLOWED',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  /**
   * Signed in with the right audience, but this staff user lacks the permission the
   * action needs (admin permissions, ADM-API-1). Unlike FORBIDDEN, the session is fine:
   * a client shows "not allowed" and keeps the user signed in. Details: `{ permission }`.
   */
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  CONFLICT = 'CONFLICT',
  PAYLOAD_TOO_LARGE = 'PAYLOAD_TOO_LARGE',
  UNSUPPORTED_MEDIA_TYPE = 'UNSUPPORTED_MEDIA_TYPE',
  RATE_LIMITED = 'RATE_LIMITED',
  /**
   * Two requests changed the same data at the same time and this one lost, even after
   * retrying. Nothing was saved; the client may send the request again.
   */
  TRANSACTION_CONFLICT = 'TRANSACTION_CONFLICT',
  /** The API cannot reach a dependency it needs (the database) right now. Retryable. */
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  /** The declared content type is not one the upload purpose accepts. Nothing was created. */
  MEDIA_CONTENT_TYPE_NOT_ALLOWED = 'MEDIA_CONTENT_TYPE_NOT_ALLOWED',
  /** No file with this id exists (never requested, or already cleaned up). */
  MEDIA_NOT_FOUND = 'MEDIA_NOT_FOUND',
  /** The upload was not confirmed in time; request a new upload. */
  MEDIA_UPLOAD_EXPIRED = 'MEDIA_UPLOAD_EXPIRED',
  /**
   * The uploaded file failed the checks at confirmation (missing, empty, too large, or
   * its real type not allowed) and was deleted. `details.reason` says which.
   */
  MEDIA_UPLOAD_REJECTED = 'MEDIA_UPLOAD_REJECTED',
  /** The file exists but its upload has not been confirmed, or was rejected. */
  MEDIA_NOT_READY = 'MEDIA_NOT_READY',
  /** The verification code is wrong; the attempt was counted. */
  OTP_INVALID = 'OTP_INVALID',
  /**
   * No code can be verified for this phone and audience: none was requested, it
   * expired, it was used, or its attempts ran out. Request a new code.
   */
  OTP_EXPIRED = 'OTP_EXPIRED',
  /**
   * The refresh token cannot be exchanged: unknown, expired, already used, or its
   * session has ended. Sign in again.
   */
  REFRESH_TOKEN_INVALID = 'REFRESH_TOKEN_INVALID',
  /** The access token was valid and has expired: refresh it, no new sign-in needed. */
  ACCESS_TOKEN_EXPIRED = 'ACCESS_TOKEN_EXPIRED',
  /** The account has been disabled; signing in or refreshing will not help. */
  ACCOUNT_DISABLED = 'ACCOUNT_DISABLED',
  /** The user already has a vendor application waiting for review; nothing was created. */
  VENDOR_APPLICATION_ALREADY_PENDING = 'VENDOR_APPLICATION_ALREADY_PENDING',
  /** The vendor application was already approved or rejected; it cannot be reviewed again. */
  VENDOR_APPLICATION_NOT_PENDING = 'VENDOR_APPLICATION_NOT_PENDING',
  /**
   * The vendor the user works for is suspended: vendor routes, signing in and refreshing
   * as that vendor are refused until an admin reinstates it.
   */
  VENDOR_SUSPENDED = 'VENDOR_SUSPENDED',
  /**
   * The user already works for a vendor (active vendor access): refused when applying to
   * become a vendor, and at approval when the access came after the application.
   */
  VENDOR_ACCESS_ALREADY_HELD = 'VENDOR_ACCESS_ALREADY_HELD',
  /**
   * A vendor with this commercial registration number exists already: refused when
   * applying, and at approval when that vendor was approved after the application.
   */
  VENDOR_CR_EXISTS = 'VENDOR_CR_EXISTS',
  /**
   * The product's status does not allow this: editing a product under review, or a
   * review step on a product that is not waiting for it. Details: `{ status }`.
   */
  PRODUCT_NOT_EDITABLE = 'PRODUCT_NOT_EDITABLE',
  /**
   * The product cannot go to review or be published as it is. Details: `{ reasons }`,
   * each NO_SIZE or NO_IMAGE.
   */
  PRODUCT_NOT_SUBMITTABLE = 'PRODUCT_NOT_SUBMITTABLE',
  /**
   * An admin approved or rejected a change request the vendor has since replaced with a
   * newer edit: the dashboard reloads and shows the newer request.
   */
  PRODUCT_CHANGE_REQUEST_SUPERSEDED = 'PRODUCT_CHANGE_REQUEST_SUPERSEDED',
  /**
   * The customer already has the most saved addresses allowed; nothing was added.
   * Details: `{ limit }`.
   */
  ADDRESS_LIMIT_REACHED = 'ADDRESS_LIMIT_REACHED',
  /** A saved address is used by an order that has not reached a final status. */
  ADDRESS_IN_USE = 'ADDRESS_IN_USE',
  /**
   * The account holds vendor, kitchen or admin access, so it cannot be deleted through
   * the app until that access is removed.
   */
  ACCOUNT_HAS_STAFF_ACCESS = 'ACCOUNT_HAS_STAFF_ACCESS',
  /** The customer has an order that has not reached a final status. */
  ACCOUNT_HAS_ACTIVE_ORDERS = 'ACCOUNT_HAS_ACTIVE_ORDERS',
  /**
   * The action needs a recent sign-in (account deletion: within the last 10 minutes).
   * Sign in again, then repeat it. 403, not 401, so a client does not just refresh.
   */
  RECENT_SIGN_IN_REQUIRED = 'RECENT_SIGN_IN_REQUIRED',
  /**
   * A coverage zone's boundary is not a valid polygon: not closed, too few points, a
   * position out of range, or edges that cross (PostGIS ST_IsValid). Nothing was saved.
   */
  INVALID_POLYGON = 'INVALID_POLYGON',
  /** The route is in the contract but its task has not landed yet (`details.task`, the task key). Show "coming soon"; do not retry. */
  NOT_IMPLEMENTED = 'NOT_IMPLEMENTED',
  /** The cart has no lines, so it cannot get a coupon, a fulfilment or be placed. */
  CART_EMPTY = 'CART_EMPTY',
  /** The cart holds another store’s products; one store per cart. Details: `{ vendorId, vendorName }` of the cart’s store. Ask, then send again with `replaceCart: true`. */
  CART_VENDOR_MISMATCH = 'CART_VENDOR_MISMATCH',
  /** The product cannot be ordered now: not published, switched off, or its store or category is not active. */
  PRODUCT_UNAVAILABLE = 'PRODUCT_UNAVAILABLE',
  /** The chosen size is out of stock. */
  SIZE_UNAVAILABLE = 'SIZE_UNAVAILABLE',
  /** A chosen size, cutting style, packaging or "without" item is not one of the product’s. Refresh the product. */
  OPTION_NOT_IN_PRODUCT = 'OPTION_NOT_IN_PRODUCT',
  /** The chosen cutting style cannot be packed in the chosen packaging (an admin rule). */
  INCOMPATIBLE_CUTTING_PACKAGING = 'INCOMPATIBLE_CUTTING_PACKAGING',
  /** The product offers cutting styles and none was chosen. */
  OPTION_REQUIRED = 'OPTION_REQUIRED',
  /** A line’s price changed since it was added. Details: `{ lineIds }`. Show the new price; PATCH the line to accept it. */
  PRICE_CHANGED = 'PRICE_CHANGED',
  /** A line can no longer be ordered as chosen. Details: `{ lineIds }`. Remove it. */
  ITEM_UNAVAILABLE = 'ITEM_UNAVAILABLE',
  /** The subtotal is below the minimum order. Details: `{ minOrderHalalas, remainingHalalas }`. */
  MIN_ORDER_NOT_MET = 'MIN_ORDER_NOT_MET',
  /** No coupon with this code, or it is switched off. */
  COUPON_NOT_FOUND = 'COUPON_NOT_FOUND',
  /** The coupon has ended. */
  COUPON_EXPIRED = 'COUPON_EXPIRED',
  /** The coupon has not started yet, or is not for this store or these products. */
  COUPON_NOT_APPLICABLE = 'COUPON_NOT_APPLICABLE',
  /** The cart is below the coupon’s minimum. Details: `{ minOrderHalalas }`. */
  COUPON_MIN_ORDER = 'COUPON_MIN_ORDER',
  /** The coupon has been used as many times as allowed, in all or by this customer. */
  COUPON_LIMIT_REACHED = 'COUPON_LIMIT_REACHED',
  /** Another coupon has this code (in any case). */
  COUPON_CODE_TAKEN = 'COUPON_CODE_TAKEN',
  /** The cart has no fulfilment yet: choose delivery or pickup and the day first. */
  FULFILMENT_REQUIRED = 'FULFILMENT_REQUIRED',
  /** A product in the cart does not allow this fulfilment method. */
  FULFILMENT_NOT_SUPPORTED = 'FULFILMENT_NOT_SUPPORTED',
  /** The address is outside every active delivery zone. */
  ADDRESS_NOT_COVERED = 'ADDRESS_NOT_COVERED',
  /** The day has no capacity left for this store. */
  DAY_FULL = 'DAY_FULL',
  /** The day cannot be chosen. Details: `{ reason }`: PAST_CUTOFF, CLOSED, OUTSIDE_HORIZON or VENDOR_CLOSED. */
  DAY_NOT_AVAILABLE = 'DAY_NOT_AVAILABLE',
  /** New orders are paused by the platform. Details: `{ messageAr, messageEn }`, the admin’s message to show. */
  ORDERING_PAUSED = 'ORDERING_PAUSED',
  /** The profile has no full name yet; placing an order needs one. */
  PROFILE_INCOMPLETE = 'PROFILE_INCOMPLETE',
  /** The wallet balance does not cover the amount. Details: `{ balanceHalalas }`. */
  WALLET_INSUFFICIENT = 'WALLET_INSUFFICIENT',
  /** The method is not offered for this order (cash on delivery off, over its limit or not for this kind of order). Details: `{ method }`. Refetch the methods. */
  PAYMENT_METHOD_NOT_AVAILABLE = 'PAYMENT_METHOD_NOT_AVAILABLE',
  /** The order is not waiting for payment: paid, cancelled or expired. */
  ORDER_NOT_PAYABLE = 'ORDER_NOT_PAYABLE',
  /** A payment of this order with another method is still open. Details: `{ paymentId }`. Finish or wait for it. */
  PAYMENT_IN_PROGRESS = 'PAYMENT_IN_PROGRESS',
  /** This `Idempotency-Key` was already used for a different request. Make a new key for a new attempt; send the same key only with the same body. */
  IDEMPOTENCY_KEY_REUSED = 'IDEMPOTENCY_KEY_REUSED',
  /** The order cannot move to that status now, or not by this caller. Details: `{ from, to }`. Reload the order. */
  ORDER_TRANSITION_NOT_ALLOWED = 'ORDER_TRANSITION_NOT_ALLOWED',
  /** A delivery order cannot progress without an active shipment. Reschedule to replace a cancelled shipment. */
  ORDER_SHIPMENT_REQUIRED = 'ORDER_SHIPMENT_REQUIRED',
  /** A story can be posted only for an order the customer has received (delivered or collected). Details: `{ status }`, the order's status now. */
  STORY_ORDER_NOT_DELIVERED = 'STORY_ORDER_NOT_DELIVERED',
  /** This order already has a story: one story per order. */
  STORY_ALREADY_EXISTS = 'STORY_ALREADY_EXISTS',
  /** The story was already approved or rejected. Reload the queue. */
  STORY_ALREADY_REVIEWED = 'STORY_ALREADY_REVIEWED',
  /** Only a published (approved) story can be hidden. Details: `{ status }`, the story's status now. Reload it. */
  STORY_NOT_PUBLISHED = 'STORY_NOT_PUBLISHED',
  /** The file already backs another of the store's stories, pending or showing. Details: `{ mediaId }`. Upload another file. */
  STORY_MEDIA_IN_USE = 'STORY_MEDIA_IN_USE',
  /** The feature is turned off by the platform (feature flags). Details: `{ feature }`. Hide its entry points. */
  FEATURE_DISABLED = 'FEATURE_DISABLED',
  /** Fewer shares remain than asked, or the sacrifice is no longer open. Details: `{ remainingShares }`. Reload the sacrifices. */
  CHARITY_SHARES_UNAVAILABLE = 'CHARITY_SHARES_UNAVAILABLE',
  /** Only a full sacrifice can be executed. */
  CHARITY_SACRIFICE_NOT_FULL = 'CHARITY_SACRIFICE_NOT_FULL',
  /** The sacrifice was already executed and documented. Reload it. */
  CHARITY_SACRIFICE_ALREADY_EXECUTED = 'CHARITY_SACRIFICE_ALREADY_EXECUTED',
  /** The points balance does not cover the points asked. Details: `{ balancePoints }`. */
  POINTS_INSUFFICIENT = 'POINTS_INSUFFICIENT',
  /** The order can no longer be cancelled from the app: the store has started preparing it. Contact customer service. */
  CANCEL_NOT_ALLOWED = 'CANCEL_NOT_ALLOWED',
  /** A complaint can be sent only within the complaint window after the order was delivered or collected. */
  COMPLAINT_WINDOW_CLOSED = 'COMPLAINT_WINDOW_CLOSED',
  /** The complaint was already resolved or rejected. Reload it. */
  COMPLAINT_NOT_OPEN = 'COMPLAINT_NOT_OPEN',
  /** The order already has a complaint waiting for an answer. Details: `{ complaintId }`. Open that complaint. */
  COMPLAINT_ALREADY_OPEN = 'COMPLAINT_ALREADY_OPEN',
  /** The staff member's role cannot open complaints (neither the owner nor holding `complaints`). Pick someone from the assignee list. */
  COMPLAINT_ASSIGNEE_NOT_ALLOWED = 'COMPLAINT_ASSIGNEE_NOT_ALLOWED',
  /** The refund is more than what can still be refunded for the order. Details: `{ refundableHalalas }`. */
  REFUND_EXCEEDS_PAID = 'REFUND_EXCEEDS_PAID',
  /** The payment provider will never refund this payment: it does not know it, or it was not captured, or the amount is above what is left. Not retryable. */
  PAYMENT_NOT_REFUNDABLE = 'PAYMENT_NOT_REFUNDABLE',
  /** Only a card refund that failed, or still waits a day after it was made, can go to the wallet instead. Details: `{ status }`. */
  REFUND_NOT_REDIRECTABLE = 'REFUND_NOT_REDIRECTABLE',
  /** POST /v1/admin/orders/{id}/refund takes a returned order, or a cancelled one while something is still refundable (others: cancel with a refund, or a complaint). Details: `{ status }`. The name predates cancelled orders; kept, as codes never change. */
  ORDER_NOT_RETURNED = 'ORDER_NOT_RETURNED',
  /** This mobile number already belongs to a staff member. */
  STAFF_ALREADY_EXISTS = 'STAFF_ALREADY_EXISTS',
  /** This mobile number belongs to a customer; a customer is never made staff. Use another number. */
  STAFF_PHONE_IS_CUSTOMER = 'STAFF_PHONE_IS_CUSTOMER',
  /** This mobile number is an admin dashboard staff member's; it cannot sign in to the customer app. Use another number. */
  ACCOUNT_IS_STAFF = 'ACCOUNT_IS_STAFF',
  /** A staff member cannot deactivate themselves. */
  STAFF_SELF_CHANGE = 'STAFF_SELF_CHANGE',
  /** A staff member cannot change their own role. */
  STAFF_SELF_ROLE_CHANGE = 'STAFF_SELF_ROLE_CHANGE',
  /** The owner role cannot be changed or deleted, and the last active owner cannot be demoted or deactivated. */
  ROLE_LOCKED = 'ROLE_LOCKED',
  /** Nobody can change the role they hold themselves. */
  ROLE_SELF_CHANGE = 'ROLE_SELF_CHANGE',
  /** A staff member who is not an owner can only give out areas they hold themselves (a role's areas, or a role given to staff). */
  PERMISSION_NOT_HELD = 'PERMISSION_NOT_HELD',
  /** A staff member who is not an owner cannot change a person or role holding areas they lack (deactivate, rename, cut down). */
  TARGET_ABOVE_YOU = 'TARGET_ABOVE_YOU',
  /** The campaign has started sending or has finished; it cannot be cancelled. */
  CAMPAIGN_NOT_CANCELLABLE = 'CAMPAIGN_NOT_CANCELLABLE',
  /** The campaign was cancelled: it cannot be changed, sent, deleted or cancelled again. */
  CAMPAIGN_CANCELLED = 'CAMPAIGN_CANCELLED',
  /** The campaign has started sending or was sent: it cannot be changed, deleted or cancelled. */
  CAMPAIGN_ALREADY_SENT = 'CAMPAIGN_ALREADY_SENT',
  /** The campaign is no longer a draft: it cannot be edited, deleted or sent again. */
  CAMPAIGN_NOT_EDITABLE = 'CAMPAIGN_NOT_EDITABLE',
  /** The points asked are below the minimum or worth more than the cap allows on this order. Details: `{ minimumPoints, maximumPoints }`. */
  POINTS_REDEMPTION_OUT_OF_RANGE = 'POINTS_REDEMPTION_OUT_OF_RANGE',
  /** An order can be rated only once the customer has received it (delivered or collected). Details: `{ status }`, the order's status now. */
  RATING_ORDER_NOT_RECEIVED = 'RATING_ORDER_NOT_RECEIVED',
  /** This order is already rated: one rating per order. */
  RATING_ALREADY_EXISTS = 'RATING_ALREADY_EXISTS',
  /** The payout is already paid, or on hold while its store is suspended: it cannot be marked paid. Details: `{ status }`. */
  PAYOUT_NOT_PAYABLE = 'PAYOUT_NOT_PAYABLE',
  /** Only a delivery order that is ready, or whose delivery failed, can be rescheduled. Details: `{ status, fulfilment }`, the order's now. */
  ORDER_NOT_RESCHEDULABLE = 'ORDER_NOT_RESCHEDULABLE',
  /** The order is already on that delivery day: choose another day. */
  RESCHEDULE_SAME_DAY = 'RESCHEDULE_SAME_DAY',
  /** Another kitchen already has this name. Details: `{ field }` (`ar` or `en`). */
  KITCHEN_NAME_TAKEN = 'KITCHEN_NAME_TAKEN',
  /** Another dish already has this name. Details: `{ field }` (`ar` or `en`). */
  DISH_NAME_TAKEN = 'DISH_NAME_TAKEN',
  /** The phone already works, active, for another kitchen: deactivate it there first. */
  KITCHEN_ACCESS_ALREADY_HELD = 'KITCHEN_ACCESS_ALREADY_HELD',
  /** Cooked dishes need their own cart (not on an Adha cart): resend with `replaceCart: true` to empty it. Details: `{ cartOrderType, productOrderType }`. */
  COOKING_CART_ISOLATED = 'COOKING_CART_ISOLATED',
  /** Cooking (a cooked product or cook options) is only for Jazlah’s own products of a type that allows it. */
  COOKING_PLATFORM_ONLY = 'COOKING_PLATFORM_ONLY',
  /** The occasion request can't take this action in its status now, or not from this caller. Details: `{ status, action }`. Reload the request. */
  OCCASION_ACTION_NOT_ALLOWED = 'OCCASION_ACTION_NOT_ALLOWED',
  /** The occasion quote passed `quoteExpiresAt` (exactly at it counts as expired). Ask for a new quote (request-change). */
  OCCASION_QUOTE_EXPIRED = 'OCCASION_QUOTE_EXPIRED',
  /** An admin quotes only a request that awaits a quote or whose quote expired. Details: `{ status }`. Reload the request. */
  QUOTE_NOT_ALLOWED = 'QUOTE_NOT_ALLOWED',
  /** A product of the request is not offered for occasions (`occasions.productIds`). Details: `{ productId }`. Reload the products. */
  OCCASION_PRODUCT_NOT_OFFERED = 'OCCASION_PRODUCT_NOT_OFFERED',
  /** The cook dish is not a cook option of the line's product. Details: `{ lineIndex }`. Reload the product. */
  COOK_OPTION_INVALID = 'COOK_OPTION_INVALID',
  /** An occasion order is not fully paid yet (wallet + card + cash part below the total), so it cannot start preparing. Details: `{ orderId }`. Wait for the balance or collect it. */
  OCCASION_BALANCE_UNPAID = 'OCCASION_BALANCE_UNPAID',
  OCCASION_COOKING_MIXED = 'OCCASION_COOKING_MIXED',
  /** The season change drops a slot or day that still has bookings. Details: `{ date, start, booked }`. */
  ADHA_SLOT_HAS_BOOKINGS = 'ADHA_SLOT_HAS_BOOKINGS',
  /** A slot's new capacity is below what one vendor has already booked in it. Details: `{ date, start, capacity, maxVendorBooked }`. */
  ADHA_CAPACITY_BELOW_BOOKED = 'ADHA_CAPACITY_BELOW_BOOKED',
  /** An active Eid al-Adha season cannot be left without days: deactivate it first. */
  ADHA_SEASON_EMPTIED = 'ADHA_SEASON_EMPTIED',
  /** The season cannot be activated without days, or with a day without slots. */
  ADHA_SEASON_NO_DAYS = 'ADHA_SEASON_NO_DAYS',
  /** The season's last day is before today in Riyadh: it cannot be activated. */
  ADHA_SEASON_ENDED = 'ADHA_SEASON_ENDED',
  /** The cooking job's status does not allow this action (an assign past `meat_preparing`, a kitchen step out of order, a cancelled job). Details: `{ status, action }`. Reload the job. */
  COOKING_JOB_TRANSITION_NOT_ALLOWED = 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
  /** The kitchen has no capacity left on the job's day. Details: `{ date, remaining }`. Pick another kitchen. */
  KITCHEN_FULL = 'KITCHEN_FULL',
  /** The kitchen is paused: it takes no new cooking job. Pick another kitchen or resume it. */
  KITCHEN_PAUSED = 'KITCHEN_PAUSED',
  /** The kitchen does not serve the zone of the order's delivery address. Pick another kitchen. */
  KITCHEN_ZONE_NOT_SERVED = 'KITCHEN_ZONE_NOT_SERVED',
  /** The kitchen does not cook a dish of the job. Details: `{ dishIds }`, the dishes it does not cook. Pick another kitchen. */
  KITCHEN_DISH_NOT_COOKED = 'KITCHEN_DISH_NOT_COOKED',
  /** A cooking order becomes ready only from its kitchen (the kitchen's `ready`): a vendor or admin mark-ready is refused. */
  ORDER_READY_BY_KITCHEN = 'ORDER_READY_BY_KITCHEN',
  /** A customer's Adha cancel after `cancelUntil` (slot start minus the season's `cancelUntilHoursBefore`). Details: `{ cancelUntil }`. */
  ADHA_CANCEL_WINDOW_CLOSED = 'ADHA_CANCEL_WINDOW_CLOSED',
  /** An Adha product and other products never share a cart: resend with `replaceCart: true` to empty it. Details: `{ cartOrderType, productOrderType }`. */
  ADHA_CART_ISOLATED = 'ADHA_CART_ISOLATED',
  /** An Adha cart or order needs one slot of its day; a slot is refused for an ordinary cart. Details: `{ reason }`: `missing`, `notOnDate` or `notAdhaCart`. */
  ADHA_SLOT_REQUIRED = 'ADHA_SLOT_REQUIRED',
  /** A line's cut is not allowed on that season day. Details: `{ date, lineIds, allowedCutIds }`. */
  ADHA_CUT_NOT_ALLOWED = 'ADHA_CUT_NOT_ALLOWED',
  /** A line with a cook option, on a season day without cooking. Details: `{ date, lineIds }`. */
  ADHA_COOKING_NOT_ALLOWED = 'ADHA_COOKING_NOT_ALLOWED',
  /** A feed-banned user writes to the feed or chat (post, edit, renew, respond, open a conversation, send a message). Reads still work. */
  FEED_BANNED = 'FEED_BANNED',
  /** A customer reports their own listing or buy request. */
  REPORT_OWN_CONTENT = 'REPORT_OWN_CONTENT',
  /** A report action not in the report's `allowedActions`, or a second admin acting on a status that has moved. Details: `{ status, action }`. Reload the report. */
  REPORT_ACTION_NOT_ALLOWED = 'REPORT_ACTION_NOT_ALLOWED',
  /** Approving or rejecting a seller application that was already decided. Details: `{ status }`. */
  SELLER_APPLICATION_NOT_PENDING = 'SELLER_APPLICATION_NOT_PENDING',
  /** Removing a removed listing or buy request, or restoring one that isn't removed. Details: `{ status, action }`. */
  LISTING_ACTION_NOT_ALLOWED = 'LISTING_ACTION_NOT_ALLOWED',
  /** Banning a feed-banned user, or unbanning one who isn't banned. Details: `{ feedBanned }`, the state now. */
  FEED_BAN_UNCHANGED = 'FEED_BAN_UNCHANGED',
  /** Only an approved feed seller can post or manage listings, or respond to a buy request. Apply as a seller first. */
  FEED_SELLER_REQUIRED = 'FEED_SELLER_REQUIRED',
  /** The customer is already an approved feed seller. */
  FEED_ALREADY_SELLER = 'FEED_ALREADY_SELLER',
  /** The feed type is hidden: it takes no new listing, request or application, and no type change. Details: `{ typeId }`. Reload the types. */
  FEED_TYPE_HIDDEN = 'FEED_TYPE_HIDDEN',
  /** A feed type with this code exists. Pick another code. */
  FEED_TYPE_CODE_TAKEN = 'FEED_TYPE_CODE_TAKEN',
  /** The listing is not visible to the caller. Details: `{ reason }`: `expired`, `paused`, `removed`, `deleted` or null (unknown). */
  FEED_LISTING_NOT_FOUND = 'FEED_LISTING_NOT_FOUND',
  /** The listing cannot take this action in its status. Details: `{ status, action }`. Reload the listing. */
  FEED_LISTING_ACTION_NOT_ALLOWED = 'FEED_LISTING_ACTION_NOT_ALLOWED',
  /** A new conversation needs an active listing. */
  FEED_LISTING_NOT_AVAILABLE = 'FEED_LISTING_NOT_AVAILABLE',
  /** The seller has the most live and paused listings allowed. Details: `{ max }`. Pause less, or delete one. */
  FEED_LISTING_LIMIT = 'FEED_LISTING_LIMIT',
  /** The buy request is not visible to the caller. Details: `{ reason }`: `closed`, `expired`, `removed` or null (unknown). */
  FEED_BUY_REQUEST_NOT_FOUND = 'FEED_BUY_REQUEST_NOT_FOUND',
  /** The buy request cannot take this action in its status. Details: `{ status, action }`. Reload the request. */
  FEED_BUY_REQUEST_ACTION_NOT_ALLOWED = 'FEED_BUY_REQUEST_ACTION_NOT_ALLOWED',
  /** The buy request no longer takes responses. Details: `{ status }`: `closed` or `expired`. */
  FEED_BUY_REQUEST_CLOSED = 'FEED_BUY_REQUEST_CLOSED',
  /** The customer has the most open buy requests allowed. Details: `{ max }`. Close one first. */
  FEED_BUY_REQUEST_LIMIT = 'FEED_BUY_REQUEST_LIMIT',
  /** One of the two users blocked the other: no new conversation and no message between them. Details: `{ blockedBy }`: `me` or `them` (chat.md §7). */
  USER_BLOCKED = 'USER_BLOCKED',
  /** A conversation with yourself: your own listing or buy request, or blocking yourself (chat.md §4). */
  CONVERSATION_SELF = 'CONVERSATION_SELF',
  /** The conversation is read-only: its listing or request is no longer available, or the other account is disabled. Details: `{ reason }`: `context_unavailable` or `counterpart_deactivated` (chat.md §2.1). */
  CONVERSATION_READ_ONLY = 'CONVERSATION_READ_ONLY',
  /** The visit slot has fewer free seats than asked. Details: `{ date, start, remaining }` (visits.md §5.2). */
  SLOT_FULL = 'SLOT_FULL',
  /** The visit slot can't be booked. Details: `{ reason }`: `not_offered`, `closed`, `no_slot`, `too_soon` or `out_of_range` (visits.md §5.2). */
  VISIT_SLOT_NOT_AVAILABLE = 'VISIT_SLOT_NOT_AVAILABLE',
  /** Too many visitors for one booking. Details: `{ max }` (visits.md §5.2). */
  VISIT_VISITORS_LIMIT = 'VISIT_VISITORS_LIMIT',
  /** The customer already has an active booking at this vendor slot. Details: `{ bookingId }` (visits.md D9). */
  VISIT_ALREADY_BOOKED = 'VISIT_ALREADY_BOOKED',
  /** The booking's status doesn't allow this action. Details: `{ status, action }` (visits.md §2). */
  VISIT_ACTION_NOT_ALLOWED = 'VISIT_ACTION_NOT_ALLOWED',
  /** The vendor doesn't have visits enabled by the admin (visits.md §5.3). */
  VISITS_NOT_ENABLED = 'VISITS_NOT_ENABLED',
  /** The animal's status doesn't allow this action. Details: `{ status }` (animals.md §2.1). */
  ANIMAL_STATUS_CONFLICT = 'ANIMAL_STATUS_CONFLICT',
  /** The deposit is above the agreed price (animals.md §4.1). */
  ANIMAL_DEPOSIT_TOO_HIGH = 'ANIMAL_DEPOSIT_TOO_HIGH',
  /** The deposit wasn't paid by `depositDueAt`; the expiry job cancels the animal (animals.md §4.2). */
  ANIMAL_DEPOSIT_EXPIRED = 'ANIMAL_DEPOSIT_EXPIRED',
  /** The tag number is used by another of this vendor's animals that isn't cancelled (animals.md §4.1). */
  ANIMAL_TAG_TAKEN = 'ANIMAL_TAG_TAKEN',
  /** The animal can't be linked to that occasion request. Details: `{ reason }`: `vendor_not_platform`, `occasion_not_open` or `occasion_has_animal` (animals.md §4.4). */
  ANIMAL_NOT_LINKABLE = 'ANIMAL_NOT_LINKABLE',
  ANIMAL_OCCASION_COOKED = 'ANIMAL_OCCASION_COOKED',
  /** The admin's quote of a request with a linked animal has no line for that animal at its agreed price (animals.md §4.4). */
  OCCASION_QUOTE_ANIMAL_MISSING = 'OCCASION_QUOTE_ANIMAL_MISSING',
  /** The admin's quote is at or under what the linked animal already paid (deposit + credit), so nothing would be left to pay. Details: `{ prepaidHalalas }` (animals.md §4.4, #1068). */
  OCCASION_QUOTE_COVERED_BY_ANIMAL = 'OCCASION_QUOTE_COVERED_BY_ANIMAL',
}
