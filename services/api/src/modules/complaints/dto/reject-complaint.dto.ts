import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, Length } from 'class-validator';
import { trimText } from '@common/dto/trim-text';

/** Rejecting a complaint. */
export class RejectComplaintDto {
  @ApiProperty({
    minLength: 3,
    maxLength: 1000,
    example: 'الصور ما توضح مشكلة في الطلب، تواصل معنا لو تحتاج مساعدة',
    description:
      'The answer the customer sees (and is notified of), 3 to 1000 characters; trimmed.',
  })
  @Transform(trimText)
  @IsString()
  @Length(3, 1000)
  replyToCustomer!: string;

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 1000,
    example: 'الطلب سليم حسب المتجر',
    description: 'An internal note, 1 to 1000 characters; trimmed.',
  })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @Length(1, 1000)
  note?: string;
}
