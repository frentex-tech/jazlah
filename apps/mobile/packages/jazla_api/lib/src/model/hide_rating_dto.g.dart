// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'hide_rating_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

HideRatingDto _$HideRatingDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('HideRatingDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['reason']);
      final val = HideRatingDto(
        reason: $checkedConvert('reason', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$HideRatingDtoToJson(HideRatingDto instance) =>
    <String, dynamic>{'reason': instance.reason};
