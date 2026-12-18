//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What it allows.
enum AdminPermission {
          /// What it allows.
      @JsonValue(r'orders.view')
      ordersPeriodView(r'orders.view'),
          /// What it allows.
      @JsonValue(r'orders.manage')
      ordersPeriodManage(r'orders.manage'),
          /// What it allows.
      @JsonValue(r'orders.refund')
      ordersPeriodRefund(r'orders.refund'),
          /// What it allows.
      @JsonValue(r'catalog.manage')
      catalogPeriodManage(r'catalog.manage'),
          /// What it allows.
      @JsonValue(r'vendors.manage')
      vendorsPeriodManage(r'vendors.manage'),
          /// What it allows.
      @JsonValue(r'customers.view')
      customersPeriodView(r'customers.view'),
          /// What it allows.
      @JsonValue(r'customers.manage')
      customersPeriodManage(r'customers.manage'),
          /// What it allows.
      @JsonValue(r'wallet.adjust')
      walletPeriodAdjust(r'wallet.adjust'),
          /// What it allows.
      @JsonValue(r'complaints.manage')
      complaintsPeriodManage(r'complaints.manage'),
          /// What it allows.
      @JsonValue(r'campaigns.manage')
      campaignsPeriodManage(r'campaigns.manage'),
          /// What it allows.
      @JsonValue(r'coupons.manage')
      couponsPeriodManage(r'coupons.manage'),
          /// What it allows.
      @JsonValue(r'settings.manage')
      settingsPeriodManage(r'settings.manage'),
          /// What it allows.
      @JsonValue(r'staff.manage')
      staffPeriodManage(r'staff.manage'),
          /// What it allows.
      @JsonValue(r'reports.view')
      reportsPeriodView(r'reports.view'),
          /// What it allows.
      @JsonValue(r'audit.view')
      auditPeriodView(r'audit.view'),
          /// What it allows.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const AdminPermission(this.value);

  final String value;

  @override
  String toString() => value;
}
