// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_refund_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionRefundResponseDto _$OccasionRefundResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionRefundResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'amountHalalas',
      'destination',
      'status',
      'createdAt',
    ],
  );
  final val = OccasionRefundResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    amountHalalas: $checkedConvert('amountHalalas', (v) => (v as num).toInt()),
    destination: $checkedConvert(
      'destination',
      (v) => $enumDecode(
        _$OccasionRefundDestinationEnumMap,
        v,
        unknownValue: OccasionRefundDestination.unknownDefaultOpenApi,
      ),
    ),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$OccasionRefundStatusEnumMap,
        v,
        unknownValue: OccasionRefundStatus.unknownDefaultOpenApi,
      ),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$OccasionRefundResponseDtoToJson(
  OccasionRefundResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'amountHalalas': instance.amountHalalas,
  'destination': _$OccasionRefundDestinationEnumMap[instance.destination]!,
  'status': _$OccasionRefundStatusEnumMap[instance.status]!,
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$OccasionRefundDestinationEnumMap = {
  OccasionRefundDestination.original: 'original',
  OccasionRefundDestination.wallet: 'wallet',
  OccasionRefundDestination.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$OccasionRefundStatusEnumMap = {
  OccasionRefundStatus.pending: 'pending',
  OccasionRefundStatus.succeeded: 'succeeded',
  OccasionRefundStatus.failed: 'failed',
  OccasionRefundStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
