// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'request_occasion_change_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RequestOccasionChangeDto _$RequestOccasionChangeDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('RequestOccasionChangeDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['note']);
  final val = RequestOccasionChangeDto(
    note: $checkedConvert('note', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$RequestOccasionChangeDtoToJson(
  RequestOccasionChangeDto instance,
) => <String, dynamic>{'note': instance.note};
