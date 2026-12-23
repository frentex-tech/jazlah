import { ApiProperty } from '@nestjs/swagger';
import { AdminOccasionStaffResponseDto } from './admin-occasion-staff-response.dto';
import { OccasionQuoteResponseDto } from './occasion-quote-response.dto';

/** The quote of a request as admins see it: the customer's, plus who quoted it. */
export class AdminOccasionQuoteResponseDto extends OccasionQuoteResponseDto {
  @ApiProperty({
    type: AdminOccasionStaffResponseDto,
    nullable: true,
    description: 'Who quoted it; null on an automatic quote.',
  })
  quotedBy!: AdminOccasionStaffResponseDto | null;
}
