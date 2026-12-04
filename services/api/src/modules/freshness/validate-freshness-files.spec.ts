import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { MediaFile } from '@modules/media';
import { validateFreshnessFiles } from './validate-freshness-files';

const OWNER = 'staff-1';
const ORGANISATION = 'vendor-1';
function file(overrides: Partial<MediaFile> = {}): MediaFile {
  return {
    id: 'proof',
    purpose: 'freshness.media',
    visibility: 'private',
    status: 'ready',
    sizeBytes: 100,
    contentType: 'image/jpeg',
    originalFileName: null,
    ownerId: OWNER,
    organisationId: ORGANISATION,
    rejectionReason: null,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    confirmedAt: new Date('2026-12-01T00:00:00Z'),
    ...overrides,
  };
}

describe('validateFreshnessFiles', () => {
  it('accepts optional empty proof, a confirmed photo and a separate image stamp', () => {
    expect(() =>
      validateFreshnessFiles([], [], undefined, OWNER, ORGANISATION),
    ).not.toThrow();
    expect(() =>
      validateFreshnessFiles(
        [file(), file({ id: 'stamp', purpose: 'freshness.vet-stamp' })],
        ['proof'],
        'stamp',
        OWNER,
        ORGANISATION,
      ),
    ).not.toThrow();
  });
  it.each(['video/mp4', 'video/quicktime'])(
    'accepts a server-verified 30 second %s',
    (contentType) => {
      expect(() =>
        validateFreshnessFiles(
          [
            file({
              contentType,
              durationMs: 30000,
              sizeBytes: 30 * 1024 * 1024,
            }),
          ],
          ['proof'],
          undefined,
          OWNER,
          ORGANISATION,
        ),
      ).not.toThrow();
    },
  );
  it.each([
    { ownerId: 'foreign' },
    { organisationId: 'foreign' },
    { organisationId: null },
    { purpose: 'catalog.product-image' },
    { visibility: 'public' as const },
  ])('hides foreign or unrelated media %j', (overrides) => {
    expect(() =>
      validateFreshnessFiles(
        [file(overrides)],
        ['proof'],
        undefined,
        OWNER,
        ORGANISATION,
      ),
    ).toThrow(new AppError(ErrorCode.MEDIA_NOT_FOUND));
  });
  it('hides missing files', () =>
    expect(() =>
      validateFreshnessFiles([], ['missing'], undefined, OWNER, ORGANISATION),
    ).toThrow(new AppError(ErrorCode.MEDIA_NOT_FOUND)));
  it.each(['pending', 'rejected'] as const)('rejects %s files', (status) =>
    expect(() =>
      validateFreshnessFiles(
        [file({ status })],
        ['proof'],
        undefined,
        OWNER,
        ORGANISATION,
      ),
    ).toThrow(new AppError(ErrorCode.MEDIA_NOT_READY)),
  );
  it.each([null, 0, 30 * 1024 * 1024 + 1])(
    'rejects unverified/oversized proof at %s bytes',
    (sizeBytes) =>
      expect(() =>
        validateFreshnessFiles(
          [file({ sizeBytes })],
          ['proof'],
          undefined,
          OWNER,
          ORGANISATION,
        ),
      ).toThrow(new AppError(ErrorCode.MEDIA_UPLOAD_REJECTED)),
  );
  it.each([undefined, null, 0, 30001])(
    'rejects videos without a valid <=30s verified duration: %s',
    (durationMs) =>
      expect(() =>
        validateFreshnessFiles(
          [file({ contentType: 'video/mp4', durationMs })],
          ['proof'],
          undefined,
          OWNER,
          ORGANISATION,
        ),
      ).toThrow(new AppError(ErrorCode.MEDIA_UPLOAD_REJECTED)),
  );
  it('rejects video stamps and unsupported file types', () => {
    expect(() =>
      validateFreshnessFiles(
        [
          file({
            id: 'stamp',
            purpose: 'freshness.vet-stamp',
            contentType: 'video/mp4',
            durationMs: 1000,
          }),
        ],
        [],
        'stamp',
        OWNER,
        ORGANISATION,
      ),
    ).toThrow(new AppError(ErrorCode.MEDIA_CONTENT_TYPE_NOT_ALLOWED));
    expect(() =>
      validateFreshnessFiles(
        [file({ contentType: 'application/pdf' })],
        ['proof'],
        undefined,
        OWNER,
        ORGANISATION,
      ),
    ).toThrow(new AppError(ErrorCode.MEDIA_CONTENT_TYPE_NOT_ALLOWED));
  });
  it('caps the stamp at 5 MiB', () =>
    expect(() =>
      validateFreshnessFiles(
        [
          file({
            id: 'stamp',
            purpose: 'freshness.vet-stamp',
            sizeBytes: 5 * 1024 * 1024 + 1,
          }),
        ],
        [],
        'stamp',
        OWNER,
        ORGANISATION,
      ),
    ).toThrow(new AppError(ErrorCode.MEDIA_UPLOAD_REJECTED)));
  it('requires proof and stamp to use distinct purpose-specific files', () => {
    expect(() =>
      validateFreshnessFiles(
        [file({ purpose: 'freshness.vet-stamp' })],
        ['proof'],
        'proof',
        OWNER,
        ORGANISATION,
      ),
    ).toThrow(new AppError(ErrorCode.BAD_REQUEST));
  });
});
