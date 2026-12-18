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
          'permissions',
          'isOwner',
          'staffCount',
          'createdAt',
        ],
      );
      final val = RoleResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String),
        permissions: $checkedConvert(
          'permissions',
          (v) => (v as List<dynamic>)
              .map((e) => $enumDecode(_$AdminPermissionEnumMap, e))
              .toList(),
        ),
        isOwner: $checkedConvert('isOwner', (v) => v as bool),
        staffCount: $checkedConvert('staffCount', (v) => (v as num).toInt()),
        createdAt: $checkedConvert(
          'createdAt',
          (v) => DateTime.parse(v as String),
        ),
      );
      return val;
    });

Map<String, dynamic> _$RoleResponseDtoToJson(RoleResponseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name,
      'permissions': instance.permissions
          .map((e) => _$AdminPermissionEnumMap[e]!)
          .toList(),
      'isOwner': instance.isOwner,
      'staffCount': instance.staffCount,
      'createdAt': instance.createdAt.toIso8601String(),
    };

const _$AdminPermissionEnumMap = {
  AdminPermission.ordersPeriodView: 'orders.view',
  AdminPermission.ordersPeriodManage: 'orders.manage',
  AdminPermission.ordersPeriodRefund: 'orders.refund',
  AdminPermission.catalogPeriodManage: 'catalog.manage',
  AdminPermission.vendorsPeriodManage: 'vendors.manage',
  AdminPermission.customersPeriodView: 'customers.view',
  AdminPermission.customersPeriodManage: 'customers.manage',
  AdminPermission.walletPeriodAdjust: 'wallet.adjust',
  AdminPermission.complaintsPeriodManage: 'complaints.manage',
  AdminPermission.campaignsPeriodManage: 'campaigns.manage',
  AdminPermission.couponsPeriodManage: 'coupons.manage',
  AdminPermission.settingsPeriodManage: 'settings.manage',
  AdminPermission.staffPeriodManage: 'staff.manage',
  AdminPermission.reportsPeriodView: 'reports.view',
  AdminPermission.auditPeriodView: 'audit.view',
  AdminPermission.unknownDefaultOpenApi: 'unknown_default_open_api',
};
