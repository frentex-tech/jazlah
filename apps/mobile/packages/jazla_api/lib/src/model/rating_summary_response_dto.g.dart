// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'rating_summary_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RatingSummaryResponseDto _$RatingSummaryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('RatingSummaryResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['ratingAvg', 'ratingCount']);
  final val = RatingSummaryResponseDto(
    ratingAvg: $checkedConvert('ratingAvg', (v) => v as num?),
    ratingCount: $checkedConvert('ratingCount', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$RatingSummaryResponseDtoToJson(
  RatingSummaryResponseDto instance,
) => <String, dynamic>{
  'ratingAvg': instance.ratingAvg,
  'ratingCount': instance.ratingCount,
};
