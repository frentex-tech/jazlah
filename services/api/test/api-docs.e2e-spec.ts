import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { buildHttpConfig } from '@config/build-http-config';
import { loadEnv } from '@config/load-env';
import { createHttpApp } from './support/create-http-app';
import type { OpenApiDocument } from './support/open-api-document.type';

const ERROR_SCHEMA = {
  'application/json': {
    schema: { $ref: '#/components/schemas/ErrorResponseDto' },
  },
};

describe('API documentation (e2e)', () => {
  let app: NestExpressApplication;

  afterEach(async () => {
    await app.close();
  });

  describe('in test', () => {
    let document: OpenApiDocument;

    beforeEach(async () => {
      app = await createHttpApp();
      const res = await request(app.getHttpServer())
        .get('/docs-json')
        .expect(200)
        .expect('Content-Type', /application\/json/);
      document = res.body as OpenApiDocument;
    });

    it('serves the Swagger page at /docs', async () => {
      const res = await request(app.getHttpServer())
        .get('/docs')
        .expect(200)
        .expect('Content-Type', /text\/html/);
      expect(res.text).toContain('<title>JAZLA API documentation</title>');
    });

    it('states the title, the version, the /v1 prefix and the bearer scheme', () => {
      expect(document.info).toMatchObject({
        title: 'JAZLA API',
        version: '1.0.0',
      });
      expect(document.info.description).toContain('/v1');
      const paths = Object.keys(document.paths);
      expect(paths.length).toBeGreaterThan(0);
      expect(paths.filter((path) => !path.startsWith('/v1/'))).toEqual([]);
      expect(document.components.securitySchemes).toMatchObject({
        bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      });
    });

    it('keeps order summary additions optional for existing clients', () => {
      const schema = document.components.schemas['OrderSummaryResponseDto'];
      expect(schema).toMatchObject({
        properties: {
          imageUrl: { type: 'string', nullable: true },
          itemCount: { type: 'integer' },
          itemNames: {
            type: 'array',
            items: { $ref: '#/components/schemas/LocalizedTextResponseDto' },
          },
        },
      });
      for (const field of ['imageUrl', 'itemCount', 'itemNames']) {
        expect(schema).toHaveProperty(
          'required',
          expect.not.arrayContaining([field]),
        );
      }
    });

    it('documents the health endpoints with their bodies and the shared error schema', () => {
      const liveness = document.paths['/v1/health'].get.responses;
      expect(liveness['200']).toMatchObject({
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/LivenessResponseDto' },
          },
        },
      });
      expect(liveness['500']).toMatchObject({ content: ERROR_SCHEMA });

      const readiness = document.paths['/v1/health/ready'].get.responses;
      const readinessBody = {
        'application/json': {
          schema: { $ref: '#/components/schemas/ReadinessResponseDto' },
        },
      };
      expect(readiness['200']).toMatchObject({ content: readinessBody });
      expect(readiness['503']).toMatchObject({ content: readinessBody });
      expect(readiness['500']).toMatchObject({ content: ERROR_SCHEMA });

      const schemas = document.components.schemas;
      // Every schema of the document: a new DTO is added here on purpose.
      expect(Object.keys(schemas).sort()).toEqual([
        'AddCartItemDto',
        'AdhaCutResponseDto',
        'AdhaCuttingStyleListResponseDto',
        'AdhaDayDto',
        'AdhaDayResponseDto',
        'AdhaPhase',
        'AdhaSeasonResponseDto',
        'AdhaSlotDto',
        'AdhaSlotResponseDto',
        'AdhaUpdatedByResponseDto',
        'AdjustPointsDto',
        'AdjustWalletDto',
        'AdminArea',
        'AdminCancelOrderDto',
        'AdminCharityContributionPageResponseDto',
        'AdminCharityContributionResponseDto',
        'AdminComplaintPageResponseDto',
        'AdminComplaintResponseDto',
        'AdminCustomerPageResponseDto',
        'AdminCustomerResponseDto',
        'AdminCustomerSummaryResponseDto',
        'AdminDashboardKpisResponseDto',
        'AdminDashboardOverviewResponseDto',
        'AdminMeResponseDto',
        'AdminOccasionCountsResponseDto',
        'AdminOccasionCustomerResponseDto',
        'AdminOccasionPageResponseDto',
        'AdminOccasionQuoteResponseDto',
        'AdminOccasionResponseDto',
        'AdminOccasionStaffResponseDto',
        'AdminOccasionSummaryResponseDto',
        'AdminRatingPageResponseDto',
        'AdminRatingResponseDto',
        'AdminRefundReturnedOrderDto',
        'AdminVendorPageResponseDto',
        'AdminVendorResponseDto',
        'ApplyCouponDto',
        'AssignComplaintDto',
        'AssignShipmentDto',
        'AuditActorResponseDto',
        'AuditChangeResponseDto',
        'AuditEntityResponseDto',
        'AuditLogEntryDetailResponseDto',
        'AuditLogEntryResponseDto',
        'AuditLogPageResponseDto',
        'AuthTokensResponseDto',
        'BannerListResponseDto',
        'BannerResponseDto',
        'CampaignAudienceResponseDto',
        'CampaignLinkDto',
        'CampaignPageResponseDto',
        'CampaignResponseDto',
        'CampaignSegmentDto',
        'CampaignSegmentResponseDto',
        'CampaignSkippedResponseDto',
        'CampaignStatsResponseDto',
        'CancelOccasionRequestDto',
        'CancelOrderDto',
        'CancellationQuoteResponseDto',
        'CardRefundToWalletResponseDto',
        'CartCouponResponseDto',
        'CartFulfilmentResponseDto',
        'CartIssueResponseDto',
        'CartItemInputDto',
        'CartLineResponseDto',
        'CartResponseDto',
        'CartVendorResponseDto',
        'ChangeProductPricesDto',
        'ChangeShipmentStatusDto',
        'CharityAnimal',
        'CharityContributionPageResponseDto',
        'CharityContributionResponseDto',
        'CharityContributionStatus',
        'CharityContributionWithPaymentResponseDto',
        'CharityIntention',
        'CharityProofResponseDto',
        'CharityReportResponseDto',
        'CharitySacrificePageResponseDto',
        'CharitySacrificeResponseDto',
        'CharitySacrificeStatus',
        'CharitySettingsResponseDto',
        'CharityStatsResponseDto',
        'CheckoutDayListResponseDto',
        'CheckoutDayResponseDto',
        'ClientSettingsResponseDto',
        'ClosedDayDto',
        'CmsLinkDto',
        'CmsLinkResponseDto',
        'CodOutstandingItemResponseDto',
        'CodOutstandingResponseDto',
        'CodReportResponseDto',
        'CodSettingsDto',
        'CodSettlementResponseDto',
        'CommissionDto',
        'ComplaintAssigneeResponseDto',
        'ComplaintCustomerResponseDto',
        'ComplaintOrderResponseDto',
        'ComplaintPageResponseDto',
        'ComplaintResponseDto',
        'CouponPageResponseDto',
        'CouponResponseDto',
        'CouponUsageResponseDto',
        'CoverageCheckResponseDto',
        'CoverageCitiesResponseDto',
        'CoverageZonePageResponseDto',
        'CoverageZoneResponseDto',
        'CoveringZoneResponseDto',
        'CreateBannerDto',
        'CreateCampaignDto',
        'CreateCharityContributionDto',
        'CreateCharitySacrificeDto',
        'CreateCodSettlementDto',
        'CreateComplaintDto',
        'CreateCouponDto',
        'CreateCoverageZoneDto',
        'CreateCustomerAddressDto',
        'CreateCuttingPackagingIncompatibilityDto',
        'CreateOccasionRequestDto',
        'CreateOfferStoryDto',
        'CreatePaymentDto',
        'CreatePopupDto',
        'CreateProductDto',
        'CreateRatingDto',
        'CreateReferenceItemDto',
        'CreateRoleDto',
        'CreateStaffDto',
        'CreateStoryDto',
        'CustomerAddressListResponseDto',
        'CustomerAddressResponseDto',
        'CustomerMeResponseDto',
        'CustomerProfileResponseDto',
        'CutoffRuleDto',
        'CutoffsDto',
        'CuttingPackagingIncompatibilityPageResponseDto',
        'CuttingPackagingIncompatibilityResponseDto',
        'CuttingPriceDto',
        'DashboardAmountKpiResponseDto',
        'DashboardAttentionResponseDto',
        'DashboardCountKpiResponseDto',
        'DashboardDayOrdersResponseDto',
        'DashboardOnTimeKpiResponseDto',
        'DashboardStatusSplitResponseDto',
        'DashboardTopProductResponseDto',
        'DashboardTopVendorResponseDto',
        'DefaultCapacityDto',
        'DeviceResponseDto',
        'EarningsTotalsResponseDto',
        'ErrorCode',
        'ErrorResponseDto',
        'EstimateOccasionDto',
        'ExecuteCharitySacrificeDto',
        'FeatureFlagsResponseDto',
        'FieldErrorDto',
        'FinanceExportResponseDto',
        'FinanceSettingsResponseDto',
        'FinanceSummaryResponseDto',
        'FreshnessMediaResponseDto',
        'FreshnessResponseDto',
        'FulfilmentMethod',
        'GeoJsonPolygonDto',
        'GeoPointDto',
        'HideRatingDto',
        'IncompatiblePairResponseDto',
        'LedgerEntryPageResponseDto',
        'LedgerEntryResponseDto',
        'LinkTargetListResponseDto',
        'LinkTargetResponseDto',
        'LivenessResponseDto',
        'LocalizedDescriptionDto',
        'LocalizedNameDto',
        'LocalizedTextResponseDto',
        'LoyaltySettingsResponseDto',
        'LoyaltySummaryResponseDto',
        'LoyaltyTier',
        'LoyaltyTierResponseDto',
        'LoyaltyTiersResponseDto',
        'MarkPayoutPaidDto',
        'MarketingConsentResponseDto',
        'MediaFileResponseDto',
        'MergeCartDto',
        'MergeCartResponseDto',
        'NamedReferenceListResponseDto',
        'NamedReferenceResponseDto',
        'NextPayoutResponseDto',
        'NotificationDataDto',
        'NotificationLinkDto',
        'NotificationPageDto',
        'NotificationResponseDto',
        'OccasionActorType',
        'OccasionAddressResponseDto',
        'OccasionAdminAction',
        'OccasionAvailabilityResponseDto',
        'OccasionBalanceMethod',
        'OccasionBreakdownEntryResponseDto',
        'OccasionBreakdownKind',
        'OccasionCookDishResponseDto',
        'OccasionCustomerAction',
        'OccasionDayResponseDto',
        'OccasionDayStatus',
        'OccasionEstimateResponseDto',
        'OccasionEstimateReviewReason',
        'OccasionFulfilment',
        'OccasionLineInputDto',
        'OccasionLineResponseDto',
        'OccasionLineSizeResponseDto',
        'OccasionListItemResponseDto',
        'OccasionNamedResponseDto',
        'OccasionOnlineMethod',
        'OccasionPageResponseDto',
        'OccasionPayPart',
        'OccasionPaymentMethod',
        'OccasionPaymentPartKind',
        'OccasionPaymentPartResponseDto',
        'OccasionPaymentPartStatus',
        'OccasionPickupPointResponseDto',
        'OccasionProductsResponseDto',
        'OccasionQuoteResponseDto',
        'OccasionRefundDestination',
        'OccasionRefundResponseDto',
        'OccasionRefundStatus',
        'OccasionRefundTo',
        'OccasionRequestStatus',
        'OccasionResponseDto',
        'OccasionReviewReason',
        'OccasionSettingsResponseDto',
        'OccasionTimelineActorResponseDto',
        'OccasionTimelineEntryResponseDto',
        'OccasionTimelineKind',
        'OccasionTypeRefResponseDto',
        'OccasionTypeResponseDto',
        'OccasionTypesResponseDto',
        'OccasionWithPaymentResponseDto',
        'OperationsSettingsResponseDto',
        'OptionalLocalizedTextResponseDto',
        'OrderAddressResponseDto',
        'OrderBoardColumnResponseDto',
        'OrderBoardResponseDto',
        'OrderCourierResponseDto',
        'OrderCustomerResponseDto',
        'OrderExportResponseDto',
        'OrderHistoryEntryResponseDto',
        'OrderItemResponseDto',
        'OrderItemSizeResponseDto',
        'OrderOptionResponseDto',
        'OrderPageResponseDto',
        'OrderPaymentSummaryResponseDto',
        'OrderRefundResponseDto',
        'OrderResponseDto',
        'OrderStatus',
        'OrderSummaryResponseDto',
        'OrderTimelineEntryResponseDto',
        'OrderTimelineKind',
        'OrderType',
        'OrderVendorResponseDto',
        'OrderWithPaymentResponseDto',
        'OrderingPauseResponseDto',
        'OtpRequestedResponseDto',
        'PackagingPriceDto',
        'PageListResponseDto',
        'PageResponseDto',
        'PayOccasionDto',
        'PaymentMethod',
        'PaymentMethodListResponseDto',
        'PaymentMethodOptionResponseDto',
        'PaymentNextActionResponseDto',
        'PaymentOccasionPart',
        'PaymentResponseDto',
        'PaymentStatus',
        'PaymentWebhookAckResponseDto',
        'PayoutAccountResponseDto',
        'PayoutActorResponseDto',
        'PayoutPageResponseDto',
        'PayoutResponseDto',
        'PickupPointResponseDto',
        'PlaceOrderDto',
        'PointsBonusActionResponseDto',
        'PointsResponseDto',
        'PointsTransactionPageResponseDto',
        'PointsTransactionResponseDto',
        'PointsTransactionType',
        'PopupListResponseDto',
        'PopupResponseDto',
        'PreviewCampaignAudienceDto',
        'PrincipalResponseDto',
        'ProductCardPageResponseDto',
        'ProductCardResponseDto',
        'ProductChangeRequestPageResponseDto',
        'ProductChangeRequestResponseDto',
        'ProductContentDto',
        'ProductContentResponseDto',
        'ProductCuttingDto',
        'ProductCuttingResponseDto',
        'ProductImageResponseDto',
        'ProductPackagingDto',
        'ProductPackagingResponseDto',
        'ProductResponseDto',
        'ProductSizeDto',
        'ProductSizeResponseDto',
        'ProductVendorResponseDto',
        'PublicAdhaDayResponseDto',
        'PublicAdhaSeasonResponseDto',
        'PublicAdhaSlotResponseDto',
        'PublicBannerListResponseDto',
        'PublicBannerResponseDto',
        'PublicCategoryListResponseDto',
        'PublicPopupListResponseDto',
        'PublicPopupResponseDto',
        'PublicProductCuttingResponseDto',
        'PublicProductResponseDto',
        'PublicProductSizeResponseDto',
        'PublicStoryPageResponseDto',
        'PublicStoryResponseDto',
        'PublicVendorPageResponseDto',
        'PublicVendorResponseDto',
        'PutFreshnessDto',
        'QuoteOccasionDto',
        'RatingResponseDto',
        'RatingSummaryResponseDto',
        'ReadinessChecksDto',
        'ReadinessResponseDto',
        'ReasonDto',
        'ReferenceItemPageResponseDto',
        'ReferenceItemResponseDto',
        'RefreshTokenDto',
        'RegisterDeviceDto',
        'RejectComplaintDto',
        'RejectProductDto',
        'ReplaceAdhaSeasonDto',
        'RequestAdminUploadDto',
        'RequestCustomerUploadDto',
        'RequestOccasionChangeDto',
        'RequestOtpDto',
        'RequestVendorUploadDto',
        'RescheduleDayListResponseDto',
        'RescheduleDeliveryDto',
        'ResolveComplaintDto',
        'ReviewPageResponseDto',
        'ReviewQueueItemResponseDto',
        'ReviewQueuePageResponseDto',
        'ReviewQueueStatus',
        'ReviewResponseDto',
        'ReviewedSubmissionDto',
        'RolePageResponseDto',
        'RoleResponseDto',
        'SalesReportResponseDto',
        'SalesReportRowResponseDto',
        'SendCampaignDto',
        'SetCartFulfilmentDto',
        'SetMarketingConsentDto',
        'SetOrderingPauseDto',
        'SetProductAvailabilityDto',
        'SetProductFulfilmentDto',
        'SetVendorCapacityDto',
        'SetVendorDayCapacityDto',
        'ShipmentHistoryResponseDto',
        'ShipmentPageResponseDto',
        'ShipmentResponseDto',
        'ShipmentStatus',
        'SignedInResponseDto',
        'SizeAvailabilityDto',
        'SizePriceDto',
        'StaffPageResponseDto',
        'StaffResponseDto',
        'StaffRoleResponseDto',
        'StartPreparingOrderDto',
        'StoryAuthorType',
        'StoryCountsResponseDto',
        'StoryGroupResponseDto',
        'StoryGroupsResponseDto',
        'StoryLinkDto',
        'StoryLinkKind',
        'StoryLinkResponseDto',
        'StoryModeration',
        'StoryPageResponseDto',
        'StoryResponseDto',
        'StorySettingsResponseDto',
        'StoryVendorResponseDto',
        'SubmitVendorApplicationDto',
        'SupportContactsDto',
        'SupportContactsResponseDto',
        'TimeWindowDto',
        'TransitionOrderDto',
        'UnreadCountDto',
        'UpdateBannerDto',
        'UpdateCampaignDto',
        'UpdateCartItemDto',
        'UpdateCharitySettingsDto',
        'UpdateComplaintDto',
        'UpdateCouponDto',
        'UpdateCoverageZoneDto',
        'UpdateCustomerAddressDto',
        'UpdateCustomerProfileDto',
        'UpdateFeatureFlagsDto',
        'UpdateFinanceSettingsDto',
        'UpdateLoyaltySettingsDto',
        'UpdateLoyaltyTiersDto',
        'UpdateOccasionSettingsDto',
        'UpdateOperationsSettingsDto',
        'UpdateOrderInternalNoteDto',
        'UpdatePageDto',
        'UpdatePopupDto',
        'UpdateReferenceItemDto',
        'UpdateRoleDto',
        'UpdateStaffDto',
        'UpdateStorySettingsDto',
        'UpdateVendorProfileAsAdminDto',
        'UpdateVendorProfileDto',
        'UploadTicketResponseDto',
        'VatReportResponseDto',
        'VatReportRowResponseDto',
        'VendorApplicationDetailResponseDto',
        'VendorApplicationDocumentDto',
        'VendorApplicationDocumentLinkResponseDto',
        'VendorApplicationDocumentResponseDto',
        'VendorApplicationPageResponseDto',
        'VendorApplicationResponseDto',
        'VendorBalancePageResponseDto',
        'VendorBalanceResponseDto',
        'VendorCapacityDayResponseDto',
        'VendorCapacityResponseDto',
        'VendorCommissionChangePageResponseDto',
        'VendorCommissionChangeResponseDto',
        'VendorDashboardOverviewResponseDto',
        'VendorEarningsResponseDto',
        'VendorIncompatibilityListResponseDto',
        'VendorIncompatibilityResponseDto',
        'VendorProfileResponseDto',
        'VerifyOtpDto',
        'WalletResponseDto',
        'WalletTransactionPageResponseDto',
        'WalletTransactionResponseDto',
      ]);
      expect(schemas.ErrorResponseDto).toMatchObject({
        required: ['code', 'message', 'requestId'],
      });
      expect(schemas.ReadinessResponseDto).toMatchObject({
        properties: {
          status: { enum: ['ok', 'unavailable'] },
          // A described nested DTO is written as allOf around its reference.
          checks: {
            allOf: [{ $ref: '#/components/schemas/ReadinessChecksDto' }],
          },
        },
      });
    });

    it('serves the same document as the committed openapi.json', () => {
      const committed = JSON.parse(
        readFileSync(join(__dirname, '..', 'openapi.json'), 'utf8'),
      ) as unknown;
      expect(document).toEqual(committed);
    });
  });

  describe('in production', () => {
    it('is not served when API_DOCS_ENABLED is not set', async () => {
      app = await createHttpApp({
        http: buildHttpConfig({
          ...loadEnv(),
          NODE_ENV: 'production',
          API_DOCS_ENABLED: undefined,
        }),
      });
      await request(app.getHttpServer()).get('/docs-json').expect(404);
      await request(app.getHttpServer()).get('/docs').expect(404);
      // The API itself is unaffected.
      await request(app.getHttpServer()).get('/v1/health').expect(200);
    });

    it('is served when API_DOCS_ENABLED=true', async () => {
      app = await createHttpApp({
        http: buildHttpConfig({
          ...loadEnv(),
          NODE_ENV: 'production',
          API_DOCS_ENABLED: true,
        }),
      });
      await request(app.getHttpServer()).get('/docs-json').expect(200);
    });
  });
});
