// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_visit_vendor_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminVisitVendorPageResponseDto _$AdminVisitVendorPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminVisitVendorPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = AdminVisitVendorPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                AdminVisitVendorResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$AdminVisitVendorPageResponseDtoToJson(
  AdminVisitVendorPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
