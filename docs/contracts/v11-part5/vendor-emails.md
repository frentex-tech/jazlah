# Vendor application messages contract (#252 NOT-API-2)

Who builds against this file: JAZ-API-3 (the API, #252) and JAZ-DSH (the dashboard apply page `/vendor/apply`, its fields only). The rules come from [`docs/delivery/v11-part5-playbook.md`](../../delivery/v11-part5-playbook.md). Once this file merges, a change needs the manager's OK and an edit to this file in the API PR.

Conventions (as in Part 4): times are UTC ISO-8601 in the API; errors are `{ code, message, details?, requestId }`; no money moves here.

## 1. The pieces

| Piece                  | What it is                                                                                                                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Application number     | A new running number on every vendor application, shown as `V-1042`. The applicant sees it in the received email and on `/vendor/application`; the admin sees it in the list and detail. |
| New application fields | `contactEmail`, `businessType`, `bankName`: all optional in the API (§3).                                                                                                                |
| Applicant mail         | Three emails (received, approved, rejected), each Arabic then English in one message (§5). Sent only when the application has a `contactEmail`.                                          |
| Approval SMS           | One short SMS to the applicant's phone on approval, no link (§6). Sent whether or not there is an email.                                                                                 |
| Mail queue             | An outbox row written in the same transaction as the submit or the review; a job sends it after the commit, with retries (§7).                                                           |

The mail integration exists (#534: `MailService`, providers `resend`, `log`, `fake`). Nothing calls it yet; #252 is the first caller. With no `RESEND_API_KEY` the `log` provider records the send and delivers nothing. That is the current prod state, and nothing fails because of it.

## 2. Flags and permissions

No new flag. Submit stays a signed-in customer route; approve and reject stay admin area `vendors`. The mail and the SMS go out whatever flags are on.

## 3. Application fields

`POST /v1/customer/vendor-applications` (`customerSubmitVendorApplication`) takes three new **optional** fields. Every existing field and rule stays as it is.

| Field          | Type                                    | Rule                                                                                              | When missing                                                   |
| -------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `contactEmail` | string                                  | trimmed, lowercased, a plain address (`name@domain.tld`, no display name), at most 254 characters | stored null; no email is sent, the approval SMS still goes out |
| `businessType` | `butcher` \| `slaughterhouse` \| `farm` | one of the three                                                                                  | stored null                                                    |
| `bankName`     | string                                  | trimmed, 2–100 characters                                                                         | stored null                                                    |

A wrong value is `400 VALIDATION_FAILED` with the field in `details`, like the other fields.

The dashboard apply page makes all three required in its own form and sends them. Its business type values today are `butchery | slaughterhouse | farm`: it sends `butcher` for `butchery`. It keeps deriving the bank name from the IBAN and sends it as `bankName`.

Why optional: apps/landing and older store apps must keep working (§11).

### Request (new fields shown with the existing ones)

```json
{
  "name": { "ar": "ملحمة الواحة", "en": "Al Waha Butchery" },
  "description": { "ar": "لحوم طازجة يوميًا", "en": "Fresh meat daily" },
  "commercialRegistrationNumber": "1010123456",
  "vatNumber": "310123456700003",
  "city": "الرياض",
  "iban": "SA0380000000608010167519",
  "accountHolderName": "مؤسسة الواحة",
  "location": { "latitude": 24.7136, "longitude": 46.6753 },
  "documents": [
    {
      "kind": "commercial_registration",
      "mediaId": "3f6c1e0a-6b1d-4c1e-9a51-0d6a4f2b7c11"
    },
    {
      "kind": "health_certificate",
      "mediaId": "9a2b7c11-3f6c-4c1e-9a51-0d6a4f2b1e0a"
    },
    {
      "kind": "facility_photo",
      "mediaId": "1e0a9a2b-7c11-4c1e-9a51-3f6c0d6a4f2b"
    }
  ],
  "contactEmail": "owner@alwaha.sa",
  "businessType": "butcher",
  "bankName": "مصرف الراجحي"
}
```

### Responses

`VendorApplicationResponseDto` (submit, `GET /v1/customer/vendor-applications/latest`, reject, the admin list) and the admin detail gain four fields. The submit answer equals the next `GET …/latest`.

```json
{
  "id": "6d1f0b7e-2a4c-4f3e-8b9d-1c2e3f4a5b6c",
  "number": "V-1042",
  "applicantId": "0b7e6d1f-4c2a-3e4f-9d8b-6c5b4a3f2e1c",
  "status": "pending",
  "name": { "ar": "ملحمة الواحة", "en": "Al Waha Butchery" },
  "description": { "ar": "لحوم طازجة يوميًا", "en": "Fresh meat daily" },
  "commercialRegistrationNumber": "1010123456",
  "vatNumber": "310123456700003",
  "city": "الرياض",
  "ibanMasked": "SA** **** **** **** **** 7519",
  "accountHolderName": "مؤسسة الواحة",
  "contactEmail": "owner@alwaha.sa",
  "businessType": "butcher",
  "bankName": "مصرف الراجحي",
  "location": { "latitude": 24.7136, "longitude": 46.6753 },
  "documents": [
    {
      "kind": "commercial_registration",
      "mediaId": "3f6c1e0a-6b1d-4c1e-9a51-0d6a4f2b7c11"
    }
  ],
  "rejectionReason": null,
  "reviewedAt": null,
  "createdAt": "2026-12-28T09:15:00.000Z"
}
```

- `number` is always set (old applications get numbers in creation order, §8). `contactEmail`, `businessType` and `bankName` are null when not given.
- On approval, a non-null `contactEmail` is copied to the new vendor's `contactEmail` (it already exists on the vendor, stored lowercase).

No new endpoint, no new error code.

## 4. When a message goes out

| Moment                                               | Email (only with `contactEmail`) | SMS                 |
| ---------------------------------------------------- | -------------------------------- | ------------------- |
| Submit (also a re-apply, which is a new application) | `received`                       | –                   |
| Approve                                              | `approved`                       | `approved` (always) |
| Reject                                               | `rejected`                       | –                   |

Each is written once per application and moment: a repeated or racing approve/reject that the API refuses (409 `VENDOR_APPLICATION_NOT_PENDING`) writes nothing, so nothing is sent twice.

## 5. Email templates

- Sender: `EMAIL_FROM` = `جزلة <no-reply@jazla-sa.com>` (an env setting, required by the API only when `RESEND_API_KEY` is set).
- The account has no stored language, so every email has the Arabic text first, then the English text, in one message: one subject line `<ar> · <en>`, a plain-text body (always), and a simple HTML body (`dir="rtl"` for the Arabic block, `dir="ltr"` for the English block) with the same words and the link as a button.
- The links come from a new env setting `DASHBOARD_PUBLIC_BASE_URL` (an https origin, default `https://dashboard.jazla-sa.com`). Arabic links have no locale prefix (the dashboard's default locale); English links add `/en`.
- Values are escaped in the HTML body. The API never logs the address, the subject or the body (the mail service already doesn't).

Variables:

| Variable                                | Value                                                                                                |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `{number}`                              | `V-1042`                                                                                             |
| `{businessNameAr}` / `{businessNameEn}` | the application's `name.ar` / `name.en`                                                              |
| `{commission}`                          | the approved rate as a percent, up to two decimals, no trailing zeros: `1250` basis points → `12.5%` |
| `{note}`                                | the admin's rejection reason, as written                                                             |
| `{dashboardUrlAr}` / `{dashboardUrlEn}` | `{base}/login` / `{base}/en/login`                                                                   |
| `{reapplyUrlAr}` / `{reapplyUrlEn}`     | `{base}/vendor/apply?reapply=1` / `{base}/en/vendor/apply?reapply=1`                                 |

### 5.1 `received`

Subject: `استلمنا طلب انضمامك إلى جزلة ({number}) · We received your Jazlah application ({number})`

```
أهلًا {businessNameAr}،

استلمنا طلب انضمامك إلى جزلة، ورقم طلبك {number}.
يراجع فريقنا الطلب والمستندات، وسنبلغك بالنتيجة على هذا البريد.

فريق جزلة

—

Hello {businessNameEn},

We received your application to join Jazlah. Your application number is {number}.
Our team will review it and your documents, and we'll email you the result.

The Jazlah team
```

### 5.2 `approved`

Subject: `تم قبول طلب انضمامك إلى جزلة · Your Jazlah application is approved`

```
أهلًا {businessNameAr}،

يسعدنا إبلاغك بقبول طلب انضمامك {number}، ومتجرك جاهز الآن على جزلة.
نسبة العمولة: {commission} من كل طلب.
ادخل إلى لوحة التحكم برقم جوالك المسجّل: {dashboardUrlAr}

فريق جزلة

—

Hello {businessNameEn},

Your application {number} is approved, and your store is ready on Jazlah.
Commission: {commission} of each order.
Sign in to the dashboard with your registered phone number: {dashboardUrlEn}

The Jazlah team
```

### 5.3 `rejected`

Subject: `بخصوص طلب انضمامك إلى جزلة ({number}) · About your Jazlah application ({number})`

```
أهلًا {businessNameAr}،

راجعنا طلب انضمامك {number}، ونعتذر عن عدم قبوله حاليًا.
السبب: {note}
يمكنك تعديل البيانات والتقديم من جديد: {reapplyUrlAr}

فريق جزلة

—

Hello {businessNameEn},

We reviewed your application {number} and can't approve it right now.
Reason: {note}
You can update your details and apply again: {reapplyUrlEn}

The Jazlah team
```

## 6. Approval SMS

Sent to the applicant's account phone through `SmsService` (the SMS integration, not Twilio Verify). No link, Arabic only (as every SMS today), under 70 characters so it is one Arabic SMS part:

- with an email: `جزلة: تم قبول طلبك {number}. التفاصيل في بريدك.`
- without an email: `جزلة: تم قبول طلبك {number}. ادخل إلى لوحة التاجر برقم جوالك.`

On prod `SMS_PROVIDERS=log` for this kind of SMS, so it is logged until a Twilio Messaging Service SID is set. OTP sign-in codes are unaffected.

## 7. Queue and retries

- The submit, approve and reject transactions each write one outbox row (`OutboxWriter`, topic `vendors.application-messages`) with source key `vendor-application:{applicationId}:{received|approved|rejected}`. The key makes a second write a no-op. If the transaction rolls back, nothing is sent.
- A relay job (every 30 s, as the notification relay) turns pending rows into queue jobs after the commit: one `mail` job when the application has an email, and one `sms` job for `approved`. The job id is `buildJobId('vendor-application-message', <outbox row id>, 'mail' | 'sms')`. The mail job passes it as the provider `idempotencyKey`.
- A job reads the application at send time (number, names, email, rejection reason), renders the template and sends it. The approved commission travels in the outbox row, so the email shows the rate the admin approved even if it changes before the send.
- The SMS port has no idempotency key: a provider timeout on a send that did go through can, rarely, send the approval SMS twice.
- Retries: the queue's default, 5 attempts with exponential backoff from 1 s. A retryable failure (`unavailable`, `timeout`, `throttled`, `unknown`) is retried; a non-retryable one (`invalid-message`, `sender-rejected`, `provider-misconfigured`, `quota-exceeded`, an invalid phone) fails the job at once. After the last attempt the job stays failed and is logged with the application id only (no address, no text).
- A failed or slow send never touches the application: it stays approved or rejected, and the review answer does not wait for the send.

## 8. Migration `20261228000300_vendor_application_messages` (#252)

On `vendor_applications`:

- `number` `integer` not null unique, from a new sequence. Existing rows get numbers in `created_at` order starting at 1001; new rows continue the sequence.
- `contact_email` `text` null, with a check that it is lowercase (as `vendors.contact_email`).
- `business_type` `text` null, with a check `IN ('butcher','slaughterhouse','farm')`.
- `bank_name` `text` null.

Additive only. No data leaves the table.

## 9. Settings and env

| Key                         | Where        | Default                          | Notes                                                                       |
| --------------------------- | ------------ | -------------------------------- | --------------------------------------------------------------------------- |
| `RESEND_API_KEY`            | env (exists) | unset → `log` provider           | the owner sets it after verifying jazla-sa.com on Resend (DNS on Hostinger) |
| `EMAIL_FROM`                | env (exists) | –                                | `جزلة <no-reply@jazla-sa.com>`; required only with `RESEND_API_KEY`         |
| `DASHBOARD_PUBLIC_BASE_URL` | env (new)    | `https://dashboard.jazla-sa.com` | https origin, no path, no trailing slash                                    |
| `SMS_PROVIDERS`             | env (exists) | prod `log` for non-OTP SMS       | unchanged                                                                   |

`.env.example` documents the new key.

## 10. Audit

No change. Approve and reject keep their audit rows. Sending writes no audit row.

## 11. 1.0 / 1.1 / 1.2 and web impact

- Store apps (apps/mobile 1.0, 1.1, 1.2): the generated Dart client has the submit route, but no app code calls it (checked: no caller in `apps/mobile/lib`). The response gains fields, and the generated models ignore unknown keys. No effect.
- apps/landing (Kerolles' web): it doesn't call the API for this. It links to the dashboard (`partnerApplyUrl` → `{DASHBOARD_URL}/{lang}/vendor/apply`). No effect.
- Dashboard: the apply page sends the three fields; the application status page and the admin list/detail show `number`. An older dashboard build that doesn't send them keeps working (all optional).
- No enum that an existing client parses gains a value.

## 12. Out of scope

- Storing a preferred language per account (emails are bilingual instead).
- Emails for anything other than the vendor application (orders, vendors after approval).
- Bounce or complaint handling (Resend webhooks), and an admin view of sent mail.
- An English SMS.

## 13. Notes for the test plan

- e2e with the fake provider: submit, approve and reject each send exactly one email to the applicant's address with the number in the subject; approve sends one SMS with the number and no link.
- No `contactEmail`: no email at submit, approve or reject; the approval SMS still goes out.
- A provider failure (fake `failNext` with a retryable error) leaves the application approved and the email is sent on a retry; a non-retryable failure is not retried and the application is still approved.
- Approving twice: the second is 409 `VENDOR_APPLICATION_NOT_PENDING` and nothing is sent a second time.
- Commission formatting: `1000` → `10%`, `1250` → `12.5%`, `1275` → `12.75%`, `0` → `0%`.
- Validation: a bad email, an unknown `businessType`, a 1-character `bankName` → `400 VALIDATION_FAILED`.
