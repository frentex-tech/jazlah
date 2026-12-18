import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDefined, ValidateNested } from 'class-validator';
import { CampaignSegmentDto } from './campaign-segment.dto';

/** A segment to count before sending. */
export class PreviewCampaignAudienceDto {
  @ApiProperty({ type: CampaignSegmentDto, description: 'Who would get it.' })
  @Type(() => CampaignSegmentDto)
  @IsDefined()
  @ValidateNested()
  segment!: CampaignSegmentDto;
}
