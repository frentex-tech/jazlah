// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'next_payout_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

NextPayoutResponseDto _$NextPayoutResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('NextPayoutResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['date', 'amountHalalas']);
  final val = NextPayoutResponseDto(
    date: $checkedConvert('date', (v) => DateTime.parse(v as String)),
    amountHalalas: $checkedConvert('amountHalalas', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$NextPayoutResponseDtoToJson(
  NextPayoutResponseDto instance,
) => <String, dynamic>{
  'date': instance.date.toIso8601String(),
  'amountHalalas': instance.amountHalalas,
};
