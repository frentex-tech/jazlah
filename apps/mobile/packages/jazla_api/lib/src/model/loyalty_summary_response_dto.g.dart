// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'loyalty_summary_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LoyaltySummaryResponseDto _$LoyaltySummaryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('LoyaltySummaryResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'issuedPoints',
      'redeemedPoints',
      'expiredPoints',
      'outstandingPoints',
      'outstandingValueHalalas',
      'membersCount',
    ],
  );
  final val = LoyaltySummaryResponseDto(
    issuedPoints: $checkedConvert('issuedPoints', (v) => (v as num).toInt()),
    redeemedPoints: $checkedConvert(
      'redeemedPoints',
      (v) => (v as num).toInt(),
    ),
    expiredPoints: $checkedConvert('expiredPoints', (v) => (v as num).toInt()),
    outstandingPoints: $checkedConvert(
      'outstandingPoints',
      (v) => (v as num).toInt(),
    ),
    outstandingValueHalalas: $checkedConvert(
      'outstandingValueHalalas',
      (v) => (v as num).toInt(),
    ),
    membersCount: $checkedConvert('membersCount', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$LoyaltySummaryResponseDtoToJson(
  LoyaltySummaryResponseDto instance,
) => <String, dynamic>{
  'issuedPoints': instance.issuedPoints,
  'redeemedPoints': instance.redeemedPoints,
  'expiredPoints': instance.expiredPoints,
  'outstandingPoints': instance.outstandingPoints,
  'outstandingValueHalalas': instance.outstandingValueHalalas,
  'membersCount': instance.membersCount,
};
