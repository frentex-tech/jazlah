import { ApiProperty } from '@nestjs/swagger';

/** A private-bucket file as a short-lived signed URL, signed anew on every read. */
export class SignedFileResponseDto {
  @ApiProperty({
    example:
      'https://storage.jazla-sa.com/feed/seller-document/4b5c6d7e.jpg?X-Amz-Expires=300',
    description: 'The signed URL; fetch it before `expiresAt`.',
  })
  url!: string;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-26T09:05:00.000Z',
    description: 'When the URL stops working (UTC).',
  })
  expiresAt!: string;

  @ApiProperty({ example: 'image/jpeg', description: 'The file type.' })
  contentType!: string;
}
