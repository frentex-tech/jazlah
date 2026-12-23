// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'quote_occasion_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

QuoteOccasionDto _$QuoteOccasionDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('QuoteOccasionDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'carcassUnitHalalas',
          'servicesHalalas',
          'deliveryHalalas',
        ],
      );
      final val = QuoteOccasionDto(
        carcassUnitHalalas: $checkedConvert(
          'carcassUnitHalalas',
          (v) => (v as num).toInt(),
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
      );
      return val;
    });

Map<String, dynamic> _$QuoteOccasionDtoToJson(QuoteOccasionDto instance) =>
    <String, dynamic>{
      'carcassUnitHalalas': instance.carcassUnitHalalas,
      'servicesHalalas': instance.servicesHalalas,
      'deliveryHalalas': instance.deliveryHalalas,
      'note': ?instance.note,
    };
