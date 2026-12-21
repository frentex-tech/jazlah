// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'link_target_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LinkTargetResponseDto _$LinkTargetResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('LinkTargetResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name', 'vendorName']);
  final val = LinkTargetResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    vendorName: $checkedConvert(
      'vendorName',
      (v) => v == null
          ? null
          : LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$LinkTargetResponseDtoToJson(
  LinkTargetResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name.toJson(),
  'vendorName': instance.vendorName?.toJson(),
};
