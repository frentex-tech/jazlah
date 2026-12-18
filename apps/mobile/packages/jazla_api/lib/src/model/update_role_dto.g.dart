// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_role_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateRoleDto _$UpdateRoleDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UpdateRoleDto', json, ($checkedConvert) {
      final val = UpdateRoleDto(
        name: $checkedConvert('name', (v) => v as String?),
        permissions: $checkedConvert(
          'permissions',
          (v) => (v as List<dynamic>?)
              ?.map((e) => $enumDecode(_$AdminPermissionEnumMap, e))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$UpdateRoleDtoToJson(UpdateRoleDto instance) =>
    <String, dynamic>{
      'name': ?instance.name,
      'permissions': ?instance.permissions
          ?.map((e) => _$AdminPermissionEnumMap[e]!)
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
