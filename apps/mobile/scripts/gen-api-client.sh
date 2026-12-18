#!/usr/bin/env bash
# Regenerates packages/jazla_api from services/api/openapi.json (see docs/frontend/client-generation.md).
# Needs Java 11+ (JAVA_HOME) and Node. Run from anywhere.
set -euo pipefail
cd "$(dirname "$0")/.."

# The generator jar, version from openapitools.json, fetched once into a cache CI keeps
# (actions/cache on OPENAPI_GENERATOR_CACHE). Maven Central answers 429 under load: curl
# retries 429 and 5xx with exponential backoff, honouring Retry-After. A version bump
# needs its sha256 (Maven's .sha1 checks the download).
VERSION=$(node -p "require('./openapitools.json')['generator-cli'].version")
SHA256=615e014705af34861e789e0b2a11075d3c80db134f881e937265479a4a83996e
[ "$VERSION" = 7.10.0 ] || { echo "openapitools.json is $VERSION: update SHA256 in $0" >&2; exit 1; }
CACHE=${OPENAPI_GENERATOR_CACHE:-$HOME/.cache/openapi-generator}
JAR="$CACHE/openapi-generator-cli-$VERSION.jar"
if ! echo "$SHA256  $JAR" | shasum -a 256 -c --status 2>/dev/null; then
  mkdir -p "$CACHE"
  curl -fsSL --retry 8 --retry-all-errors --retry-max-time 600 -o "$JAR.part" \
    "https://repo1.maven.org/maven2/org/openapitools/openapi-generator-cli/$VERSION/openapi-generator-cli-$VERSION.jar"
  echo "$SHA256  $JAR.part" | shasum -a 256 -c --status || { echo "openapi-generator jar: sha256 mismatch" >&2; rm -f "$JAR.part"; exit 1; }
  mv "$JAR.part" "$JAR"
fi
OUT=packages/jazla_api
# Keep the package lock so CI regenerates with the same json_serializable version.
LOCK=$(mktemp); [ -f "$OUT/pubspec.lock" ] && cp "$OUT/pubspec.lock" "$LOCK"
rm -rf "$OUT"
mkdir -p "$OUT"
# The generated stub tests and docs are noise in the repo.
printf 'test/**\ndoc/**\n.gitignore\n' > "$OUT/.openapi-generator-ignore"
java -jar "$JAR" generate \
  -i ../../services/api/openapi.json -g dart-dio -o "$OUT" \
  --additional-properties=pubName=jazla_api,pubAuthor=Frentex,nullableFields=true,serializationLibrary=json_serializable,enumUnknownDefaultCase=true

# json_serializable emits null-aware elements, which need Dart 3.8.
sed -i.bak "s/sdk: '>=2.17.0 <4.0.0'/sdk: '>=3.8.0 <4.0.0'/" "$OUT/pubspec.yaml" && rm "$OUT/pubspec.yaml.bak"

# Generator 7.10 cannot model ErrorResponseDto.details (oneOf array | object): keep it as raw JSON.
cat > "$OUT/lib/src/model/error_response_dto_details.dart" <<'DART'
//
// Patched by scripts/gen-api-client.sh: the generator emits an empty class for this oneOf.
//

/// `details` of an error: a list of field errors for VALIDATION_FAILED, an object for some codes.
class ErrorResponseDtoDetails {
  ErrorResponseDtoDetails(this.value);

  factory ErrorResponseDtoDetails.fromJson(Object? json) => ErrorResponseDtoDetails(json);

  final Object? value;

  Object? toJson() => value;
}
DART

[ -s "$LOCK" ] && cp "$LOCK" "$OUT/pubspec.lock"
cd "$OUT"
dart pub get
dart run build_runner build --delete-conflicting-outputs
