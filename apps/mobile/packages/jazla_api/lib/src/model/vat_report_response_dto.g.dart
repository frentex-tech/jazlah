// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vat_report_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VatReportResponseDto _$VatReportResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VatReportResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'rows',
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
  final val = VatReportResponseDto(
    rows: $checkedConvert(
      'rows',
      (v) => (v as List<dynamic>)
          .map(
            (e) => VatReportRowResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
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

Map<String, dynamic> _$VatReportResponseDtoToJson(
  VatReportResponseDto instance,
) => <String, dynamic>{
  'rows': instance.rows.map((e) => e.toJson()).toList(),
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
