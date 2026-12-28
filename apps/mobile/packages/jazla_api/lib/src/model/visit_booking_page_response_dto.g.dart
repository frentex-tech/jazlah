// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_booking_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitBookingPageResponseDto _$VisitBookingPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitBookingPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = VisitBookingPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => VisitBookingResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$VisitBookingPageResponseDtoToJson(
  VisitBookingPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
