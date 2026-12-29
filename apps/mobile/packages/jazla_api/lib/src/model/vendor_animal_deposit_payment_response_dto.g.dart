// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_animal_deposit_payment_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorAnimalDepositPaymentResponseDto
_$VendorAnimalDepositPaymentResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorAnimalDepositPaymentResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'method',
      'status',
      'amountHalalas',
      'createdAt',
    ],
  );
  final val = VendorAnimalDepositPaymentResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    method: $checkedConvert(
      'method',
      (v) => $enumDecode(
        _$PaymentMethodEnumMap,
        v,
        unknownValue: PaymentMethod.unknownDefaultOpenApi,
      ),
    ),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$PaymentStatusEnumMap,
        v,
        unknownValue: PaymentStatus.unknownDefaultOpenApi,
      ),
    ),
    amountHalalas: $checkedConvert('amountHalalas', (v) => (v as num).toInt()),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    occasionPart: $checkedConvert(
      'occasionPart',
      (v) => $enumDecodeNullable(
        _$PaymentOccasionPartEnumMap,
        v,
        unknownValue: PaymentOccasionPart.unknownDefaultOpenApi,
      ),
    ),
  );
  return val;
});

Map<String, dynamic> _$VendorAnimalDepositPaymentResponseDtoToJson(
  VendorAnimalDepositPaymentResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'method': _$PaymentMethodEnumMap[instance.method]!,
  'status': _$PaymentStatusEnumMap[instance.status]!,
  'amountHalalas': instance.amountHalalas,
  'createdAt': instance.createdAt.toIso8601String(),
  'occasionPart': ?_$PaymentOccasionPartEnumMap[instance.occasionPart],
};

const _$PaymentMethodEnumMap = {
  PaymentMethod.mada: 'mada',
  PaymentMethod.card: 'card',
  PaymentMethod.applepay: 'applepay',
  PaymentMethod.cod: 'cod',
  PaymentMethod.wallet: 'wallet',
  PaymentMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$PaymentStatusEnumMap = {
  PaymentStatus.initiated: 'initiated',
  PaymentStatus.authorized: 'authorized',
  PaymentStatus.captured: 'captured',
  PaymentStatus.failed: 'failed',
  PaymentStatus.cancelled: 'cancelled',
  PaymentStatus.refunded: 'refunded',
  PaymentStatus.partiallyRefunded: 'partially_refunded',
  PaymentStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$PaymentOccasionPartEnumMap = {
  PaymentOccasionPart.deposit: 'deposit',
  PaymentOccasionPart.balance: 'balance',
  PaymentOccasionPart.full: 'full',
  PaymentOccasionPart.unknownDefaultOpenApi: 'unknown_default_open_api',
};
