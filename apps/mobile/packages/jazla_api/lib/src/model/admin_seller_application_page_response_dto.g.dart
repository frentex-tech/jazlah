// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_seller_application_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminSellerApplicationPageResponseDto
_$AdminSellerApplicationPageResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminSellerApplicationPageResponseDto', json, (
      $checkedConvert,
    ) {
      $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
      final val = AdminSellerApplicationPageResponseDto(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map(
                (e) => AdminSellerApplicationResponseDto.fromJson(
                  e as Map<String, dynamic>,
                ),
              )
              .toList(),
        ),
        nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$AdminSellerApplicationPageResponseDtoToJson(
  AdminSellerApplicationPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
