// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_occasion_quote_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminOccasionQuoteResponseDto _$AdminOccasionQuoteResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminOccasionQuoteResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'carcassUnitHalalas',
      'servicesHalalas',
      'deliveryHalalas',
      'note',
      'quotedAt',
      'expiresAt',
      'quotedBy',
    ],
  );
  final val = AdminOccasionQuoteResponseDto(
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
    quotedBy: $checkedConvert(
      'quotedBy',
      (v) => v == null
          ? null
          : AdminOccasionStaffResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdminOccasionQuoteResponseDtoToJson(
  AdminOccasionQuoteResponseDto instance,
) => <String, dynamic>{
  'carcassUnitHalalas': instance.carcassUnitHalalas,
  'servicesHalalas': instance.servicesHalalas,
  'deliveryHalalas': instance.deliveryHalalas,
  'note': instance.note,
  'quotedAt': instance.quotedAt.toIso8601String(),
  'expiresAt': instance.expiresAt.toIso8601String(),
  'quotedBy': instance.quotedBy?.toJson(),
};
