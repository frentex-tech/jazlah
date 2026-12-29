// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reserved_animal_photo_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReservedAnimalPhotoResponseDto _$ReservedAnimalPhotoResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReservedAnimalPhotoResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'url']);
  final val = ReservedAnimalPhotoResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    url: $checkedConvert('url', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$ReservedAnimalPhotoResponseDtoToJson(
  ReservedAnimalPhotoResponseDto instance,
) => <String, dynamic>{'id': instance.id, 'url': instance.url};
