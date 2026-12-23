// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_quote_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionQuoteResponseDto _$OccasionQuoteResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionQuoteResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'carcassUnitHalalas',
      'servicesHalalas',
      'deliveryHalalas',
      'note',
      'quotedAt',
      'expiresAt',
    ],
  );
  final val = OccasionQuoteResponseDto(
    carcassUnitHalalas: $checkedConvert(
      'carcassUnitHalalas',
      (v) => (v as num?)?.toInt(),
    ),
    servicesHalalas: $checkedConvert(
      'servicesHalalas',
      (v) => (v as num).toInt(),
    ),
    deliveryHalalas: $checkedConvert(
      'deliveryHalalas',
      (v) => (v as num).toInt(),
    ),
    note: $checkedConvert('note', (v) => v as String?),
    quotedAt: $checkedConvert('quotedAt', (v) => DateTime.parse(v as String)),
    expiresAt: $checkedConvert('expiresAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$OccasionQuoteResponseDtoToJson(
  OccasionQuoteResponseDto instance,
) => <String, dynamic>{
  'carcassUnitHalalas': instance.carcassUnitHalalas,
  'servicesHalalas': instance.servicesHalalas,
  'deliveryHalalas': instance.deliveryHalalas,
  'note': instance.note,
  'quotedAt': instance.quotedAt.toIso8601String(),
  'expiresAt': instance.expiresAt.toIso8601String(),
};
