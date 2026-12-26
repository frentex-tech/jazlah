// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reported_user_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportedUserResponseDto _$ReportedUserResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReportedUserResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name', 'feedBanned']);
  final val = ReportedUserResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
    feedBanned: $checkedConvert('feedBanned', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$ReportedUserResponseDtoToJson(
  ReportedUserResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'feedBanned': instance.feedBanned,
};
