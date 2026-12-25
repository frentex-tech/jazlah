// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'user_block_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UserBlockResponseDto _$UserBlockResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('UserBlockResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['userId', 'name', 'blocked', 'blockedAt'],
  );
  final val = UserBlockResponseDto(
    userId: $checkedConvert('userId', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
    blocked: $checkedConvert('blocked', (v) => v as bool),
    blockedAt: $checkedConvert(
      'blockedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$UserBlockResponseDtoToJson(
  UserBlockResponseDto instance,
) => <String, dynamic>{
  'userId': instance.userId,
  'name': instance.name,
  'blocked': instance.blocked,
  'blockedAt': instance.blockedAt?.toIso8601String(),
};
