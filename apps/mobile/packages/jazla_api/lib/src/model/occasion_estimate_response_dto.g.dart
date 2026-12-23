// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_estimate_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionEstimateResponseDto _$OccasionEstimateResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionEstimateResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'lines',
      'breakdown',
      'totalHalalas',
      'vatHalalas',
      'depositPct',
      'depositHalalas',
      'balanceHalalas',
      'needsQuote',
      'reviewReason',
    ],
  );
  final val = OccasionEstimateResponseDto(
    lines: $checkedConvert(
      'lines',
      (v) => (v as List<dynamic>)
          .map(
            (e) => OccasionLineResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    breakdown: $checkedConvert(
      'breakdown',
      (v) => (v as List<dynamic>)
          .map(
            (e) => OccasionBreakdownEntryResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    totalHalalas: $checkedConvert('totalHalalas', (v) => (v as num).toInt()),
    vatHalalas: $checkedConvert('vatHalalas', (v) => (v as num).toInt()),
    depositPct: $checkedConvert('depositPct', (v) => (v as num).toInt()),
    depositHalalas: $checkedConvert(
      'depositHalalas',
      (v) => (v as num).toInt(),
    ),
    balanceHalalas: $checkedConvert(
      'balanceHalalas',
      (v) => (v as num).toInt(),
    ),
    needsQuote: $checkedConvert('needsQuote', (v) => v as bool),
    reviewReason: $checkedConvert(
      'reviewReason',
      (v) => $enumDecodeNullable(
        _$OccasionEstimateReviewReasonEnumMap,
        v,
        unknownValue: OccasionEstimateReviewReason.unknownDefaultOpenApi,
      ),
    ),
  );
  return val;
});

Map<String, dynamic> _$OccasionEstimateResponseDtoToJson(
  OccasionEstimateResponseDto instance,
) => <String, dynamic>{
  'lines': instance.lines.map((e) => e.toJson()).toList(),
  'breakdown': instance.breakdown.map((e) => e.toJson()).toList(),
  'totalHalalas': instance.totalHalalas,
  'vatHalalas': instance.vatHalalas,
  'depositPct': instance.depositPct,
  'depositHalalas': instance.depositHalalas,
  'balanceHalalas': instance.balanceHalalas,
  'needsQuote': instance.needsQuote,
  'reviewReason': _$OccasionEstimateReviewReasonEnumMap[instance.reviewReason],
};

const _$OccasionEstimateReviewReasonEnumMap = {
  OccasionEstimateReviewReason.carcasses: 'carcasses',
  OccasionEstimateReviewReason.amount: 'amount',
  OccasionEstimateReviewReason.notes: 'notes',
  OccasionEstimateReviewReason.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
