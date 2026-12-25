// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_types_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedTypesResponseDto _$AdminFeedTypesResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminFeedTypesResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = AdminFeedTypesResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => AdminFeedTypeResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdminFeedTypesResponseDtoToJson(
  AdminFeedTypesResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
