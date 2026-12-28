import { ApiProperty } from '@nestjs/swagger';

/** Every feature flag with whether it is on; off: hide the feature’s entry points. */
export class FeatureFlagsResponseDto {
  @ApiProperty({
    example: false,
    description:
      'The customer wallet: balance, history, paying with it (WAL-API-1).',
  })
  wallet!: boolean;

  @ApiProperty({
    example: false,
    description:
      'Complaints about received orders (CAN-API-1); cancelling is `cancellation`.',
  })
  complaints!: boolean;

  @ApiProperty({
    example: false,
    description: 'Sahm Al-Khair, giving through Jazlah.',
  })
  charity!: boolean;

  @ApiProperty({ example: false, description: 'Loyalty points.' })
  loyalty!: boolean;

  @ApiProperty({
    example: false,
    description: 'Marketing push campaigns (NOT-API-1).',
  })
  campaigns!: boolean;

  @ApiProperty({
    example: false,
    description:
      'The dashboard’s staff, roles and audit log pages (ADM-API-1). Off hides the pages only: permission checks apply either way.',
  })
  staffRoles!: boolean;

  @ApiProperty({
    example: false,
    description:
      'Vendor and Jazlah stories: the vendor stories routes, the admin’s new Jazlah story, and vendors’ and Jazlah’s stories in the app’s stories bar and row.',
  })
  vendorStories!: boolean;

  @ApiProperty({
    example: false,
    description: 'Cancelling an order from the app with a refund (CAN-API-1).',
  })
  cancellation!: boolean;

  @ApiProperty({
    example: false,
    description:
      'Rating received orders and the store and product reviews (RAT-API-1).',
  })
  ratings!: boolean;

  @ApiProperty({
    example: false,
    description:
      'Vendor commissions, earnings, weekly payouts and the finance reports (FIN-API-1, FIN-API-2).',
  })
  finance!: boolean;

  @ApiProperty({
    example: false,
    description:
      'Home banners, pop-ups and the static pages (terms, privacy, FAQ, about) managed from the dashboard (CMS-API-1).',
  })
  content!: boolean;

  @ApiProperty({
    example: false,
    description:
      'Occasion requests (weddings, aqiqah and gatherings): quote, deposit and balance (OCC-API-1, OCC-API-2).',
  })
  occasions!: boolean;

  @ApiProperty({
    example: false,
    description:
      'Cooked orders: partner kitchens, dishes and cooking jobs (KIT-API-1, KIT-API-2).',
  })
  kitchens!: boolean;

  @ApiProperty({
    example: false,
    description:
      'The Eid al-Adha season: sacrifice orders on the Adha days (ADH-API-1).',
  })
  adha!: boolean;

  @ApiProperty({
    example: false,
    description:
      "The feed marketplace: feed sellers' listings and buyers' requests, agreed off the platform (FED-API-1, FED-API-2).",
  })
  feed!: boolean;

  @ApiProperty({
    example: false,
    description:
      'In-app chat between a feed buyer and seller: text, images and read receipts (CHT-API-1).',
  })
  chat!: boolean;

  @ApiProperty({
    example: false,
    description:
      "Farm visits: booking a slot at a vendor's farm, with an optional visit fee (VIS-API-1).",
  })
  visits!: boolean;
}
