import { ApiProperty } from '@nestjs/swagger';
export class DeviceResponseDto {
  @ApiProperty({
    description: 'Opaque device id for owner-scoped unregister.',
    format: 'uuid',
    example: 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',
  })
  id!: string;
  @ApiProperty({
    description: 'Registered device platform.',
    enum: ['ios', 'android', 'web'],
    example: 'ios',
  })
  platform!: string;
  @ApiProperty({
    description: 'Last registered app version.',
    example: '1.0.0',
  })
  appVersion!: string;
}
