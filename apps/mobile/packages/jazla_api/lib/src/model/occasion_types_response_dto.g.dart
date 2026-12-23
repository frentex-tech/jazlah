// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_types_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionTypesResponseDto _$OccasionTypesResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionTypesResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = OccasionTypesResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => OccasionTypeResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$OccasionTypesResponseDtoToJson(
  OccasionTypesResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
