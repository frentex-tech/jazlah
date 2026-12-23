//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What the customer can do now, in this order: `accept` «قبول العرض», `request_change` «طلب تعديل», `pay_deposit`, `pay_full`, `pay_balance`, `choose_cod_balance`, `cancel` «إلغاء الطلب». Show a button only for these.
enum OccasionCustomerAction {
          /// What the customer can do now, in this order: `accept` «قبول العرض», `request_change` «طلب تعديل», `pay_deposit`, `pay_full`, `pay_balance`, `choose_cod_balance`, `cancel` «إلغاء الطلب». Show a button only for these.
      @JsonValue(r'accept')
      accept(r'accept'),
          /// What the customer can do now, in this order: `accept` «قبول العرض», `request_change` «طلب تعديل», `pay_deposit`, `pay_full`, `pay_balance`, `choose_cod_balance`, `cancel` «إلغاء الطلب». Show a button only for these.
      @JsonValue(r'request_change')
      requestChange(r'request_change'),
          /// What the customer can do now, in this order: `accept` «قبول العرض», `request_change` «طلب تعديل», `pay_deposit`, `pay_full`, `pay_balance`, `choose_cod_balance`, `cancel` «إلغاء الطلب». Show a button only for these.
      @JsonValue(r'pay_deposit')
      payDeposit(r'pay_deposit'),
          /// What the customer can do now, in this order: `accept` «قبول العرض», `request_change` «طلب تعديل», `pay_deposit`, `pay_full`, `pay_balance`, `choose_cod_balance`, `cancel` «إلغاء الطلب». Show a button only for these.
      @JsonValue(r'pay_full')
      payFull(r'pay_full'),
          /// What the customer can do now, in this order: `accept` «قبول العرض», `request_change` «طلب تعديل», `pay_deposit`, `pay_full`, `pay_balance`, `choose_cod_balance`, `cancel` «إلغاء الطلب». Show a button only for these.
      @JsonValue(r'pay_balance')
      payBalance(r'pay_balance'),
          /// What the customer can do now, in this order: `accept` «قبول العرض», `request_change` «طلب تعديل», `pay_deposit`, `pay_full`, `pay_balance`, `choose_cod_balance`, `cancel` «إلغاء الطلب». Show a button only for these.
      @JsonValue(r'choose_cod_balance')
      chooseCodBalance(r'choose_cod_balance'),
          /// What the customer can do now, in this order: `accept` «قبول العرض», `request_change` «طلب تعديل», `pay_deposit`, `pay_full`, `pay_balance`, `choose_cod_balance`, `cancel` «إلغاء الطلب». Show a button only for these.
      @JsonValue(r'cancel')
      cancel(r'cancel'),
          /// What the customer can do now, in this order: `accept` «قبول العرض», `request_change` «طلب تعديل», `pay_deposit`, `pay_full`, `pay_balance`, `choose_cod_balance`, `cancel` «إلغاء الطلب». Show a button only for these.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionCustomerAction(this.value);

  final String value;

  @override
  String toString() => value;
}
