// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'popup_list_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PopupListResponseDto _$PopupListResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PopupListResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = PopupListResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => PopupResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$PopupListResponseDtoToJson(
  PopupListResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
