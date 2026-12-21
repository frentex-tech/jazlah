// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'link_target_list_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LinkTargetListResponseDto _$LinkTargetListResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('LinkTargetListResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = LinkTargetListResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => LinkTargetResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$LinkTargetListResponseDtoToJson(
  LinkTargetListResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
