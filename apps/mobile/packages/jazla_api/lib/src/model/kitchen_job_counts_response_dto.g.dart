// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_job_counts_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenJobCountsResponseDto _$KitchenJobCountsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('KitchenJobCountsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['new', 'cooking', 'ready', 'handedOver'],
  );
  final val = KitchenJobCountsResponseDto(
    new_: $checkedConvert('new', (v) => (v as num).toInt()),
    cooking: $checkedConvert('cooking', (v) => (v as num).toInt()),
    ready: $checkedConvert('ready', (v) => (v as num).toInt()),
    handedOver: $checkedConvert('handedOver', (v) => (v as num).toInt()),
  );
  return val;
}, fieldKeyMap: const {'new_': 'new'});

Map<String, dynamic> _$KitchenJobCountsResponseDtoToJson(
  KitchenJobCountsResponseDto instance,
) => <String, dynamic>{
  'new': instance.new_,
  'cooking': instance.cooking,
  'ready': instance.ready,
  'handedOver': instance.handedOver,
};
