import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { CSV_LANGUAGES } from '@common/text/csv-languages.constants';
import type { CsvLanguage } from '@common/text/csv-language.type';

/** How to export a season day's slaughter list. */
export class ExportAdhaDayQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    example: '7e1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b',
    description:
      'Only this vendor’s orders (UUID): the store column is left out and the file name gains the id’s first 8 characters.',
  })
  @IsOptional()
  @IsUUID()
  vendorId?: string;

  @ApiPropertyOptional({
    enum: ['csv'],
    default: 'csv',
    example: 'csv',
    description: 'Only `csv` (a PDF is not built).',
  })
  @IsOptional()
  @IsIn(['csv'])
  format?: 'csv';

  @ApiPropertyOptional({
    enum: CSV_LANGUAGES,
    default: 'ar',
    example: 'en',
    description: 'The language of the headers and values; `ar` when absent.',
  })
  @IsOptional()
  @IsIn(CSV_LANGUAGES)
  lang?: CsvLanguage;
}
