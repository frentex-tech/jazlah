// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_visit_booking_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorVisitBookingPageResponseDto _$VendorVisitBookingPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorVisitBookingPageResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = VendorVisitBookingPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => VendorVisitBookingResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$VendorVisitBookingPageResponseDtoToJson(
  VendorVisitBookingPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
