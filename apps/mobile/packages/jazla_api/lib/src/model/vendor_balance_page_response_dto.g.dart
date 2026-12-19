// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_balance_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorBalancePageResponseDto _$VendorBalancePageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorBalancePageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = VendorBalancePageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => VendorBalanceResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$VendorBalancePageResponseDtoToJson(
  VendorBalancePageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
