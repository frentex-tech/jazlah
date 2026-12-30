// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_list_item_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionListItemResponseDto _$OccasionListItemResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionListItemResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'status',
      'type',
      'summary',
      'city',
      'eventDate',
      'totalHalalas',
      'quoteExpiresAt',
      'nextAction',
      'createdAt',
    ],
  );
  final val = OccasionListItemResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => v as String),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$OccasionRequestStatusEnumMap,
        v,
        unknownValue: OccasionRequestStatus.unknownDefaultOpenApi,
      ),
    ),
    type: $checkedConvert(
      'type',
      (v) => OccasionTypeRefResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    summary: $checkedConvert(
      'summary',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    city: $checkedConvert(
      'city',
      (v) => v == null
          ? null
          : LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    eventDate: $checkedConvert('eventDate', (v) => v as String),
    totalHalalas: $checkedConvert('totalHalalas', (v) => (v as num).toInt()),
    quoteExpiresAt: $checkedConvert(
      'quoteExpiresAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    nextAction: $checkedConvert(
      'nextAction',
      (v) => $enumDecodeNullable(
        _$OccasionCustomerActionEnumMap,
        v,
        unknownValue: OccasionCustomerAction.unknownDefaultOpenApi,
      ),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    hasCooking: $checkedConvert('hasCooking', (v) => v as bool?),
  );
  return val;
});

Map<String, dynamic> _$OccasionListItemResponseDtoToJson(
  OccasionListItemResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'status': _$OccasionRequestStatusEnumMap[instance.status]!,
  'type': instance.type.toJson(),
  'summary': instance.summary.toJson(),
  'city': instance.city?.toJson(),
  'eventDate': instance.eventDate,
  'totalHalalas': instance.totalHalalas,
  'quoteExpiresAt': instance.quoteExpiresAt?.toIso8601String(),
  'nextAction': _$OccasionCustomerActionEnumMap[instance.nextAction],
  'createdAt': instance.createdAt.toIso8601String(),
  'hasCooking': ?instance.hasCooking,
};

const _$OccasionRequestStatusEnumMap = {
  OccasionRequestStatus.needsQuote: 'needs_quote',
  OccasionRequestStatus.quoted: 'quoted',
  OccasionRequestStatus.accepted: 'accepted',
  OccasionRequestStatus.depositPaid: 'deposit_paid',
  OccasionRequestStatus.scheduled: 'scheduled',
  OccasionRequestStatus.fulfilled: 'fulfilled',
  OccasionRequestStatus.cancelled: 'cancelled',
  OccasionRequestStatus.expired: 'expired',
  OccasionRequestStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$OccasionCustomerActionEnumMap = {
  OccasionCustomerAction.accept: 'accept',
  OccasionCustomerAction.requestChange: 'request_change',
  OccasionCustomerAction.payDeposit: 'pay_deposit',
  OccasionCustomerAction.payFull: 'pay_full',
  OccasionCustomerAction.payBalance: 'pay_balance',
  OccasionCustomerAction.chooseCodBalance: 'choose_cod_balance',
  OccasionCustomerAction.cancel: 'cancel',
  OccasionCustomerAction.unknownDefaultOpenApi: 'unknown_default_open_api',
};
