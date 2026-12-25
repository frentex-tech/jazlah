# Registry: Media and files

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **MediaService** — `src/modules/media/media.service.ts` — `requestUpload` (ticket for a private staging key), `confirmUpload` (checks a copy), `confirmOwnUpload` (owner only), `getDownloadLink`, `findFiles`, `getPublicUrls` (bulk, no storage call), `discardOwnFiles` (an account deletion: the cleanup job removes a ready copy at once, the row and staging object once the window ended); `src/modules/media/dto/request-upload.dto.ts`, types in `src/modules/media/index.ts`.
- **Upload purposes** — `src/modules/media/upload-purposes.constants.ts` — `UPLOAD_PURPOSES`; a module needing uploads adds its own. A purpose's optional `feature` (`chat.image` → `chat`) makes `requestUpload` answer FEATURE_DISABLED while that flag is off, read through `FEATURE_FLAG_READER`.
- **detectContentType** — `src/common/files/detect-content-type.ts` — a file's type from its first bytes: `src/common/files/content-signatures.constants.ts`, `src/common/files/content-signature.type.ts`, `src/common/files/detectable-content-type.type.ts`.
- **sanitizeFileName** — `src/common/files/sanitize-file-name.ts` — a client's file name made safe to store and show.
- **Audience upload purposes** — `src/modules/media/audience-upload-purposes.constants.ts` — `AUDIENCE_UPLOAD_PURPOSES`: which purposes each audience's upload endpoint accepts; extend with a new purpose.

- **IsoBmffDurationReader** — `src/modules/media/iso-bmff-duration.reader.ts`, `src/modules/media/iso-box.type.ts`, `src/modules/media/video-inspection.constants.ts` — bounded fast-start metadata validation for freshness videos; rejects unknown/compressed/fragmented metadata and rounds the longest movie/track/media duration up to milliseconds.
