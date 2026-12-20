// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'public_popup_list_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PublicPopupListResponseDto _$PublicPopupListResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PublicPopupListResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = PublicPopupListResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => PublicPopupResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$PublicPopupListResponseDtoToJson(
  PublicPopupListResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
