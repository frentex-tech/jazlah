// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_page_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdatePageDto _$UpdatePageDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UpdatePageDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['contentAr', 'contentEn']);
      final val = UpdatePageDto(
        contentAr: $checkedConvert('contentAr', (v) => v as String),
        contentEn: $checkedConvert('contentEn', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$UpdatePageDtoToJson(UpdatePageDto instance) =>
    <String, dynamic>{
      'contentAr': instance.contentAr,
      'contentEn': instance.contentEn,
    };
