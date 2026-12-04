// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'unread_count_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UnreadCountDto _$UnreadCountDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UnreadCountDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['count']);
      final val = UnreadCountDto(
        count: $checkedConvert('count', (v) => v as num),
      );
      return val;
    });

Map<String, dynamic> _$UnreadCountDtoToJson(UnreadCountDto instance) =>
    <String, dynamic>{'count': instance.count};
