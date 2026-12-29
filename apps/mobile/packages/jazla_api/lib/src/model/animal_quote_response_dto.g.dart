// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'animal_quote_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AnimalQuoteResponseDto _$AnimalQuoteResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AnimalQuoteResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'agreedPriceHalalas',
      'packagingHalalas',
      'deliveryFeeHalalas',
      'depositHalalas',
      'visitFeeCreditHalalas',
      'totalHalalas',
      'vatHalalas',
      'isAvailable',
      'reason',
      'paymentMethods',
    ],
  );
  final val = AnimalQuoteResponseDto(
    agreedPriceHalalas: $checkedConvert(
      'agreedPriceHalalas',
      (v) => (v as num).toInt(),
    ),
    packagingHalalas: $checkedConvert(
      'packagingHalalas',
      (v) => (v as num).toInt(),
    ),
    deliveryFeeHalalas: $checkedConvert(
      'deliveryFeeHalalas',
      (v) => (v as num).toInt(),
    ),
    depositHalalas: $checkedConvert(
      'depositHalalas',
      (v) => (v as num).toInt(),
    ),
    visitFeeCreditHalalas: $checkedConvert(
      'visitFeeCreditHalalas',
      (v) => (v as num).toInt(),
    ),
    totalHalalas: $checkedConvert('totalHalalas', (v) => (v as num).toInt()),
    vatHalalas: $checkedConvert('vatHalalas', (v) => (v as num).toInt()),
    isAvailable: $checkedConvert('isAvailable', (v) => v as bool),
    reason: $checkedConvert(
      'reason',
      (v) => $enumDecodeNullable(
        _$DayUnavailableReasonEnumMap,
        v,
        unknownValue: DayUnavailableReason.unknownDefaultOpenApi,
      ),
    ),
    paymentMethods: $checkedConvert(
      'paymentMethods',
      (v) => PaymentMethodListResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$AnimalQuoteResponseDtoToJson(
  AnimalQuoteResponseDto instance,
) => <String, dynamic>{
  'agreedPriceHalalas': instance.agreedPriceHalalas,
  'packagingHalalas': instance.packagingHalalas,
  'deliveryFeeHalalas': instance.deliveryFeeHalalas,
  'depositHalalas': instance.depositHalalas,
  'visitFeeCreditHalalas': instance.visitFeeCreditHalalas,
  'totalHalalas': instance.totalHalalas,
  'vatHalalas': instance.vatHalalas,
  'isAvailable': instance.isAvailable,
  'reason': _$DayUnavailableReasonEnumMap[instance.reason],
  'paymentMethods': instance.paymentMethods.toJson(),
};

const _$DayUnavailableReasonEnumMap = {
  DayUnavailableReason.PAST_CUTOFF: 'PAST_CUTOFF',
  DayUnavailableReason.CLOSED: 'CLOSED',
  DayUnavailableReason.FULL: 'FULL',
  DayUnavailableReason.OUTSIDE_HORIZON: 'OUTSIDE_HORIZON',
  DayUnavailableReason.VENDOR_CLOSED: 'VENDOR_CLOSED',
  DayUnavailableReason.CUT_NOT_ALLOWED: 'CUT_NOT_ALLOWED',
  DayUnavailableReason.COOKING_NOT_ALLOWED: 'COOKING_NOT_ALLOWED',
  DayUnavailableReason.NOT_SEASON_DAY: 'NOT_SEASON_DAY',
  DayUnavailableReason.unknownDefaultOpenApi: 'unknown_default_open_api',
};
