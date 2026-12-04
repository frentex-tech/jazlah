# Transactional notifications — PR1

Transactional notifications serve customers. Campaigns and preferences are tracked separately. `PUSH_PROVIDER=` defaults to the safe `log` sink; it logs only the internal notification id and destination count, never text or registration tokens. It does not deliver to devices. Production requires FCM. See the [FCM runbook](fcm-push.md).

SMS uses the existing SMS_PROVIDERS and SMS_PROVIDER_TIMEOUT_MS settings, without changing OTP. Twilio PR #405 was open at this baseline; do not copy credentials or its implementation into this branch.

## Worker deployment

No infrastructure configuration is changed here. Staging currently sets QUEUE_WORKERS_ENABLED=false. For queued notification delivery and 180-day inbox retention, provision Redis suitable for BullMQ command volume and run a worker with QUEUE_WORKERS_ENABLED=true, matching DATABASE_URL, REDIS_URL and REDIS_KEY_PREFIX to the API. Keep API-only processes at false. The scheduler scans every 30 seconds; workers-off API processes initialize normally but do not send. Apply Prisma migrations before starting the new version. Real device delivery additionally requires PR2 and Firebase/APNs setup. Real SMS needs an enabled production provider and sender registration/delivery verification.

## Recovery and inspection

Workers restore missing Redis schedules on reconnect and check every five minutes while running. The 30-second relay scan and the hourly retention job use separate queues. Retention deletes inbox entries older than 180 days, up to five batches of 1,000 per run.

Outbox facts are written with order history/refund completion in the same database transaction. A committed fact is materialized once per event/user. Every push device and the SMS have separate NotificationDelivery records. Pending rows are retried from persisted nextAttemptAt with jitter, five attempts maximum. A crashed claim is recovered after its lease (at least 60 seconds, longer than the configured SMS failover timeout budget). Accepted channels are never retried because a different destination failed.

Inspect terminal NotificationDelivery status=failed and failureReason with an authorized database tool; use ids only when sharing diagnostics. Log push message ids start with log- and mean no real device delivery. Providers may accept before a worker crashes; recovery can send again. This accepted at-least-once window cannot be fixed with a queue job id.

Devices transfer to the current authenticated user on token upsert. Unregister by returned opaque id on logout; register again on login/token refresh. Pending sends recheck device ownership. Account deletion erases inbox/devices and cascades delivery rows in its transaction, but cannot recall an already in-flight external request. Historical outbox ids are retained for deduplication pending a retention decision.

## Contract and verification

Customer: POST devices; DELETE devices/:deviceId; GET notifications; GET notifications/unread-count; POST notifications/:id/read; POST notifications/read-all, all under /v1/customer. Inbox stores ar/en plus data {route: order, id: orderId}. Use the generated clients and the preferredLanguage from the profile.

Unit tests run locally. Endpoint, transaction rollback, history identity, token pruning and localized fake-push tests run in API CI only. No real provider is called by tests. The lead reviews the new Saudi Arabic strings in src/modules/notifications/templates/ar.ts before release.
