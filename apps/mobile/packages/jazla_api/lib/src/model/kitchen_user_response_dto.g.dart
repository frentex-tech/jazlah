// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_user_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenUserResponseDto _$KitchenUserResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('KitchenUserResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'name',
      'phone',
      'isActive',
      'lastSignInAt',
      'invitedAt',
    ],
  );
  final val = KitchenUserResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String),
    phone: $checkedConvert('phone', (v) => v as String),
    isActive: $checkedConvert('isActive', (v) => v as bool),
    lastSignInAt: $checkedConvert(
      'lastSignInAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    invitedAt: $checkedConvert('invitedAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$KitchenUserResponseDtoToJson(
  KitchenUserResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'phone': instance.phone,
  'isActive': instance.isActive,
  'lastSignInAt': instance.lastSignInAt?.toIso8601String(),
  'invitedAt': instance.invitedAt.toIso8601String(),
};
