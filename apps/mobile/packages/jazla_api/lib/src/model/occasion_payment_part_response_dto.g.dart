// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_payment_part_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionPaymentPartResponseDto _$OccasionPaymentPartResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionPaymentPartResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'part',
      'status',
      'amountHalalas',
      'refundedHalalas',
      'method',
      'paidAt',
      'opensAt',
    ],
  );
  final val = OccasionPaymentPartResponseDto(
    part_: $checkedConvert(
      'part',
      (v) => $enumDecode(
        _$OccasionPaymentPartKindEnumMap,
        v,
        unknownValue: OccasionPaymentPartKind.unknownDefaultOpenApi,
      ),
    ),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$OccasionPaymentPartStatusEnumMap,
        v,
        unknownValue: OccasionPaymentPartStatus.unknownDefaultOpenApi,
      ),
    ),
    amountHalalas: $checkedConvert('amountHalalas', (v) => (v as num).toInt()),
    refundedHalalas: $checkedConvert(
      'refundedHalalas',
      (v) => (v as num).toInt(),
    ),
    method: $checkedConvert(
      'method',
      (v) => $enumDecodeNullable(
        _$OccasionPaymentMethodEnumMap,
        v,
        unknownValue: OccasionPaymentMethod.unknownDefaultOpenApi,
      ),
    ),
    paidAt: $checkedConvert(
      'paidAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    opensAt: $checkedConvert(
      'opensAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
}, fieldKeyMap: const {'part_': 'part'});

Map<String, dynamic> _$OccasionPaymentPartResponseDtoToJson(
  OccasionPaymentPartResponseDto instance,
) => <String, dynamic>{
  'part': _$OccasionPaymentPartKindEnumMap[instance.part_]!,
  'status': _$OccasionPaymentPartStatusEnumMap[instance.status]!,
  'amountHalalas': instance.amountHalalas,
  'refundedHalalas': instance.refundedHalalas,
  'method': _$OccasionPaymentMethodEnumMap[instance.method],
  'paidAt': instance.paidAt?.toIso8601String(),
  'opensAt': instance.opensAt?.toIso8601String(),
};

const _$OccasionPaymentPartKindEnumMap = {
  OccasionPaymentPartKind.deposit: 'deposit',
  OccasionPaymentPartKind.balance: 'balance',
  OccasionPaymentPartKind.full: 'full',
  OccasionPaymentPartKind.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$OccasionPaymentPartStatusEnumMap = {
  OccasionPaymentPartStatus.locked: 'locked',
  OccasionPaymentPartStatus.due: 'due',
  OccasionPaymentPartStatus.pending: 'pending',
  OccasionPaymentPartStatus.paid: 'paid',
  OccasionPaymentPartStatus.cod: 'cod',
  OccasionPaymentPartStatus.void_: 'void',
  OccasionPaymentPartStatus.refunded: 'refunded',
  OccasionPaymentPartStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$OccasionPaymentMethodEnumMap = {
  OccasionPaymentMethod.mada: 'mada',
  OccasionPaymentMethod.card: 'card',
  OccasionPaymentMethod.cod: 'cod',
  OccasionPaymentMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
};
