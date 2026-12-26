# Chat contract (#155 CHT-API-1)

The API contract for in-app chat (المحادثات) between a feed buyer and a feed seller. Mobile (#156 CHT-MOB-1), feed (#149, `feed.md`), moderation (#150, `moderation.md`) and the test plan build against this file. Rules: `docs/delivery/v11-part4-playbook.md`. After this file merges, a change needs the manager's OK and an edit to this file in the API PR.

Conventions, as in the rest of the API:
- Timestamps are UTC ISO strings. Clients show them in Riyadh time (`2:00 م`), and relative times ("منذ 5 دقائق") come from the one shared formatter.
- Errors are `{ code, message, details?, requestId }`. Validation is `400 VALIDATION_FAILED` with `details: [{ field, constraints }]`.
- Every action answers the full object, the same body as the next `GET` for that caller.
- Lists use the shared keyset page: `?cursor&limit` (`limit` 1–50, default 20) → `{ items, nextCursor }`. `nextCursor` is `null` on the last page.

## 0. Decisions in this contract

| # | Decision |
|---|---|
| D1 | Chat is 1:1 between a **buyer** and a **seller**, about one context: `feed_listing` (buyer = the caller, seller = the listing's seller) or `feed_buy_request` (buyer = the requester, seller = the responding approved seller). |
| D2 | One conversation per (contextType, contextId, buyer, seller). Opening it again, from either side or by a double submit, returns the same conversation, with **200** every time. |
| D3 | Sending is **REST only** (`POST …/messages`). The socket only pushes server → client. It adds no client → server events and no room joins. |
| D4 | Every message carries a client message id (`clientMessageId`, a UUID the client makes). A repeat with the same id returns the stored message (200), so outbox retries never duplicate. |
| D5 | Socket events go to the existing per-user room `user:{userId}` of **each participant**: the recipient, and the sender's other devices. The issue's `chat:{id}` room is not needed, because the server knows both participants and no join auth is required. |
| D6 | A conversation keeps its history for ever. It becomes **read-only** when its context is no longer available (listing expired or removed, buy request closed), when either side blocked the other, or when the other user was deactivated. Read-only is a state in the conversation (`canSend`, `readOnlyReason`), never an error screen. |
| D7 | Phone numbers and links are allowed (`CHAT_SETTINGS.allowPhoneNumbers = true`). Nothing is stripped. |
| D8 | Images are private (`chat.image` purpose, private bucket). Each read returns a signed URL with `expiresAt`. |
| D9 | A push goes for every message whose recipient has **no open socket** on any replica. There is no inbox row for chat (push only), and the pushes stack per conversation (one collapse/thread key). |
| D10 | `UserBlock` lives here (playbook §3). Moderation (#150) adds `Report`, `user.feedBanned` and the `FEED_BANNED` check (in `assertCanChat`, §9). |

## 1. Flags

- Every endpoint below is gated by the `chat` flag. When it's off: `404 FEATURE_DISABLED`, `details.feature: "chat"`.
- **Opening** a conversation (`POST /conversations`, and feed's `respond`) also needs the `feed` flag, because both contexts are feed objects. `chat` is checked first, then `feed`, and the answer names the flag that is off.
- Reading and sending in an existing conversation needs only `chat`.
- While `chat` is off, no `chat.*` socket event is sent and no chat push goes out.
- Clients hide everything while `chat` is off: the chat tab or entry, "Chat with seller" / "Respond", the unread badge and counts. Mobile reads `features.chat` (and `features.feed` for the open buttons) from `GET /v1/public/settings/client`.
- Audience: customer tokens only (`/v1/customer/*`, socket room `user:{userId}`). Vendors, kitchens and admins get nothing from this file. The admin transcript is moderation's (§9).

## 2. Statuses

Chat has no status machine of its own. Two derived states are shown:

### 2.1 Conversation send state (`readOnlyReason`)

| `readOnlyReason` | When | `canSend` | Client shows (AR / EN) |
|---|---|---|---|
| `null` | normal | `true` | the composer |
| `blocked_by_me` | I blocked the other user | `false` | «قمت بحظر هذا المستخدم، ولا يمكنك مراسلته.» + button «إلغاء الحظر» / "You blocked this user and can't message them." + "Unblock" (Figma) |
| `feed_banned` | I am banned from the feed (#150; #998) | `false` | «حسابك موقوف من سوق الأعلاف، وما تقدر ترسل رسائل.» / "Your feed account is suspended, so you can't send messages." |
| `blocked_me` | the other user blocked me | `false` | «لا يمكنك إرسال رسائل في هذه المحادثة» / "You can't send messages in this conversation" (the other side is not named as the blocker) |
| `context_unavailable` | listing expired or removed, buy request closed (`context.available = false`) | `false` | listing: «هذا الإعلان لم يعد متاحًا. المحادثة للقراءة فقط.» / "This listing is no longer available. The chat is read-only." (Figma); buy request: «هذا الطلب لم يعد متاحًا. المحادثة للقراءة فقط.» / "This request is no longer available. The chat is read-only." |
| `counterpart_deactivated` | the other user's account is disabled | `false` | «هذا الحساب غير متاح» / "This account is unavailable" |

When more than one applies, the first in this order wins: `blocked_by_me`, `feed_banned`, `blocked_me`, `counterpart_deactivated`, `context_unavailable`.
`blocked_by_me` stays first so a banned user who blocked someone still sees «إلغاء الحظر».
A banned sender (#150) also gets `FEED_BANNED` on send. Since #998 the conversation says so: `readOnlyReason: feed_banned`, `canSend: false` (only to the banned side; the other side sees its own reason, or none).

### 2.2 Message read state (`readAt`)

| `readAt` | My message shows | The other user's message |
|---|---|---|
| `null` | one tick ✓ «تم الإرسال» / "Sent" | counts in `unreadCount` |
| a time | two ticks ✓✓ «تمت القراءة» / "Read" | read |

A message is read when the recipient calls `POST …/read` with an `upToMessageId` at or after it.

## 3. Objects

### 3.1 Conversation (`ConversationResponseDto`)

The same object is returned by the list, the detail, open, read, and block/unblock (when asked for a conversation). It is computed for the caller.

```json
{
  "id": "6f1c0e2a-3b0d-4c1e-9a43-0c7b2f5d9e11",
  "context": {
    "type": "feed_listing",
    "id": "2a7d4b8e-1f3c-4a9b-8e2d-5c6f7a8b9c0d",
    "title": "برسيم حجازي درجة أولى",
    "typeName": { "ar": "برسيم", "en": "Alfalfa" },
    "quantity": 40,
    "imageUrl": "https://files.jazla-sa.com/feed/listings/2a7d4b8e/1.webp",
    "status": "active",
    "available": true,
    "priceHalalasPerUnit": 3500,
    "unit": "bale",
    "unitWeightKg": 20
  },
  "myRole": "buyer",
  "counterpart": { "userId": "9b2e7c4a-6d1f-4e3b-a5c8-7f0d1e2a3b4c", "name": "محمد العتيبي" },
  "lastMessage": {
    "id": "c3d4e5f6-0718-4a29-b3c4-d5e6f7a8b9c0",
    "type": "text",
    "body": "السلام عليكم، هل البرسيم متوفر؟",
    "sentByMe": true,
    "createdAt": "2026-12-27T09:14:05.120Z"
  },
  "unreadCount": 0,
  "counterpartReadUpToMessageId": "c3d4e5f6-0718-4a29-b3c4-d5e6f7a8b9c0",
  "blockedByMe": false,
  "blockedMe": false,
  "canSend": true,
  "readOnlyReason": null,
  "lastMessageAt": "2026-12-27T09:14:05.120Z",
  "createdAt": "2026-12-27T09:13:40.002Z"
}
```

| Field | Meaning |
|---|---|
| `context` | The context card, read fresh from feed on every read (`ConversationContextResolver.previews`, §4). `type`: `feed_listing` \| `feed_buy_request`. `title`: the listing title as the seller wrote it (not translated); `null` for a buy request, whose card the client builds from `quantity`, `unit` and `typeName` with its own plurals: «مطلوب 5 طن برسيم» / "Wanted: 5 tons of alfalfa". `typeName`: `{ ar, en }` of the feed type. `quantity`: in `unit`. `imageUrl`: the first listing photo, or `null` (buy requests have none, and a moderation-removed listing drops its photo, since it may be why it was removed). `status`: feed's raw status, passed through (listing and buy-request statuses are in `feed.md`). `available`: `true` only for an active listing or an open request. `priceHalalasPerUnit`: integer halalas, or `null` (a buy request without a price). `unit`: `bale` \| `ton` \| `kg` \| `bag` (`feed.md`), or `null`. `unitWeightKg`: one bale or bag in kg, or `null`; the header shows «38.00 ر.س / بالة 20 كجم» / "SAR 38.00 / bale 20 kg". `title: null` alone never means "gone": `status: "removed"` and `available: false` do. When feed can't find the context at all (deleted), the card is `{ type, id, title: null, typeName: null, quantity: null, imageUrl: null, status: "removed", available: false, priceHalalasPerUnit: null, unit: null, unitWeightKg: null }`. |
| `myRole` | `buyer` \| `seller`: the caller's side in this conversation. |
| `counterpart.name` | The other user's `CustomerProfile.fullName`, or `null`. With `null` the client shows «مستخدم جزلة» / "Jazlah user". No avatar exists, so the client shows initials or a placeholder. |
| `lastMessage` | `null` before the first message. An image's `body` is its caption or `null`, and the list shows «📷 صورة» / "📷 Photo" when it has no caption. |
| `unreadCount` | The other user's messages with `readAt = null`. |
| `counterpartReadUpToMessageId` | My newest message the other user has read, or `null`. After a resync the client marks ✓✓ on every message of mine at or before it (by `(createdAt, id)`). |
| `blockedByMe` / `blockedMe` | Block direction (§7). |
| `canSend`, `readOnlyReason` | §2.1. |
| `lastMessageAt` | The last message time, or `createdAt` before any message. The list sorts on it. |

### 3.2 Message (`ChatMessageResponseDto`)

```json
{
  "id": "c3d4e5f6-0718-4a29-b3c4-d5e6f7a8b9c0",
  "conversationId": "6f1c0e2a-3b0d-4c1e-9a43-0c7b2f5d9e11",
  "clientMessageId": "1d0f6a3e-8b7c-4e21-9f3a-2b4c6d8e0f12",
  "senderId": "4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b8",
  "sentByMe": true,
  "type": "image",
  "body": "هذي صورة الحزمة",
  "image": {
    "url": "https://storage.jazla-sa.com/jazla-private/chat/image/1d0f6a3e.webp?X-Amz-Expires=300&X-Amz-Signature=…",
    "expiresAt": "2026-12-27T09:19:05.120Z",
    "contentType": "image/webp"
  },
  "readAt": null,
  "createdAt": "2026-12-27T09:14:05.120Z"
}
```

| Field | Meaning |
|---|---|
| `clientMessageId` | The UUID the sender gave. It is shown to both sides, and only the sender's client uses it to swap its optimistic bubble for the real one. |
| `type` | `text` \| `image`. |
| `body` | `text`: 1–2,000 characters after trimming, never `null`. `image`: an optional caption of 0–2,000 characters, `null` when empty. |
| `image` | `null` for text. For an image it is a signed GET URL plus `expiresAt` (§8). |
| `readAt` | §2.2. It is set on the recipient's read. For my message it is when the other user read it; for theirs, when I did. |

Order: messages are ordered by `(createdAt, id)`; the server sets `createdAt`. Clients sort on it, never on local time.
The server writes a message inside a transaction that first takes the conversation row with `SELECT … FOR UPDATE` (the same statement bumps `last_message_at`), and only then sets `createdAt`. So commit order is sort order within a conversation, and `?after=` (§5.5) can never skip a message that commits later with an earlier time.

## 4. Feed hand-off (agreed with JAZ-API-2)

Chat does not import feed and feed does not import chat internals. The context port lives in `services/api/src/common/conversation-context/conversation-context.port.ts`. #149 adds it, and #155 adds the same file byte for byte, so whichever PR merges second has no conflict.

```ts
/** What a conversation is about (chat.md §4). Feed provides the resolver; chat consumes it. */
export type ConversationContextType = 'feed_listing' | 'feed_buy_request';

/** The context card a conversation shows; read fresh on every read. */
export interface ConversationContextPreview {
  /** The listing title as the seller wrote it; null for a buy request (the client builds its line) and for a context that no longer exists. */
  title: string | null;
  /** The feed type's name in both languages (feed.md); null when the context no longer exists. */
  typeName: { ar: string; en: string } | null;
  /** The listing's or request's quantity in `unit`; null when the context no longer exists. */
  quantity: number | null;
  imageUrl: string | null;
  /** Feed's raw status of the listing or buy request (feed.md). */
  status: string;
  /** True only for an active listing or an open buy request. */
  available: boolean;
  priceHalalasPerUnit: number | null;
  /** Feed's unit code: `bale` | `ton` | `kg` | `bag` (feed.md), or null. */
  unit: string | null;
  /** The weight of one bale or bag in kg, when the seller gave it (feed.md); null otherwise. */
  unitWeightKg: number | null;
}

export interface ConversationContextRef {
  contextType: ConversationContextType;
  contextId: string;
}

export interface ConversationContextResolver {
  /**
   * Checks that `callerId` may open a NEW conversation on this context and names the other
   * participant. Throws feed's errors (FEED_LISTING_NOT_AVAILABLE, FEED_BUY_REQUEST_CLOSED,
   * FEED_SELLER_REQUIRED, FEED_LISTING_NOT_FOUND, FEED_BUY_REQUEST_NOT_FOUND).
   */
  open(
    ref: ConversationContextRef,
    callerId: string,
  ): Promise<{ counterpartUserId: string; preview: ConversationContextPreview }>;
  /** Cards for many contexts, without rule checks; a missing context is absent from the map. Key: `${contextType}:${contextId}`. */
  previews(refs: readonly ConversationContextRef[]): Promise<Map<string, ConversationContextPreview>>;
}

export const CONVERSATION_CONTEXT_RESOLVER = Symbol('CONVERSATION_CONTEXT_RESOLVER');
```

The block reader is the other way round: chat provides it and feed consumes it. It lives in the sibling file `services/api/src/common/conversation-context/user-block-reader.port.ts`, which #149 and #155 add byte for byte, like the port above.

```ts
/** Whether two users blocked each other (chat.md §7). Chat provides it on UserBlock; feed consumes it. */
export interface UserBlockReader {
  /** The block direction as seen by `viewerId`; both false when neither blocked the other. */
  between(viewerId: string, otherId: string): Promise<{ blockedByMe: boolean; blockedMe: boolean }>;
}

export const USER_BLOCK_READER = Symbol('USER_BLOCK_READER');
```

- Feed injects it with `@Optional()`. With no provider, both flags are `false`.
- On the signed-in listing and buy-request detail, feed shows `blockedByMe` / `blockedMe` from it. Its `canChat` / `canRespond` are `false` when either is `true`. Chat still answers `USER_BLOCKED` on open and send.

The count reader is chat's too, for «N محادثات» on «إعلاناتي». File `services/api/src/common/conversation-context/conversation-count-reader.port.ts`, byte for byte in #149 and #155:

```ts
import type { ConversationContextRef } from './conversation-context.port';

/** Conversation counts per context (chat.md §4). Chat provides it; feed reads it for «إعلاناتي». */
export interface ConversationCountReader {
  /** Conversations per context; a context with none is absent from the map. Key: `${contextType}:${contextId}`. */
  countByContexts(refs: readonly ConversationContextRef[]): Promise<Map<string, number>>;
}

export const CONVERSATION_COUNT_READER = Symbol('CONVERSATION_COUNT_READER');
```

- Feed injects it with `@Optional()`; no provider means 0.
- It counts the conversations on the context that have at least one message (the ones the seller sees in their list, §5.2), blocked ones included.

- Chat injects the resolver with `@Optional()`. With no provider (feed module absent), open answers `404 NOT_FOUND`.
- "Chat with seller" on a listing calls `POST /v1/customer/conversations` directly.
- "Respond" on a buy request is feed's `POST /v1/customer/feed/buy-requests/:id/respond`. Feed checks its own rules, then calls chat's `ConversationOpener.open({ contextType: 'feed_buy_request', contextId, initiatorId })` (port `src/common/conversation-context/conversation-opener.port.ts`, token `CONVERSATION_OPENER`, provided by the global `ChatModule`, so feed never imports chat; feed injects it with `@Optional()` and answers `404 NOT_FOUND` without it). It answers 200 with this file's conversation (§3.1).
  - Calling `POST /conversations` directly with `feed_buy_request` applies the same rules, through `resolver.open`. Once the conversation is created, `resolver.opened` records the response as respond does (count and push once per seller, #975).
- `CONVERSATION_SELF` (409) is chat's: it is thrown when `counterpartUserId === callerId`. Feed's respond checks it first, with the same code.

## 5. Endpoints (customer, `chat` flag)

### 5.1 `POST /v1/customer/conversations` → 200 conversation (§3.1)

```json
{ "contextType": "feed_listing", "contextId": "2a7d4b8e-1f3c-4a9b-8e2d-5c6f7a8b9c0d" }
```

| Field | Rule |
|---|---|
| `contextType` | `feed_listing` \| `feed_buy_request` |
| `contextId` | UUID |

Idempotent (D2). An existing conversation is returned **without** the open rules, so the buyer can always come back to it from the listing, even after it expired (read-only, §2.1).

| Code | HTTP | When |
|---|---|---|
| `FEATURE_DISABLED` | 404 | `chat` off, then `feed` off (`details.feature`) |
| `FEED_LISTING_NOT_FOUND` / `FEED_BUY_REQUEST_NOT_FOUND` | 404 | no such listing or buy request (feed's codes, thrown by `resolver.open`, `details.reason` as in `feed.md`). `NOT_FOUND` is only for a conversation the caller isn't in, and for open when the feed module is absent |
| `FEED_LISTING_NOT_AVAILABLE` | 409 | new conversation on a listing that isn't active (feed's code) |
| `FEED_BUY_REQUEST_CLOSED` | 409 | new conversation on a request that isn't open (feed's code) |
| `FEED_SELLER_REQUIRED` | 403 | `feed_buy_request` and the caller isn't an approved, non-banned seller (feed's code) |
| `CONVERSATION_SELF` | 409 | the caller's own listing or request |
| `USER_BLOCKED` | 403 | new conversation where either side blocked the other; `details.blockedBy: "me" \| "them"` |
| `FEED_BANNED` | 403 | the caller is banned (#150) |

### 5.2 `GET /v1/customer/conversations?cursor&limit` → page of conversations

`{ "items": [ <conversation §3.1> ], "nextCursor": null }`

The caller's conversations **that have at least one message**, newest `lastMessageAt` first. An opened conversation with no messages shows in neither side's list; the opener reaches it again from the listing or the request.

**`?contextType=feed_listing|feed_buy_request&contextId=<uuid>`** (#998), both or neither: only the caller's conversations on that listing or buy request, **empty ones included**, newest `createdAt` first, the same page shape. A requester uses it to find the conversations sellers opened on a request before any message. One without the other is `400 VALIDATION_FAILED` on the missing field.

### 5.3 `GET /v1/customer/conversations/:id` → conversation

A caller who isn't a participant gets `404 NOT_FOUND`. That also covers another user's conversation.

### 5.4 `GET /v1/customer/chat/unread` → `{ "conversations": 2, "messages": 5 }`

For the tab badge. `conversations` counts the conversations with `unreadCount > 0`, and `messages` is the sum of those counts. Only conversations in §5.2 count.

### 5.5 `GET /v1/customer/conversations/:id/messages` → page of messages

Two modes:
- **Back-scroll** `?cursor&limit`: newest first, the shared keyset page. The first page is the latest messages.
- **Resync** `?after=<messageId>&limit`: the messages strictly after that one, **oldest first**, up to `limit`, with `nextCursor: null`. When `items.length === limit`, the client calls again with `after` = the last id. An `after` id not in this conversation → `400 VALIDATION_FAILED` (field `after`).

`cursor` and `after` together → `400 VALIDATION_FAILED`.

### 5.6 `GET /v1/customer/conversations/:id/messages/:messageId` → message

One message with a fresh signed image URL (§8).

### 5.7 `POST /v1/customer/conversations/:id/messages` → 200 message (§3.2)

```json
{ "clientMessageId": "1d0f6a3e-8b7c-4e21-9f3a-2b4c6d8e0f12", "type": "text", "body": "السلام عليكم، هل البرسيم متوفر؟" }
```
```json
{ "clientMessageId": "7a8b9c0d-1e2f-4a3b-8c4d-5e6f7a8b9c0d", "type": "image", "mediaId": "0e1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b", "body": "هذي صورة الحزمة" }
```

| Field | Rule |
|---|---|
| `clientMessageId` | UUID, required |
| `type` | `text` \| `image` |
| `body` | text: 1–2,000 characters after trimming, required. image: optional, 0–2,000 characters |
| `mediaId` | image only, required: a `chat.image` file of the caller, `ready`, not used by another message (`VALIDATION_FAILED` on `mediaId` otherwise) |

- Idempotent on (conversation, sender, `clientMessageId`). Order of checks: flag → participant (404) → **look up (sender, `clientMessageId`) in this conversation; if stored, return it with 200** → then `assertCanChat`, `USER_BLOCKED`, `CONVERSATION_READ_ONLY`, rate limit, validation, write. So an outbox retry of a message that was stored before a block, an expiry or a burst still answers 200. A repeat sends no second event or push. The same id with a different body is still the stored message, because the first write wins.
- After the write, `chat.message` goes to both users' rooms (§6). The recipient gets a push when they have no socket (§10).

| Code | HTTP | When |
|---|---|---|
| `FEATURE_DISABLED` | 404 | `chat` off |
| `NOT_FOUND` | 404 | not a participant |
| `USER_BLOCKED` | 403 | either side blocked the other; `details.blockedBy: "me" \| "them"` |
| `CONVERSATION_READ_ONLY` | 409 | `details.reason: "context_unavailable" \| "counterpart_deactivated"` |
| `RATE_LIMITED` | 429 | more than 30 messages in 60 s by this sender, across all conversations; `Retry-After` header in seconds. A repeat of a stored `clientMessageId` is not counted |
| `FEED_BANNED` | 403 | the sender is banned (#150) |

### 5.8 `POST /v1/customer/conversations/:id/read` → 200 conversation

```json
{ "upToMessageId": "c3d4e5f6-0718-4a29-b3c4-d5e6f7a8b9c0" }
```

This marks read every message from the other user up to and including that one. It is idempotent, and allowed in a read-only or blocked conversation. When something changed, `chat.read` goes to both rooms. `upToMessageId` not in this conversation → `400 VALIDATION_FAILED`.

## 6. Socket contract

- **Connection:** the existing gateway, namespace `/rt`, websocket transport. Auth is the customer access token, in the `Authorization: Bearer` header (mobile) or `auth.token`. The token is checked at the handshake, and the socket is closed when the token expires; the client reconnects with a fresh token.
- **Rooms:** the server puts each customer socket in `user:{userId}` (existing). Clients never join or name a room.
- **Events** (server → client). They are sent only while `chat` is on, and each payload is computed for the receiving user (`sentByMe`).

| Event | Payload | Sent to | When |
|---|---|---|---|
| `chat.message` | `{ "conversationId": "…", "message": <message §3.2> }` | both participants | a new message (not on an idempotent repeat) |
| `chat.read` | `{ "conversationId": "…", "readerId": "…", "upToMessageId": "…", "readAt": "2026-12-27T09:15:00.000Z" }` | both participants | `POST …/read` changed something |
| `chat.conversation` | `{ "conversationId": "…" }` | both participants | block or unblock between the pair (once per conversation of the pair) — the client re-reads `GET /conversations/:id` |

- **Across replicas:** events go through the existing Redis pub/sub (`Realtime.emitTo`). A message reaches the other participant on any replica in under 1 s (CI e2e on two API instances).
- **Duplicates and order:** the client keys messages by `id`. An event for an id it already holds is ignored. Its own optimistic bubble is matched by `clientMessageId`. It sorts by `(createdAt, id)`.
- **Reconnect / resync rule:** after every (re)connect, the client:
  1. re-reads `GET /v1/customer/chat/unread` and the first page of `GET /v1/customer/conversations`;
  2. for each open chat screen, calls `GET …/messages?after=<newest message id it holds>` until a page is short (§5.5), then `GET /conversations/:id` for the read state and `canSend`;
  3. re-sends its outbox (unsent `POST …/messages`) with the same `clientMessageId`s.
  Events missed while disconnected are not replayed; the resync covers them, with no gaps and no duplicates.
- **Errors** are never sent on the socket. Every error is a REST answer.

## 7. Blocks (customer, `chat` flag)

`UserBlock` = (blocker, blocked). It blocks the pair in both directions, for every context.

### 7.1 `POST /v1/customer/users/:id/block` → 200 block

```json
{ "userId": "9b2e7c4a-6d1f-4e3b-a5c8-7f0d1e2a3b4c", "name": "محمد العتيبي", "blocked": true, "blockedAt": "2026-12-27T10:00:00.000Z" }
```

Idempotent: a second block returns the first `blockedAt`. Blocking yourself → `409 CONVERSATION_SELF`. An unknown user and a user who isn't a customer (staff) → the same `404 NOT_FOUND` (#993): only customers can be blocked.

### 7.2 `POST /v1/customer/users/:id/unblock` → 200 block

`{ "userId": "…", "name": "محمد العتيبي", "blocked": false, "blockedAt": null }`. This is idempotent too. It removes only **my** block: if the other user also blocked me, the pair stays blocked (`blockedMe: true`).

### 7.3 `GET /v1/customer/blocks?cursor&limit` → page of blocks

`{ "items": [ <block with blocked: true> ], "nextCursor": null }`, newest first. These are the users **I** blocked, for a "Blocked users" screen.

What each side sees once A blocks B:
- **A**: `blockedByMe: true`, `readOnlyReason: blocked_by_me`, an unblock button, the old messages readable.
- **B**: `blockedMe: true`, `readOnlyReason: blocked_me`, the generic «لا يمكنك إرسال رسائل…» text, the old messages readable.
- **Both**: send and open answer `USER_BLOCKED`, no chat push goes either way, and existing conversations stay in both lists.

## 8. Media: `chat.image`

| Purpose | Audience | Visibility | Types | Max size |
|---|---|---|---|---|
| `chat.image` | customer | **private** bucket | `image/jpeg`, `image/png`, `image/webp` | 10 MB |

- Upload goes through the existing flow: `POST /v1/customer/media/uploads { purpose: "chat.image", contentType, fileName? }` → ticket → multipart POST to storage → `POST /v1/customer/media/:id/confirm`. Then send the message with `mediaId`. Upload rate limits are the media module's.
- Gated by the `chat` flag. With chat off, `chat.image` uploads answer `FEATURE_DISABLED`.
- **Who can read:** only the two participants (and moderation's transcript, §9). No public URL exists.
- **Signed URL:** each message read signs a GET URL valid for `STORAGE_DOWNLOAD_URL_EXPIRY_SECONDS` (default **300 s**). `image.expiresAt` says when it ends.
- **Refreshing an expired URL:**
  - Before showing an image past `expiresAt`, or after the image load fails with 403, the client calls `GET …/messages/:messageId` (§5.6) and uses the new `image`.
  - Clients cache the decoded image by message id, not by URL.

## 9. For moderation (#150, JAZ-API-3)

- `assertCanChat(userId)` in `chat/application/` is called by open and send only, at the step §5.7 gives it (after a stored repeat is returned), never by reads, `GET`s or mark-read. #150 extends it with the `feedBanned` check → `403 FEED_BANNED`.
- Two use cases are exported from `@modules/chat`; moderation wraps them behind its own port, so chat never imports moderation:
  - `FindModeratedConversationUseCase.execute(conversationId)` → `{ id, participants: [{ id, name }, { id, name }] (buyer first), context: { type, id } } | null`, with no visibility check.
  - `ReadConversationTranscriptUseCase.execute({ conversationId, until, page })` → a page of `{ id, senderId, type, body, image: { url, expiresAt, contentType } | null, readAt, createdAt }`, **oldest first**. `until` (a Date) keeps only messages with `createdAt <= until`: moderation passes the report time, so the admin never reads later messages. `page` is the shared `PageRequest`; the next page is strictly after its cursor.
  - Moderation checks the conversation was reported and writes the audit row before calling them. Chat adds no HTTP route for it.
- Report targets are moderation's (`moderation.md`). The conversation id is the target id.

## 10. Notifications

- **New message push**, kind `chat_message`. It is a push only, with no inbox row, sent when the recipient has **no open socket** on any replica (presence is counted in Redis per user, from the gateway's connect and disconnect).
  - The app closes its socket when it goes to the background, so a user with the app in the background has no socket and gets the push (CHT-2).
  - It is not sent when the pair is blocked, when `chat` is off, or on an idempotent repeat.
  - Title: the sender's name, or «مستخدم جزلة» / "Jazlah user".
  - Body:
    - text: the first 100 characters of the body;
    - image without a caption: «📷 صورة» / "📷 Photo";
    - image with a caption: «📷 {caption}» / "📷 {caption}".
  - Language: the recipient's app language (as for other pushes).
  - Data: `{ "route": "chat", "id": "<conversationId>" }`. Mobile opens the chat screen of that conversation.
  - Collapse: Android `tag` and iOS `thread-id` = `chat:<conversationId>`, so one conversation's pushes stack.
- There are no jobs, no SMS and no emails.

## 11. Settings

| Key | Default | Range | Where |
|---|---|---|---|
| `chat.allowPhoneNumbers` | `true` | boolean | code constant `CHAT_SETTINGS`, not an admin setting in Part 4; `true` means nothing is checked or stripped |
| `chat.messagesPerMinute` | `30` | — | code constant (§5.7) |
| `chat.maxBodyLength` | `2000` | — | code constant (§3.2) |

There is no admin settings endpoint for chat in Part 4.

## 12. Migration `20261226000200_chat`

Additive. These are new tables only; no existing table changes.

| Table | Columns | Keys and checks |
|---|---|---|
| `conversations` | `id` uuid, `context_type` text, `context_id` uuid, `buyer_id` uuid → users, `seller_id` uuid → users, `last_message_at` timestamptz null, `created_at`, `updated_at` | unique (`context_type`, `context_id`, `buyer_id`, `seller_id`); check `context_type in ('feed_listing','feed_buy_request')`; check `buyer_id <> seller_id`; index (`buyer_id`, `last_message_at` desc), (`seller_id`, `last_message_at` desc) |
| `chat_messages` | `id` uuid, `conversation_id` uuid → conversations, `sender_id` uuid → users, `client_message_id` uuid, `type` text, `body` text null, `media_id` uuid null → media_files, `read_at` timestamptz null, `created_at` | unique (`conversation_id`, `sender_id`, `client_message_id`); unique (`media_id`); check `type in ('text','image')`; check text ⇒ `body` not null and `media_id` null, image ⇒ `media_id` not null; index (`conversation_id`, `created_at` desc, `id` desc); partial index unread (`conversation_id`, `sender_id`) where `read_at is null` |
| `user_blocks` | `id` uuid, `blocker_id` uuid → users, `blocked_id` uuid → users, `created_at` | unique (`blocker_id`, `blocked_id`); check `blocker_id <> blocked_id`; index (`blocked_id`) |

Prisma models: `Conversation`, `ChatMessage`, `UserBlock`. The text columns are checked by constraints, so they add no Postgres enum.
Media gets the `chat.image` purpose (a code constant, not a column change).

## 13. Error codes (new)

| Code | HTTP | Owner |
|---|---|---|
| `USER_BLOCKED` | 403 | chat (`details.blockedBy`) |
| `CONVERSATION_SELF` | 409 | chat |
| `CONVERSATION_READ_ONLY` | 409 | chat (`details.reason`) |
| `FEED_BANNED` | 403 | moderation (#150) |
| `FEED_LISTING_NOT_AVAILABLE`, `FEED_BUY_REQUEST_CLOSED`, `FEED_SELLER_REQUIRED`, `FEED_LISTING_NOT_FOUND`, `FEED_BUY_REQUEST_NOT_FOUND` | 409, 409, 403, 404, 404 | feed (#149); chat passes them through from `resolver.open` |

`RATE_LIMITED` (429), `NOT_FOUND`, `FEATURE_DISABLED` and `VALIDATION_FAILED` already exist.

## 14. 1.0 impact

- The endpoints and tables are new, as is the `chat_message` notification kind and the `chat` push route, all behind the off flag. An unchanged 1.0 app never calls them.
- The socket gateway adds `chat.*` events only to customer rooms and only while `chat` is on. The 1.0 app listens to order events only and ignores unknown events.
- `GET /v1/public/settings/client`: `features.chat` and `features.feed` (from #930) are the only new keys.
- No enum value is added to any field 1.0 parses. The new push route `chat` is never sent while the flag is off, and the 1.0 app ignores routes it doesn't know.

## 15. Acceptance tests (CI)

| # | Test |
|---|---|
| CHT-1 | Two API instances: A sends over REST on instance 1, B's socket on instance 2 gets `chat.message` in < 1 s with the full message. |
| CHT-2 | Offline: B has no socket → one `chat_message` push with route `chat` + conversation id; B connected → no push. |
| CHT-3 | A blocks B → send and open both ways answer `USER_BLOCKED` with the right `blockedBy`; no push; `blockedByMe` / `blockedMe` on each side; unblock restores sending. |
| CHT-4 | 31st message within 60 s → `429 RATE_LIMITED` with `Retry-After`; a repeated `clientMessageId` isn't counted. |
| CHT-5 | Double open (parallel) → one conversation, both 200 with the same body; repeat send with the same `clientMessageId` → one message, one event; a retry of a stored `clientMessageId` after a block, an expiry or past the rate limit still answers 200 with the stored message. |
| CHT-6 | `chat` off → every endpoint `FEATURE_DISABLED`, no socket event, no push; `feed` off → open answers `FEATURE_DISABLED` with `details.feature: "feed"`, existing conversations still work. |
| CHT-7 | A non-participant gets 404 on the detail, messages, send and read. |
| CHT-8 | Resync: after messages sent while B was disconnected, `?after=` returns exactly those, oldest first, no gaps or duplicates; after a reconnect `counterpartReadUpToMessageId` restores the read ticks. |
| CHT-8b | Parallel sends: both participants send 20 messages each at once; paging with `?after=` from the first id returns all 40 once, in `(createdAt, id)` order. |
| CHT-9 | Read: `POST …/read` → GET shows `unreadCount: 0`, the sender sees `readAt`, both get `chat.read`; the unread badge drops. |
| CHT-10 | Expired listing → the conversation stays readable, `canSend: false`, `readOnlyReason: context_unavailable`; send answers `CONVERSATION_READ_ONLY`. |
| CHT-11 | An image message: someone else's media, an unconfirmed one, or a reused one → `VALIDATION_FAILED` on `mediaId`; a valid one returns a signed URL with `expiresAt`, and `GET …/messages/:id` re-signs it. |
| CHT-12 | Every action answer equals the next GET for that caller (open, send, read, block, unblock). |
