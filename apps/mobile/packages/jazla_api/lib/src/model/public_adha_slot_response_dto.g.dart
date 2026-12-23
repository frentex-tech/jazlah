// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'public_adha_slot_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PublicAdhaSlotResponseDto _$PublicAdhaSlotResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PublicAdhaSlotResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['start', 'end']);
  final val = PublicAdhaSlotResponseDto(
    start: $checkedConvert('start', (v) => v as String),
    end: $checkedConvert('end', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$PublicAdhaSlotResponseDtoToJson(
  PublicAdhaSlotResponseDto instance,
) => <String, dynamic>{'start': instance.start, 'end': instance.end};
