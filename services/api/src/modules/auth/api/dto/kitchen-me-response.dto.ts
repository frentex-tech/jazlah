import { ApiProperty } from '@nestjs/swagger';
import { KitchenSummaryResponseDto } from './kitchen-summary-response.dto';
import { PrincipalResponseDto } from './principal-response.dto';

/** The signed-in kitchen user, with their kitchen. */
export class KitchenMeResponseDto extends PrincipalResponseDto {
  @ApiProperty({
    type: KitchenSummaryResponseDto,
    nullable: true,
    description:
      'The kitchen the user works for; null while the kitchens feature is off (hide the kitchen panel) or when the access names no kitchen.',
  })
  kitchen!: KitchenSummaryResponseDto | null;
}
