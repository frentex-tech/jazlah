// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reserved_animal_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReservedAnimalPageResponseDto _$ReservedAnimalPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReservedAnimalPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = ReservedAnimalPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                ReservedAnimalResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$ReservedAnimalPageResponseDtoToJson(
  ReservedAnimalPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
