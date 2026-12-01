import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { trimText } from '@common/dto/trim-text';
import { ReviewedSubmissionDto } from './reviewed-submission.dto';

/** An admin's rejection of a product: the submission reviewed, and the reason the vendor reads. */
export class RejectProductDto extends ReviewedSubmissionDto {
  @ApiProperty({
    description:
      'Why, in the words of the admin, 1 to 500 characters; trimmed. Shown to the vendor on the product, so write it for them.',
    minLength: 1,
    maxLength: 500,
    example: 'الصورة غير واضحة',
  })
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  reason!: string;
}
