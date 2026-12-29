//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

import 'package:dio/dio.dart';
import 'package:jazla_api/src/auth/api_key_auth.dart';
import 'package:jazla_api/src/auth/basic_auth.dart';
import 'package:jazla_api/src/auth/bearer_auth.dart';
import 'package:jazla_api/src/auth/oauth.dart';
import 'package:jazla_api/src/api/admin_account_api.dart';
import 'package:jazla_api/src/api/admin_adha_api.dart';
import 'package:jazla_api/src/api/admin_audit_log_api.dart';
import 'package:jazla_api/src/api/admin_campaigns_api.dart';
import 'package:jazla_api/src/api/admin_catalog_lists_api.dart';
import 'package:jazla_api/src/api/admin_charity_api.dart';
import 'package:jazla_api/src/api/admin_complaints_api.dart';
import 'package:jazla_api/src/api/admin_content_api.dart';
import 'package:jazla_api/src/api/admin_cooking_jobs_api.dart';
import 'package:jazla_api/src/api/admin_coupons_api.dart';
import 'package:jazla_api/src/api/admin_coverage_zones_api.dart';
import 'package:jazla_api/src/api/admin_customers_api.dart';
import 'package:jazla_api/src/api/admin_dashboard_api.dart';
import 'package:jazla_api/src/api/admin_delivery_api.dart';
import 'package:jazla_api/src/api/admin_dishes_api.dart';
import 'package:jazla_api/src/api/admin_feed_api.dart';
import 'package:jazla_api/src/api/admin_feed_moderation_api.dart';
import 'package:jazla_api/src/api/admin_finance_api.dart';
import 'package:jazla_api/src/api/admin_kitchens_api.dart';
import 'package:jazla_api/src/api/admin_loyalty_api.dart';
import 'package:jazla_api/src/api/admin_media_api.dart';
import 'package:jazla_api/src/api/admin_occasions_api.dart';
import 'package:jazla_api/src/api/admin_operations_settings_api.dart';
import 'package:jazla_api/src/api/admin_orders_api.dart';
import 'package:jazla_api/src/api/admin_product_change_requests_api.dart';
import 'package:jazla_api/src/api/admin_products_api.dart';
import 'package:jazla_api/src/api/admin_ratings_api.dart';
import 'package:jazla_api/src/api/admin_staff_api.dart';
import 'package:jazla_api/src/api/admin_stories_api.dart';
import 'package:jazla_api/src/api/admin_vendor_applications_api.dart';
import 'package:jazla_api/src/api/admin_vendor_capacity_api.dart';
import 'package:jazla_api/src/api/admin_vendors_api.dart';
import 'package:jazla_api/src/api/admin_visits_api.dart';
import 'package:jazla_api/src/api/admin_wallets_api.dart';
import 'package:jazla_api/src/api/customer_account_api.dart';
import 'package:jazla_api/src/api/customer_addresses_api.dart';
import 'package:jazla_api/src/api/customer_animals_api.dart';
import 'package:jazla_api/src/api/customer_cart_api.dart';
import 'package:jazla_api/src/api/customer_charity_api.dart';
import 'package:jazla_api/src/api/customer_chat_api.dart';
import 'package:jazla_api/src/api/customer_checkout_api.dart';
import 'package:jazla_api/src/api/customer_complaints_api.dart';
import 'package:jazla_api/src/api/customer_content_api.dart';
import 'package:jazla_api/src/api/customer_feed_api.dart';
import 'package:jazla_api/src/api/customer_loyalty_api.dart';
import 'package:jazla_api/src/api/customer_media_api.dart';
import 'package:jazla_api/src/api/customer_notifications_api.dart';
import 'package:jazla_api/src/api/customer_occasions_api.dart';
import 'package:jazla_api/src/api/customer_orders_api.dart';
import 'package:jazla_api/src/api/customer_profile_api.dart';
import 'package:jazla_api/src/api/customer_ratings_api.dart';
import 'package:jazla_api/src/api/customer_reports_api.dart';
import 'package:jazla_api/src/api/customer_scheduling_api.dart';
import 'package:jazla_api/src/api/customer_stories_api.dart';
import 'package:jazla_api/src/api/customer_vendor_applications_api.dart';
import 'package:jazla_api/src/api/customer_visits_api.dart';
import 'package:jazla_api/src/api/customer_wallet_api.dart';
import 'package:jazla_api/src/api/health_api.dart';
import 'package:jazla_api/src/api/kitchen_account_api.dart';
import 'package:jazla_api/src/api/kitchen_jobs_api.dart';
import 'package:jazla_api/src/api/public_adha_api.dart';
import 'package:jazla_api/src/api/public_auth_api.dart';
import 'package:jazla_api/src/api/public_catalog_api.dart';
import 'package:jazla_api/src/api/public_charity_api.dart';
import 'package:jazla_api/src/api/public_content_api.dart';
import 'package:jazla_api/src/api/public_coverage_api.dart';
import 'package:jazla_api/src/api/public_feed_api.dart';
import 'package:jazla_api/src/api/public_occasions_api.dart';
import 'package:jazla_api/src/api/public_reviews_api.dart';
import 'package:jazla_api/src/api/public_settings_api.dart';
import 'package:jazla_api/src/api/public_stories_api.dart';
import 'package:jazla_api/src/api/public_vendors_api.dart';
import 'package:jazla_api/src/api/public_visits_api.dart';
import 'package:jazla_api/src/api/vendor_account_api.dart';
import 'package:jazla_api/src/api/vendor_animals_api.dart';
import 'package:jazla_api/src/api/vendor_catalog_lists_api.dart';
import 'package:jazla_api/src/api/vendor_dashboard_api.dart';
import 'package:jazla_api/src/api/vendor_delivery_api.dart';
import 'package:jazla_api/src/api/vendor_earnings_api.dart';
import 'package:jazla_api/src/api/vendor_media_api.dart';
import 'package:jazla_api/src/api/vendor_orders_api.dart';
import 'package:jazla_api/src/api/vendor_products_api.dart';
import 'package:jazla_api/src/api/vendor_profile_api.dart';
import 'package:jazla_api/src/api/vendor_schedule_api.dart';
import 'package:jazla_api/src/api/vendor_stories_api.dart';
import 'package:jazla_api/src/api/vendor_visits_api.dart';
import 'package:jazla_api/src/api/webhooks_payments_api.dart';

