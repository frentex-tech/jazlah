# Registry: Mail integration

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **Mail** — `src/integrations/mail/` — `MailService.send`: one email (text, optional HTML, optional idempotency key) to one address; logs the provider and message id, never the recipient, subject or body. Providers: `resend` (`src/integrations/mail/providers/resend.provider.ts`, when `RESEND_API_KEY` is set, sender `EMAIL_FROM`), `log` (`src/integrations/mail/providers/log.provider.ts`, sends nothing, when no key); the sms fallback shape, one provider today. Config `src/config/mail.config.ts`, `src/config/mail-config.type.ts`. Fake: `src/integrations/mail/providers/fake.provider.ts` via `testing.ts` (R22). [whole folder: reached through index.ts and testing.ts]
