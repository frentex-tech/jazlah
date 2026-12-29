// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'link_animal_occasion_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LinkAnimalOccasionDto _$LinkAnimalOccasionDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('LinkAnimalOccasionDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['occasionRequestId']);
  final val = LinkAnimalOccasionDto(
    occasionRequestId: $checkedConvert('occasionRequestId', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$LinkAnimalOccasionDtoToJson(
  LinkAnimalOccasionDto instance,
) => <String, dynamic>{'occasionRequestId': instance.occasionRequestId};
