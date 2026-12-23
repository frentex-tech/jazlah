import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { trimText } from '@common/dto/trim-text';
import { EstimateOccasionDto } from './estimate-occasion.dto';

/** A request to send («إرسال الطلب»): the estimate’s body and the customer’s notes. */
export class CreateOccasionRequestDto extends EstimateOccasionDto {
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 500,
    example: null,
    description:
      'Notes for us («ملاحظات»), up to 500 characters; trimmed. Any notes send the request for an admin quote (`reviewReason: notes`).',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}
