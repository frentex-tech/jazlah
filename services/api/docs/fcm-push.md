# Firebase Cloud Messaging runbook

## Get the key

Open the Firebase project used by the mobile build. In Firebase Console, go to **Project settings → Service accounts → Generate new private key** and store the downloaded JSON securely. For iOS, configure the app’s APNs authentication key under **Project settings → Cloud Messaging**. For Android, the app should create the `transactional` notification channel before receiving pushes.

`FIREBASE_SERVICE_ACCOUNT_JSON` takes standard padded base64 of the complete JSON file on one line. Use a trusted local tool to encode the file and treat the encoded value as a secret.

## Local verification

In the local `services/api/.env`, set `NODE_ENV=development`, `PUSH_PROVIDER=fcm` and `FIREBASE_SERVICE_ACCOUNT_JSON` to the encoded value. Use a development database containing a user with a registered FCM token from a build connected to the same Firebase project.

From `services/api`, run `pnpm push:send-test <userId>`. It reports how many devices FCM accepted and exits with status 1 if any send failed. Confirm the alert appears on the device. For a deep-link check, trigger a real order event with workers enabled and tap the resulting notification.

## Render verification

In the Render API service’s **Environment** tab, set `PUSH_PROVIDER=fcm` and paste the base64 value into `FIREBASE_SERVICE_ACCOUNT_JSON`. Apply both variables with a deployment that includes the FCM provider. Set the same variables on the worker service if it runs separately. Keep `NODE_ENV=production` and the service’s existing `DEPLOYMENT_ENV`. [Render environment variables](https://render.com/docs/configure-environment-variables)

Confirm `/v1/health` succeeds. On an environment with `QUEUE_WORKERS_ENABLED=true`, trigger a transactional order event for a test user with a registered device. Check the push delivery row is `sent` and confirm the alert and order link on the device. A worker-disabled service can pass the health check while its push deliveries remain queued.

If a delivery ends with `misconfigured`, check the Firebase project, service-account permissions and APNs credentials. Rotate the key in Firebase and update the relevant secret stores when needed. FCM acceptance can precede receipt. SDK requests may finish after a caller timeout, which can lead to duplicate alerts after retry.
