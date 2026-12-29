// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cancel_reserved_animal_by_vendor_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CancelReservedAnimalByVendorDto _$CancelReservedAnimalByVendorDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CancelReservedAnimalByVendorDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['note']);
  final val = CancelReservedAnimalByVendorDto(
    note: $checkedConvert('note', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$CancelReservedAnimalByVendorDtoToJson(
  CancelReservedAnimalByVendorDto instance,
) => <String, dynamic>{'note': instance.note};
