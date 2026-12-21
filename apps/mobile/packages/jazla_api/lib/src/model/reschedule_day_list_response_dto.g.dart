// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reschedule_day_list_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RescheduleDayListResponseDto _$RescheduleDayListResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('RescheduleDayListResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = RescheduleDayListResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => CheckoutDayResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$RescheduleDayListResponseDtoToJson(
  RescheduleDayListResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
