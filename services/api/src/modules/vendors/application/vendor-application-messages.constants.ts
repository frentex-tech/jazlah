/**
 * The vendor application messages (vendor-emails.md §7): submit, approve and reject
 * write an outbox entry on `topic`, keyed `vendor-application:<id>:<kind>`; the relay
 * (`job`, every 30 s) turns each into one `mail` job (when the application has a contact
 * email) and one `sms` job (approved only), with ids
 * `buildJobId(jobIdOperation, <outbox row id>, <channel>)`.
 */
export const VENDOR_APPLICATION_MESSAGES = {
  topic: 'vendors.application-messages',
  jobIdOperation: 'vendor-application-message',
  job: {
    schedulerId: 'vendor-application-messages-relay',
    jobName: 'relay',
    everyMs: 30_000,
  },
} as const;
