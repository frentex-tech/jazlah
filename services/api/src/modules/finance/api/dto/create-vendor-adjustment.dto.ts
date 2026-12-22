import { ApiProperty } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateVendorAdjustmentDto {
  @ApiProperty({
    enum: ['credit', 'debit'],
    description: 'Direction of the manual ledger adjustment.',
    example: 'credit',
  })
  @IsIn(['credit', 'debit'])
  type!: 'credit' | 'debit';

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    description: 'Adjustment amount in halalas (always positive).',
    example: 5000,
  })
  @IsInt()
  @Min(1)
  amountHalalas!: number;

  @ApiProperty({
    minLength: 3,
    maxLength: 300,
    description: 'Mandatory reason recorded in the ledger and audit log.',
    example: 'Manual settlement correction',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  reason!: string;
}
