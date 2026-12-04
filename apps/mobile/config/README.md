# Local config per flavor

Copy `<flavor>.example.json` to `<flavor>.json` (git-ignored) and fill in the keys. Run with:

```bash
flutter run --flavor staging -t lib/main_staging.dart --dart-define-from-file=config/staging.json
```

| Key | Meaning | Empty means |
|---|---|---|
| `API_BASE_URL` | API host without `/v1` (the paths in openapi.json start with `/v1`) | dev: `http://localhost:3000` (iOS simulator); use `http://10.0.2.2:3000` on the Android emulator. Staging/prod: the app stops at start-up |
| `INITIAL_ROUTE` | dev/staging only: start on this route (e.g. `/gallery`) for design QA | `/` |
| `USE_MOCKS` | `true` serves the feature repositories from memory, so the app runs without a backend (each feature adds its mock with its screens) | real API |
| `GOOGLE_MAPS_API_KEY` | Google Maps key for the Dart side: shows the Google map and enables Google reverse geocoding and search. Set the same key natively: `GOOGLE_MAPS_API_KEY=` in `android/local.properties`, and in `ios/Flutter/Secrets.xcconfig` (copy `Secrets.example.xcconfig`); all three are git-ignored | a pannable mock map; sample places in dev or with `USE_MOCKS`, otherwise no address fill (typed by hand). Prod stops at start-up |

Never commit the filled files. Staging and production keys come from the team's secret store, not from this folder.

## Staging (Render)

`config/staging.json` points the app at the staging API on Render (`docs/deploy/render-staging.md`):

```json
{ "API_BASE_URL": "https://jazla-api-staging.onrender.com", "USE_MOCKS": "false" }
```

- Copy `staging.example.json`, set `API_BASE_URL` to the API address the owner sends (step 4 of the guide), with no `/v1` and no trailing slash, and leave the other keys empty.
- It is git-ignored like `dev.json`.
- Sign in with a review account (the guide, step 2) or read the code from the API's Render logs: no SMS is sent on staging.
- The free API sleeps after 15 idle minutes, so the first request can take about a minute.
- Uploads go to the staging S3 buckets (AWS, `us-east-2`; the guide, step 7).
- A ready APK: the **Staging APK** workflow (`.github/workflows/staging-apk.yml`) builds this flavor on each push to `develop` that touches `apps/mobile`, or by hand (Actions → Staging APK → Run workflow). Download the `jazla-staging-apk` artifact from the run. Each run signs with a new debug key, so uninstall the previous staging APK before installing a new one.

## Start-up check

Staging and prod builds stop at start-up when `API_BASE_URL` is not an `https://` URL, and prod also when `GOOGLE_MAPS_API_KEY` is empty or `USE_MOCKS` is true (`Env.validate`). Dev builds and staging builds with `USE_MOCKS` skip it.

## Android push (FCM)

Download each Android app's `google-services.json` from its Firebase project.

| Flavor | Firebase Android package | Path relative to `apps/mobile` |
|---|---|---|
| dev | `sa.jazlah.app.dev` | `android/app/src/dev/google-services.json` |
| staging | `sa.jazlah.app.staging` | `android/app/src/staging/google-services.json` |

These paths are git-ignored. Builds without a file use the no-op push port. Configured
Android builds request permission after sign-in and display order updates on the
`transactional` channel. The staging Firebase project must match the backend's FCM
sender project.

To supply staging config to GitHub Actions, run this from the folder containing
the Firebase download. It sends the base64 value directly to GitHub without
printing it.

```bash
base64 -w 0 google-services.json | gh secret set GOOGLE_SERVICES_JSON_STAGING --repo frentex-tech/jazlah
```

Staging APK and Mobile CI decode this optional repository secret into the staging
flavor's path. Mobile CI also builds dev without Firebase config.

Production Firebase setup and iOS APNs remain pending. iOS uses the no-op port.
The pinned Firebase iOS SDK requires an iOS 15 deployment target.
