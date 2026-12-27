# JAZLA customer app (Flutter)

iOS 14+ and Android 8+ (SDK 26), Arabic (RTL, default) and English. Flutter 3.44 stable.

## Run

```bash
cp config/staging.example.json config/staging.json   # fill in keys, see config/README.md
flutter run --flavor staging -t lib/main_staging.dart --dart-define-from-file=config/staging.json
```

| Flavor | Bundle id | Entry point |
|---|---|---|
| dev | `sa.jazlah.app.dev` | `lib/main_dev.dart` |
| staging | `sa.jazlah.app.staging` | `lib/main_staging.dart` |
| prod | `sa.jazlah.app` | `lib/main_prod.dart` |

Without a backend, set `"USE_MOCKS": "true"` in the config file. Outside prod, the widget gallery is at `/gallery`. With mocks, `--dart-define=MOCK_PAUSED=true` turns on the ordering pause at checkout (QA).

iOS uses Swift Package Manager where plugins support it and **CocoaPods** for the rest (`google_maps_flutter` has no SPM package yet), so install CocoaPods (`pod --version`). The flavors' Xcode configurations and schemes were created by `scripts/setup_ios_flavors.rb`; the Podfile maps them.

Maps: without a key the map picker uses a mock map; see `config/README.md` for the three places the key goes.

## Layout (`docs/architecture.md` §4)

```
lib/
  main_<flavor>.dart     app/bootstrap.dart
  app/                   router, theme (tokens from docs/design/tokens.json), locale, providers
  core/api/              Dio interceptor: token, Accept-Language, single-flight refresh
  core/storage/          secure token storage, shared preferences
  core/errors/           ApiError (branch on code)
  core/widgets/          design-system widgets (J*) + debug gallery
  features/<feature>/    data / domain / presentation
  l10n/                  app_ar.arb (template), app_en.arb
packages/jazla_api/      generated API client (committed)
```

## API client

Generated from `services/api/openapi.json` with OpenAPI Generator `dart-dio` 7.10.0 and **committed**. Regenerate whenever `openapi.json` changes (needs Java 11+ and Node):

```bash
./scripts/gen-api-client.sh
```

CI regenerates it and fails on a difference. The script patches one model the generator cannot express (`ErrorResponseDtoDetails`, a oneOf) and keeps the package lock.

## Design

Screens follow `docs/design/spec/app/<node-id>.json` (node ids per screen in `docs/design/screens.md`); widgets follow `docs/design/spec/ds/`. Fonts are Readex Pro (text) and El Messiri (display), bundled from Google Fonts under the OFL (`assets/fonts/OFL-*.txt`); Figma shows Thmanyah, so compare size, weight and line height, not the family.

## App icon and splash

Every flavor shares one icon and one splash: the gold mark (`docs/design/brand/mark-jazla-gold.png`) on brand maroon `#4A1014`. Flavors differ only by name (`app_name` in `android/app/build.gradle.kts`, `APP_DISPLAY_NAME` in the Xcode project). The generators are not app dependencies, because their `image` package would downgrade `xml` and `vector_graphics_compiler`. To regenerate (on a clean tree: the `git checkout` lines discard edits to those files):

```sh
python3 scripts/make-launcher-sources.py              # tool/launcher/*.png (needs Pillow)
dart pub global activate flutter_launcher_icons 0.14.4
dart pub global run flutter_launcher_icons            # reads flutter_launcher_icons.yaml
git checkout ios/Runner.xcodeproj/project.pbxproj     # the tool rewrites an unrelated build setting
flutter pub add --dev flutter_native_splash:^2.4.8    # this one needs to be a project dependency
dart run flutter_native_splash:create                 # reads flutter_native_splash.yaml
git checkout pubspec.yaml pubspec.lock ios/Runner/Info.plist && flutter pub get
```

## Checks

```bash
dart format lib test integration_test && flutter analyze && flutter test
```

CI also fails when `flutter gen-l10n` changes `lib/l10n` or the code is not formatted. The sign-in and address-book flow runs on a simulator or device (not in CI, which has none):

```bash
flutter test integration_test --flavor dev --dart-define=USE_MOCKS=true -d <device>
```

## Store release

`pubspec.yaml` stays `1.0.0+1`; each store build passes `--build-name`/`--build-number`, recorded per upload in [RELEASES.md](RELEASES.md). Raise the build number for every upload. Prod talks to `https://api.jazla-sa.com`. The Services tab is hidden from the tab bar until its feature lands (`MainShell._paths`).

Files to place first (all git-ignored, from the team's secret store):

| File (relative to `apps/mobile`) | Contents |
|---|---|
| `config/prod.json` | copy of `config/prod.example.json` with `GOOGLE_MAPS_API_KEY` filled |
| `android/local.properties` | `GOOGLE_MAPS_API_KEY=…` (or pass `-PGOOGLE_MAPS_API_KEY=…`); prod builds fail without it |
| `ios/Flutter/Secrets.xcconfig` | `GOOGLE_MAPS_API_KEY = …` (copy `Secrets.example.xcconfig`); prod builds fail without it |
| `android/key.properties` | upload keystore: `storeFile` (path relative to `android/`), `storePassword`, `keyAlias`, `keyPassword` |
| the keystore, e.g. `android/upload-keystore.jks` | the upload key; keep a backup, Play needs the same key for every update |
| `android/app/src/prod/google-services.json` | prod Firebase Android app (`sa.jazlah.app`); without it push is off |
| `ios/config/prod/GoogleService-Info.plist` | prod Firebase iOS app (`sa.jazlah.app`); without it push is off |

Without `android/key.properties`, release builds fall back to debug signing (CI and local builds keep working); Play rejects those. Create an upload key once with:

```bash
keytool -genkey -v -keystore android/upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```

Build:

```bash
flutter build appbundle --flavor prod -t lib/main_prod.dart --dart-define-from-file=config/prod.json
# build/app/outputs/bundle/prodRelease/app-prod-release.aab → Play Console

flutter build ipa --flavor prod -t lib/main_prod.dart --dart-define-from-file=config/prod.json
# build/ios/ipa/*.ipa → Transporter or Xcode Organizer
```

iOS signing uses Xcode automatic signing (the team set in the project) and needs the App ID `sa.jazlah.app` with the Push Notifications capability, plus the APNs key uploaded to Firebase (`config/README.md`, Push). Store listing links: terms `https://jazla-sa.com/ar/terms/`, privacy `https://jazla-sa.com/ar/privacy/`, account deletion `https://jazla-sa.com/ar/delete-account/` (also under `/en/`). The app opens them from the phone screen and the Account tab; Help & support writes to info@jazla-sa.com.