class JazlaApi {
  static const String basePath = r'http://localhost';

  final Dio dio;
  JazlaApi({
    Dio? dio,
    String? basePathOverride,
    List<Interceptor>? interceptors,
  })  : 
        this.dio = dio ??
            Dio(BaseOptions(
              baseUrl: basePathOverride ?? basePath,
              connectTimeout: const Duration(milliseconds: 5000),
              receiveTimeout: const Duration(milliseconds: 3000),
            )) {
    if (interceptors == null) {
      this.dio.interceptors.addAll([
        OAuthInterceptor(),
        BasicAuthInterceptor(),
        BearerAuthInterceptor(),
        ApiKeyAuthInterceptor(),
      ]);
    } else {
      this.dio.interceptors.addAll(interceptors);
    }
  }

  void setOAuthToken(String name, String token) {
    if (this.dio.interceptors.any((i) => i is OAuthInterceptor)) {
      (this.dio.interceptors.firstWhere((i) => i is OAuthInterceptor) as OAuthInterceptor).tokens[name] = token;
    }
  }

  void setBearerAuth(String name, String token) {
    if (this.dio.interceptors.any((i) => i is BearerAuthInterceptor)) {
      (this.dio.interceptors.firstWhere((i) => i is BearerAuthInterceptor) as BearerAuthInterceptor).tokens[name] = token;
    }
  }

  void setBasicAuth(String name, String username, String password) {
    if (this.dio.interceptors.any((i) => i is BasicAuthInterceptor)) {
      (this.dio.interceptors.firstWhere((i) => i is BasicAuthInterceptor) as BasicAuthInterceptor).authInfo[name] = BasicAuthInfo(username, password);
    }
  }

