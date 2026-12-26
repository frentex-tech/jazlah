import { ApiProperty } from '@nestjs/swagger';
import { ReportContextResponseDto } from './report-context-response.dto';

/** The post a report is about, with its status now (contract §5.4 detail `context`). */
export class ReportContextDetailResponseDto extends ReportContextResponseDto {
  @ApiProperty({
    type: String,
    nullable: true,
    example: 'active',
    description:
      'The post’s status now (feed.md), e.g. `removed` for «الإعلان محذوف»; null when the post is gone.',
  })
  status!: string | null;
}
