// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'charity_report_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CharityReportResponseDto _$CharityReportResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CharityReportResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'contributionsCount',
      'sharesSold',
      'amountHalalas',
      'contributorsCount',
      'sacrificesExecuted',
      'sacrificesFull',
      'sacrificesOpen',
    ],
  );
  final val = CharityReportResponseDto(
    contributionsCount: $checkedConvert(
      'contributionsCount',
      (v) => (v as num).toInt(),
    ),
    sharesSold: $checkedConvert('sharesSold', (v) => (v as num).toInt()),
    amountHalalas: $checkedConvert('amountHalalas', (v) => (v as num).toInt()),
    contributorsCount: $checkedConvert(
      'contributorsCount',
      (v) => (v as num).toInt(),
    ),
    sacrificesExecuted: $checkedConvert(
      'sacrificesExecuted',
      (v) => (v as num).toInt(),
    ),
    sacrificesFull: $checkedConvert(
      'sacrificesFull',
      (v) => (v as num).toInt(),
    ),
    sacrificesOpen: $checkedConvert(
      'sacrificesOpen',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$CharityReportResponseDtoToJson(
  CharityReportResponseDto instance,
) => <String, dynamic>{
  'contributionsCount': instance.contributionsCount,
  'sharesSold': instance.sharesSold,
  'amountHalalas': instance.amountHalalas,
  'contributorsCount': instance.contributorsCount,
  'sacrificesExecuted': instance.sacrificesExecuted,
  'sacrificesFull': instance.sacrificesFull,
  'sacrificesOpen': instance.sacrificesOpen,
};
