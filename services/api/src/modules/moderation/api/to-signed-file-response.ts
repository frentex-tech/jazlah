import type { SignedFile } from '../domain/signed-file.type';
import type { SignedFileResponseDto } from './dto/signed-file-response.dto';

/** A signed private-bucket file as the API sends it, or null. */
export function toSignedFileResponse(
  file: SignedFile | null,
): SignedFileResponseDto | null {
  return file === null
    ? null
    : {
        url: file.url,
        expiresAt: file.expiresAt.toISOString(),
        contentType: file.contentType,
      };
}
