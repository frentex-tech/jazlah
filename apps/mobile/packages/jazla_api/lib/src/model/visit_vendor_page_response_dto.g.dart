// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_vendor_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitVendorPageResponseDto _$VisitVendorPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitVendorPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = VisitVendorPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => VisitVendorResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$VisitVendorPageResponseDtoToJson(
  VisitVendorPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
