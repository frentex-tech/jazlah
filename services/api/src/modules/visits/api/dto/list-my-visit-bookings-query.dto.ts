import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';

/** The customer's bookings (visits.md §5.2). */
export class ListMyVisitBookingsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: ['upcoming', 'past'],
    default: 'upcoming',
    example: 'upcoming',
    description:
      '`upcoming`: the active bookings from today on, soonest first. `past`: every other one (expired too), newest first.',
  })
  @IsOptional()
  @IsIn(['upcoming', 'past'])
  when?: 'upcoming' | 'past';
}
