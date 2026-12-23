// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_kitchen_user_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateKitchenUserDto _$CreateKitchenUserDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CreateKitchenUserDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['name', 'phone']);
  final val = CreateKitchenUserDto(
    name: $checkedConvert('name', (v) => v as String),
    phone: $checkedConvert('phone', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$CreateKitchenUserDtoToJson(
  CreateKitchenUserDto instance,
) => <String, dynamic>{'name': instance.name, 'phone': instance.phone};
