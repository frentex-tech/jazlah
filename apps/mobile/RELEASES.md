# Store releases (iOS)

`pubspec.yaml` stays `version: 1.0.0+1`. The store version and build number are passed at build time (`--build-name`, `--build-number`), so this file is where each upload's numbers and source commit are recorded. Raise the build number for every upload.

| Version (build) | Source commit | Notes |
|---|---|---|
| 1.0.0 (4) | `67799505` (#478) | first App Store release |
| 1.1.0 (5) | `957c48f0` | v1.1 Parts 1–3; App Store live 2026-12-25 |
| 1.2.0 (6) | `2b9a216b` | feed marketplace and in-app chat (Part 4), 1.1 client fixes (#940, #948, #960, #963) |
| 1.3.0 (7) | `9c0f5ceae` | farm visits and reserved animals (Part 5); submitted for review 2026-12-31 |

## Build (signed IPA, no upload)

The git-ignored files from the README's "Store release" table must be in place. Then, from `apps/mobile`:

```bash
flutter build ios --flavor prod -t lib/main_prod.dart --dart-define-from-file=config/prod.json \
  --release --config-only --build-name=1.2.0 --build-number=6
cd ios
xcodebuild -workspace Runner.xcworkspace -scheme prod -configuration Release-prod \
  -destination 'generic/platform=iOS' -archivePath <out>/jazla6.xcarchive archive -allowProvisioningUpdates
xcodebuild -exportArchive -archivePath <out>/jazla6.xcarchive -exportOptionsPlist <ExportOptions.plist> \
  -exportPath <out>/ipa -allowProvisioningUpdates
```

`ExportOptions.plist`: `method` `app-store-connect`, `teamID` `VW3HC92P7F`, `signingStyle` `automatic`, `manageAppVersionAndBuildNumber` false. Use `destination` `export` to keep the IPA local; `upload` sends it to App Store Connect during the export, so use it only once the upload is approved.

Feed and chat are switched on from the server (`features.feed`, `features.chat`) after 1.2.0 is in the store; with them off the build hides both.

## 1.3.0 (7): What's New

### ar-SA

```
• «زيارات المزارع»: احجز زيارة لمزرعة التاجر في اليوم والموعد اللي يناسبك، وادفع رسوم الزيارة أونلاين إن وُجدت، وتابعها من «زياراتي».
• «مواشيّ»: الحيوان اللي تختاره في الزيارة ينحجز لك؛ ادفع العربون، ثم حدّد يوم الذبح والتقطيع والتغليف وادفع الباقي.
• اربط حيوانك بطلب المناسبة، ويُخصم المدفوع منها.
• تحسينات وإصلاحات في الدفع والطلبات والنصوص.
```

## 1.2.0 (6): What's New

### ar-SA

```
• «سوق الأعلاف»: اشترِ وبِع البرسيم والشعير والمركّزات، وتصفّح الإعلانات القريبة منك.
• انشر إعلانك أو طلب شراء، واستقبل عروض البائعين، وتابعها من «إعلاناتي» و«طلباتي».
• «المحادثات»: راسل البائع داخل التطبيق وأرسل الصور، مع الإبلاغ والحظر.
• تحسينات: الدفع للمناسبات أسهل، الإشعارات أدق، الصور تُرفع بثبات، شريط الحالة واضح بعد الدخول، والخدمات تبقى عند انقطاع الاتصال.
```

### en

```
• Feed marketplace: buy and sell alfalfa, barley and concentrates, with listings nearby.
• Post listings or buy requests, get seller offers and track them in My listings and My requests.
• Chats: message sellers and send photos, with report and block.
• Fixes: smoother occasion payments and notifications, reliable photo uploads, a clearer status bar, and services that stay on a dropped connection.
```
