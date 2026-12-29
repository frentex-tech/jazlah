// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vat_report_row_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VatReportRowResponseDto _$VatReportRowResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VatReportRowResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'date',
      'orders',
      'visitEarnings',
      'visitTotalHalalas',
      'visitVatHalalas',
      'totalHalalas',
      'vatHalalas',
      'refundedHalalas',
      'refundedVatHalalas',
      'netVatHalalas',
    ],
  );
  final val = VatReportRowResponseDto(
    date: $checkedConvert('date', (v) => DateTime.parse(v as String)),
    orders: $checkedConvert('orders', (v) => (v as num).toInt()),
    visitEarnings: $checkedConvert('visitEarnings', (v) => (v as num).toInt()),
    visitTotalHalalas: $checkedConvert(
      'visitTotalHalalas',
      (v) => (v as num).toInt(),
    ),
    visitVatHalalas: $checkedConvert(
      'visitVatHalalas',
      (v) => (v as num).toInt(),
    ),
    totalHalalas: $checkedConvert('totalHalalas', (v) => (v as num).toInt()),
    vatHalalas: $checkedConvert('vatHalalas', (v) => (v as num).toInt()),
    refundedHalalas: $checkedConvert(
      'refundedHalalas',
      (v) => (v as num).toInt(),
    ),
    refundedVatHalalas: $checkedConvert(
      'refundedVatHalalas',
      (v) => (v as num).toInt(),
    ),
    netVatHalalas: $checkedConvert('netVatHalalas', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$VatReportRowResponseDtoToJson(
  VatReportRowResponseDto instance,
) => <String, dynamic>{
  'date': instance.date.toIso8601String(),
  'orders': instance.orders,
  'visitEarnings': instance.visitEarnings,
  'visitTotalHalalas': instance.visitTotalHalalas,
  'visitVatHalalas': instance.visitVatHalalas,
  'totalHalalas': instance.totalHalalas,
  'vatHalalas': instance.vatHalalas,
  'refundedHalalas': instance.refundedHalalas,
  'refundedVatHalalas': instance.refundedVatHalalas,
  'netVatHalalas': instance.netVatHalalas,
};
