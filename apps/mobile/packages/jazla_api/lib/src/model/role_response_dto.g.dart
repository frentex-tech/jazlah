// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'role_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RoleResponseDto _$RoleResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('RoleResponseDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'id',
          'name',
          'isOwner',
          'permissions',
          'staffCount',
        ],
      );
      final val = RoleResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        name: $checkedConvert(
          'name',
          (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
        ),
        isOwner: $checkedConvert('isOwner', (v) => v as bool),
        permissions: $checkedConvert(
          'permissions',
          (v) => (v as List<dynamic>)
              .map((e) => $enumDecode(_$AdminAreaEnumMap, e))
              .toList(),
        ),
        staffCount: $checkedConvert('staffCount', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$RoleResponseDtoToJson(RoleResponseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name.toJson(),
      'isOwner': instance.isOwner,
      'permissions': instance.permissions
          .map((e) => _$AdminAreaEnumMap[e]!)
          .toList(),
      'staffCount': instance.staffCount,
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
