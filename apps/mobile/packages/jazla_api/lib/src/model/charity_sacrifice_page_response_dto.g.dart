// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'charity_sacrifice_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CharitySacrificePageResponseDto _$CharitySacrificePageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CharitySacrificePageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = CharitySacrificePageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                CharitySacrificeResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$CharitySacrificePageResponseDtoToJson(
  CharitySacrificePageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
