// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'support_contacts_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SupportContactsResponseDto _$SupportContactsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('SupportContactsResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['whatsapp', 'phone']);
  final val = SupportContactsResponseDto(
    whatsapp: $checkedConvert('whatsapp', (v) => v as String?),
    phone: $checkedConvert('phone', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$SupportContactsResponseDtoToJson(
  SupportContactsResponseDto instance,
) => <String, dynamic>{'whatsapp': instance.whatsapp, 'phone': instance.phone};
