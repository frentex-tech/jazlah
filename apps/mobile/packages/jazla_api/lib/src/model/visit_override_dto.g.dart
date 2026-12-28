// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_override_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitOverrideDto _$VisitOverrideDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('VisitOverrideDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['closed', 'slots']);
      final val = VisitOverrideDto(
        closed: $checkedConvert('closed', (v) => v as bool),
        slots: $checkedConvert(
          'slots',
          (v) => (v as List<dynamic>)
              .map((e) => VisitSlotDto.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$VisitOverrideDtoToJson(VisitOverrideDto instance) =>
    <String, dynamic>{
      'closed': instance.closed,
      'slots': instance.slots.map((e) => e.toJson()).toList(),
    };
