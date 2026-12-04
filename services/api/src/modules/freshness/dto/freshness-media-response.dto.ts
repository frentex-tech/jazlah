import { ApiProperty } from '@nestjs/swagger';
export class FreshnessMediaResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'Confirmed private proof file.',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
  })
  id!: string;
  @ApiProperty({
    description:
      'Short-lived private download URL, issued only after order authorization.',
    example: 'https://storage.example.com/proof',
  })
  url!: string;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Verified media type.',
    example: 'image/jpeg',
  })
  contentType!: string | null;
}
