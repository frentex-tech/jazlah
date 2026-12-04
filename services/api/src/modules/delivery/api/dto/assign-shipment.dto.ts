import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length, Matches } from 'class-validator';
import { trimText } from '@common/dto/trim-text';
export class AssignShipmentDto {
  @ApiProperty({
    example: 'Courier',
    description: 'Courier display name.',
    minLength: 1,
    maxLength: 120,
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 120)
  courierName!: string;
  @ApiProperty({
    description: 'Courier phone in Saudi international format.',
    example: '+966500000001',
  })
  @Matches(/^\+9665\d{8}$/)
  courierPhone!: string;
}
