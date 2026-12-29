// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_reserved_animal_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorReservedAnimalPageResponseDto
_$VendorReservedAnimalPageResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('VendorReservedAnimalPageResponseDto', json, (
      $checkedConvert,
    ) {
      $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
      final val = VendorReservedAnimalPageResponseDto(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map(
                (e) => VendorReservedAnimalResponseDto.fromJson(
                  e as Map<String, dynamic>,
                ),
              )
              .toList(),
        ),
        nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$VendorReservedAnimalPageResponseDtoToJson(
  VendorReservedAnimalPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
