import { ApiProperty } from '@nestjs/swagger';
import { IsByteLength, IsIn, IsString, Length, Matches } from 'class-validator';
export class RegisterDeviceDto {
  @ApiProperty({
    description:
      'Opaque push registration token, at most 2048 UTF-8 bytes. Never include it in logs.',
    maxLength: 2048,
    example: 'opaque-registration-from-device',
  })
  @IsString()
  @Length(1, 2048)
  @IsByteLength(1, 2048)
  @Matches(/^\S+$/)
  fcmToken!: string;
  @ApiProperty({
    description: 'Mobile platform.',
    enum: ['ios', 'android'],
    example: 'ios',
  })
  @IsIn(['ios', 'android'])
  platform!: 'ios' | 'android';
  @ApiProperty({
    description: 'App version for support diagnostics.',
    maxLength: 100,
    example: '1.0.0',
  })
  @IsString()
  @Length(1, 100)
  appVersion!: string;
}
