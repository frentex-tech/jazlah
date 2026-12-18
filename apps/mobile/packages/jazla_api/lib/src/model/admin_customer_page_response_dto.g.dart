// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_customer_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminCustomerPageResponseDto _$AdminCustomerPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminCustomerPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = AdminCustomerPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => AdminCustomerSummaryResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$AdminCustomerPageResponseDtoToJson(
  AdminCustomerPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
