// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_role_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateRoleDto _$UpdateRoleDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UpdateRoleDto', json, ($checkedConvert) {
      final val = UpdateRoleDto(
        name: $checkedConvert(
          'name',
          (v) => v == null
              ? null
              : LocalizedNameDto.fromJson(v as Map<String, dynamic>),
        ),
        permissions: $checkedConvert(
          'permissions',
          (v) => (v as List<dynamic>?)
              ?.map((e) => $enumDecode(_$AdminAreaEnumMap, e))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$UpdateRoleDtoToJson(UpdateRoleDto instance) =>
    <String, dynamic>{
      'name': ?instance.name?.toJson(),
      'permissions': ?instance.permissions
          ?.map((e) => _$AdminAreaEnumMap[e]!)
          .toList(),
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
