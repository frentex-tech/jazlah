import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
export class DeviceIdParamDto {
  @ApiProperty({
    description: 'Opaque device id returned by registration.',
    format: 'uuid',
    example: 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',
  })
  @IsUUID()
  deviceId!: string;
}
