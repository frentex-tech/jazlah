// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'sales_report_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SalesReportResponseDto _$SalesReportResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('SalesReportResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['rows', 'total']);
  final val = SalesReportResponseDto(
    rows: $checkedConvert(
      'rows',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                SalesReportRowResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    total: $checkedConvert(
      'total',
      (v) => SalesReportRowResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$SalesReportResponseDtoToJson(
  SalesReportResponseDto instance,
) => <String, dynamic>{
  'rows': instance.rows.map((e) => e.toJson()).toList(),
  'total': instance.total.toJson(),
};
