# Registry: Notifications

- **NotificationsModule** — `src/modules/notifications/index.ts` — customer inbox/device CRUD and four-layer durable dispatch; exports DevicesService/InboxService for transactional account erasure, materialize/send use cases and the delivery repository contract; marketing campaigns (admin routes behind `campaigns`, push only, batched by `RunDueCampaignsUseCase` on the `campaigns` queue), whose `CAMPAIGNS`, `CAMPAIGN_AUDIENCE` and `CAMPAIGN_FEATURE` tokens are exported for the e2e.
