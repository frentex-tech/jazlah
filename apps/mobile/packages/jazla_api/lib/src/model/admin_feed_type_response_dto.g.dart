// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_type_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedTypeResponseDto _$AdminFeedTypeResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminFeedTypeResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'code',
      'name',
      'sortOrder',
      'isHidden',
      'activeListingsCount',
      'createdAt',
      'updatedAt',
    ],
  );
  final val = AdminFeedTypeResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    code: $checkedConvert('code', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    sortOrder: $checkedConvert('sortOrder', (v) => (v as num).toInt()),
    isHidden: $checkedConvert('isHidden', (v) => v as bool),
    activeListingsCount: $checkedConvert(
      'activeListingsCount',
      (v) => (v as num).toInt(),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    updatedAt: $checkedConvert('updatedAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$AdminFeedTypeResponseDtoToJson(
  AdminFeedTypeResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'code': instance.code,
  'name': instance.name.toJson(),
  'sortOrder': instance.sortOrder,
  'isHidden': instance.isHidden,
  'activeListingsCount': instance.activeListingsCount,
  'createdAt': instance.createdAt.toIso8601String(),
  'updatedAt': instance.updatedAt.toIso8601String(),
};
