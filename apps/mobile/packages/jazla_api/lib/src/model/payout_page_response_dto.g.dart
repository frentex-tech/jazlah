// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'payout_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PayoutPageResponseDto _$PayoutPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PayoutPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = PayoutPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => PayoutResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$PayoutPageResponseDtoToJson(
  PayoutPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
