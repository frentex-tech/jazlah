// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_role_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateRoleDto _$CreateRoleDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreateRoleDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['name', 'permissions']);
      final val = CreateRoleDto(
        name: $checkedConvert('name', (v) => v as String),
        permissions: $checkedConvert(
          'permissions',
          (v) => (v as List<dynamic>)
              .map((e) => $enumDecode(_$AdminPermissionEnumMap, e))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$CreateRoleDtoToJson(CreateRoleDto instance) =>
    <String, dynamic>{
      'name': instance.name,
      'permissions': instance.permissions
          .map((e) => _$AdminPermissionEnumMap[e]!)
          .toList(),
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
