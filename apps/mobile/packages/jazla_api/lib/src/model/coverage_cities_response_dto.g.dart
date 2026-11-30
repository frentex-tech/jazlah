// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'coverage_cities_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CoverageCitiesResponseDto _$CoverageCitiesResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CoverageCitiesResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['cities']);
  final val = CoverageCitiesResponseDto(
    cities: $checkedConvert(
      'cities',
      (v) => (v as List<dynamic>).map((e) => e as String).toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$CoverageCitiesResponseDtoToJson(
  CoverageCitiesResponseDto instance,
) => <String, dynamic>{'cities': instance.cities};
