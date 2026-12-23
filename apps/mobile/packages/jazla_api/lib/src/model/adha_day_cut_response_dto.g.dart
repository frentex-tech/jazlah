// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_day_cut_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaDayCutResponseDto _$AdhaDayCutResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdhaDayCutResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['cutId', 'name', 'available', 'unavailableReason'],
  );
  final val = AdhaDayCutResponseDto(
    cutId: $checkedConvert('cutId', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    available: $checkedConvert('available', (v) => v as bool),
    unavailableReason: $checkedConvert(
      'unavailableReason',
      (v) => v == null
          ? null
          : LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdhaDayCutResponseDtoToJson(
  AdhaDayCutResponseDto instance,
) => <String, dynamic>{
  'cutId': instance.cutId,
  'name': instance.name.toJson(),
  'available': instance.available,
  'unavailableReason': instance.unavailableReason?.toJson(),
};
