// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'support_contacts_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SupportContactsDto _$SupportContactsDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('SupportContactsDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['whatsapp', 'phone']);
      final val = SupportContactsDto(
        whatsapp: $checkedConvert('whatsapp', (v) => v as String?),
        phone: $checkedConvert('phone', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$SupportContactsDtoToJson(SupportContactsDto instance) =>
    <String, dynamic>{'whatsapp': instance.whatsapp, 'phone': instance.phone};
