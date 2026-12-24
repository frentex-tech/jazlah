// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_board_thresholds_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaBoardThresholdsResponseDto _$AdhaBoardThresholdsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdhaBoardThresholdsResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['almostFullPercent']);
  final val = AdhaBoardThresholdsResponseDto(
    almostFullPercent: $checkedConvert(
      'almostFullPercent',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdhaBoardThresholdsResponseDtoToJson(
  AdhaBoardThresholdsResponseDto instance,
) => <String, dynamic>{'almostFullPercent': instance.almostFullPercent};
