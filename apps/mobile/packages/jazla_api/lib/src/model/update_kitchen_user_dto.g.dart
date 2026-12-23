// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_kitchen_user_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateKitchenUserDto _$UpdateKitchenUserDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('UpdateKitchenUserDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['isActive']);
  final val = UpdateKitchenUserDto(
    isActive: $checkedConvert('isActive', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$UpdateKitchenUserDtoToJson(
  UpdateKitchenUserDto instance,
) => <String, dynamic>{'isActive': instance.isActive};
