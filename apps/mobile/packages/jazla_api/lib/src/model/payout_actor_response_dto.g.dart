// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'payout_actor_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PayoutActorResponseDto _$PayoutActorResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PayoutActorResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name']);
  final val = PayoutActorResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$PayoutActorResponseDtoToJson(
  PayoutActorResponseDto instance,
) => <String, dynamic>{'id': instance.id, 'name': instance.name};
