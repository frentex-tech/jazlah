// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_buy_request_detail_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedBuyRequestDetailResponseDto _$FeedBuyRequestDetailResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedBuyRequestDetailResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'type',
      'quantity',
      'unit',
      'unitWeightKg',
      'budgetHalalasPerUnit',
      'city',
      'location',
      'distanceKm',
      'neededBy',
      'notes',
      'status',
      'expiresAt',
      'responsesCount',
      'requester',
      'createdAt',
      'isMine',
      'canRespond',
      'blockedByMe',
      'blockedMe',
    ],
  );
  final val = FeedBuyRequestDetailResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    type: $checkedConvert(
      'type',
      (v) => FeedTypeRefResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    quantity: $checkedConvert('quantity', (v) => v as num),
    unit: $checkedConvert(
      'unit',
      (v) => $enumDecode(
        _$FeedUnitEnumMap,
        v,
        unknownValue: FeedUnit.unknownDefaultOpenApi,
      ),
    ),
    unitWeightKg: $checkedConvert('unitWeightKg', (v) => v as num?),
    budgetHalalasPerUnit: $checkedConvert(
      'budgetHalalasPerUnit',
      (v) => v as num?,
    ),
    city: $checkedConvert('city', (v) => v as String),
    location: $checkedConvert(
      'location',
      (v) => v == null
          ? null
          : FeedLocationResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    distanceKm: $checkedConvert('distanceKm', (v) => v as num?),
    neededBy: $checkedConvert(
      'neededBy',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    notes: $checkedConvert('notes', (v) => v as String?),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$FeedBuyRequestStatusEnumMap,
        v,
        unknownValue: FeedBuyRequestStatus.unknownDefaultOpenApi,
      ),
    ),
    expiresAt: $checkedConvert('expiresAt', (v) => DateTime.parse(v as String)),
    responsesCount: $checkedConvert('responsesCount', (v) => v as num),
    requester: $checkedConvert(
      'requester',
      (v) => FeedBuyRequesterResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    isMine: $checkedConvert('isMine', (v) => v as bool),
    canRespond: $checkedConvert('canRespond', (v) => v as bool),
    blockedByMe: $checkedConvert('blockedByMe', (v) => v as bool),
    blockedMe: $checkedConvert('blockedMe', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$FeedBuyRequestDetailResponseDtoToJson(
  FeedBuyRequestDetailResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'type': instance.type.toJson(),
  'quantity': instance.quantity,
  'unit': _$FeedUnitEnumMap[instance.unit]!,
  'unitWeightKg': instance.unitWeightKg,
  'budgetHalalasPerUnit': instance.budgetHalalasPerUnit,
  'city': instance.city,
  'location': instance.location?.toJson(),
  'distanceKm': instance.distanceKm,
  'neededBy': instance.neededBy?.toIso8601String(),
  'notes': instance.notes,
  'status': _$FeedBuyRequestStatusEnumMap[instance.status]!,
  'expiresAt': instance.expiresAt.toIso8601String(),
  'responsesCount': instance.responsesCount,
  'requester': instance.requester.toJson(),
  'createdAt': instance.createdAt.toIso8601String(),
  'isMine': instance.isMine,
  'canRespond': instance.canRespond,
  'blockedByMe': instance.blockedByMe,
  'blockedMe': instance.blockedMe,
};

const _$FeedUnitEnumMap = {
  FeedUnit.bale: 'bale',
  FeedUnit.ton: 'ton',
  FeedUnit.kg: 'kg',
  FeedUnit.bag: 'bag',
  FeedUnit.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$FeedBuyRequestStatusEnumMap = {
  FeedBuyRequestStatus.open: 'open',
  FeedBuyRequestStatus.closed: 'closed',
  FeedBuyRequestStatus.expired: 'expired',
  FeedBuyRequestStatus.removed: 'removed',
  FeedBuyRequestStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
