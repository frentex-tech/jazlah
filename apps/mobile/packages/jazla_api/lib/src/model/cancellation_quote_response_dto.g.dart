// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cancellation_quote_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CancellationQuoteResponseDto _$CancellationQuoteResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CancellationQuoteResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'itemsHalalas',
      'deliveryFeeHalalas',
      'cancellationFeeHalalas',
      'refundHalalas',
      'originalAllowed',
      'cardLast4',
    ],
  );
  final val = CancellationQuoteResponseDto(
    itemsHalalas: $checkedConvert('itemsHalalas', (v) => (v as num).toInt()),
    deliveryFeeHalalas: $checkedConvert(
      'deliveryFeeHalalas',
      (v) => (v as num).toInt(),
    ),
    cancellationFeeHalalas: $checkedConvert(
      'cancellationFeeHalalas',
      (v) => (v as num).toInt(),
    ),
    refundHalalas: $checkedConvert('refundHalalas', (v) => (v as num).toInt()),
    originalAllowed: $checkedConvert('originalAllowed', (v) => v as bool),
    cardLast4: $checkedConvert('cardLast4', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$CancellationQuoteResponseDtoToJson(
  CancellationQuoteResponseDto instance,
) => <String, dynamic>{
  'itemsHalalas': instance.itemsHalalas,
  'deliveryFeeHalalas': instance.deliveryFeeHalalas,
  'cancellationFeeHalalas': instance.cancellationFeeHalalas,
  'refundHalalas': instance.refundHalalas,
  'originalAllowed': instance.originalAllowed,
  'cardLast4': instance.cardLast4,
};
