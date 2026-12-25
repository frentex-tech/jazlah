// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_me_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminMeResponseDto _$AdminMeResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminMeResponseDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'userId',
          'phone',
          'audience',
          'organisationId',
          'sessionId',
          'isOwner',
          'permissions',
          'platformVendorId',
        ],
      );
      final val = AdminMeResponseDto(
        userId: $checkedConvert('userId', (v) => v as String),
        phone: $checkedConvert('phone', (v) => v as String),
        audience: $checkedConvert(
          'audience',
          (v) => $enumDecode(
            _$AdminMeResponseDtoAudienceEnumEnumMap,
            v,
            unknownValue: AdminMeResponseDtoAudienceEnum.unknownDefaultOpenApi,
          ),
        ),
        organisationId: $checkedConvert('organisationId', (v) => v as String?),
        sessionId: $checkedConvert('sessionId', (v) => v as String),
        isOwner: $checkedConvert('isOwner', (v) => v as bool),
        permissions: $checkedConvert(
          'permissions',
          (v) => (v as List<dynamic>)
              .map((e) => $enumDecode(_$AdminAreaEnumMap, e))
              .toList(),
        ),
        platformVendorId: $checkedConvert(
          'platformVendorId',
          (v) => v as String?,
        ),
      );
      return val;
    });

Map<String, dynamic> _$AdminMeResponseDtoToJson(AdminMeResponseDto instance) =>
    <String, dynamic>{
      'userId': instance.userId,
      'phone': instance.phone,
      'audience': _$AdminMeResponseDtoAudienceEnumEnumMap[instance.audience]!,
      'organisationId': instance.organisationId,
      'sessionId': instance.sessionId,
      'isOwner': instance.isOwner,
      'permissions': instance.permissions
          .map((e) => _$AdminAreaEnumMap[e]!)
          .toList(),
      'platformVendorId': instance.platformVendorId,
    };

const _$AdminMeResponseDtoAudienceEnumEnumMap = {
  AdminMeResponseDtoAudienceEnum.customer: 'customer',
  AdminMeResponseDtoAudienceEnum.vendor: 'vendor',
  AdminMeResponseDtoAudienceEnum.kitchen: 'kitchen',
  AdminMeResponseDtoAudienceEnum.admin: 'admin',
  AdminMeResponseDtoAudienceEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$AdminAreaEnumMap = {
  AdminArea.overview: 'overview',
  AdminArea.orders: 'orders',
  AdminArea.vendors: 'vendors',
  AdminArea.catalog: 'catalog',
  AdminArea.customers: 'customers',
  AdminArea.complaints: 'complaints',
  AdminArea.delivery: 'delivery',
  AdminArea.kitchens: 'kitchens',
  AdminArea.finance: 'finance',
  AdminArea.stories: 'stories',
  AdminArea.ratings: 'ratings',
  AdminArea.loyalty: 'loyalty',
  AdminArea.charity: 'charity',
  AdminArea.feed: 'feed',
  AdminArea.marketing: 'marketing',
  AdminArea.staff: 'staff',
  AdminArea.audit: 'audit',
  AdminArea.settings: 'settings',
  AdminArea.unknownDefaultOpenApi: 'unknown_default_open_api',
};
