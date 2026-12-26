import { ApiProperty } from '@nestjs/swagger';
import { SELLER_REJECTION_REASONS } from '../../domain/seller-rejection-reasons.constants';
import type { SellerApplicationStatus } from '../../domain/seller-application-status.type';
import { FeedTypeRefResponseDto } from './feed-type-ref-response.dto';
import { ModerationUserResponseDto } from './moderation-user-response.dto';
import { SellerApplicantResponseDto } from './seller-applicant-response.dto';
import { SignedFileResponseDto } from './signed-file-response.dto';

/** A seller application on the admin desk (contract §5.2): list item and detail alike. */
export class AdminSellerApplicationResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'd1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f51',
    description: 'The application (UUID).',
  })
  id!: string;

  @ApiProperty({
    enum: ['pending', 'approved', 'rejected'],
    enumName: 'FeedSellerApplicationStatus',
    example: 'pending',
    description: 'Where it stands.',
  })
  status!: SellerApplicationStatus;

  @ApiProperty({
    type: SellerApplicantResponseDto,
    description: 'Who applied.',
  })
  applicant!: SellerApplicantResponseDto;

  @ApiProperty({
    example: 'مؤسسة الواحة للأعلاف',
    description: 'The business name.',
  })
  businessName!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '1010123456',
    description: 'The commercial registration number; null when not given.',
  })
  crNumber!: string | null;

  @ApiProperty({ example: 'الخرج', description: 'The city, free text.' })
  city!: string;

  @ApiProperty({
    type: [FeedTypeRefResponseDto],
    description: 'The feed types they sell.',
  })
  types!: FeedTypeRefResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The applicant’s notes; null when none.',
  })
  notes!: string | null;

  @ApiProperty({
    type: SignedFileResponseDto,
    nullable: true,
    description:
      'The commercial registration document, signed anew on every read; null when none was uploaded.',
  })
  document!: SignedFileResponseDto | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-26T08:00:00.000Z',
    description: 'When they applied (UTC).',
  })
  createdAt!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
    description: 'When it was approved or rejected (UTC); null while pending.',
  })
  decidedAt!: string | null;

  @ApiProperty({
    type: ModerationUserResponseDto,
    nullable: true,
    description: 'The staff member who decided; null while pending.',
  })
  decidedBy!: ModerationUserResponseDto | null;

  @ApiProperty({
    type: String,
    enum: SELLER_REJECTION_REASONS,
    enumName: 'FeedSellerRejectionReason',
    nullable: true,
    example: null,
    description: 'Why it was rejected (§3.5); null unless rejected.',
  })
  rejectionReasonCode!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The note shown with the rejection reason; null when none.',
  })
  rejectionNote!: string | null;

  @ApiProperty({
    enum: ['approve', 'reject'],
    enumName: 'FeedSellerApplicationAction',
    isArray: true,
    example: ['approve', 'reject'],
    description: 'What may be done now: both while pending, none once decided.',
  })
  allowedActions!: ('approve' | 'reject')[];
}
