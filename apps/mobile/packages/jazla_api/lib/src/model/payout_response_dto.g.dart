// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'payout_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PayoutResponseDto _$PayoutResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PayoutResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'vendorId',
      'vendorName',
      'ibanLast4',
      'amountHalalas',
      'status',
      'periodStart',
      'periodEnd',
      'scheduledFor',
      'transferRef',
      'paidAt',
      'paidBy',
      'createdAt',
    ],
  );
  final val = PayoutResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => v as String),
    vendorId: $checkedConvert('vendorId', (v) => v as String),
    vendorName: $checkedConvert(
      'vendorName',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    ibanLast4: $checkedConvert('ibanLast4', (v) => v as String?),
    amountHalalas: $checkedConvert('amountHalalas', (v) => (v as num).toInt()),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$PayoutResponseDtoStatusEnumEnumMap,
        v,
        unknownValue: PayoutResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    periodStart: $checkedConvert(
      'periodStart',
      (v) => DateTime.parse(v as String),
    ),
    periodEnd: $checkedConvert('periodEnd', (v) => DateTime.parse(v as String)),
    scheduledFor: $checkedConvert(
      'scheduledFor',
      (v) => DateTime.parse(v as String),
    ),
    transferRef: $checkedConvert('transferRef', (v) => v as String?),
    paidAt: $checkedConvert(
      'paidAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    paidBy: $checkedConvert(
      'paidBy',
      (v) => v == null
          ? null
          : PayoutActorResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$PayoutResponseDtoToJson(PayoutResponseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'number': instance.number,
      'vendorId': instance.vendorId,
      'vendorName': instance.vendorName.toJson(),
      'ibanLast4': instance.ibanLast4,
      'amountHalalas': instance.amountHalalas,
      'status': _$PayoutResponseDtoStatusEnumEnumMap[instance.status]!,
      'periodStart': instance.periodStart.toIso8601String(),
      'periodEnd': instance.periodEnd.toIso8601String(),
      'scheduledFor': instance.scheduledFor.toIso8601String(),
      'transferRef': instance.transferRef,
      'paidAt': instance.paidAt?.toIso8601String(),
      'paidBy': instance.paidBy?.toJson(),
      'createdAt': instance.createdAt.toIso8601String(),
    };

const _$PayoutResponseDtoStatusEnumEnumMap = {
  PayoutResponseDtoStatusEnum.scheduled: 'scheduled',
  PayoutResponseDtoStatusEnum.paid: 'paid',
  PayoutResponseDtoStatusEnum.onHold: 'on_hold',
  PayoutResponseDtoStatusEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
