import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { IsPageCursor } from '@common/decorators/is-page-cursor.decorator';
import { PAGE_SIZE } from '@common/pagination/page-size.constants';

/** The most staff or roles one page holds: the dashboard reads them all in one page (DECISIONS.md, "Staff and roles"). */
const STAFF_PAGE_MAX = 100;

/**
 * The query of the staff and roles lists: PageQueryDto with a larger maximum (an exception
 * of http.md, "Lists"). Not an extension of it: class-validator would keep its `@Max(50)`.
 */
export class StaffPageQueryDto {
  @ApiPropertyOptional({
    description:
      'The `nextCursor` of the previous page; omit it for the first page. Opaque: never build or change it.',
    example: 'WyIyMDI2LTExLTE1VDEwOjAwOjAwLjAwMFoiLCI3ZjNhIl0',
  })
  @IsOptional()
  @IsPageCursor()
  cursor?: string;

  @ApiPropertyOptional({
    description: `How many items to return, 1 to ${STAFF_PAGE_MAX}.`,
    minimum: 1,
    maximum: STAFF_PAGE_MAX,
    default: PAGE_SIZE.default,
    example: STAFF_PAGE_MAX,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(STAFF_PAGE_MAX)
  limit?: number;
}
