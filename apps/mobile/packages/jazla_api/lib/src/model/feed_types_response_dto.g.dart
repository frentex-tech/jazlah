// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_types_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedTypesResponseDto _$FeedTypesResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedTypesResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = FeedTypesResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => FeedTypeResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$FeedTypesResponseDtoToJson(
  FeedTypesResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
