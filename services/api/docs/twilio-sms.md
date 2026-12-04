# Twilio SMS delivery check

Twilio Programmable Messaging sends our existing OTP text. It does not generate or verify codes. Acceptance by the API is not delivery. Status callbacks are out of scope.

## Configure locally

1. In Twilio Console, obtain the Account SID and Auth Token and create/select a Messaging Service with a supported sender in its Sender Pool. Enable Saudi Arabia in **Messaging > Settings > Geo Permissions**. A trial account may require verification of the recipient first.
2. Privately set these variables in the API's ignored local `.env`; do not paste credentials into chats, commits or logs:

   ```dotenv
   SMS_PROVIDERS=twilio
   SMS_PROVIDER_TIMEOUT_MS=5000
   TWILIO_ACCOUNT_SID=
   TWILIO_AUTH_TOKEN=
   TWILIO_MESSAGING_SERVICE_SID=
   ```

   Fill the empty values locally: Account SID is `AC` plus 32 hex characters, Auth Token is 32 hex characters, Messaging Service SID is `MG` plus 32 hex characters. Keep existing database, Redis and storage configuration. Use only `twilio` for this delivery test, with no log fallback. Ensure your test number is not in `AUTH_REVIEW_ACCOUNTS`, whose codes bypass SMS.

3. Saudi sender registration is pending. Twilio requires registered alphanumeric senders for KSA. **ASSUMPTION: delivery using the service's current sender is UNCONFIRMED until this test succeeds.** Confirm the route with Twilio if it fails. When JAZLA registration is approved, update the same Messaging Service's Sender Pool/selection in Console; no code or From variable changes.
4. With the existing local dependencies already running, from `services/api` run `npx -y pnpm@10.33.2 build`, then `npx -y pnpm@10.33.2 start:prod` in your terminal. This is a foreground process, without a watcher. No Docker configuration changes are needed.

## Send a real OTP

Use a Saudi mobile you control, formatted `+9665` followed by eight digits. In a second PowerShell terminal:

```powershell
$saudiPhone = Read-Host 'Saudi mobile in E.164 (+9665...)'
$otpRequest = @{ phone = $saudiPhone; audience = 'customer' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri 'http://localhost:3000/v1/public/auth/otp/request' -ContentType 'application/json' -Headers @{ 'Accept-Language' = 'ar' } -Body $otpRequest
```

Use your configured API port if it is not 3000. Confirm the SMS arrives on the handset. In **Twilio Console > Monitor > Logs > Messaging**, find the message by its SID (the API's `SMS sent` log has `messageId`), inspect status and any error code, and confirm `delivered` when the route provides delivery receipts. Logs contain the masked phone and SID, never the OTP. Do not share Console message bodies or recipient numbers.

To verify the received code through the unchanged flow:

```powershell
$receivedCode = Read-Host 'Code received on handset'
$otpVerification = @{ phone = $saudiPhone; audience = 'customer'; code = $receivedCode; devicePlatform = 'android' } | ConvertTo-Json
$signIn = Invoke-RestMethod -Method Post -Uri 'http://localhost:3000/v1/public/auth/otp/verify' -ContentType 'application/json' -Body $otpVerification
```

Do not print or share `$signIn` (it contains session tokens). If sending timed out or failed, the existing OTP flow deletes its challenge; a late SMS from that attempt will not verify. Request a new OTP after the resend wait (default 60 seconds), respecting rate limits. A successful response to request alone proves acceptance, not delivery.

## Errors to investigate

| Code                                                  | Meaning and action                                                                                                                |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| [21408](https://www.twilio.com/docs/api/errors/21408) | Destination region disabled or unsupported; check Saudi Messaging Geo Permissions and route support.                              |
| [21610](https://www.twilio.com/docs/api/errors/21610) | Recipient opted out; do not bypass the opt-out. Recipient must legitimately opt back in using the supported process.              |
| [21612](https://www.twilio.com/docs/api/errors/21612) | Sender/destination combination unsupported; check sender type, registration, route and E.164 formatting.                          |
| [30007](https://www.twilio.com/docs/api/errors/30007) | Twilio/carrier filtered the message; inspect compliance and sender registration, then contact Twilio with Message SIDs if needed. |
| [20003](https://www.twilio.com/docs/api/errors/20003) | Account authentication/access problem; correct credentials/account configuration. Logged at error; no failover.                   |
| [20429](https://www.twilio.com/docs/api/errors/20429) | Too many requests; unprocessed requests are safe to retry after backoff. The provider itself never retries.                       |

30003 (unreachable handset), 30005 (unknown handset) and 30007 normally appear after create, in delivery status. Our synchronous mapping applies only if they are returned during create; inspect Console for the actual outcome.

References: [Messages API](https://www.twilio.com/docs/messaging/api/message-resource), [authentication](https://www.twilio.com/docs/usage/requests-to-twilio), [Saudi guidelines](https://www.twilio.com/en-us/guidelines/sa/sms).