  void setApiKey(String name, String apiKey) {
    if (this.dio.interceptors.any((i) => i is ApiKeyAuthInterceptor)) {
      (this.dio.interceptors.firstWhere((element) => element is ApiKeyAuthInterceptor) as ApiKeyAuthInterceptor).apiKeys[name] = apiKey;
    }
  }

  /// Get AdminAccountApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminAccountApi getAdminAccountApi() {
    return AdminAccountApi(dio);
  }

  /// Get AdminAdhaApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminAdhaApi getAdminAdhaApi() {
    return AdminAdhaApi(dio);
  }

  /// Get AdminAuditLogApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminAuditLogApi getAdminAuditLogApi() {
    return AdminAuditLogApi(dio);
  }

  /// Get AdminCampaignsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminCampaignsApi getAdminCampaignsApi() {
    return AdminCampaignsApi(dio);
  }

  /// Get AdminCatalogListsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminCatalogListsApi getAdminCatalogListsApi() {
    return AdminCatalogListsApi(dio);
  }

  /// Get AdminCharityApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminCharityApi getAdminCharityApi() {
    return AdminCharityApi(dio);
  }

  /// Get AdminComplaintsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminComplaintsApi getAdminComplaintsApi() {
    return AdminComplaintsApi(dio);
  }

  /// Get AdminContentApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminContentApi getAdminContentApi() {
    return AdminContentApi(dio);
  }

  /// Get AdminCookingJobsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminCookingJobsApi getAdminCookingJobsApi() {
    return AdminCookingJobsApi(dio);
  }

  /// Get AdminCouponsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminCouponsApi getAdminCouponsApi() {
    return AdminCouponsApi(dio);
  }

  /// Get AdminCoverageZonesApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminCoverageZonesApi getAdminCoverageZonesApi() {
    return AdminCoverageZonesApi(dio);
  }

  /// Get AdminCustomersApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminCustomersApi getAdminCustomersApi() {
    return AdminCustomersApi(dio);
  }

  /// Get AdminDashboardApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminDashboardApi getAdminDashboardApi() {
    return AdminDashboardApi(dio);
  }

  /// Get AdminDeliveryApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminDeliveryApi getAdminDeliveryApi() {
    return AdminDeliveryApi(dio);
  }

  /// Get AdminDishesApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminDishesApi getAdminDishesApi() {
    return AdminDishesApi(dio);
  }

  /// Get AdminFeedApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminFeedApi getAdminFeedApi() {
    return AdminFeedApi(dio);
  }

  /// Get AdminFeedModerationApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminFeedModerationApi getAdminFeedModerationApi() {
    return AdminFeedModerationApi(dio);
  }

  /// Get AdminFinanceApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminFinanceApi getAdminFinanceApi() {
    return AdminFinanceApi(dio);
  }

  /// Get AdminKitchensApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminKitchensApi getAdminKitchensApi() {
    return AdminKitchensApi(dio);
  }

  /// Get AdminLoyaltyApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminLoyaltyApi getAdminLoyaltyApi() {
    return AdminLoyaltyApi(dio);
  }

  /// Get AdminMediaApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminMediaApi getAdminMediaApi() {
    return AdminMediaApi(dio);
  }

  /// Get AdminOccasionsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminOccasionsApi getAdminOccasionsApi() {
    return AdminOccasionsApi(dio);
  }

  /// Get AdminOperationsSettingsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminOperationsSettingsApi getAdminOperationsSettingsApi() {
    return AdminOperationsSettingsApi(dio);
  }

  /// Get AdminOrdersApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminOrdersApi getAdminOrdersApi() {
    return AdminOrdersApi(dio);
  }

  /// Get AdminProductChangeRequestsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminProductChangeRequestsApi getAdminProductChangeRequestsApi() {
    return AdminProductChangeRequestsApi(dio);
  }

  /// Get AdminProductsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminProductsApi getAdminProductsApi() {
    return AdminProductsApi(dio);
  }

  /// Get AdminRatingsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminRatingsApi getAdminRatingsApi() {
    return AdminRatingsApi(dio);
  }

  /// Get AdminStaffApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminStaffApi getAdminStaffApi() {
    return AdminStaffApi(dio);
  }

  /// Get AdminStoriesApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminStoriesApi getAdminStoriesApi() {
    return AdminStoriesApi(dio);
  }

  /// Get AdminVendorApplicationsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminVendorApplicationsApi getAdminVendorApplicationsApi() {
    return AdminVendorApplicationsApi(dio);
  }

  /// Get AdminVendorCapacityApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminVendorCapacityApi getAdminVendorCapacityApi() {
    return AdminVendorCapacityApi(dio);
  }

  /// Get AdminVendorsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminVendorsApi getAdminVendorsApi() {
    return AdminVendorsApi(dio);
  }

  /// Get AdminVisitsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminVisitsApi getAdminVisitsApi() {
    return AdminVisitsApi(dio);
  }

  /// Get AdminWalletsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  AdminWalletsApi getAdminWalletsApi() {
    return AdminWalletsApi(dio);
  }

  /// Get CustomerAccountApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerAccountApi getCustomerAccountApi() {
    return CustomerAccountApi(dio);
  }

  /// Get CustomerAddressesApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerAddressesApi getCustomerAddressesApi() {
    return CustomerAddressesApi(dio);
  }

  /// Get CustomerAnimalsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerAnimalsApi getCustomerAnimalsApi() {
    return CustomerAnimalsApi(dio);
  }

  /// Get CustomerCartApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerCartApi getCustomerCartApi() {
    return CustomerCartApi(dio);
  }

  /// Get CustomerCharityApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerCharityApi getCustomerCharityApi() {
    return CustomerCharityApi(dio);
  }

  /// Get CustomerChatApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerChatApi getCustomerChatApi() {
    return CustomerChatApi(dio);
  }

  /// Get CustomerCheckoutApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerCheckoutApi getCustomerCheckoutApi() {
    return CustomerCheckoutApi(dio);
  }

  /// Get CustomerComplaintsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerComplaintsApi getCustomerComplaintsApi() {
    return CustomerComplaintsApi(dio);
  }

  /// Get CustomerContentApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerContentApi getCustomerContentApi() {
    return CustomerContentApi(dio);
  }

  /// Get CustomerFeedApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerFeedApi getCustomerFeedApi() {
    return CustomerFeedApi(dio);
  }

  /// Get CustomerLoyaltyApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerLoyaltyApi getCustomerLoyaltyApi() {
    return CustomerLoyaltyApi(dio);
  }

  /// Get CustomerMediaApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerMediaApi getCustomerMediaApi() {
    return CustomerMediaApi(dio);
  }

  /// Get CustomerNotificationsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerNotificationsApi getCustomerNotificationsApi() {
    return CustomerNotificationsApi(dio);
  }

  /// Get CustomerOccasionsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerOccasionsApi getCustomerOccasionsApi() {
    return CustomerOccasionsApi(dio);
  }

  /// Get CustomerOrdersApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerOrdersApi getCustomerOrdersApi() {
    return CustomerOrdersApi(dio);
  }

  /// Get CustomerProfileApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerProfileApi getCustomerProfileApi() {
    return CustomerProfileApi(dio);
  }

  /// Get CustomerRatingsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerRatingsApi getCustomerRatingsApi() {
    return CustomerRatingsApi(dio);
  }

  /// Get CustomerReportsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerReportsApi getCustomerReportsApi() {
    return CustomerReportsApi(dio);
  }

  /// Get CustomerSchedulingApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerSchedulingApi getCustomerSchedulingApi() {
    return CustomerSchedulingApi(dio);
  }

  /// Get CustomerStoriesApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerStoriesApi getCustomerStoriesApi() {
    return CustomerStoriesApi(dio);
  }

  /// Get CustomerVendorApplicationsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerVendorApplicationsApi getCustomerVendorApplicationsApi() {
    return CustomerVendorApplicationsApi(dio);
  }

  /// Get CustomerVisitsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerVisitsApi getCustomerVisitsApi() {
    return CustomerVisitsApi(dio);
  }

  /// Get CustomerWalletApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  CustomerWalletApi getCustomerWalletApi() {
    return CustomerWalletApi(dio);
  }

  /// Get HealthApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  HealthApi getHealthApi() {
    return HealthApi(dio);
  }

  /// Get KitchenAccountApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  KitchenAccountApi getKitchenAccountApi() {
    return KitchenAccountApi(dio);
  }

  /// Get KitchenJobsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  KitchenJobsApi getKitchenJobsApi() {
    return KitchenJobsApi(dio);
  }

  /// Get PublicAdhaApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  PublicAdhaApi getPublicAdhaApi() {
    return PublicAdhaApi(dio);
  }

  /// Get PublicAuthApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  PublicAuthApi getPublicAuthApi() {
    return PublicAuthApi(dio);
  }

  /// Get PublicCatalogApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  PublicCatalogApi getPublicCatalogApi() {
    return PublicCatalogApi(dio);
  }

  /// Get PublicCharityApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  PublicCharityApi getPublicCharityApi() {
    return PublicCharityApi(dio);
  }

  /// Get PublicContentApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  PublicContentApi getPublicContentApi() {
    return PublicContentApi(dio);
  }

  /// Get PublicCoverageApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  PublicCoverageApi getPublicCoverageApi() {
    return PublicCoverageApi(dio);
  }

  /// Get PublicFeedApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  PublicFeedApi getPublicFeedApi() {
    return PublicFeedApi(dio);
  }

  /// Get PublicOccasionsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  PublicOccasionsApi getPublicOccasionsApi() {
    return PublicOccasionsApi(dio);
  }

  /// Get PublicReviewsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  PublicReviewsApi getPublicReviewsApi() {
    return PublicReviewsApi(dio);
  }

  /// Get PublicSettingsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  PublicSettingsApi getPublicSettingsApi() {
    return PublicSettingsApi(dio);
  }

  /// Get PublicStoriesApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  PublicStoriesApi getPublicStoriesApi() {
    return PublicStoriesApi(dio);
  }

  /// Get PublicVendorsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  PublicVendorsApi getPublicVendorsApi() {
    return PublicVendorsApi(dio);
  }

  /// Get PublicVisitsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  PublicVisitsApi getPublicVisitsApi() {
    return PublicVisitsApi(dio);
  }

  /// Get VendorAccountApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  VendorAccountApi getVendorAccountApi() {
    return VendorAccountApi(dio);
  }

  /// Get VendorAnimalsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  VendorAnimalsApi getVendorAnimalsApi() {
    return VendorAnimalsApi(dio);
  }

  /// Get VendorCatalogListsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  VendorCatalogListsApi getVendorCatalogListsApi() {
    return VendorCatalogListsApi(dio);
  }

  /// Get VendorDashboardApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  VendorDashboardApi getVendorDashboardApi() {
    return VendorDashboardApi(dio);
  }

  /// Get VendorDeliveryApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  VendorDeliveryApi getVendorDeliveryApi() {
    return VendorDeliveryApi(dio);
  }

  /// Get VendorEarningsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  VendorEarningsApi getVendorEarningsApi() {
    return VendorEarningsApi(dio);
  }

  /// Get VendorMediaApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  VendorMediaApi getVendorMediaApi() {
    return VendorMediaApi(dio);
  }

  /// Get VendorOrdersApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  VendorOrdersApi getVendorOrdersApi() {
    return VendorOrdersApi(dio);
  }

  /// Get VendorProductsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  VendorProductsApi getVendorProductsApi() {
    return VendorProductsApi(dio);
  }

  /// Get VendorProfileApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  VendorProfileApi getVendorProfileApi() {
    return VendorProfileApi(dio);
  }

  /// Get VendorScheduleApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  VendorScheduleApi getVendorScheduleApi() {
    return VendorScheduleApi(dio);
  }

  /// Get VendorStoriesApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  VendorStoriesApi getVendorStoriesApi() {
    return VendorStoriesApi(dio);
  }

  /// Get VendorVisitsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  VendorVisitsApi getVendorVisitsApi() {
    return VendorVisitsApi(dio);
  }

  /// Get WebhooksPaymentsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  WebhooksPaymentsApi getWebhooksPaymentsApi() {
    return WebhooksPaymentsApi(dio);
  }
}
