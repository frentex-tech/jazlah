// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_visit_booking_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminVisitBookingPageResponseDto _$AdminVisitBookingPageResponseDtoFromJson(
  Map<String, dynamic> json,
) =>
    $checkedCreate('AdminVisitBookingPageResponseDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
      final val = AdminVisitBookingPageResponseDto(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map(
                (e) => AdminVisitBookingResponseDto.fromJson(
                  e as Map<String, dynamic>,
                ),
              )
              .toList(),
        ),
        nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$AdminVisitBookingPageResponseDtoToJson(
  AdminVisitBookingPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
