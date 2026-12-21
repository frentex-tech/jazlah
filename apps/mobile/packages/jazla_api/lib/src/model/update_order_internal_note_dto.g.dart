// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_order_internal_note_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateOrderInternalNoteDto _$UpdateOrderInternalNoteDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('UpdateOrderInternalNoteDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['note']);
  final val = UpdateOrderInternalNoteDto(
    note: $checkedConvert('note', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$UpdateOrderInternalNoteDtoToJson(
  UpdateOrderInternalNoteDto instance,
) => <String, dynamic>{'note': instance.note};
