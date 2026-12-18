// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_board_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrderBoardResponseDto _$OrderBoardResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OrderBoardResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['date', 'columns']);
  final val = OrderBoardResponseDto(
    date: $checkedConvert('date', (v) => DateTime.parse(v as String)),
    columns: $checkedConvert(
      'columns',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                OrderBoardColumnResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$OrderBoardResponseDtoToJson(
  OrderBoardResponseDto instance,
) => <String, dynamic>{
  'date': instance.date.toIso8601String(),
  'columns': instance.columns.map((e) => e.toJson()).toList(),
};
