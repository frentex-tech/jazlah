import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

/** The flags to change; the ones not sent stay. */
export class UpdateFeatureFlagsDto {
  @ApiPropertyOptional({
    example: true,
    description:
      'The customer wallet: balance, history, paying with it (WAL-API-1).',
  })
  @IsOptional()
  @IsBoolean()
  wallet?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'Complaints about received orders (CAN-API-1); cancelling is `cancellation`.',
  })
  @IsOptional()
  @IsBoolean()
  complaints?: boolean;

  @ApiPropertyOptional({
    example: true,
    description: 'Sahm Al-Khair, giving through Jazlah.',
  })
  @IsOptional()
  @IsBoolean()
  charity?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Loyalty points.' })
  @IsOptional()
  @IsBoolean()
  loyalty?: boolean;

  @ApiPropertyOptional({
    example: true,
    description: 'Marketing push campaigns (NOT-API-1).',
  })
  @IsOptional()
  @IsBoolean()
  campaigns?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'The dashboard’s staff, roles and audit log pages (ADM-API-1). Off hides the pages only: permission checks apply either way.',
  })
  @IsOptional()
  @IsBoolean()
  staffRoles?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'Vendor and Jazlah stories: the vendor stories routes, the admin’s new Jazlah story, and vendors’ and Jazlah’s stories in the app’s stories bar and row.',
  })
  @IsOptional()
  @IsBoolean()
  vendorStories?: boolean;

  @ApiPropertyOptional({
    example: true,
    description: 'Cancelling an order from the app with a refund (CAN-API-1).',
  })
  @IsOptional()
  @IsBoolean()
  cancellation?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'Rating received orders and the store and product reviews (RAT-API-1).',
  })
  @IsOptional()
  @IsBoolean()
  ratings?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'Vendor commissions, earnings, weekly payouts and the finance reports (FIN-API-1, FIN-API-2).',
  })
  @IsOptional()
  @IsBoolean()
  finance?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'Home banners, pop-ups and the static pages (terms, privacy, FAQ, about) managed from the dashboard (CMS-API-1).',
  })
  @IsOptional()
  @IsBoolean()
  content?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'Occasion requests (weddings, aqiqah and gatherings): quote, deposit and balance (OCC-API-1, OCC-API-2).',
  })
  @IsOptional()
  @IsBoolean()
  occasions?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'Cooked orders: partner kitchens, dishes and cooking jobs (KIT-API-1, KIT-API-2).',
  })
  @IsOptional()
  @IsBoolean()
  kitchens?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'The Eid al-Adha season: sacrifice orders on the Adha days (ADH-API-1).',
  })
  @IsOptional()
  @IsBoolean()
  adha?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      "The feed marketplace: feed sellers' listings and buyers' requests, agreed off the platform (FED-API-1, FED-API-2).",
  })
  @IsOptional()
  @IsBoolean()
  feed?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'In-app chat between a feed buyer and seller: text, images and read receipts (CHT-API-1).',
  })
  @IsOptional()
  @IsBoolean()
  chat?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      "Farm visits: booking a slot at a vendor's farm, with an optional visit fee (VIS-API-1).",
  })
  @IsOptional()
  @IsBoolean()
  visits?: boolean;
}
